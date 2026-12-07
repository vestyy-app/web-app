"use client"

import { useMetadataLabel } from "@/hooks/use-metadata-label"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { ArrowIcon } from "@/components/shared/Icons"
import ListingGrid from "@/components/shared/ListingGrid"
import { ListingGridSkeleton } from "@/components/shared/ListingSkeletons"
import { useApiQuery } from "@/hooks/use-api-query"
import { profileApi } from "@/lib/api"
import type { Category } from "@/lib/api/schemas"
import { searchListingsAction } from "@/lib/actions/listings"
import { categoryHref } from "@/lib/category-utils"

const welcomeListingColumns = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
const listingsPerCategory = 5

export default function CategoryListings() {
  const { data, loading } = useApiQuery(profileApi.getCategories, {
    critical: true,
    loading: false,
  })
  const categories = (data ?? [])
    .filter((category) => !category.parentId)
    .slice(0, 4)

  return (
    <div
      id="shop"
      className="main-container space-y-[1.6rem] pt-0 pb-16 sm:space-y-8 sm:pb-20"
    >
      {loading ? (
        <ListingGridSkeleton
          count={listingsPerCategory}
          columns={welcomeListingColumns}
          compactImages
        />
      ) : (
        categories.map((category) => (
          <CategoryListingSection key={category.id} category={category} />
        ))
      )}
    </div>
  )
}

function CategoryListingSection({ category }: { category: Category }) {
  const t = useTranslations()
  const label = useMetadataLabel()
  const router = useRouter()
  const { data, loading, error } = useApiQuery(
    () =>
      searchListingsAction(
        { categoryId: category.id, includeSubcategories: "true" },
        0,
        listingsPerCategory,
      ),
    { deps: [category.id], loading: false },
  )
  const headingId = `category-listings-${category.id}`

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-black tracking-[0.16em] text-[#173fdb] uppercase">
            {t("home.products.defaultSubtitle")}
          </p>
          <h2
            id={headingId}
            className="text-4xl font-black tracking-[-0.045em] sm:text-5xl"
          >
            {label(category.name)}
          </h2>
        </div>
        <Link
          href={categoryHref(category.name)}
          className="inline-flex items-center gap-2 text-sm font-bold hover:text-[#173fdb]"
        >
          {t("common.seeMore")}
          <ArrowIcon className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-black/10 bg-white p-5"
        >
          {t("search.loadError")}
        </p>
      ) : loading ? (
        <ListingGridSkeleton
          count={listingsPerCategory}
          columns={welcomeListingColumns}
          compactImages
        />
      ) : (
        <ListingGrid
          columns={welcomeListingColumns}
          compactImages
          listings={data?.items ?? []}
          emptyMessage={t("listings.empty")}
          onToggleSave={() => router.push("/login")}
        />
      )}
    </section>
  )
}
