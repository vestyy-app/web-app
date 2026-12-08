import { ListingGridSkeleton } from "@/components/shared/ListingSkeletons"
import Skeleton, { SkeletonGroup } from "@/components/shared/Skeleton"

export const profileListingColumns =
  "grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4"

export function ProfileContentSkeleton() {
  return (
    <div className="flex flex-col gap-8 lg:flex-row items-start">
      <div className="order-2 flex-1 min-w-0 w-full lg:order-1">
        <SkeletonGroup>
          <div className="mb-8 flex flex-wrap gap-x-4 border-b border-black/10 pb-4 sm:gap-x-8">
            {Array.from({ length: 2 }, (_, index) => (
              <Skeleton key={index} className="h-5 w-20" />
            ))}
          </div>
        </SkeletonGroup>
        <ListingGridSkeleton count={6} columns={profileListingColumns} />
      </div>

      <aside className="order-1 w-full lg:w-80 xl:w-96 shrink-0 lg:order-2 lg:sticky lg:top-24">
        <SkeletonGroup>
          <div className="rounded-[2rem] border border-black/5 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row lg:flex-col items-center sm:items-start lg:items-center text-center sm:text-left lg:text-center gap-5 sm:gap-6">
              <Skeleton className="size-28 sm:size-32 shrink-0 rounded-full" />
              <div className="w-full flex-1 space-y-4">
                <Skeleton className="h-8 w-44 mx-auto sm:mx-0 lg:mx-auto" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4 mx-auto sm:mx-0 lg:mx-auto" />
                </div>
                <div className="flex flex-wrap justify-center sm:justify-start lg:justify-center gap-3">
                  <Skeleton className="h-9 w-32 rounded-full" />
                  <Skeleton className="h-9 w-28 rounded-full" />
                </div>
                <div className="pt-3 border-t border-black/10">
                  <Skeleton className="h-4 w-20 mx-auto sm:mx-0 lg:mx-auto" />
                </div>
              </div>
            </div>
          </div>
        </SkeletonGroup>
      </aside>
    </div>
  )
}
