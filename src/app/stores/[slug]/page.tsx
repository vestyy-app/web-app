import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import StoreProfile from "@/components/pro/StoreProfile"
import {
  getPublicStoreAction,
  getPublicStoreListingsAction,
} from "@/lib/actions/stores"
import { storeProfileHref } from "@/lib/store-profile"
import { paginationPages } from "@/lib/pagination"
import { AUTH_INDICATOR_COOKIE } from "@/constants/auth"

export default async function StoreProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const [{ slug }, input, cookieStore] = await Promise.all([
    params,
    searchParams,
    cookies(),
  ])
  const page =
    /^\d+$/.test(input.page ?? "") && Number(input.page) <= 2147483647
      ? Number(input.page)
      : 0
  const [profile, listings] = await Promise.all([
    getPublicStoreAction(slug),
    getPublicStoreListingsAction(slug, page),
  ])
  if (!profile.success) {
    if (profile.error.status === 404 || profile.error.status === 400) notFound()
    throw new Error("Unable to load store profile")
  }
  const href = (index: number) =>
    `${storeProfileHref(profile.data.slug)}${index > 0 ? `?page=${index}` : ""}`
  if (listings.success && page > 0 && page >= listings.data.totalPages)
    redirect(href(Math.max(0, listings.data.totalPages - 1)))
  const pageLinks = listings.success
    ? Object.fromEntries(
        paginationPages(page + 1, listings.data.totalPages).map((index) => [
          index,
          href(index - 1),
        ]),
      )
    : {}
  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <Header />
      <main className="main-container page-main flex-1 pb-12">
        <StoreProfile
          key={profile.data.id}
          initialStore={profile.data}
          listings={listings.success ? listings.data : null}
          currentPage={page + 1}
          pageLinks={pageLinks}
          authenticated={cookieStore.get(AUTH_INDICATOR_COOKIE)?.value === "1"}
        />
      </main>
      <Footer />
    </div>
  )
}
