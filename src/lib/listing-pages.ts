import type { ListingSummary, PaginatedResponse } from "@/lib/api/schemas"

export interface ListingStatusPage {
  items: ListingSummary[]
  totalElements: number
}

/** Merge available and sold own-listing slices in the backend's newest-first order. */
export function mergeListingPages(
  available: ListingStatusPage,
  sold: ListingStatusPage,
  page: number,
  size: number,
): PaginatedResponse<ListingSummary> {
  const combined = [...available.items, ...sold.items]
  const items = combined.every((item) => item.createdAt)
    ? combined.sort(
        (a, b) =>
          (b.createdAt ?? "").localeCompare(a.createdAt ?? "") ||
          b.id.localeCompare(a.id),
      )
    : combined
  const totalElements = available.totalElements + sold.totalElements
  return {
    items: items.slice(page * size, page * size + size),
    totalElements,
    totalPages: totalElements === 0 ? 0 : Math.ceil(totalElements / size),
    page,
    size,
  }
}
