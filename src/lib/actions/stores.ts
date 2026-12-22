"use server"
// Setup must remain reachable even if a previously selected store was removed.
// Validate store access before committing a new selection.
/** Apply only the requested fields to freshly read settings. */
import { cookies } from "next/headers"
import { z } from "zod"
import { UserIdSchema } from "@/lib/api/user-id-schema"
import { AUTH_STORE_ID_COOKIE } from "@/constants/auth"
import { runAction } from "@/lib/api/action-result"
import { ApiError } from "@/lib/api/api-error"
import { request } from "@/lib/api/request"
import { writeAccountType, writeStoreSelection } from "@/lib/api/auth-cookies"
import { UserProfileSchema } from "@/lib/api/schemas"
import {
  StoreInvitationSchema,
  StoreDetailsSchema,
  StoreInputSchema,
  StoreSchema,
  type StoreInput,
} from "@/lib/api/store-schemas"
import {
  storeProfileFields,
  storeProfileFieldKeys,
  storeToInput,
} from "@/lib/store-profile"
import {
  ListingSummarySchema,
  paginatedResponseSchema,
} from "@/lib/api/schemas"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"
import { parseInput } from "@/lib/api/validation"

export async function getStoreSetupAction() {
  return runAction(async () => {
    const cookieStore = await cookies()
    const profile = UserProfileSchema.parse(
      await request("/api/profile", {}, true, false),
    )
    writeAccountType(cookieStore, profile.accountType)
    const stores = z
      .array(StoreSchema)
      .parse(await request("/api/account/stores", {}, true, false))
    const selectedStoreId = cookieStore.get(AUTH_STORE_ID_COOKIE)?.value ?? null
    const activeStoreId = stores.some((store) => store.id === selectedStoreId)
      ? selectedStoreId
      : null
    if (selectedStoreId && !activeStoreId)
      cookieStore.delete(AUTH_STORE_ID_COOKIE)
    return { profile, stores, activeStoreId }
  })
}

export async function getStoreSettingsAction(slug: string) {
  return runAction(async () => {
    const name = parseInput(z.string().min(1).max(128), slug)
    const stores = z
      .array(StoreSchema)
      .parse(await request("/api/account/stores", {}, true, false))
    const access = stores.find((store) => store.slug === name)
    if (!access) {
      throw new ApiError({
        timestamp: new Date().toISOString(),
        status: 404,
        error: "ERR_RESOURCE_NOT_FOUND",
        message: "Store not found",
        path: "/api/account/stores",
        validationErrors: [],
      })
    }
    const store = StoreDetailsSchema.parse(
      await request(`/api/account/stores/${access.id}`, {}, true, false),
    )
    return { store, role: access.role }
  })
}

async function persistStoreUpdate(storeId: string, values: StoreInput) {
  const id = parseInput(z.uuid(), storeId)
  const input = parseInput(StoreInputSchema, values)
  const openingHours = input.includeOpeningHours
    ? Object.fromEntries(
        Object.entries(input.openingHours).map(([day, hours]) => [
          day,
          {
            enabled: hours.enabled,
            opensAt: hours.enabled ? hours.opensAt : null,
            closesAt: hours.enabled ? hours.closesAt : null,
          },
        ]),
      )
    : {}
  return StoreDetailsSchema.parse(
    await request(
      `/api/account/stores/${id}`,
      {
        method: "PUT",
        body: JSON.stringify({ ...input, openingHours }),
      },
      true,
      false,
    ),
  )
}

export async function updateStoreAction(storeId: string, values: StoreInput) {
  return runAction(() => persistStoreUpdate(storeId, values))
}
export async function updateStoreProfileFieldAction(
  storeId: string,
  field: string,
  values: unknown,
) {
  return runAction(async () => {
    const id = parseInput(z.uuid(), storeId)
    const name = parseInput(z.enum(storeProfileFields), field)
    const submitted = parseInput(z.record(z.string(), z.unknown()), values)
    const current = StoreDetailsSchema.parse(
      await request(`/api/account/stores/${id}`, {}, true, false),
    )
    const changes = Object.fromEntries(
      storeProfileFieldKeys[name].map((key) => [key, submitted[key]]),
    )
    const input = parseInput(StoreInputSchema, {
      ...storeToInput(current),
      ...changes,
    })
    return persistStoreUpdate(id, input)
  })
}

export async function getPublicStoreAction(slug: string) {
  return runAction(async () => {
    const value = parseInput(z.string().min(1).max(128), slug)
    return StoreDetailsSchema.parse(
      await request(
        `/api/stores/${encodeURIComponent(value)}`,
        {},
        false,
        false,
      ),
    )
  })
}

export async function getPublicStoreListingsAction(slug: string, page = 0) {
  return runAction(async () => {
    const value = parseInput(z.string().min(1).max(128), slug)
    const index = parseInput(z.number().int().min(0).max(2147483647), page)
    return paginatedResponseSchema(ListingSummarySchema).parse(
      await request(
        `/api/stores/${encodeURIComponent(value)}/listings?page=${index}&size=${DEFAULT_PAGE_SIZE}`,
        {},
        "optional",
        false,
      ),
    )
  })
}

