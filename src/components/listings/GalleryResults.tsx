"use client"

import { useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import Button from "@/components/shared/Button"
import { useApiAction } from "@/hooks/use-api-action"
import {
  getListingsAction,
  getLatestListingsAction,
  searchListingsAction,
} from "@/lib/actions/listings"
import type { ListingSummary, PaginatedResponse } from "@/lib/api/schemas"
import SearchResults from "./SearchResults"
import { searchGridColumns } from "@/components/shared/ListingSkeletons"

export default function GalleryResults({
  initial,
  page = 0,
  size,
  source,
  authenticated = false,
  layout = "card",
  showLoadMore = true,
  children,
}: {
  initial: PaginatedResponse<ListingSummary>
  page?: number
  size: number
  source: "home" | "latest" | Record<string, string>
  authenticated?: boolean
  layout?: "card" | "masonry"
  showLoadMore?: boolean
  children?: ReactNode
}) {
  const t = useTranslations()
  const [extra, setExtra] = useState<ListingSummary[]>([])
  const [next, setNext] = useState(page + 1)
  const { execute, loading, error, data } = useApiAction(
    () =>
      source === "home"
        ? getListingsAction(next, size)
        : source === "latest"
          ? getLatestListingsAction(next, size)
          : searchListingsAction(source, next, size),
    {
      loading: false,
      onSuccess(result) {
        setExtra((previous) => [...previous, ...result.items])
        setNext(next + 1)
      },
    },
  )
  const listings = Array.from(
    new Map(
      [...initial.items, ...extra].map((item) => [item.id, item]),
    ).values(),
  )
  return (
    <>
      <SearchResults
        layout={layout}
        columns={searchGridColumns}
        listings={listings}
        authenticated={authenticated}
      />
      {showLoadMore && next < (data ?? initial).totalPages && (
        <div className="mt-6 text-center">
          {error && (
            <p role="alert" className="mb-3 text-sm">
              {t("search.loadError")}
            </p>
          )}
          <Button
            loading={loading}
            onClick={() => void execute()}
            className="rounded-full border border-primary/25 px-7 py-3 text-sm font-bold transition hover:bg-paper-2"
          >
            {t("listings.loadMore")}
          </Button>
        </div>
      )}
      {children}
    </>
  )
}
