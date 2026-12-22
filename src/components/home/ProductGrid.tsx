"use client"

import { BROWSE_PAGE_SIZE, paginationPages } from "@/lib/pagination"

import { ArrowIcon } from "@/components/shared/Icons"
import { listingsApi } from "@/lib/api"
import { getLatestListingsAction } from "@/lib/actions/listings"
import { useApiQuery } from "@/hooks/use-api-query"
import { useState } from "react"
import type { ApiResult } from "@/lib/api/result"
import type { ListingSummary, PaginatedResponse } from "@/lib/api/schemas"
import Pagination from "@/components/shared/Pagination"
import GalleryResults from "@/components/listings/GalleryResults"
import {
  ListingGridSkeleton,
  searchGridColumns,
} from "@/components/shared/ListingSkeletons"
import { useTranslations } from "next-intl"
import Link from "next/link"
interface ProductGridProps {
  initialResult?: ApiResult<PaginatedResponse<ListingSummary>>
  title?: string
  subtitle?: string
  limit?: number
  compact?: boolean
  authenticated?: boolean
  source?: "home" | "latest"
  layout?: "card" | "masonry"
}

export default function ProductGrid({
  title,
  subtitle,
  limit = BROWSE_PAGE_SIZE,
  compact = false,
  authenticated = false,
  source = "home",
  layout = "card",
  initialResult,
}: ProductGridProps) {
  const t = useTranslations()
  const [page, setPage] = useState(1)
  const query = useApiQuery(
    () =>
      source === "latest"
        ? getLatestListingsAction(page - 1, limit)
        : listingsApi.list(page - 1, limit),
    {
      deps: [page, limit, source],
      enabled: initialResult === undefined || page > 1,
      initialData: initialResult?.success ? initialResult.data : null,
      initialLoading: initialResult === undefined,
      loading: false,
      onSuccess(result) {
        if (page > result.totalPages) setPage(Math.max(1, result.totalPages))
      },
    },
  )
  const data =
    page === 1 && initialResult?.success ? initialResult.data : query.data
  const loading = (page !== 1 || initialResult === undefined) && query.loading
  const error = query.error
  return (
    <section
      id={authenticated || source === "latest" ? "shop" : undefined}
      className={`${compact ? "py-0" : "w-full"}`}
    >
      <div className="mb-9 flex items-end justify-between">
        <div>
          {subtitle && (
            <p className="mb-2 text-xs font-black tracking-[0.16em] text-[#173fdb] uppercase">
              {subtitle}
            </p>
          )}
          <h2
            className={
              source === "latest"
                ? "text-2xl font-black tracking-tight sm:text-3xl"
                : "text-4xl font-black tracking-[-0.045em]"
            }
          >
            {title ??
              t(
                source === "latest"
                  ? "search.latestTitle"
                  : "home.products.defaultTitle",
              )}
          </h2>
        </div>
        {!compact && (
          <Link
            href={source === "latest" ? "/latest" : "/search"}
            className="hidden items-center gap-2 text-sm font-bold sm:flex"
          >
            {t("common.seeMore")} <ArrowIcon className="h-5 w-5" />
          </Link>
        )}
      </div>

      {loading ? (
        <ListingGridSkeleton
          columns={searchGridColumns}
          masonry={layout === "masonry"}
        />
      ) : error || !data ? (
        <p role="alert">{t("search.loadError")}</p>
      ) : (
        <GalleryResults
          key={`${source}-${limit}-${page}`}
          page={page - 1}
          initial={data}
          size={limit}
          source={source}
          showLoadMore={source !== "latest"}
          layout={layout}
          authenticated={authenticated}
        >
          <Pagination
            currentPage={page}
            totalPages={data.totalPages}
            onPageChange={source === "home" ? setPage : undefined}
            pageLinks={
              source === "latest"
                ? Object.fromEntries(
                    [
                      ...paginationPages(page, data.totalPages),
                      page - 1,
                      page + 1,
                    ]
                      .filter(
                        (target) => target >= 1 && target <= data.totalPages,
                      )
                      .map((target) => [
                        target,
                        target === 1 ? "/latest" : `/latest?page=${target - 1}`,
                      ]),
                  )
                : undefined
            }
          />
        </GalleryResults>
      )}
    </section>
  )
}
