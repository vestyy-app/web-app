import { redirect } from "next/navigation"
import Pagination from "@/components/shared/Pagination"
import { DEFAULT_PAGE_SIZE, paginationPages } from "@/lib/pagination"
import { Fragment, Suspense } from "react"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { cookies } from "next/headers"
import Link from "next/link"
import Image from "next/image"
import { metadataLabel } from "@/i18n/metadata-labels"
import { getTranslations, getLocale } from "next-intl/server"
import FilterPill from "@/components/shared/FilterPill"
import FilterPanel from "@/components/home/FilterPanel"
import BrowseSidebar from "@/components/home/BrowseSidebar"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import SearchResults from "@/components/listings/SearchResults"
import {
  ListingGridSkeleton,
  searchGridColumns,
} from "@/components/shared/ListingSkeletons"
import { AUTH_INDICATOR_COOKIE } from "@/constants/auth"
import {
  getLatestListingsAction,
  searchListingsAction,
} from "@/lib/actions/listings"
import type { Category } from "@/lib/api/schemas"
import { categoryHref, categorySlug } from "@/lib/category-utils"

const PARENT_CATEGORY_BACKGROUNDS: Record<string, string> = {
  femme: "/categories/women.png",
  women: "/categories/women.png",
  homme: "/categories/men.png",
  men: "/categories/men.png",
  enfant: "/categories/kids.png",
  enfants: "/categories/kids.png",
  kids: "/categories/kids.png",
  children: "/categories/kids.png",
  maison: "/categories/house.png",
  home: "/categories/house.png",
  house: "/categories/house.png",
  accessoires: "/categories/accessories.png",
  accessories: "/categories/accessories.png",
}

function getCategoryBannerImage(
  category?: Category | null,
  parentCategory?: Category | null,
): string | null {
  if (category?.image) return category.image
  if (parentCategory?.image) return parentCategory.image

  const parentSlug = parentCategory ? categorySlug(parentCategory.name) : ""
  if (parentSlug && PARENT_CATEGORY_BACKGROUNDS[parentSlug]) {
    return PARENT_CATEGORY_BACKGROUNDS[parentSlug]
  }

  const currentSlug = category ? categorySlug(category.name) : ""
  if (currentSlug && PARENT_CATEGORY_BACKGROUNDS[currentSlug]) {
    return PARENT_CATEGORY_BACKGROUNDS[currentSlug]
  }

  return null
}

const pageSize = DEFAULT_PAGE_SIZE
const searchKeys = [
  "query",
  "brandId",
  "cityIds",
  "sizeIds",
  "gender",
  "colors",
  "conditions",
  "contactTypes",
  "minPrice",
  "maxPrice",
]

export type ListingSearchParams = Record<string, string | string[] | undefined>

