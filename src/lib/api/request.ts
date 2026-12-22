import "server-only"

import { cookies } from "next/headers"

import {
  AUTH_REFRESH_TOKEN_COOKIE,
  AUTH_TOKEN_COOKIE,
  AUTH_STORE_ID_COOKIE,
} from "@/constants/auth"
import { clearAuthCookies, writeTokenCookies } from "@/lib/api/auth-cookies"
import { JwtResponseSchema } from "@/lib/api/schemas"
import { ApiError } from "@/lib/api/api-error"
import { getApiError } from "@/lib/api/errors"
import { logger } from "@/lib/logger"
import { recordApiRequest } from "@/lib/telemetry/api-metrics"
import { trace, SpanStatusCode } from "@opentelemetry/api"
import { apiStoreId, withTelemetryIdentity } from "@/lib/telemetry/identity"
import { tokenIdentity } from "@/lib/telemetry/server-identity"

export { ApiError } from "@/lib/api/api-error"

export const API_BASE_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080"

const NETWORK_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
])

/**
 * Extract the error code from a native error or its cause.
 */
function getErrorCode(error: unknown): string | undefined {
  if (!(error instanceof Error)) {
    return undefined
  }

  const cause = (error as Error & { cause?: unknown }).cause

  if (typeof cause === "object" && cause !== null && "code" in cause) {
    return String(cause.code)
  }

  if ("code" in error) {
    return String(error.code)
  }

  return undefined
}

/**
 * Determine whether an error was caused by a network failure.
 */
function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false
  }

  const code = getErrorCode(error)

  if (code && NETWORK_ERROR_CODES.has(code)) {
    return true
  }

  return (
    error instanceof TypeError &&
    /fetch failed|failed to fetch|networkerror/i.test(error.message)
  )
}

/**
 * Parse an HTTP response without losing non-JSON response bodies.
 */
async function parseResponse(response: Response): Promise<unknown> {
  const text = await response.text()

  if (!text) {
    return undefined
  }

  if (response.headers.get("content-type")?.includes("application/json")) {
    try {
      return JSON.parse(text)
    } catch {
      return text
    }
  }

  return text
}

/**
 * Execute an HTTP request against the backend API.
 */
export async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  includeAuth: boolean | "optional" = true,
  includeStore = true,
  deferSessionRefresh = false,
): Promise<T> {
  if (!includeAuth) return requestOnce<T>(endpoint, options)

  if (includeAuth === "optional") options = { ...options, cache: "no-store" }
  const cookieStore = await cookies()
  const storeId = cookieStore.get(AUTH_STORE_ID_COOKIE)?.value
  if (
    storeId &&
    includeStore &&
    includeAuth !== "optional" &&
    !endpoint.startsWith("/api/profile") &&
    !endpoint.startsWith("/api/notifications")
  ) {
    const headers = new Headers(options.headers)
    if (!headers.has("X-Store-Id")) headers.set("X-Store-Id", storeId)
    options = { ...options, headers }
  }
  const refreshToken = cookieStore.get(AUTH_REFRESH_TOKEN_COOKIE)?.value
  let accessToken = cookieStore.get(AUTH_TOKEN_COOKIE)?.value

  try {
    if (!accessToken && includeAuth === "optional" && deferSessionRefresh) {
      return requestOnce<T>(endpoint, options)
    }
    if (!accessToken && refreshToken) {
      accessToken = await refreshAccessToken(
        cookieStore,
        refreshToken,
        includeAuth === "optional",
      )
    } else if (accessToken && refreshToken) {
      try {
        return await requestOnce<T>(endpoint, options, accessToken)
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error
      }
      accessToken = await refreshAccessToken(
        cookieStore,
        refreshToken,
        includeAuth === "optional",
      )
    }

    return await requestOnce<T>(endpoint, options, accessToken)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      if (includeAuth === "optional") return requestOnce<T>(endpoint, options)
      clearAuthCookies(cookieStore)
    }
    throw error
  }
}

export async function refreshPageSession(): Promise<number> {
  const cookieStore = await cookies()
  if (cookieStore.get(AUTH_TOKEN_COOKIE)?.value) return 204

  const refreshToken = cookieStore.get(AUTH_REFRESH_TOKEN_COOKIE)?.value
  if (!refreshToken) {
    clearAuthCookies(cookieStore)
    return 401
  }

  try {
    await refreshAccessToken(cookieStore, refreshToken)
    return 204
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearAuthCookies(cookieStore)
      return 401
    }
    return 503
  }
}

