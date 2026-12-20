"use client"
// Keep at least two photos per column so a short final column never becomes
// one oversized card. Contiguous slices preserve the latest-listing order.
import {
  Children,
  isValidElement,
  useSyncExternalStore,
  type ReactNode,
} from "react"

function subscribe(onChange: () => void) {
  window.addEventListener("resize", onChange)
  return () => window.removeEventListener("resize", onChange)
}

function viewportColumns() {
  if (window.matchMedia("(min-width: 96rem)").matches) return 5
  if (window.matchMedia("(min-width: 64rem)").matches) return 4
  if (window.matchMedia("(min-width: 48rem)").matches) return 3
  return 2
}

export default function MasonryGrid({ children }: { children: ReactNode }) {
  const items = Children.toArray(children)
  const availableColumns = useSyncExternalStore(
    subscribe,
    viewportColumns,
    () => 2,
  )
  const columns = Math.min(
    availableColumns,
    Math.max(2, Math.floor(items.length / 2)),
  )
  let offset = 0

  return (
    <div
      data-masonry-gallery
      className="grid items-stretch gap-3 lg:gap-4"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: columns }, (_, column) => {
        const start = offset
        const count = Math.ceil((items.length - start) / (columns - column))
        offset += count
        return (
          <div key={column} className="flex min-w-0 flex-col gap-3 lg:gap-4">
            {items.slice(start, offset).map((item, localIndex) => {
              const index = start + localIndex
              const ratio =
                index % 7 === 6
                  ? 3 / 4
                  : index % 3 === 1
                    ? 2 / 3
                    : index % 3 === 2
                      ? 1
                      : 4 / 5
              return (
                <div
                  key={isValidElement(item) ? item.key : index}
                  className="relative min-h-44 grow"
                  style={{ aspectRatio: ratio }}
                >
                  {item}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
