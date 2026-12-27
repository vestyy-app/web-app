import { cache, Fragment } from "react"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { listingHref, listingIdFromSegment } from "@/lib/listing-urls"
import { isSoldListing } from "@/lib/listing-status"
import { metadataLabel } from "@/i18n/metadata-labels"
import { getFormatter, getTranslations, getLocale } from "next-intl/server"
import Footer from "@/components/layout/Footer"
import Header from "@/components/layout/Header"
import {
  ListingDetailActions,
  ListingDetailValues,
} from "@/components/listings/ListingDetailActions"
import SellerHoverCard from "@/components/shared/SellerHoverCard"
import PublishedDate from "@/components/shared/PublishedDate"
import { getProfileImageUrl } from "@/lib/profile-images"
import { ArrowIcon } from "@/components/shared/Icons"
import { AUTH_INDICATOR_COOKIE } from "@/constants/auth"
import { getListingAction } from "@/lib/actions/listings"
import { getCategoriesAction } from "@/lib/actions/profile"
import { ContactTypeSchema } from "@/lib/api/schemas"
import { categoryHref, findCategoryPath } from "@/lib/category-utils"
import { uniqueListingColors } from "@/lib/listing-colors"
import ListingGallery from "@/components/listings/ListingGallery"
import ListingRelatedSection from "@/components/listings/ListingRelatedSection"
import ListingShare from "@/components/listings/ListingShare"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const getPageListing = cache((id: string) => getListingAction(id, true))

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id: segment } = await params
  const id = listingIdFromSegment(segment)
  if (!id) return {}
  const result = await getPageListing(id)
  if (!result.success || !isSoldListing(result.data.status)) return {}
  return { robots: { index: false } }
}

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: segment } = await params
  const id = listingIdFromSegment(segment)
  if (!id) notFound()

  const [result, t, format, cookieStore, categories] = await Promise.all([
    getPageListing(id),
    getTranslations(),
    getFormatter(),
    cookies(),
    getCategoriesAction(),
  ])

  if (!result.success) {
    if (result.error.status === 404) notFound()
    throw new Error("Failed to load listing")
  }

  const locale = await getLocale()
  const label = (name: string) => metadataLabel(name, locale)
  const listing = result.data
  const sold = isSoldListing(listing.status)
  if (listing.status && listing.status !== "AVAILABLE" && !sold) {
    notFound()
  }

  const canonicalHref = listingHref(listing.id, listing.title)
  const canonicalSegment = canonicalHref.slice("/listings/".length)
  if (
    segment !== canonicalSegment &&
    encodeURIComponent(segment) !== canonicalSegment
  ) {
    permanentRedirect(canonicalHref)
  }

  const categoryPath = findCategoryPath(
    categories.success ? categories.data : [],
    listing.categoryId,
  )
  const breadcrumbs = categoryPath.length
    ? categoryPath.map(({ id, code }, index) => ({
        id,
        name: label(code),
        href: categoryHref(...categoryPath.slice(0, index + 1)),
      }))
    : listing.categoryCode
      ? [
          {
            id: listing.categoryId,
            name: label(listing.categoryCode),
            href: undefined,
          },
        ]
      : []
  const authenticated = cookieStore.get(AUTH_INDICATOR_COOKIE)?.value === "1"
  const colors = uniqueListingColors(listing.colors)
  const gender = listing.gender?.trim().toUpperCase()
  const deliveryTypes = [...new Set(listing.contactTypes ?? [])].filter(
    (type) => ContactTypeSchema.options.includes(type),
  )
  const delivery = deliveryTypes.map((type) => t(`sell.contactTypes.${type}`))
  const details = [
    [t("filters.condition"), t(`conditions.${listing.condition}.label`)],
    [t("sell.contact"), format.list(delivery, { type: "unit" })],
  ]

  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <Header />
      <main className="main-container page-main flex-1 pb-7 sm:pb-10">
        <Link
          href="/search"
          className="inline-flex items-center gap-2 text-sm font-bold hover:underline"
        >
          <ArrowIcon aria-hidden="true" className="size-4 rotate-180" />
          {t("listingDetail.back")}
        </Link>

        <Breadcrumb
          aria-label={t("listingDetail.categoryBreadcrumb")}
          className="mt-3 mb-6 sm:mb-8"
        >
          <BreadcrumbList className="flex-nowrap">
            {breadcrumbs.map(({ id, name, href }, index) => (
              <Fragment key={id ?? name}>
                {index > 0 && <BreadcrumbSeparator className="shrink-0" />}
                <BreadcrumbItem className="min-w-0">
                  {href ? (
                    <BreadcrumbLink asChild className="truncate">
                      <Link href={href} title={name}>
                        {name}
                      </Link>
                    </BreadcrumbLink>
                  ) : (
                    <span className="truncate" title={name}>
                      {name}
                    </span>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
            {breadcrumbs.length > 0 && (
              <BreadcrumbSeparator className="shrink-0" />
            )}
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate" title={listing.title}>
                {listing.title}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <article className="grid items-stretch md:grid-cols-[1.2fr_1fr] md:gap-6 lg:gap-8">
          <div className="min-w-0 self-start max-md:contents">
            <div className="max-md:-mx-5">
              <ListingGallery
                key={listing.id}
                listing={{
                  id: listing.id,
                  assetKeys: listing.assetKeys,
                  image: listing.image,
                  imageUrls: listing.imageUrls,
                  status: listing.status,
                }}
                title={listing.title}
              />
            </div>
            {!sold && (
              <div className="max-md:order-3">
                <ListingRelatedSection
                  key={`suggestions-${listing.id}`}
                  listingId={listing.id}
                  kind="suggestions"
                  authenticated={authenticated}
                />
              </div>
            )}
          </div>

          <div className="min-w-0 self-start max-md:order-2">
            <div className="min-w-0 self-start rounded-3xl border border-black/10 bg-white px-5 pt-4 pb-5 max-md:-mx-5 max-md:mt-0 max-md:rounded-none max-md:border-x-0 sm:px-6 sm:pb-6 lg:px-8 lg:pt-6 lg:pb-8">
              {sold && (
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary px-3 py-1 text-sm font-bold text-white">
                    {t("listingDetail.sold")}
                  </span>
                </div>
              )}
              <h1
                id="listing-title"
                className="break-words text-xl font-black tracking-tight lg:text-2xl"
              >
                {listing.title}
              </h1>
              <p className="mt-2 text-lg font-black lg:text-xl">
                {format.number(listing.price)} {t("common.currency")}
              </p>
              <div className="mt-4 grid gap-2">
                <ListingDetailActions
                  key={listing.id}
                  listing={listing}
                  deliveryTypes={deliveryTypes}
                  authenticated={authenticated}
                />
              </div>

              <ListingShare key={listing.id} title={listing.title} />

              <div className="mt-4 border-t border-black/10 pt-4">
                <SellerHoverCard
                  userId={listing.userId}
                  storeId={listing.storeId}
                  slug={listing.sellerSlug}
                  joinedAt={listing.sellerJoinedDate}
                  location={listing.sellerLocation}
                  name={
                    listing.sellerName ||
                    [listing.sellerFirstName, listing.sellerLastName]
                      .filter(Boolean)
                      .join(" ") ||
                    t("common.seller")
                  }
                  firstName={listing.sellerFirstName}
                  lastName={listing.sellerLastName}
                  avatarSrc={getProfileImageUrl(listing.sellerProfileImageKey)}
                  variant="detail"
                  subtitle={
                    listing.createdAt ? (
                      <PublishedDate dateTime={listing.createdAt} />
                    ) : undefined
                  }
                />
              </div>

              {listing.description?.trim() && (
                <section className="mt-4 border-t border-black/10 pt-4">
                  <h2 className="text-lg font-black">
                    {t("sell.description")}
                  </h2>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-primary/75">
                    {listing.description}
                  </p>
                </section>
              )}

              <section className="mt-4 border-t border-black/10 pt-4">
                <h2 className="text-lg font-black">
                  {t("listingDetail.details")}
                </h2>
                <dl className="mt-2 divide-y divide-black/10 text-sm">
                  {details
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label} className="grid grid-cols-2 gap-3 py-2">
                        <dt className="text-primary/70">{label}</dt>
                        <dd className="break-words font-bold">{value}</dd>
                      </div>
                    ))}
                  <ListingDetailValues
                    label={t("filters.size")}
                    values={listing.sizeNames ?? []}
                  />
                  <ListingDetailValues
                    label={t("sell.cities")}
                    values={(listing.cityNames ?? []).map(label)}
                  />
                  <ListingDetailValues
                    label={t("listingDetail.colors")}
                    values={colors}
                    swatches
                  />
                  <div className="grid grid-cols-2 items-center gap-3 py-2">
                    <dt className="text-primary/70">
                      {t("preferences.gender")}
                    </dt>
                    <dd className="flex items-center gap-2 font-bold">
                      {gender === "MALE" ||
                      gender === "FEMALE" ||
                      gender === "UNISEX"
                        ? t(`preferences.genders.${gender}`)
                        : t("listingDetail.genderUnspecified")}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
            {!sold && (
              <ListingRelatedSection
                key={`publisher-${listing.id}`}
                listingId={listing.id}
                kind="publisher"
                authenticated={authenticated}
              />
            )}
          </div>
        </article>
      </main>
      <Footer />
    </div>
  )
}
