import SearchBrowseRoute from "@/components/listings/SearchBrowseRoute"
import type { ListingSearchParams } from "@/components/listings/ListingBrowsePage"

export default function LatestPage({
  searchParams,
}: {
  searchParams: Promise<ListingSearchParams>
}) {
  return <SearchBrowseRoute searchParams={searchParams} browsePath="/latest" />
}