export default async function ListingBrowsePage({
  searchParams,
  categoryPath = [],
  browsePath = "/search",
}: {
  searchParams: Promise<ListingSearchParams>
  categoryPath?: Category[]
  browsePath?: "/search" | "/latest"
}) {
  const [input, t, cookieStore] = await Promise.all([
    searchParams,
    getTranslations(),
    cookies(),
  ])
  const locale = await getLocale()
  const label = (name: string) => metadataLabel(name, locale)
  const category = categoryPath.at(-1)
  const rootCategory = categoryPath[0]
  const bannerImage = getCategoryBannerImage(category, rootCategory)
  const categoryNames = categoryPath.map(({ name }) => name)
  const path = category ? categoryHref(...categoryNames) : browsePath
  const params = new URLSearchParams()
  for (const key of searchKeys) {
    const value = input[key]
    if (
      ["colors", "cityIds", "sizeIds", "conditions", "contactTypes"].includes(
        key,
      )
    ) {
      const values = [
        ...new Set(
          (Array.isArray(value) ? value : [value ?? ""])
            .flatMap((item) => item.split(","))
            .map((item) => item.trim())
            .filter(Boolean),
        ),
      ]
      if (values.length) params.set(key, values.join(","))
    } else if (typeof value === "string" && value.trim())
      params.set(key, value.trim())
  }

  const rawPage = typeof input.page === "string" ? input.page : ""
  const page =
    /^\d+$/.test(rawPage) && Number(rawPage) <= 2147483647 ? Number(rawPage) : 0
  const { query = "", ...filters } = Object.fromEntries(params)
  const { cityIds = "", ...headerFilters } = filters
  const minPrice = params.get("minPrice")
  const maxPrice = params.get("maxPrice")
  const invalidRange =
    minPrice !== null &&
    maxPrice !== null &&
    Number(minPrice) > Number(maxPrice)
  const authenticated = cookieStore.get(AUTH_INDICATOR_COOKIE)?.value === "1"

  return (
    <div className="min-h-screen bg-background text-primary">
      <Header
        key={JSON.stringify([query, cityIds])}
        searchQuery={query}
        searchCityIds={cityIds}
        searchFilters={headerFilters}
        searchCategoryId={category?.id}
        searchAction={path}
      />
      <main id="shop" className="pb-12">
        {category ? (
          <section className="relative overflow-hidden w-full border-b border-primary/10 bg-slate-900 pt-4 pb-10 sm:pt-6 sm:pb-12 text-white">
            {bannerImage && (
              <Image
                src={bannerImage}
                alt=""
                aria-hidden="true"
                fill
                className="object-cover object-center pointer-events-none"
              />
            )}
            <div
              className="absolute inset-0 bg-black/60 pointer-events-none"
              aria-hidden="true"
            />
            <div className="main-container relative z-10 flex flex-col items-start text-start">
              <Breadcrumb
                aria-label={t("listingDetail.categoryBreadcrumb")}
                className="mb-3 text-white/80"
              >
                <BreadcrumbList className="flex-wrap text-white/80">
                  <BreadcrumbItem className="min-w-0">
                    <BreadcrumbLink
                      asChild
                      className="truncate text-white/80 hover:text-white"
                    >
                      <Link href="/latest" title={t("header.allCategories")}>
                        {t("header.allCategories")}
                      </Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  {categoryPath.map((item, index) => (
                    <Fragment key={item.id}>
                      <BreadcrumbSeparator className="text-white/60" />
                      <BreadcrumbItem className="min-w-0">
                        {index === categoryPath.length - 1 ? (
                          <BreadcrumbPage
                            className="truncate font-semibold text-white"
                            title={label(item.name)}
                          >
                            {label(item.name)}
                          </BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink
                            asChild
                            className="truncate text-white/80 hover:text-white"
                          >
                            <Link
                              href={categoryHref(
                                ...categoryNames.slice(0, index + 1),
                              )}
                              title={label(item.name)}
                            >
                              {label(item.name)}
                            </Link>
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                    </Fragment>
                  ))}
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="break-words text-3xl font-black tracking-tight text-white sm:text-4xl md:text-5xl">
                {label(category.name)}
              </h1>
              {category.description && (
                <p className="mt-3 max-w-2xl text-sm text-white/85 sm:text-base">
                  {category.description}
                </p>
              )}
              {Boolean(category.subCategories?.length) && (
                <nav
                  aria-label={t("header.categoriesAria")}
                  className="mt-6 flex flex-wrap gap-2"
                >
                  {category.subCategories?.map((child) => (
                    <FilterPill
                      key={child.id}
                      asChild
                      className="border-white/30 bg-transparent text-white hover:border-white hover:bg-white/15 hover:text-white"
                    >
                      <Link href={categoryHref(...categoryNames, child.name)}>
                        {label(child.name)}
                      </Link>
                    </FilterPill>
                  ))}
                </nav>
              )}
            </div>
          </section>
        ) : (
          <div className="main-container pt-6">
            <h1 className="mb-4 break-words text-4xl font-black tracking-tight">
              {query
                ? t("search.queryTitle", { query })
                : t(path === "/latest" ? "search.latestTitle" : "search.title")}
            </h1>
          </div>
        )}
        <div className="main-container pt-6">
          <div className="flex flex-col gap-8 lg:flex-row">
            <BrowseSidebar authenticated={authenticated} />
            <div className="order-1 flex min-w-0 flex-1 flex-col gap-6 lg:order-0">
              <FilterPanel
                key={`${path}:${params}`}
                query={query}
                filters={filters}
                action={path}
                showCategoryFilter={!category}
                categoryId={category?.id}
              />
              <div className="min-w-0 flex-1">
                {invalidRange ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-black/10 bg-white p-5"
                  >
                    {t("search.invalidPrice")}
                  </p>
                ) : (
                  <Suspense
                    key={`${params}:${page}`}
                    fallback={
                      <ListingGridSkeleton columns={searchGridColumns} />
                    }
                  >
                    <SearchPageResults
                      filters={params.toString()}
                      path={path}
                      categoryId={category?.id}
                      page={page}
                      authenticated={authenticated}
                    />
                  </Suspense>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

async function SearchPageResults({
  filters,
  path,
  categoryId,
  page,
  authenticated,
}: {
  filters: string
  path: string
  categoryId?: string
  page: number
  authenticated: boolean
}) {
  const params = new URLSearchParams(filters)
  const [result, t] = await Promise.all([
    path === "/latest" && !params.size
      ? getLatestListingsAction(page, pageSize)
      : searchListingsAction(
          {
            ...Object.fromEntries(params),
            ...(categoryId && { categoryId, includeSubcategories: "true" }),
          },
          page,
          pageSize,
        ),
    getTranslations(),
  ])

  if (!result.success) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-black/10 bg-white p-5"
      >
        {t("search.loadError")}
      </p>
    )
  }

  function pageHref(target: number) {
    const targetParams = new URLSearchParams(params)
    if (target > 0) targetParams.set("page", String(target))
    const search = targetParams.toString()
    return search ? `${path}?${search}` : path
  }

  const totalPages = result.data.totalPages
  if (page > 0 && page >= totalPages)
    redirect(pageHref(Math.max(0, totalPages - 1)))
  const pageLinks = Object.fromEntries(
    [...paginationPages(page + 1, totalPages), page, page + 2]
      .filter((target) => target >= 1 && target <= totalPages)
      .map((target) => [target, pageHref(target - 1)]),
  )

  return (
    <>
      <SearchResults
        listings={result.data.items}
        authenticated={authenticated}
      />
      <Pagination
        currentPage={page + 1}
        totalPages={totalPages}
        pageLinks={pageLinks}
      />
    </>
  )
}