export async function getStoreProfileAccessAction(storeId: string) {
  return runAction(async () => {
    const id = parseInput(z.uuid(), storeId)
    const stores = z
      .array(StoreSchema)
      .parse(await request("/api/account/stores", {}, true, false))
    return { role: stores.find((store) => store.id === id)?.role ?? null }
  })
}

export async function createStoreAction(values: StoreInput) {
  return runAction(async () => {
    const input = parseInput(StoreInputSchema, values)
    const openingHours = input.includeOpeningHours
      ? Object.fromEntries(
          Object.entries(input.openingHours).map(([day, hours]) => [
            day,
            {
              enabled: hours.enabled,
              opensAt: hours.enabled ? hours.opensAt : null,
              closesAt: hours.enabled ? hours.closesAt : null,
            },
          ]),
        )
      : {}
    const store = StoreSchema.parse(
      await request(
        "/api/account/stores",
        {
          method: "POST",
          body: JSON.stringify({ ...input, openingHours }),
        },
        true,
        false,
      ),
    )
    await request("/api/account/stores/current", {
      headers: { "X-Store-Id": store.id },
    })
    writeStoreSelection(await cookies(), store.id)
    return store
  })
}

export async function uploadStorePicturesAction(
  storeId: string,
  pictures: FormData,
) {
  return runAction(async () => {
    const id = parseInput(z.uuid(), storeId)
    const entries = (["profile", "cover"] as const).map(
      (kind) => [kind, pictures.get(kind)] as const,
    )
    for (const [, image] of entries) {
      if (
        image !== null &&
        (!(image instanceof File) ||
          image.size === 0 ||
          image.size > 10 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp"].includes(image.type))
      ) {
        throw new Error("Use a JPEG, PNG or WebP image up to 10 MB")
      }
    }
    let store = null
    for (const [kind, image] of entries) {
      if (!(image instanceof File)) continue
      const data = new FormData()
      data.set("image", image)
      store = StoreSchema.parse(
        await request(
          `/api/account/stores/${id}/images/${kind}`,
          {
            method: "POST",
            body: data,
          },
          true,
          false,
        ),
      )
    }
    return store
  })
}

const MemberSchema = z.object({
  userId: UserIdSchema,
  name: z.string(),
  email: z.email(),
  profileImageKey: z.string().nullish(),
  role: z.enum(["OWNER", "MANAGER"]),
})

export async function getStoreMembersAction(storeId: string) {
  return runAction(async () =>
    z.array(MemberSchema).parse(
      await request(
        `/api/account/stores/${parseInput(z.uuid(), storeId)}/members`,
        {},
        true,
        false,
      ),
    ),
  )
}

export async function inviteStoreMemberAction(
  storeId: string,
  email: string,
  type: "MANAGER" = "MANAGER",
) {
  return runAction(async () =>
    StoreInvitationSchema.parse(
      await request(
        `/api/account/stores/${parseInput(z.uuid(), storeId)}/invitations`,
        {
          method: "POST",
          body: JSON.stringify({
            email: parseInput(z.email(), email.trim()),
            type: parseInput(z.enum(["MANAGER"]), type),
          }),
        },
        true,
        false,
      ),
    ),
  )
}

export async function removeStoreManagerAction(
  storeId: string,
  userId: string,
) {
  return runAction(async () => {
    await request(
      `/api/account/stores/${parseInput(z.uuid(), storeId)}/members/${parseInput(UserIdSchema, userId)}`,
      { method: "DELETE" },
      true,
      false,
    )
    return null
  })
}

export async function deleteStoreAction(storeId: string) {
  return runAction(async () => {
    const id = parseInput(z.uuid(), storeId)
    await request(
      `/api/account/stores/${id}`,
      { method: "DELETE" },
      true,
      false,
    )
    const cookieStore = await cookies()
    if (cookieStore.get(AUTH_STORE_ID_COOKIE)?.value === id) {
      cookieStore.delete(AUTH_STORE_ID_COOKIE)
    }
    return null
  })
}

export async function getStoreInvitationsAction(storeId: string) {
  return runAction(async () =>
    z.array(StoreInvitationSchema).parse(
      await request(
        `/api/account/stores/${parseInput(z.uuid(), storeId)}/invitations`,
        {},
        true,
        false,
      ),
    ),
  )
}

export async function getPendingStoreInvitationsAction() {
  return runAction(async () =>
    z.array(StoreInvitationSchema).parse(
      await request("/api/account/store-invitations", {}, true, false),
    ),
  )
}

export async function respondToStoreInvitationAction(
  id: string,
  status: "ACCEPTED" | "DECLINED",
) {
  return runAction(async () =>
    StoreInvitationSchema.parse(
      await request(
        `/api/account/store-invitations/${parseInput(z.uuid(), id)}/response`,
        {
          method: "POST",
          body: JSON.stringify({
            status: parseInput(z.enum(["ACCEPTED", "DECLINED"]), status),
          }),
        },
        true,
        false,
      ),
    ),
  )
}
