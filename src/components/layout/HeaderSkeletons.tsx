import Skeleton, { SkeletonGroup } from "@/components/shared/Skeleton"

export function HeaderNavSkeleton() {
  return (
    <SkeletonGroup className="flex h-12 min-w-0 flex-1 items-center gap-8 overflow-x-hidden">
      <span data-header-categories-loading className="flex gap-8">
        <Skeleton className="h-4 w-32" />
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-4 w-20" />
        ))}
      </span>
    </SkeletonGroup>
  )
}

export function HeaderUserSkeleton() {
  return (
    <SkeletonGroup className="flex h-11 items-center gap-2">
      <span data-header-user-loading className="flex items-center gap-2">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="hidden h-9 w-24 rounded-full lg:block" />
      </span>
    </SkeletonGroup>
  )
}

export function SearchPreviewSkeleton() {
  return (
    <SkeletonGroup className="divide-y divide-black/10">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="space-y-2 px-4 py-3">
          <div className="flex justify-between gap-3">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-14" />
          </div>
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </SkeletonGroup>
  )
}
