import {
  ListingSummarySchema,
  type Listing,
  type ListingSummary,
} from "@/lib/api/schemas"

/** Keep optimistic favorites in the same shape as the summary API. */
export function toListingSummary(
  listing: Listing | ListingSummary,
): ListingSummary {
  return ListingSummarySchema.parse({
    ...listing,
    coverAssetKey:
      "coverAssetKey" in listing
        ? listing.coverAssetKey
        : (listing.assetKeys?.[0] ?? null),
    colors: listing.colors ?? [],
    cityNames: listing.cityNames ?? [],
    sizeNames: listing.sizeNames ?? [],
  })
}
