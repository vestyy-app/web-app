"use client"

import { useMetadataLabel } from "@/hooks/use-metadata-label"
import Link from "next/link"

import { useTranslations } from "next-intl"
import { ArrowIcon } from "@/components/shared/Icons"
import GalleryResults from "@/components/listings/GalleryResults"
import { ListingGridSkeleton } from "@/components/shared/ListingSkeletons"
import { useApiQuery } from "@/hooks/use-api-query"
import { profileApi } from "@/lib/api"
import type { Category } from "@/lib/api/schemas"
import { searchListingsAction } from "@/lib/actions/listings"
import { categoryHref } from "@/lib/category-utils"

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
      className="w-full space-y-[1.6rem] pt-4 pb-16 sm:space-y-8 sm:pb-20"
    >
      {loading ? (
        <ListingGridSkeleton count={listingsPerCategory} masonry />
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

  const filters = { categoryId: category.id, includeSubcategories: "true" }
  const { data, loading, error } = useApiQuery(
    () => searchListingsAction(filters, 0, listingsPerCategory),
    { deps: [category.id], loading: false },
  )
  const headingId = `category-listings-${category.id}`

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id={headingId}
            className="text-4xl font-black tracking-[-0.045em] sm:text-4xl"
          >
            {label(category.code)}
          </h2>
        </div>
        <Link
          href={categoryHref(category)}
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
      ) : loading || !data ? (
        <ListingGridSkeleton count={listingsPerCategory} masonry />
      ) : (
        <GalleryResults
          layout="masonry"
          initial={data}
          size={listingsPerCategory}
          source={filters}
        />
      )}
    </section>
  )
}
