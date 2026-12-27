import type { ListingStatus } from "@/lib/api/schemas"

/** Sold listings remain viewable but cannot be favored, offered on, or edited. */
export function isSoldListing(status?: ListingStatus | null) {
  return status === "SOLD"
}

export function canViewListing(status?: ListingStatus | null) {
  return !status || status === "AVAILABLE" || status === "SOLD"
}

export function canAddFavorite(status?: ListingStatus | null) {
  return !isSoldListing(status)
}
