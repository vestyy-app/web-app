"use client"

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"
import { useState } from "react"
import { ArrowIcon } from "@/components/shared/Icons"
import { listingsApi, ListingSummary } from "@/lib/api"
import { useApiQuery } from "@/hooks/use-api-query"
import ListingGrid from "@/components/shared/ListingGrid"
import Pagination from "@/components/shared/Pagination"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useFavorites } from "@/hooks/use-favorites"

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
  const [currentPage, setCurrentPage] = useState(1)
  const router = useRouter()

  const { data, loading } = useApiQuery(
    () => listingsApi.list(currentPage - 1, limit),
    {
      deps: [currentPage, limit],
      loading: false,
      onSuccess: (result) => {
        if (currentPage > result.totalPages)
          setCurrentPage(Math.max(1, result.totalPages))
      },
    },
  )

  const listings: ListingSummary[] = data?.items ?? []
  const totalPages = data?.totalPages ?? 0
  const favorites = useFavorites(
    authenticated,
    listings.map(({ id }) => id),
  )

  return (
    <section
      id={authenticated ? "shop" : undefined}
      className={`${compact ? "py-0" : "py-20 main-container"}`}
    >
      <div className="mb-9 flex items-end justify-between">
        <div>
          <p className="mb-2 text-xs font-black tracking-[0.16em] text-[#173fdb] uppercase">
            {subtitle ?? t("home.products.defaultSubtitle")}
          </p>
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

      {favorites.error && (
        <div
          className="mb-4 flex flex-wrap items-center gap-3 text-sm"
          role="status"
        >
          <span>{t("favorites.loadError")}</span>
          <button
            type="button"
            className="font-bold text-deep-accent hover:underline"
            onClick={() => void favorites.refetch()}
          >
            {t("favorites.retry")}
          </button>
        </div>
      )}

      <ListingGrid
        listings={listings}
        isLoading={loading}
        columns={`grid-cols-2 gap-x-4 gap-y-9 ${
          compact ? "lg:grid-cols-3 xl:grid-cols-4" : "lg:grid-cols-4"
        } lg:gap-6`}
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

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        isLoading={loading}
      />
    </section>
  )
}
