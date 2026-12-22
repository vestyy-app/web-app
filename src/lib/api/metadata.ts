import {
  getCategoriesAction,
  getCitiesAction,
  getSizesAction,
  getCategoryGroupsAction,
} from "@/lib/actions/profile"
import { conditions, contactTypes } from "@/constants/data"
import { cacheMetadata, METADATA_TTL_MS } from "./metadata-cache"
import {
  CategorySchema,
  CitySchema,
  SizeGroupSchema,
  CategoryGroupSchema,
} from "./schemas"
import type { ApiResult } from "./result"
import type { StaticData } from "./schemas"

function metadataReader<T>(
  resource: string,
  action: () => Promise<ApiResult<T>>,
  schema: { parse: (data: unknown) => T },
) {
  const read = cacheMetadata(
    async () => {
      // GETs run independently; browser Server Actions share a sequential queue.
      const response = await fetch(`/api/catalog/${resource}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok)
        throw new Error(`Catalog request failed: ${response.status}`)
      const result: ApiResult<unknown> = await response.json()
      return result.success
        ? { success: true as const, data: schema.parse(result.data) }
        : result
    },
    METADATA_TTL_MS,
    {
      key: `vestyy:catalog:${resource}:v1`,
      cookie: `vestyy_catalog_${resource.replace(/-/g, "_")}_fetched_at`,
      parse: (data) => schema.parse(data),
    },
  )
  return Object.assign(
    () => (typeof window === "undefined" ? action() : read()),
    {
      getSnapshot: read.getSnapshot,
      subscribe: read.subscribe,
      sessionIndependent: true,
    },
  )
}

const getCategories = metadataReader(
  "categories",
  getCategoriesAction,
  CategorySchema.array(),
)
const getCities = metadataReader("cities", getCitiesAction, CitySchema.array())
const getSizes = metadataReader(
  "sizes",
  getSizesAction,
  SizeGroupSchema.array(),
)
const getCategoryGroups = metadataReader(
  "category-groups",
  getCategoryGroupsAction,
  CategoryGroupSchema.array(),
)

export const metadataApi = {
  // Aggregate only for callers that explicitly need the complete catalog.
  getStaticData: async (): Promise<ApiResult<StaticData>> => {
    const [categories, cities, sizes] = await Promise.all([
      getCategories(),
      getCities(),
      getSizes(),
    ])
    if (!categories.success) return categories
    if (!cities.success) return cities
    if (!sizes.success) return sizes
    return {
      success: true,
      data: {
        categories: categories.data,
        cities: cities.data,
        sizes: sizes.data,
        conditions: [...conditions],
        contactTypes: [...contactTypes],
        listingStatuses: [],
      },
    }
  },
  getCategories,
  getCities,
  getSizes,
  getCategoryGroups,
  getConditions: async () => ({
    success: true as const,
    data: [...conditions],
  }),
  getContactTypes: async () => ({
    success: true as const,
    data: [...contactTypes],
  }),
}
