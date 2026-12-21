"use server"
// A revoked store must not retain an old browser identity.
import { cookies } from "next/headers"
import { z } from "zod"
import { AUTH_STORE_ID_COOKIE } from "@/constants/auth"
import { runAction } from "@/lib/api/action-result"
import { request } from "@/lib/api/request"
import { normalizeIdentity } from "@/lib/telemetry/identity"

export async function getTelemetryIdentityAction() {
  return runAction(async () => {
    const profile = z
      .object({ id: z.string() })
      .parse(await request("/api/profile", {}, true, false))
    const identity = normalizeIdentity({ userId: profile.id })
    if (!identity.userId) return {}
    const selected = (await cookies()).get(AUTH_STORE_ID_COOKIE)?.value
    let storeId: string | undefined
    if (selected) {
      try {
        const store = z
          .object({ id: z.string() })
          .parse(await request("/api/account/stores/current"))
        storeId = store.id
      } catch {}
    }
    return normalizeIdentity({ userId: profile.id, storeId })
  })
}
