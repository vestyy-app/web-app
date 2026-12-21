import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { isSpanContextValid, trace } from "@opentelemetry/api"
import { AUTH_INDICATOR_COOKIE } from "./constants/auth"
import { isPublicPath } from "./constants/routes"
import { scheduleTelemetryFlush } from "@/lib/telemetry/lifecycle"

function withTraceCorrelation(response: NextResponse): NextResponse {
  scheduleTelemetryFlush()
  const spanContext = trace.getActiveSpan()?.spanContext()
  if (spanContext && isSpanContextValid(spanContext)) {
    const flags = spanContext.traceFlags.toString(16).padStart(2, "0")
    response.headers.append(
      "Server-Timing",
      `traceparent;desc="00-${spanContext.traceId}-${spanContext.spanId}-${flags}"`,
    )
  }
  return response
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isStorePath = pathname === "/stores" || pathname.startsWith("/stores/")

  // Allow public paths
  if (isPublicPath(pathname)) {
    return withTraceCorrelation(NextResponse.next())
  }

  // Check auth
  const authIndicator = request.cookies.get(AUTH_INDICATOR_COOKIE)
  const hasAuth = authIndicator?.value === "1"

  if (!hasAuth) {
    const url = request.nextUrl.clone()
    url.pathname =
      pathname === "/favorites" || pathname.startsWith("/pro/") || isStorePath
        ? "/auth"
        : "/welcome"
    if (
      pathname.startsWith("/pro/") ||
      (isStorePath && pathname !== "/stores/invitations")
    ) {
      url.searchParams.set("next", "pro")
    }
    return withTraceCorrelation(NextResponse.redirect(url))
  }

  return withTraceCorrelation(NextResponse.next())
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
