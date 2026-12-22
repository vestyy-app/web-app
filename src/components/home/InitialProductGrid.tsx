import ProductGrid from "./ProductGrid"
import {
  getLatestListingsAction,
  getListingsAction,
} from "@/lib/actions/listings"
import { BROWSE_PAGE_SIZE } from "@/lib/pagination"

export default async function InitialProductGrid({
  source = "home",
  authenticated = false,
  title,
  subtitle,
  compact = false,
  layout = "card",
}: {
  source?: "home" | "latest"
  authenticated?: boolean
  title?: string
  subtitle?: string
  compact?: boolean
  layout?: "card" | "masonry"
}) {
  const result =
    source === "latest"
      ? await getLatestListingsAction(0, BROWSE_PAGE_SIZE, true)
      : await getListingsAction(0, BROWSE_PAGE_SIZE, true)
  return (
    <ProductGrid
      source={source}
      authenticated={authenticated}
      title={title}
      subtitle={subtitle}
      compact={compact}
      layout={layout}
      initialResult={result}
    />
  )
}
