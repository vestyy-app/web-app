import "server-only"

import { cache } from "react"
import { cookies } from "next/headers"
import { z } from "zod"
import {
  AUTH_ACCOUNT_TYPE_COOKIE,
  AUTH_INDICATOR_COOKIE,
  AUTH_STORE_ID_COOKIE,
} from "@/constants/auth"
import { request } from "./request"
import { AccountDisplayNameSchema } from "./schemas"
import { normalizeIdentity } from "@/lib/telemetry/identity"
import type { AccountIdentity } from "./account-identity-schema"

// React cache is request-scoped. Never persist this account/store data globally.
export const readAccountIdentity = cache(async (): Promise<AccountIdentity> => {
  const jar = await cookies()
  if (jar.get(AUTH_INDICATOR_COOKIE)?.value !== "1")
    return { header: null, telemetry: {} }
  const selected = jar.get(AUTH_STORE_ID_COOKIE)?.value
  const [profile, store] = await Promise.all([
    request<unknown>("/api/profile", {}, true, false).then((data) =>
      z.object({ id: z.string(), ...AccountDisplayNameSchema.shape }).parse(
        data,
      ),
    ),
    selected
      ? request<unknown>("/api/account/stores/current").then((data) =>
          z.object({
            id: z.string(),
            shopName: z.string(),
            slug: z.string(),
            profileImageKey: z.string().nullish(),
            role: z.enum(["OWNER", "MANAGER"]),
          }).parse(data),
        )
      : null,
  ])
  return {
    header: {
      accountType:
        jar.get(AUTH_ACCOUNT_TYPE_COOKIE)?.value === "PRO" ? "PRO" : "REGULAR",
      storeName: store?.shopName ?? null,
      storeId: store?.id ?? null,
      storeRole: store?.role ?? null,
      activeStore: store,
      displayName: AccountDisplayNameSchema.parse(profile),
    },
    telemetry: normalizeIdentity({ userId: profile.id, storeId: store?.id }),
  }
})
