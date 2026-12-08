import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { getFormatter, getTranslations } from "next-intl/server"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import SearchResults from "@/components/listings/SearchResults"
import Pagination from "@/components/shared/Pagination"
import {
  getPublicProfileAction,
  getPublicUserListingsAction,
} from "@/lib/actions/users"
import { getProfileImageUrl } from "@/lib/profile-images"
import { paginationPages } from "@/lib/pagination"
import { userProfileHref, userProfileSlug } from "@/lib/user-urls"
import { AUTH_INDICATOR_COOKIE } from "@/constants/auth"

export default async function PublicProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{
    id: string
    name?: string[]
  }>
  searchParams: Promise<{ page?: string }>
}) {
  const [{ id, name: segments }, input, t, cookieStore, format] =
    await Promise.all([
      params,
      searchParams,
      getTranslations(),
      cookies(),
      getFormatter(),
    ])
  if (segments && segments.length > 1) notFound()
  const page =
    /^\d+$/.test(input.page ?? "") && Number(input.page) <= 2147483647
      ? Number(input.page)
      : 0
  const [profile, listings] = await Promise.all([
    getPublicProfileAction(id),
    getPublicUserListingsAction(id, page),
  ])
  if (!profile.success) {
    if (profile.error.status === 404 || profile.error.status === 400) notFound()
    throw new Error("Unable to load seller profile")
  }
  const fullName = [profile.data.firstName, profile.data.lastName]
    .filter(Boolean)
    .join(" ")
  const name = fullName || t("common.seller")
  const profilePath = userProfileHref(id, fullName)
  const href = (index: number) =>
    `${profilePath}${index > 0 ? `?page=${index}` : ""}`
  if (listings.success && page > 0 && page >= listings.data.totalPages)
    redirect(href(Math.max(0, listings.data.totalPages - 1)))
  const canonicalName = userProfileSlug(fullName)
  if (
    segments?.length !== 1 ||
    (segments[0] !== canonicalName &&
      segments[0] !== encodeURIComponent(canonicalName))
  )
    redirect(href(page))
  const totalPages = listings.success ? listings.data.totalPages : 0
  const pageLinks = Object.fromEntries(
    [...paginationPages(page + 1, totalPages), page, page + 2]
      .filter((index) => index >= 1 && index <= totalPages)
      .map((index) => [index, href(index - 1)]),
  )

  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <Header />
      <main className="main-container flex-1 py-8 sm:py-12">
        <div className="mb-8 flex items-center gap-5 rounded-2xl border border-primary/10 bg-white p-6">
          <ProfileAvatar
            src={getProfileImageUrl(profile.data.profileImageKey)}
            firstName={profile.data.firstName}
            lastName={profile.data.lastName}
            alt={t("profile.avatarAlt", { name })}
            size="lg"
          />
          <div className="min-w-0 space-y-2">
            <h1 className="break-words text-2xl font-black sm:text-3xl">
              {name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("productCard.joined", {
                date: format.dateTime(new Date(profile.data.joinedAt), {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                }),
              })}
            </p>
            {listings.success && (
              <p className="text-sm font-semibold">
                {t("publicProfile.productCount", {
                  count: listings.data.totalElements,
                })}
              </p>
            )}
          </div>
        </div>
        <h2 className="mb-5 text-xl font-bold">
          {t("publicProfile.listings")}
        </h2>
        {listings.success ? (
          <>
            <SearchResults
              listings={listings.data.items}
              authenticated={
                cookieStore.get(AUTH_INDICATOR_COOKIE)?.value === "1"
              }
              emptyMessage={t("publicProfile.empty")}
            />
            <Pagination
              currentPage={page + 1}
              totalPages={totalPages}
              pageLinks={pageLinks}
            />
          </>
        ) : (
          <p role="alert">{t("search.loadError")}</p>
        )}
      </main>
      <Footer />
    </div>
  )
}
