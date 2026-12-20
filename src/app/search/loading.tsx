import FilterPanelSkeleton from "@/components/home/FilterPanelSkeleton"
import {
  ListingGridSkeleton,
  searchGridColumns,
} from "@/components/shared/ListingSkeletons"
import PageSkeleton from "@/components/shared/PageSkeleton"
import Skeleton from "@/components/shared/Skeleton"

export default function Loading() {
  return (
    <PageSkeleton>
      <main className="main-container page-main pb-12">
        <Skeleton className="mb-8 h-10 w-64 max-w-full" />
        <div className="flex flex-col gap-8 lg:flex-row">
          <div aria-hidden="true" className="hidden w-72 shrink-0 lg:block" />
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            <FilterPanelSkeleton />
            <div className="min-w-0 flex-1">
              <ListingGridSkeleton columns={searchGridColumns} />
            </div>
          </div>
        </div>
      </main>
    </PageSkeleton>
  )
}
