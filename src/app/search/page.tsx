import SearchBrowseRoute from "@/components/listings/SearchBrowseRoute"
import type { ListingSearchParams } from "@/components/listings/ListingBrowsePage"

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<ListingSearchParams>
}) {
  return <SearchBrowseRoute searchParams={searchParams} />
}
