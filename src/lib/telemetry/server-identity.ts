import "server-only"

import { cookies } from "next/headers"
import { AUTH_TOKEN_COOKIE, AUTH_STORE_ID_COOKIE } from "@/constants/auth"
import {
  normalizeIdentity,
  withTelemetryIdentity,
  type TelemetryIdentity,
} from "./identity"

/** Correlation hint only. The backend still validates the token and store access. */
export function tokenIdentity(
  token?: string,
  storeId?: string,
): TelemetryIdentity {
  try {
    const payload = JSON.parse(
      Buffer.from(token?.split(".")[1] ?? "", "base64url").toString("utf8"),
    )
    return normalizeIdentity({ userId: payload.sub, storeId })
  } catch {
    return {}
  }
}

export async function withServerIdentity<T>(run: () => Promise<T>): Promise<T> {
  const jar = await cookies()
  return withTelemetryIdentity(
    tokenIdentity(
      jar.get(AUTH_TOKEN_COOKIE)?.value,
      jar.get(AUTH_STORE_ID_COOKIE)?.value,
    ),
    run,
  )
}
