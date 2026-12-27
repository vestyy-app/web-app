"use server"

/** Partial listing payload returned by the backend before normalization. */

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"
import { z } from "zod"

import { runAction, type ApiResult } from "@/lib/api/action-result.ts"
import { request } from "@/lib/api/request.ts"
import { mergeListingPages } from "@/lib/listing-pages"
import type {
  Listing,
  ListingInput,
  ListingSummary,
  PaginatedResponse,
} from "@/lib/api/schemas"
import {
  ContactTypeSchema,
  ListingInputSchema,
  ListingSummarySchema,
  paginatedResponseSchema,
} from "@/lib/api/schemas"
import { parseInput } from "@/lib/api/validation"

export async function getListingSuggestionsAction(
  id: string,
  page = 0,
): Promise<ApiResult<PaginatedResponse<ListingSummary>>> {
  return runAction(async () =>
    paginatedResponseSchema(ListingSummarySchema).parse(
      await request<unknown>(
        `/api/listings/${encodeURIComponent(id)}/suggestions?page=${page}&size=6`,
        {},
        "optional",
        false,
      ),
    ),
  )
}

export async function getPublisherListingsAction(
  id: string,
  page = 0,
): Promise<ApiResult<PaginatedResponse<ListingSummary>>> {
  return runAction(async () =>
    paginatedResponseSchema(ListingSummarySchema).parse(
      await request<unknown>(
        `/api/listings/${encodeURIComponent(id)}/publisher-listings?page=${page}&size=4`,
        {},
        "optional",
        false,
      ),
    ),
  )
}

const ListingResponseSchema = z.object({
  liked: z.boolean().optional(),
  category: z.object({ id: z.string() }).nullish(),
  cities: z
    .array(z.object({ id: z.string(), name: z.string().nullish() }))
    .nullish(),
  sizes: z.array(z.object({ id: z.string() })).nullish(),
  categoryId: z.string().nullish(),
  cityIds: z.array(z.string()).optional(),
  cityNames: z.array(z.string()).nullish(),
  sizeIds: z.array(z.string()).optional(),
  sizeNames: z.array(z.string()).nullish(),
})

type ListingResponse = z.infer<typeof ListingResponseSchema>

function normalizeListing(data: ListingResponse): Listing {
  return {
    ...data,
    liked: data.liked ?? false,
    categoryId: data.category?.id ?? data.categoryId,
    cityIds: data.cities?.map((city) => city.id) ?? data.cityIds ?? [],
    cityNames: data.cityNames?.filter(Boolean) as string[] | undefined,
    sizeIds: Array.isArray(data.sizes)
      ? data.sizes.map((size) => size.id)
      : (data.sizeIds ?? []),
  } as Listing
}

export async function getListingsAction(
  page = 0,
  size = DEFAULT_PAGE_SIZE,
  deferSessionRefresh = false,
): Promise<ApiResult<PaginatedResponse<ListingSummary>>> {
  return runAction(async () => {
    const response = await request<unknown>(
      `/api/listings?page=${page}&size=${size}`,
      {},
      "optional",
      false,
      deferSessionRefresh,
    )
    return paginatedResponseSchema(ListingSummarySchema).parse(response)
  })
}

export async function getLatestListingsAction(
  page = 0,
  size = DEFAULT_PAGE_SIZE,
  deferSessionRefresh = false,
): Promise<ApiResult<PaginatedResponse<ListingSummary>>> {
  return runAction(async () =>
    paginatedResponseSchema(ListingSummarySchema).parse(
      await request<unknown>(
        `/api/listings/latest?page=${page}&size=${size}`,
        {},
        "optional",
        false,
        deferSessionRefresh,
      ),
    ),
  )
}

export async function searchListingsAction(
  filters: Record<string, string>,
  page: number,
  size: number,
  deferSessionRefresh = false,
): Promise<ApiResult<PaginatedResponse<ListingSummary>>> {
  return runAction(async () => {
    const params = new URLSearchParams({
      ...filters,
      page: String(page),
      size: String(size),
    })
    return paginatedResponseSchema(ListingSummarySchema).parse(
      await request<unknown>(
        `/api/listings/search?${params}`,
        {},
        "optional",
        false,
        deferSessionRefresh,
      ),
    )
  })
}

export async function getListingAction(
  id: string,
  deferSessionRefresh = false,
): Promise<ApiResult<Listing>> {
  return runAction(async () => {
    const response = await request<ListingResponse>(
      `/api/listings/${encodeURIComponent(id)}`,
      {},
      "optional",
      false,
      deferSessionRefresh,
    )
    return normalizeListing(response)
  })
}
export async function getFavoritesAction(
  page = 0,
  size = DEFAULT_PAGE_SIZE,
  listingIds?: string[],
): Promise<ApiResult<PaginatedResponse<ListingSummary>>> {
  return runAction(async () => {
    if (listingIds?.length === 0)
      return {
        items: [],
        totalPages: 0,
        totalElements: 0,
        page,
        size,
      }
    const params = new URLSearchParams({
      page: String(page),
      size: String(size),
    })
    if (listingIds) params.set("listingIds", listingIds.join(","))
    return paginatedResponseSchema(ListingSummarySchema).parse(
      await request<unknown>(`/api/listings/favorites?${params}`),
    )
  })
}

