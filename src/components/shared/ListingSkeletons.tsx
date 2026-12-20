import Skeleton, { SkeletonGroup } from "@/components/shared/Skeleton"
import { useTranslations } from "next-intl"

export const galleryColumns =
  "columns-2 gap-3 md:columns-3 lg:columns-4 lg:gap-4 2xl:columns-5"
export const galleryTile =
  "min-h-44 mb-3 break-inside-avoid overflow-hidden rounded-xl lg:mb-4 aspect-[4/5] nth-[3n+2]:aspect-[2/3] nth-[3n]:aspect-square nth-[7n]:aspect-[3/4]"

export function ListingCardSkeleton({
  compactImage = false,
}: {
  compactImage?: boolean
}) {
  return (
    <div aria-hidden="true">
      <Skeleton className={compactImage ? "aspect-square" : "aspect-[4/5]"} />
      <div className="pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-4 w-12" />
        </div>
        <div className="mt-4 flex justify-between gap-3 border-t border-black/10 pt-3">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </div>
  )
}

export function ListingGridSkeleton({
  masonry = false,
  count = 8,
  compactImages = false,
  columns = "grid-cols-2 lg:grid-cols-4",
}: {
  masonry?: boolean
  count?: number
  compactImages?: boolean
  columns?: string
}) {
  if (masonry)
    return (
      <SkeletonGroup className={galleryColumns}>
        {Array.from({ length: count }, (_, index) => (
          <Skeleton key={index} className={galleryTile} />
        ))}
      </SkeletonGroup>
    )
  return (
    <SkeletonGroup className={`grid ${columns} gap-x-4 gap-y-9 lg:gap-6`}>
      {Array.from({ length: count }, (_, index) => (
        <ListingCardSkeleton key={index} compactImage={compactImages} />
      ))}
    </SkeletonGroup>
  )
}

export function ListingRowsSkeleton({ count = 4 }: { count?: number } = {}) {
  return (
    <SkeletonGroup className="divide-y divide-black/10">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex items-center gap-3 py-3"
        >
          <Skeleton className="size-16 shrink-0 rounded-xl sm:size-20" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </SkeletonGroup>
  )
}

export function ListingSuggestionsSkeleton({ publisher = false }: {
  publisher?: boolean
} = {}) {
  const t = useTranslations("listingDetail")

  return (
    <section
      aria-labelledby={
        publisher ? "listing-publisher-title" : "listing-suggestions-title"
      }
      className="mt-8 border-t border-black/10 pt-6 sm:mt-10 sm:pt-8"
    >
      <h2
        id={publisher ? "listing-publisher-title" : "listing-suggestions-title"}
        className="mb-5 text-2xl font-black tracking-tight sm:mb-6"
      >
        {t(publisher ? "publisherListings" : "suggestions")}
      </h2>
      {publisher ? (
        <ListingRowsSkeleton />
      ) : (
        <ListingGridSkeleton count={6} columns="grid-cols-3" compactImages />
      )}
    </section>
  )
}

export function ListingDetailSkeleton() {
  return (
    <SkeletonGroup className="grid items-stretch md:grid-cols-[1.2fr_1fr] md:gap-6 lg:gap-8">
      <div className="min-w-0 self-start">
        <Skeleton className="aspect-square rounded-none" />
        <ListingSuggestionsSkeleton />
      </div>
      <div className="min-w-0 self-start">
        <div
          aria-hidden="true"
          className="min-w-0 self-start space-y-5 rounded-3xl border border-black/10 bg-white p-5 max-md:mt-8 sm:p-6 lg:p-8"
        >
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-12 w-full rounded-full" />
          <Skeleton className="h-12 w-full rounded-full" />
          <div className="space-y-3 border-t border-black/10 pt-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <div className="space-y-4 border-t border-black/10 pt-4">
            <Skeleton className="h-5 w-24" />
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="grid grid-cols-2 gap-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        </div>
        <ListingSuggestionsSkeleton publisher />
      </div>
    </SkeletonGroup>
  )
}
