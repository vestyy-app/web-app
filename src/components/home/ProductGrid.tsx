"use client"

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

import { ArrowIcon } from "@/components/shared/Icons"
import { listingsApi } from "@/lib/api"
import { useApiQuery } from "@/hooks/use-api-query"
import { useState } from "react"
import Pagination from "@/components/shared/Pagination"
import GalleryResults from "@/components/listings/GalleryResults"
import { ListingGridSkeleton } from "@/components/shared/ListingSkeletons"
import { useTranslations } from "next-intl"
import Link from "next/link"
interface ProductGridProps {
  title?: string
  subtitle?: string
  limit?: number
  compact?: boolean
  authenticated?: boolean
}

export default function ProductGrid({
  title,
  subtitle,
  limit = DEFAULT_PAGE_SIZE,
  compact = false,
  authenticated = false,
}: ProductGridProps) {
  const t = useTranslations()
  const [page, setPage] = useState(1)
  const { data, loading, error } = useApiQuery(
    () => listingsApi.list(page - 1, limit),
    {
      deps: [page, limit],
      loading: false,
      onSuccess(result) {
        if (page > result.totalPages) setPage(Math.max(1, result.totalPages))
      },
    },
  )
  return (
    <section
      id={authenticated ? "shop" : undefined}
      className={`${compact ? "py-0" : "py-20 w-full"}`}
    >
      <div className="mb-9 flex items-end justify-between">
        <div>
          {subtitle && (
            <p className="mb-2 text-xs font-black tracking-[0.16em] text-[#173fdb] uppercase">
              {subtitle}
            </p>
          )}
          <h2 className="text-4xl font-black tracking-[-0.045em] sm:text-5xl">
            {title ?? t("home.products.defaultTitle")}
          </h2>
        </div>
        {!compact && (
          <Link
            href="/search"
            className="hidden items-center gap-2 text-sm font-bold sm:flex"
          >
            {t("common.seeMore")} <ArrowIcon className="h-5 w-5" />
          </Link>
        )}
      </div>

      {loading ? (
        <ListingGridSkeleton masonry />
      ) : error || !data ? (
        <p role="alert">{t("search.loadError")}</p>
      ) : (
        <GalleryResults
          key={`${limit}-${page}`}
          page={page - 1}
          initial={data}
          size={limit}
          source="home"
          authenticated={authenticated}
        >
          <Pagination
            currentPage={page}
            totalPages={data.totalPages}
            onPageChange={setPage}
          />
        </GalleryResults>
      )}
    </section>
  )
}
