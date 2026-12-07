"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { useApiQuery } from "@/hooks/use-api-query"
import {
  getListingSuggestionsAction,
  getPublisherListingsAction,
} from "@/lib/actions/listings"
import type { ListingSummary } from "@/lib/api/schemas"
import { ListingSuggestionsSkeleton } from "@/components/shared/ListingSkeletons"
import SearchResults from "./SearchResults"

export default function ListingRelatedSection({
  listingId,
  kind,
  authenticated,
}: {
  listingId: string
  kind: "suggestions" | "publisher"
  authenticated: boolean
}) {
  const t = useTranslations("listingDetail")
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState<ListingSummary[][]>([])
  const query = useApiQuery(
    () =>
      kind === "suggestions"
        ? getListingSuggestionsAction(listingId, page)
        : getPublisherListingsAction(listingId, page),
    {
      deps: [listingId, kind, page],
      loading: false,
      onSuccess: (result) =>
        setPages((current) => {
          const updated = [...current]
          updated[result.page] = result.items
          return updated
        }),
    },
  )

  if (query.data === null && query.loading)
    return <ListingSuggestionsSkeleton publisher={kind === "publisher"} />
  if (
    query.data !== null &&
    !query.error &&
    !pages.some((items) => items.length)
  )
    return null
  const nextPage = query.data ? query.data.page + 1 : 0
  const loadingMore =
    query.loading || Boolean(query.data && page > query.data.page)
  const headingId = `listing-${kind}-title`

  return (
    <section
      aria-labelledby={headingId}
      className="mt-8 border-t border-black/10 pt-6 sm:mt-10 sm:pt-8"
    >
      <h2
        id={headingId}
        className="mb-5 text-2xl font-black tracking-tight sm:mb-6"
      >
        {t(kind === "publisher" ? "publisherListings" : "suggestions")}
      </h2>
      <div className={kind === "publisher" ? "space-y-0" : "space-y-9"}>
        {pages.map(
          (items, index) =>
            items.length > 0 && (
              <SearchResults
                key={index}
                listings={items}
                authenticated={authenticated}
                columns="grid-cols-3"
                layout={kind === "publisher" ? "row" : "card"}
                compactImages
                compactText
              />
            ),
        )}
      </div>
      {query.error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center gap-3 text-sm"
        >
          <span>{t("relatedError")}</span>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="font-bold text-deep-accent hover:underline"
          >
            {t("relatedRetry")}
          </button>
        </div>
      )}
      {query.data &&
        query.data.page + 1 < query.data.totalPages &&
        !query.error && (
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => setPage(nextPage)}
            className="mt-6 w-full rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-bold transition enabled:hover:bg-background disabled:opacity-60"
          >
            {t(loadingMore ? "relatedLoading" : "relatedViewMore")}
          </button>
        )}
    </section>
  )
}