async function refreshAccessToken(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
  token: string,
  allowReadonlyCookies = false,
) {
  const data = await requestOnce<unknown>("/api/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken: token }),
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  })
  const tokens = JwtResponseSchema.parse(data)
  try {
    writeTokenCookies(cookieStore, tokens)
  } catch (error) {
    // Public Server Components can use a refreshed token; the session route persists it.
    if (
      !(
        allowReadonlyCookies &&
        error instanceof Error &&
        error.message.startsWith(
          "Cookies can only be modified in a Server Action or Route Handler.",
        )
      )
    )
      throw error
  }
  return tokens.accessToken
}

async function requestOnce<T>(
  endpoint: string,
  options: RequestInit,
  accessToken?: string,
): Promise<T> {
  const identity = tokenIdentity(
    accessToken,
    apiStoreId(
      endpoint,
      new Headers(options.headers).get("X-Store-Id") ?? undefined,
    ),
  )
  return withTelemetryIdentity(identity, () =>
    trace
      .getTracer("vestyy.api")
      .startActiveSpan(
        "backend.request",
        { attributes: identity },
        async (span) => {
          try {
            return await executeRequest<T>(endpoint, options, accessToken)
          } catch (error) {
            span.setStatus({ code: SpanStatusCode.ERROR })
            throw error
          } finally {
            span.end()
          }
        },
      ),
  )
}

async function executeRequest<T>(
  endpoint: string,
  options: RequestInit,
  accessToken?: string,
): Promise<T> {
  const startTime = Date.now()
  const method = (options.method ?? "GET").toUpperCase()

  const headers = new Headers(options.headers)

  const canonicalUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const suppliedRequestId = headers.get("X-Request-Id")
  let requestId =
    suppliedRequestId && canonicalUuid.test(suppliedRequestId)
      ? suppliedRequestId.toLowerCase()
      : crypto.randomUUID()
  headers.set("X-Request-Id", requestId)

  headers.set("Accept", "application/json, text/plain")

  if (
    options.body != null &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json")
  }

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`)
  }

  const url = `${API_BASE_URL}${endpoint}`
  let response: Response
  let responseData: unknown

  try {
    response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal ?? AbortSignal.timeout(15_000),
      next: options.next ?? { revalidate: 0 },
    })
    const returnedRequestId = response.headers.get("X-Request-Id")
    if (returnedRequestId && canonicalUuid.test(returnedRequestId)) {
      requestId = returnedRequestId.toLowerCase()
    }
    if (response.status !== 204) responseData = await parseResponse(response)
  } catch (error: unknown) {
    const durationMs = Date.now() - startTime
    const timedOut = error instanceof Error && error.name === "TimeoutError"
    const apiError =
      isNetworkError(error) || timedOut
        ? new ApiError({
            timestamp: new Date().toISOString(),
            status: 503,
            error: "NETWORK_ERROR",
            message:
              error instanceof Error
                ? error.message
                : "Network request failed.",
            path: endpoint,
            validationErrors: [],
          })
        : getApiError(error)
    logger.error("API_REQUEST", apiError, { method, durationMs, requestId })
    recordApiRequest(method, 0, durationMs, url)
    throw apiError
  }

  if (response.status === 204) {
    logger.info("API_REQUEST", "no content", {
      method,
      path: endpoint,
      status: response.status,
      durationMs: Date.now() - startTime,
      requestId,
    })
    recordApiRequest(method, response.status, Date.now() - startTime, url)
    return undefined as T
  }

  const durationMs = Date.now() - startTime
  recordApiRequest(method, response.status, durationMs, url)

  if (response.ok) {
    logger.info("API_REQUEST", "ok", {
      method,
      path: endpoint,
      status: response.status,
      durationMs,
      requestId,
    })
    return responseData as T
  }

  const apiError = ApiError.createApiError(
    responseData,
    response.status,
    response.statusText,
    endpoint,
  )

  // 5xx, and 404/410 (missing route - e.g. contract drift after a backend
  // version bump) are logged as errors; other 4xx are client noise.
  if (
    response.status >= 500 ||
    response.status === 404 ||
    response.status === 410
  ) {
    logger.error("API_REQUEST", apiError, { method, durationMs, requestId })
  } else {
    logger.warn("API_REQUEST", apiError, { method, durationMs, requestId })
  }

  throw apiError
}
