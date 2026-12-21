"use server"

/** Raw backend preferences payload: category refs may be ids or nested objects. */

// Normalize category IDs from backend (which might be objects or strings)
// The backend expects objects { id: UUID } for categories

// Public metadata is shared across users and refreshed hourly.

// A sidebar read must not rewrite session cookies or refresh the current route.

import { z } from "zod"
import { cookies } from "next/headers"
import {
  clearAuthCookies,
  writeAccountDisplayName,
  writeAccountType,
} from "@/lib/api/auth-cookies"

import { runAction, type ApiResult } from "@/lib/api/action-result.ts"
import { request } from "@/lib/api/request.ts"
import { conditions, contactTypes } from "@/constants/data.ts"
import type {
  Category,
  CategoryGroup,
  City,
  StaticData,
  UserPreferencesInput,
  UserProfile,
  Condition,
  ContactType,
  SizeGroup,
} from "@/lib/api/schemas"
import {
  UserProfileSchema,
  ProfileUpdateInputSchema,
  UserPreferencesInputSchema,
} from "@/lib/api/schemas"
import { parseInput } from "@/lib/api/validation"
const CategoryRefSchema = z.union([z.string(), z.object({ id: z.string() })])
const metadataOptions = {
  cache: "force-cache",
  next: { revalidate: 3600, tags: ["metadata"] },
} satisfies RequestInit

const PreferencesResponseSchema = z.object({
  gender: z.string().nullish(),
  categoryIds: z.array(CategoryRefSchema).nullish(),
  categories: z.array(CategoryRefSchema).nullish(),
})

type PreferencesResponse = z.infer<typeof PreferencesResponseSchema>

export async function getStaticDataAction(): Promise<ApiResult<StaticData>> {
  return runAction(async () => {
    const [categories, cities, sizes] = await Promise.all([
      request<Category[]>(
        "/api/categories",
        {
          ...metadataOptions,
          headers: { "X-Category-Contract": "code-slug-v1" },
        },
        false,
      ),
      request<City[]>("/api/cities", metadataOptions, false),
      request<SizeGroup[]>("/api/sizes", metadataOptions, false),
    ])

    const data: StaticData = {
      categories,
      cities,
      sizes,
      conditions: [...conditions],
      contactTypes: [...contactTypes],
      listingStatuses: [],
    }

    return data
  })
}
export async function getMonthlyGiveawayEntriesAction() {
  return runAction(async () => {
    const profile = await request<unknown>("/api/profile", {}, true, false)
    return UserProfileSchema.pick({ monthlyGiveawayEntries: true }).parse(
      profile,
    )
  })
}

export async function getProfileAction(): Promise<ApiResult<UserProfile>> {
  return runAction(async () => {
    const profile = await request<UserProfile>("/api/profile", {}, true, false)
    const cookieStore = await cookies()
    writeAccountDisplayName(cookieStore, profile)
    writeAccountType(cookieStore, profile.accountType)
    return profile
  })
}

export async function upgradeToProAction(): Promise<ApiResult<UserProfile>> {
  return runAction(async () => {
    const profile = UserProfileSchema.parse(
      await request(
        "/api/profile/upgrade-to-pro",
        { method: "POST" },
        true,
        false,
      ),
    )
    const cookieStore = await cookies()
    writeAccountType(cookieStore, profile.accountType)
    writeAccountDisplayName(cookieStore, profile)
    return profile
  })
}

export async function deleteProfileAction(): Promise<ApiResult<null>> {
  return runAction(async () => {
    await request<void>("/api/profile", { method: "DELETE" })
    clearAuthCookies(await cookies())
    return null
  })
}

export async function updateProfileAction(
  profile: Partial<UserProfile>,
): Promise<ApiResult<UserProfile>> {
  return runAction(async () => {
    const input = parseInput(ProfileUpdateInputSchema, profile)
    const updated = await request<UserProfile>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(input),
    })
    writeAccountDisplayName(await cookies(), updated)
    return updated
  })
}

export async function uploadProfileImageAction(
  image: File,
): Promise<ApiResult<UserProfile>> {
  return runAction(async () => {
    if (
      !(image instanceof File) ||
      image.size === 0 ||
      image.size > 10 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(image.type)
    ) {
      throw new Error("Use a JPEG, PNG or WebP image up to 10 MB")
    }
    const data = new FormData()
    data.set("image", image)
    const profile = await request<UserProfile>("/api/profile/image", {
      method: "POST",
      body: data,
    })
    writeAccountDisplayName(await cookies(), profile)
    return profile
  })
}

export async function getPreferencesAction(): Promise<ApiResult<UserPreferencesInput>> {
  return runAction(async () => {
    const prefs = await request<PreferencesResponse>("/api/profile/preferences")
    const rawCategoryIds = prefs.categoryIds || prefs.categories || []
    const normalizedCategoryIds = Array.isArray(rawCategoryIds)
      ? rawCategoryIds.map((c) =>
          typeof c === "object" ? String(c.id) : String(c),
        )
      : []

    return {
      categoryIds: normalizedCategoryIds,
      gender: prefs.gender || null,
    }
  })
}

export async function updatePreferencesAction(
  preferences: UserPreferencesInput,
): Promise<ApiResult<null>> {
  return runAction(async () => {
    const input = parseInput(UserPreferencesInputSchema, preferences)
    const payload = {
      gender: input.gender,
      categoryIds: input.categoryIds,
      categories: input.categoryIds.map((id) => ({ id })),
    }
    await request<void>("/api/profile/preferences", {
      method: "POST",
      body: JSON.stringify(payload),
    })
    return null
  })
}

export async function getCategoriesAction(): Promise<ApiResult<Category[]>> {
  return runAction(async () => {
    const categories = await request<Category[]>(
      "/api/categories",
      {
        ...metadataOptions,
        headers: { "X-Category-Contract": "code-slug-v1" },
      },
      false,
    )
    return categories
  })
}

export async function getSizesAction(): Promise<ApiResult<SizeGroup[]>> {
  return runAction(async () => {
    const sizes = await request<SizeGroup[]>(
      "/api/sizes",
      metadataOptions,
      false,
    )
    return sizes
  })
}

export async function getCategoryGroupsAction(): Promise<ApiResult<CategoryGroup[]>> {
  return runAction(() =>
    request<CategoryGroup[]>("/api/categories/groups", metadataOptions, false),
  )
}

export async function getCitiesAction(): Promise<ApiResult<City[]>> {
  return runAction(() => request<City[]>("/api/cities", metadataOptions, false))
}
export async function getConditionsAction(): Promise<ApiResult<Condition[]>> {
  return runAction(async () => [...conditions])
}

export async function getContactTypesAction(): Promise<ApiResult<ContactType[]>> {
  return runAction(async () => [...contactTypes])
}
