"use client"

import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyContent,
} from "@/components/ui/empty"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"
import { useState } from "react"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import PendingListings from "@/components/listings/PendingListings"
import { getProfileImageUrl } from "@/lib/profile-images"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import ProfileImageUpload from "@/components/profile/ProfileImageUpload"
import Modal from "@/components/shared/Modal"
import Button from "@/components/shared/Button"
import {
  ProfileContentSkeleton,
  profileListingColumns,
} from "@/components/profile/ProfileSkeleton"
import Skeleton from "@/components/shared/Skeleton"
import { profileApi, listingsApi, type ListingSummary } from "@/lib/api"
import { useApiQuery } from "@/hooks/use-api-query"
import Pagination from "@/components/shared/Pagination"
import ListingGrid from "@/components/shared/ListingGrid"
import { SettingsIcon, CameraIcon, HeartIcon } from "@/components/shared/Icons"
import { useTranslations } from "next-intl"
import ProfileCity from "@/components/profile/ProfileCity"
import Link from "next/link"

const listingTabs = ["articles", "pending"] as const

export default function ProfilePage() {
  return (
    <div className="min-h-screen bg-[#f7f3ea] text-[#151515]">
      <Header />
      <ProfileContent />
      <Footer />
    </div>
  )
}

function ProfileContent() {
  const t = useTranslations()
  const [activeTab, setActiveTab] =
    useState<typeof listingTabs[number]>("articles")
  const [page, setPage] = useState(0)
  const [imageModalOpen, setImageModalOpen] = useState(false)
  const [imageUploading, setImageUploading] = useState(false)
  const [uploadedImageKey, setUploadedImageKey] = useState<string | null>()
  const [relistTarget, setRelistTarget] = useState<ListingSummary | null>(null)
  const [relisting, setRelisting] = useState(false)
  const [relistError, setRelistError] = useState<string>()
  const profileQuery = useApiQuery(profileApi.get, { loading: false })
  const listingsQuery = useApiQuery(
    () => listingsApi.mine(page, DEFAULT_PAGE_SIZE),
    {
      deps: [page],
      onSuccess: (result) => {
        if (page > 0 && page >= result.totalPages)
          setPage(Math.max(0, result.totalPages - 1))
      },
      loading: false,
    },
  )

  const profile = profileQuery.data
  const imageKey =
    uploadedImageKey !== undefined ? uploadedImageKey : profile?.profileImageKey
  const listings = listingsQuery.data?.items ?? []
  const totalListings = listingsQuery.data?.totalElements ?? 0

  if (profileQuery.loading) {
    return (
      <main className="main-container page-main pb-12">
        <ProfileContentSkeleton />
      </main>
    )
  }

  if (!profile) {
    return (
      <main className="main-container page-main pb-20">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              <h1>{t("profile.notFound")}</h1>
            </EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Link
              href="/auth"
              className="font-bold text-deep-accent hover:underline"
            >
              {t("profile.pleaseLogin")}
            </Link>
          </EmptyContent>
        </Empty>
      </main>
    )
  }

  function openRelist(listing: ListingSummary) {
    setRelistError(undefined)
    setRelistTarget(listing)
  }

  function closeRelist() {
    if (relisting) return
    setRelistTarget(null)
    setRelistError(undefined)
  }

  async function relist() {
    if (!relistTarget || relisting) return
    setRelisting(true)
    setRelistError(undefined)
    try {
      const result = await listingsApi.relist(relistTarget.id)
      if (!result.success) {
        if (result.error.error === "ERR_LISTING_NOT_AVAILABLE") {
          setRelistError(t("listingDetail.actionUnavailable"))
          void listingsQuery.refetch()
        } else {
          setRelistError(t("listingDetail.relistError"))
        }
        return
      }
      setRelistTarget(null)
      await listingsQuery.refetch()
    } catch {
      setRelistError(t("listingDetail.relistError"))
    } finally {
      setRelisting(false)
    }
  }

  return (
    <main className="main-container page-main pb-12">
      {relistTarget && (
        <Modal
          title={t("listingDetail.relistTitle")}
          description={t("listingDetail.relistDescription", {
            title: relistTarget.title,
          })}
          onClose={closeRelist}
          dismissDisabled={relisting}
        >
          {relistError && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {relistError}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              autoFocus
              disabled={relisting}
              onClick={closeRelist}
              className="rounded-full border border-black/10 px-5 py-3 text-sm font-bold disabled:opacity-50"
            >
              {t("common.cancel")}
            </button>
            <Button
              type="button"
              loading={relisting}
              disabled={relisting}
              onClick={() => void relist()}
              className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {t("listingDetail.relist")}
            </Button>
          </div>
        </Modal>
      )}
      {imageModalOpen && (
        <Modal
          title={t("settings.changeImage")}
          onClose={() => setImageModalOpen(false)}
          dismissDisabled={imageUploading}
        >
          <ProfileImageUpload
            firstName={profile.firstName}
            lastName={profile.lastName}
            imageKey={imageKey}
            onUploaded={(key) => setUploadedImageKey(key ?? null)}
            onUploadingChange={setImageUploading}
          />
        </Modal>
      )}

      <div className="flex flex-col gap-8 lg:flex-row items-start">
        <div className="order-2 flex-1 min-w-0 w-full lg:order-1">
          <div className="mb-8 border-b border-black/10">
            <div className="flex flex-wrap gap-x-4 sm:gap-x-8">
              <div
                className="flex gap-x-4 sm:gap-x-8"
                role="tablist"
                aria-label={t("profile.statsListings")}
                onKeyDown={(event) => {
                  if (
                    !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                      event.key,
                    )
                  )
                    return

                  event.preventDefault()
                  const rtl =
                    getComputedStyle(event.currentTarget).direction === "rtl"
                  const currentIndex = listingTabs.indexOf(activeTab)
                  const nextIndex =
                    event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? listingTabs.length - 1
                        : (currentIndex +
                            (event.key === "ArrowRight"
                              ? rtl
                                ? -1
                                : 1
                              : rtl
                                ? 1
                                : -1) +
                            listingTabs.length) %
                          listingTabs.length
                  const nextTab = listingTabs[nextIndex]
                  setActiveTab(nextTab)
                  event.currentTarget
                    .querySelector<HTMLButtonElement>(`#profile-${nextTab}-tab`)
                    ?.focus()
                }}
              >
                {listingTabs.map((tab) => (
                  <button
                    key={tab}
                    id={`profile-${tab}-tab`}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    aria-controls={`profile-${tab}-panel`}
                    tabIndex={activeTab === tab ? 0 : -1}
                    onClick={() => setActiveTab(tab)}
                    className="border-b-2 border-transparent pb-4 text-sm font-bold text-black/40 transition hover:text-black aria-selected:border-deep-accent aria-selected:text-deep-accent"
                  >
                    {tab === "articles"
                      ? listingsQuery.loading
                        ? t("profile.statsListings")
                        : t("profile.tabListings", { count: totalListings })
                      : t("pendingListings.title")}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            id="profile-articles-panel"
            role="tabpanel"
            aria-labelledby="profile-articles-tab"
            tabIndex={0}
            hidden={activeTab !== "articles"}
          >
            {listingsQuery.error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-black/10 bg-white p-5"
              >
                <p>{t("search.loadError")}</p>
                <button
                  type="button"
                  className="mt-3 font-bold text-deep-accent"
                  onClick={() => void listingsQuery.refetch()}
                >
                  {t("errors.retry")}
                </button>
              </div>
            )}
            <ListingGrid
              listings={listings}
              isLoading={listingsQuery.loading}
              columns={profileListingColumns}
              emptyMessage={t("profile.emptyListings")}
              onRelist={openRelist}
              relistDisabled={relisting}
            />
            {!listingsQuery.error && (
              <Pagination
                currentPage={page + 1}
                totalPages={listingsQuery.data?.totalPages ?? 0}
                onPageChange={(page) => setPage(page - 1)}
                isLoading={listingsQuery.loading}
              />
            )}
            {!listingsQuery.loading &&
              !listingsQuery.error &&
              listings.length === 0 && (
                <div className="mt-6 text-center">
                  <Link
                    href="/listings/new"
                    className="inline-block bg-[#ff5d39] text-white px-8 py-4 rounded-full font-bold hover:bg-[#e94422] transition"
                  >
                    {t("profile.sellFirst")}
                  </Link>
                </div>
              )}
          </div>
          <div
            id="profile-pending-panel"
            role="tabpanel"
            aria-labelledby="profile-pending-tab"
            tabIndex={0}
            hidden={activeTab !== "pending"}
          >
            {activeTab === "pending" && (
              <PendingListings columns={profileListingColumns} />
            )}
          </div>
        </div>

        <aside className="order-1 w-full lg:w-80 xl:w-96 shrink-0 lg:order-2 lg:sticky lg:top-24">
          <div className="bg-white rounded-[2rem] p-6 sm:p-8 shadow-sm border border-black/5">
            <div className="flex flex-col sm:flex-row lg:flex-col items-center sm:items-start lg:items-center text-center sm:text-left lg:text-center gap-5 sm:gap-6">
              <div className="flex flex-col items-center sm:items-start lg:items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setImageModalOpen(true)}
                  aria-label={t("settings.changeImage")}
                  className="relative group rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep-accent"
                >
                  <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden border-[#f7f3ea]">
                    <ProfileAvatar
                      src={getProfileImageUrl(imageKey)}
                      firstName={profile.firstName}
                      lastName={profile.lastName}
                      size="xl"
                      alt={t("profile.avatarAlt", {
                        name: `${profile.firstName} ${profile.lastName}`,
                      })}
                    />
                  </div>
                  <span className="absolute bottom-0 right-0 bg-white p-2 rounded-full shadow-md border border-black/5 group-hover:bg-[#f7f3ea] transition">
                    <CameraIcon className="h-5 w-5" />
                  </span>
                </button>
                <p className="w-[90%] text-black/60 font-medium text-sm sm:text-base break-words">
                  {profile.bio || t("profile.noBio")}
                </p>
              </div>

              <div className="flex-1 min-w-0 w-full">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight mb-2 break-words">
                  {profile.firstName} {profile.lastName}
                </h1>
                <ProfileCity
                  city={profile.cityName}
                  className="mb-4 justify-center text-sm font-medium sm:justify-start lg:justify-center"
                />
                <div className="flex flex-wrap items-center justify-center sm:justify-start lg:justify-center gap-3 mb-4">
                  <Link
                    href="/settings"
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-black/10 text-sm font-bold hover:bg-black/5 transition"
                  >
                    <SettingsIcon className="h-4 w-4 shrink-0" />{" "}
                    {t("profile.editProfile")}
                  </Link>
                  <Link
                    href="/favorites"
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-black/10 text-sm font-bold hover:bg-black/5 transition"
                  >
                    <HeartIcon
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    {t("header.favorites")}
                  </Link>
                </div>
                <div className="pt-3 border-t border-black/10 text-sm">
                  <div>
                    {listingsQuery.loading ? (
                      <Skeleton className="inline-block h-4 w-5 align-middle" />
                    ) : (
                      <span className="font-bold">{totalListings}</span>
                    )}{" "}
                    <span className="text-black/50">
                      {t("profile.statsListings")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
