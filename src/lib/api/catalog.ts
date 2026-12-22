import "server-only"

import { unstable_cache } from "next/cache"
import { API_BASE_URL, request } from "./request"
import type { Category, CategoryGroup, City, SizeGroup } from "./schemas"

function catalogReader<T>(
  endpoint: string,
  headers: Record<string, string> = {},
) {
  // Cache the public result before request() generates its per-request headers.
  // Keep failures outside the cache and never read authentication/store cookies.
  return unstable_cache(
    () => request<T>(endpoint, { cache: "no-store", headers }, false),
    ["public-catalog-v1", API_BASE_URL, endpoint, JSON.stringify(headers)],
    { revalidate: 3600, tags: ["metadata"] },
  )
}

export const readCategories = catalogReader<Category[]>("/api/categories", {
  "X-Category-Contract": "code-slug-v1",
})
export const readCities = catalogReader<City[]>("/api/cities")
export const readSizes = catalogReader<SizeGroup[]>("/api/sizes")
export const readCategoryGroups = catalogReader<CategoryGroup[]>(
  "/api/categories/groups",
)
