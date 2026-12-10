import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { getFormatter, getTranslations } from "next-intl/server"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import ProfileCity from "@/components/profile/ProfileCity"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import SearchResults from "@/components/listings/SearchResults"
import Pagination from "@/components/shared/Pagination"
import { profileListingColumns } from "@/components/profile/ProfileSkeleton"
import {
  getPublicProfileAction,
  getPublicUserListingsAction,
} from "@/lib/actions/users"
import { getProfileImageUrl } from "@/lib/profile-images"
import { paginationPages } from "@/lib/pagination"
import { userProfileHref } from "@/lib/user-urls"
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
  const [{ id: rawId, name: segments }, input, t, cookieStore, format] =
    await Promise.all([
      params,
      searchParams,
      getTranslations(),
      cookies(),
      getFormatter(),
    ])
  let id: string
  try {
    id = decodeURIComponent(rawId)
  } catch {
    notFound()
  }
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
  const profilePath = userProfileHref(profile.data.slug)
  const href = (index: number) =>
    `${profilePath}${index > 0 ? `?page=${index}` : ""}`
  if (listings.success && page > 0 && page >= listings.data.totalPages)
    redirect(href(Math.max(0, listings.data.totalPages - 1)))
  if (
    id !== profile.data.slug ||
    segments?.length !== 1 ||
    segments[0] !== "profile"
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
        <div className="flex flex-col gap-8 lg:flex-row items-start">
          <div className="order-2 flex-1 min-w-0 w-full lg:order-1">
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
                  columns={profileListingColumns}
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
          </div>

          <aside className="order-1 w-full lg:w-80 xl:w-96 shrink-0 lg:order-2 lg:sticky lg:top-24">
            <div className="rounded-[2rem] border border-black/5 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col sm:flex-row lg:flex-col items-center sm:items-start lg:items-center text-center sm:text-left lg:text-center gap-5 sm:gap-6">
                <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden border-[#f7f3ea] shrink-0">
                  <ProfileAvatar
                    src={getProfileImageUrl(profile.data.profileImageKey)}
                    firstName={profile.data.firstName}
                    lastName={profile.data.lastName}
                    alt={t("profile.avatarAlt", { name })}
                    size="xl"
                  />
                </div>
                <div className="flex-1 min-w-0 w-full space-y-2">
                  <h1 className="break-words text-2xl font-black sm:text-3xl">
                    {name}
                  </h1>
                  <ProfileCity
                    city={profile.data.city}
                    className="justify-center text-sm font-medium sm:justify-start lg:justify-center"
                  />
                  <p className="text-sm text-muted-foreground sm:text-base">
                    {t("productCard.joined", {
                      date: format.dateTime(new Date(profile.data.joinedAt), {
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      }),
                    })}
                  </p>
                  {listings.success && (
                    <div className="pt-3 border-t border-black/10 text-sm">
                      <p className="font-semibold">
                        {t("publicProfile.productCount", {
                          count: listings.data.totalElements,
                        })}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  )
}