export async function getPendingListingsAction(
  page: number,
  size: number,
): Promise<ApiResult<PaginatedResponse<ListingSummary>>> {
  return runAction(async () =>
    paginatedResponseSchema(ListingSummarySchema).parse(
      await request<unknown>(`/api/listings/pending?page=${page}&size=${size}`),
    ),
  )
}

export async function getMyListingsAction(
  page = 0,
  size = DEFAULT_PAGE_SIZE,
): Promise<ApiResult<PaginatedResponse<ListingSummary>>> {
  return runAction(async () => {
    const limit = Math.max(1, (page + 1) * size)
    const fetchStatus = async (status: "AVAILABLE" | "SOLD") => {
      const items: ListingSummary[] = []
      let totalElements = 0
      let statusPage = 0
      const statusSize = Math.min(100, limit)
      while (items.length < limit) {
        const result = paginatedResponseSchema(ListingSummarySchema).parse(
          await request<unknown>(
            `/api/listings/mine?page=${statusPage}&size=${statusSize}&status=${status}`,
          ),
        )
        items.push(...result.items)
        totalElements = result.totalElements
        statusPage++
        if (statusPage >= result.totalPages || result.items.length === 0) break
      }
      return { items: items.slice(0, limit), totalElements }
    }
    const [available, sold] = await Promise.all([
      fetchStatus("AVAILABLE"),
      fetchStatus("SOLD"),
    ])
    return mergeListingPages(available, sold, page, size)
  })
}

const FavoriteInputSchema = z.object({ id: z.uuid(), saved: z.boolean() })

export async function setFavoriteAction(
  id: string,
  saved: boolean,
): Promise<ApiResult<null>> {
  return runAction(async () => {
    const input = parseInput(FavoriteInputSchema, { id, saved })
    await request<void>(`/api/listings/${input.id}/favorite`, {
      method: input.saved ? "POST" : "DELETE",
    })
    return null
  })
}

export async function createListingAction(
  listing: ListingInput,
): Promise<ApiResult<Listing>> {
  return runAction(() => {
    const input = parseInput(ListingInputSchema, listing)
    return request<Listing>("/api/listings", {
      method: "POST",
      body: JSON.stringify(input),
    })
  })
}

export async function updateListingAction(
  id: string,
  listing: ListingInput,
): Promise<ApiResult<Listing>> {
  return runAction(() => {
    const input = parseInput(ListingInputSchema, listing)
    return request<Listing>(`/api/listings/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  })
}

export async function deleteListingAction(
  id: string,
): Promise<ApiResult<null>> {
  return runAction(async () => {
    await request<void>(`/api/listings/${encodeURIComponent(id)}`, {
      method: "DELETE",
    })

    return null
  })
}

export async function markListingSoldAction(
  id: string,
): Promise<ApiResult<Listing>> {
  return runAction(async () =>
    normalizeListing(
      await request<ListingResponse>(
        `/api/listings/${encodeURIComponent(id)}/sold`,
        { method: "POST" },
      ),
    ),
  )
}

export async function relistListingAction(
  id: string,
): Promise<ApiResult<Listing>> {
  return runAction(async () =>
    normalizeListing(
      await request<ListingResponse>(
        `/api/listings/${encodeURIComponent(id)}/sold`,
        { method: "DELETE" },
      ),
    ),
  )
}

const OfferInputSchema = z.object({
  listingId: z.uuid(),
  price: z.string().regex(/^(?!0+(?:\.0{1,2})?$)[0-9]{1,17}(?:\.[0-9]{1,2})?$/),
  deliveryTypes: z.array(ContactTypeSchema).min(1),
  message: z.string(),
})

export type OfferDetailsInput = Omit<z.input<typeof OfferInputSchema>, "listingId">

export async function createOfferAction(
  input: z.input<typeof OfferInputSchema>,
): Promise<ApiResult<null>> {
  return runAction(async () => {
    const { listingId, ...offer } = parseInput(OfferInputSchema, input)
    await request(`/api/listings/${listingId}/offers`, {
      method: "POST",
      body: JSON.stringify(offer),
    })
    return null
  })
}

export async function updateOfferAction(
  listingId: string,
  offerId: string,
  details: OfferDetailsInput,
): Promise<ApiResult<null>> {
  return runAction(async () => {
    const { listingId: id, ...offer } = parseInput(OfferInputSchema, {
      listingId,
      ...details,
    })
    const offerKey = parseInput(z.uuid(), offerId)
    await request(`/api/listings/${id}/offers/${offerKey}`, {
      method: "PUT",
      body: JSON.stringify(offer),
    })
    return null
  })
}

export async function cancelOfferAction(
  listingId: string,
  offerId: string,
): Promise<ApiResult<null>> {
  return runAction(async () => {
    const id = parseInput(z.uuid(), listingId)
    const offerKey = parseInput(z.uuid(), offerId)
    await request(`/api/listings/${id}/offers/${offerKey}`, {
      method: "DELETE",
    })
    return null
  })
}
