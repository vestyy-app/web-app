"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { useFormatter, useTranslations } from "next-intl"
import { CalendarDays, MapPin, Pencil, Phone } from "lucide-react"
import SocialIcon from "@/components/shared/SocialIcon"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import SearchResults from "@/components/listings/SearchResults"
import Pagination from "@/components/shared/Pagination"
import { useApiQuery } from "@/hooks/use-api-query"
import { getStoreProfileAccessAction } from "@/lib/actions/stores"
import { getStoreImageUrl } from "@/lib/store-images"
import { isAuthenticated } from "@/lib/auth"
import type { StoreDetails } from "@/lib/api/store-schemas"
import type { ListingSummary } from "@/lib/api/schemas"
import { storeWeekdays } from "@/lib/store-profile"
import StoreProfileEditDialog, {
  type StoreProfileEditTarget,
} from "./StoreProfileEditDialog"

export default function StoreProfile({
  initialStore,
  listings,
  currentPage,
  pageLinks,
  authenticated: initialAuth,
}: {
  initialStore: StoreDetails
  listings: {
    items: ListingSummary[]
    totalElements: number
    totalPages: number
  } | null
  currentPage: number
  pageLinks: Record<number, string>
  authenticated: boolean
}) {
  const t = useTranslations("storeProfile")
  const fields = useTranslations("proOnboarding")
  const format = useFormatter()
  const [store, setStore] = useState(initialStore)
  const [authenticated, setAuthenticated] = useState(initialAuth)
  const [failedCover, setFailedCover] = useState<string | null>(null)
  const [editing, setEditing] = useState<StoreProfileEditTarget | null>(null)
  useEffect(() => setStore(initialStore), [initialStore])
  useEffect(() => {
    const update = () => {
      setAuthenticated(isAuthenticated())
      setEditing(null)
    }
    update()
    window.addEventListener("vestio:auth-changed", update)
    return () => window.removeEventListener("vestio:auth-changed", update)
  }, [])
  const access = useApiQuery(() => getStoreProfileAccessAction(store.id), {
    enabled: authenticated,
    deps: [authenticated, store.id],
    loading: false,
  })
  useEffect(() => {
    const refresh = () => {
      if (isAuthenticated()) void access.refetch()
    }
    window.addEventListener("vestyy:stores-changed", refresh)
    window.addEventListener("focus", refresh)
    return () => {
      window.removeEventListener("vestyy:stores-changed", refresh)
      window.removeEventListener("focus", refresh)
    }
  }, [access.refetch])
  const role = authenticated ? access.data?.role : null
  const canEdit = role === "OWNER"
  useEffect(() => {
    if (!canEdit) setEditing(null)
  }, [canEdit])
  const words = store.shopName.trim().split(/\s+/)
  const cover = getStoreImageUrl(store.coverImageKey)
  const edit = (
    target: StoreProfileEditTarget,
    label: string,
    className = "",
  ) =>
    canEdit ? (
      <button
        type="button"
        onClick={() => setEditing(target)}
        aria-label={t("editField", { field: label })}
        className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/10 bg-white text-primary/65 transition hover:bg-background hover:text-accent focus-visible:outline-2 focus-visible:outline-accent ${className}`}
      >
        <Pencil className="size-4" aria-hidden="true" />
      </button>
    ) : null
  const row = (icon: ReactNode, value: ReactNode, pencil: ReactNode) => (
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className="mt-2.5 shrink-0 text-primary/50">
        {icon}
      </span>
      <div className="min-w-0 flex-1 pt-2 text-sm leading-relaxed text-primary/70">
        {value}
      </div>
      {pencil}
    </div>
  )
  return (
    <div className="space-y-6">
      <div className="relative h-40 overflow-hidden rounded-2xl border border-primary/10 bg-primary/5 sm:h-56 lg:h-64">
        {cover && failedCover !== cover && (
          <img
            src={cover}
            onError={() => setFailedCover(cover)}
            alt={t("coverAlt", { name: store.shopName })}
            className="size-full object-cover"
          />
        )}
        {edit("cover", t("coverPicture"), "absolute end-4 top-4 shadow-sm")}
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-10">
        <aside className="relative min-w-0 space-y-5 lg:sticky lg:top-6">
          <div className="max-lg:flex max-lg:items-start max-lg:gap-4">
            <div className="relative -mt-24 ms-5 w-fit shrink-0 lg:ms-0">
              <ProfileAvatar
                src={getStoreImageUrl(store.profileImageKey)}
                alt={store.shopName}
                firstName={words[0]}
                lastName={words.slice(1).join(" ")}
                size="xl"
                className="h-28 w-28 border-4 border-background bg-white text-4xl sm:h-36 sm:w-36 sm:text-5xl lg:h-52 lg:w-52 lg:text-6xl [&_[data-slot=avatar-fallback]]:bg-white"
              />
              {edit(
                "profile",
                t("profilePicture"),
                "absolute bottom-1 end-1 shadow-sm",
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1 pt-1 lg:pt-0 lg:space-y-2">
              <div className="flex items-start gap-2">
                <h1 className="min-w-0 flex-1 break-words text-2xl font-black tracking-tight sm:text-3xl">
                  {store.shopName}
                </h1>
                {edit("shopName", fields("fields.shopName"))}
              </div>
              <p className="break-all text-sm text-primary/50">@{store.slug}</p>
              {role && (
                <span className="inline-flex rounded-full border border-primary/15 px-2.5 py-1 text-xs font-semibold text-primary/65">
                  {fields(role === "OWNER" ? "owner" : "manager")}
                </span>
              )}
              <div className="mt-2 lg:mt-0">
                <div className="flex items-start gap-2 lg:hidden">
                  <p className="min-w-0 flex-1 whitespace-pre-line break-words text-sm leading-relaxed text-primary/70">
                    {store.description || t("noDescription")}
                  </p>
                  {edit("description", fields("fields.description"))}
                </div>
              </div>
            </div>
          </div>
          {canEdit && (
            <Link
              href={`/stores/${encodeURIComponent(store.slug)}/settings`}
              className="flex min-h-10 items-center justify-center rounded-xl border border-primary/15 bg-white px-4 py-2 text-sm font-semibold hover:bg-primary/5"
            >
              {t("manageStore")}
            </Link>
          )}
          <div className="space-y-3 border-t border-primary/10 pt-4">
            {row(
              <MapPin className="size-4" />,
              store.includeLocation
                ? [store.address, store.city, store.postalCode]
                    .filter(Boolean)
                    .join(", ")
                : t("noLocation"),
              edit("location", t("location")),
            )}
            {(store.phone || canEdit) &&
              row(
                <Phone className="size-4" />,
                store.phone ? <bdi>{store.phone}</bdi> : t("notAdded"),
                edit("phone", fields("fields.phone")),
              )}
            {store.createdAt &&
              row(
                <CalendarDays className="size-4" />,
                fields("createdOn", {
                  date: format.dateTime(new Date(store.createdAt), {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  }),
                }),
                null,
              )}
          </div>
          <div className="space-y-3 border-t border-primary/10 pt-4">
            {(["website", "instagram", "facebook", "tiktok"] as const).map(
              (key) =>
                (store[key] || canEdit) && (
                  <div key={key} className="flex items-start gap-3">
                    <SocialIcon
                      platform={key}
                      className="mt-2.5 size-4 shrink-0 text-primary/50"
                    />
                    <div className="min-w-0 flex-1 pt-1.5 text-sm">
                      <span className="block text-xs font-semibold text-primary/50">
                        {fields(`fields.${key}`)}
                      </span>
                      {store[key] && /^https?:\/\//i.test(store[key]) ? (
                        <a
                          href={store[key]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="break-all text-primary/75 hover:text-accent hover:underline"
                        >
                          {store[key]
                            .replace(/^https?:\/\//i, "")
                            .replace(/\/$/, "")}
                        </a>
                      ) : (
                        <span className="text-primary/50">{t("notAdded")}</span>
                      )}
                    </div>
                    {edit(key, fields(`fields.${key}`))}
                  </div>
                ),
            )}
          </div>
        </aside>
        <div className="min-w-0 space-y-6">
          <section className="hidden space-y-4 rounded-2xl border border-primary/10 bg-white/60 p-5 sm:p-6 lg:block">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{t("about")}</h2>
              {edit("description", fields("fields.description"))}
            </div>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-primary/70">
              {store.description || t("noDescription")}
            </p>
          </section>
          <section className="space-y-4 rounded-2xl border border-primary/10 bg-white/60 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{t("hours")}</h2>
              {edit("hours", t("hours"))}
            </div>
            {store.includeOpeningHours ? (
              <dl className="space-y-2 text-sm">
                {storeWeekdays.map((day) => (
                  <div
                    key={day}
                    className="flex flex-wrap justify-between gap-x-4 gap-y-1"
                  >
                    <dt className="text-primary/65">
                      {fields(`hours.days.${day}`)}
                    </dt>
                    <dd className="font-semibold" dir="auto">
                      {store.openingHours[day]?.enabled
                        ? `${store.openingHours[day].opensAt?.slice(0, 5)} – ${store.openingHours[day].closesAt?.slice(0, 5)}`
                        : t("closed")}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-primary/60">{t("noHours")}</p>
            )}
          </section>
          <section className="space-y-5">
            <h2 className="text-xl font-bold">
              {t("listings", { count: listings?.totalElements ?? 0 })}
            </h2>
            {listings ? (
              <>
                <SearchResults
                  listings={listings.items}
                  authenticated={authenticated}
                  emptyMessage={t("emptyListings")}
                  columns="grid-cols-2 xl:grid-cols-3"
                />
                <Pagination
                  currentPage={currentPage}
                  totalPages={listings.totalPages}
                  pageLinks={pageLinks}
                />
              </>
            ) : (
              <p role="alert" className="text-sm text-red-700">
                {t("listingsError")}
              </p>
            )}
          </section>
        </div>
      </div>
      {editing && canEdit && (
        <StoreProfileEditDialog
          key={editing}
          store={store}
          target={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setStore((current) => ({ ...current, ...updated }))
            window.dispatchEvent(new Event("vestyy:stores-changed"))
          }}
        />
      )}
    </div>
  )
}
