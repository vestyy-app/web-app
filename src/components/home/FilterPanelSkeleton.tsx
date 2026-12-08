import Skeleton, { SkeletonGroup } from "@/components/shared/Skeleton"

export default function FilterPanelSkeleton() {
  return (
    <aside className="w-full border-b border-primary/10 pb-4">
      <SkeletonGroup className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="h-11 rounded-full sm:w-28" />
        ))}
      </SkeletonGroup>
    </aside>
  )
}
