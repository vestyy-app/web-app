"use client"

import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import ListingGrid from "@/components/shared/ListingGrid"
import { searchGridColumns } from "@/components/shared/ListingSkeletons"
import { useFavorites } from "@/hooks/use-favorites"
import type { ListingSummary } from "@/lib/api/schemas"

export default function SearchResults({
  listings,
  authenticated,
  emptyMessage,
  columns = searchGridColumns,
  compactImages = false,
  compactText = false,
  layout = "card",
}: {
  listings: ListingSummary[]
  authenticated: boolean
  emptyMessage?: string
  columns?: string
  compactImages?: boolean
  compactText?: boolean
  layout?: "card" | "row"
}) {
  const t = useTranslations("favorites")
  const router = useRouter()
  const favorites = useFavorites(
    authenticated,
    listings.map(({ id }) => id),
  )

  return (
    <>
      {favorites.error && (
        <div role="status" className="mb-4 flex flex-wrap gap-3 text-sm">
          <span>{t("loadError")}</span>
          <button
            type="button"
            className="font-bold text-deep-accent hover:underline"
            onClick={() => void favorites.refetch()}
          >
            {t("retry")}
          </button>
        </div>
      )}
      <ListingGrid
        listings={listings}
        emptyMessage={emptyMessage}
        columns={columns}
        compactImages={compactImages}
        compactText={compactText}
        layout={layout}
        savedIds={favorites.savedIds}
        saveDisabled={authenticated && (favorites.loading || favorites.saving)}
        onToggleSave={
          authenticated
            ? favorites.error
              ? undefined
              : favorites.toggle
            : () => router.push("/login")
        }
      />
    </>
  )
}
