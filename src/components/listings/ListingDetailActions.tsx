"use client"

import { listingHref } from "@/lib/listing-urls"
import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import Modal from "@/components/shared/Modal"
import Button from "@/components/shared/Button"
import { useRealtimeNotifications } from "@/components/shared/RealtimeProvider"
import { ChevronIcon } from "@/components/shared/Icons"
import { getHeaderIdentityAction } from "@/lib/actions/auth"
import { getProfileAction } from "@/lib/actions/profile"
import { useApiQuery } from "@/hooks/use-api-query"
import { useFormatter, useTranslations } from "next-intl"
import OfferFormModal from "@/components/offers/OfferFormModal"
import FavoriteButton from "@/components/shared/FavoriteButton"
import ColorSwatch from "@/components/shared/ColorSwatch"
import { useFavorites } from "@/hooks/use-favorites"
import {
  createOfferAction,
  deleteListingAction,
  markListingSoldAction,
  relistListingAction,
} from "@/lib/actions/listings"
import { isSoldListing } from "@/lib/listing-status"
import { useNotifications } from "@/components/shared/NotificationProvider"
import type { ContactType, Listing } from "@/lib/api/schemas"

export function ListingDetailOffer({
  listingId,
  title,
  deliveryTypes,
  authenticated,
}: {
  listingId: string
  title: string
  deliveryTypes: ContactType[]
  authenticated: boolean
}) {
  const t = useTranslations()
  const router = useRouter()
  const { notify } = useNotifications()
  const [isOpen, setIsOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const { notifications } = useRealtimeNotifications()
  const refusalRevision = notifications
    .filter(
      (item) => item.type === "offer-refused" && item.listingId === listingId,
    )
    .map((item) => item.id)
    .join(",")
  useEffect(() => {
    if (refusalRevision) setSent(false)
  }, [listingId, refusalRevision])

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-disabled={sent || undefined}
        onClick={() => {
          if (!sent) setIsOpen(true)
        }}
        className="rounded-full bg-accent px-5 py-3.5 text-center text-sm font-bold text-white transition hover:brightness-95 aria-disabled:opacity-60"
      >
        {t(sent ? "listingDetail.offerSent" : "listingDetail.sendOffer")}
      </button>
      <p role="status" className="sr-only">
        {sent && t("listingDetail.offerSent")}
      </p>
      {isOpen && (
        <OfferFormModal
          title={t("listingDetail.sendOffer")}
          submitLabel={t("listingDetail.offerSubmit")}
          listingTitle={title}
          deliveryTypes={deliveryTypes}
          authenticated={authenticated}
          onClose={() => setIsOpen(false)}
          onSubmit={(details) => createOfferAction({ listingId, ...details })}
          onUnavailable={() => {
            setIsOpen(false)
            notify.error(t("listingDetail.offerUnavailable"))
            router.refresh()
          }}
          onSaved={() => {
            setIsOpen(false)
            setSent(true)
          }}
        />
      )}
    </>
  )
}

export function ListingDetailValues({
  label,
  values,
  swatches,
}: {
  label: string
  values: string[]
  swatches?: boolean
}) {
  const t = useTranslations("listingDetail")
  const format = useFormatter()
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const previewLimit = swatches ? 5 : 3
  const visible = expanded ? values : values.slice(0, previewLimit)

  if (!values.length) return null

  return (
    <div className="grid grid-cols-2 gap-3 py-2">
      <dt className="text-primary/70">{label}</dt>
      <dd className="min-w-0">
        {swatches ? (
          <ul id={id} className="flex flex-wrap gap-2">
            {visible.map((color) => (
              <li key={color}>
                <ColorSwatch color={color} className="size-6 border-black/20" />
              </li>
            ))}
          </ul>
        ) : (
          <span id={id} className="break-words font-bold">
            {format.list(visible, { type: "unit" })}
          </span>
        )}
        {values.length > previewLimit && (
          <button
            type="button"
            aria-controls={id}
            aria-expanded={expanded}
            className="mt-1 block text-xs font-bold text-deep-accent hover:underline"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? t("showLess") : t("showAll", { count: values.length })}
          </button>
        )}
      </dd>
    </div>
  )
}

export function ListingDetailFavorite({
  listing,
  authenticated,
}: {
  listing: Listing
  authenticated: boolean
}) {
  const t = useTranslations()
  const favorites = useFavorites(authenticated, [listing])
  const saved = favorites.savedIds.includes(listing.id)
  if (favorites.error) {
    return (
      <div role="status" className="flex flex-wrap gap-3 text-sm">
        <span>{t("favorites.loadError")}</span>
        <button
          type="button"
          className="font-bold text-deep-accent hover:underline"
          onClick={() => void favorites.refetch()}
        >
          {t("favorites.retry")}
        </button>
      </div>
    )
  }

  return (
    <FavoriteButton
      title={listing.title}
      saved={saved}
      loginRequired={!authenticated}
      disabled={favorites.loading || favorites.saving}
      onToggle={() => void favorites.toggle(listing)}
    />
  )
}

export function ListingDetailActions({
  listing,
  deliveryTypes,
  authenticated,
}: {
  deliveryTypes: ContactType[]
  listing: Listing
  authenticated: boolean
}) {
  const profile = useApiQuery(getProfileAction, {
    enabled: authenticated,
    loading: false,
  })
  const identity = useApiQuery(getHeaderIdentityAction, {
    enabled: authenticated,
    deps: [authenticated],
    loading: false,
  })
  const canManage = Boolean(
    authenticated &&
      identity.data &&
      (listing.storeId
        ? identity.data.storeId === listing.storeId
        : !identity.data.storeId &&
          listing.userId &&
          profile.data?.id === listing.userId),
  )
  if (authenticated && (profile.loading || identity.loading)) return null
  if (canManage) return <ListingDetailManage listing={listing} />
  return (
    <>
      {!isSoldListing(listing.status) && deliveryTypes.length > 0 && (
        <ListingDetailOffer
          listingId={listing.id}
          title={listing.title}
          deliveryTypes={deliveryTypes}
          authenticated={authenticated}
        />
      )}
      <ListingDetailFavorite listing={listing} authenticated={authenticated} />
    </>
  )
}

function ListingDetailManage({ listing }: { listing: Listing }) {
  const t = useTranslations("listingDetail")
  const common = useTranslations("common")
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] =
    useState<"delete" | "sold" | "relist" | null>(null)
  const [busy, setBusy] = useState<"delete" | "sold" | "relist" | null>(null)
  const [error, setError] =
    useState<"delete" | "sold" | "relist" | "unavailable" | null>(null)
  const [status, setStatus] = useState(listing.status)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  const sold = isSoldListing(status)
  const saving = busy !== null
  const errorMessage =
    error === "unavailable"
      ? t("actionUnavailable")
      : error === "delete"
        ? t("deleteError")
        : error === "sold"
          ? t("markSoldError")
          : error === "relist"
            ? t("relistError")
            : undefined

  useEffect(() => setStatus(listing.status), [listing.status])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("keydown", escape)
    }
  }, [open])

  function restoreFocus() {
    requestAnimationFrame(() => trigger.current?.focus())
  }

  function closeConfirm() {
    if (saving) return
    setConfirming(null)
    setError(null)
    restoreFocus()
  }

  async function remove() {
    if (saving) return
    setBusy("delete")
    setError(null)
    try {
      const result = await deleteListingAction(listing.id)
      if (!result.success) {
        setError(
          result.error.error === "ERR_LISTING_NOT_AVAILABLE"
            ? "unavailable"
            : "delete",
        )
        if (result.error.error === "ERR_LISTING_NOT_AVAILABLE") router.refresh()
        return
      }
      router.push("/profile")
      router.refresh()
    } catch {
      setError("delete")
    } finally {
      setBusy(null)
    }
  }

  async function updateStatus(action: "sold" | "relist") {
    if (saving || confirming !== action) return
    setBusy(action)
    setError(null)
    try {
      const result = await (
        action === "sold" ? markListingSoldAction : relistListingAction
      )(listing.id)
      if (!result.success) {
        if (result.error.error === "ERR_LISTING_NOT_AVAILABLE") {
          setError("unavailable")
          router.refresh()
        } else {
          setError(action)
        }
        return
      }
      setStatus(
        result.data.status ?? (action === "sold" ? "SOLD" : "AVAILABLE"),
      )
      setConfirming(null)
      setError(null)
      restoreFocus()
      router.refresh()
    } catch {
      setError(action)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div
        ref={container}
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
        }}
      >
        <button
          ref={trigger}
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-3.5 text-sm font-bold text-white transition hover:brightness-95"
        >
          {t("manage")}{" "}
          <ChevronIcon
            aria-hidden="true"
            className={`size-4 transition ${open ? "rotate-180" : ""}`}
          />
        </button>
        {open && (
          <div
            id={id}
            className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-black/10 bg-white py-2 shadow-xl"
          >
            <Link
              href={`${listingHref(listing.id, listing.title)}/edit`}
              className="block px-5 py-3 text-sm font-bold hover:bg-background focus-visible:bg-background"
            >
              {t("edit")}
            </Link>
            {sold ? (
              <button
                type="button"
                onClick={() => {
                  setConfirming("relist")
                  setOpen(false)
                  setError(null)
                }}
                className="block w-full px-5 py-3 text-start text-sm font-bold hover:bg-background focus-visible:bg-background"
              >
                {t("relist")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setConfirming("sold")
                  setOpen(false)
                  setError(null)
                }}
                className="block w-full px-5 py-3 text-start text-sm font-bold hover:bg-background focus-visible:bg-background"
              >
                {t("markSold")}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setConfirming("delete")
                setOpen(false)
                setError(null)
              }}
              className="block w-full px-5 py-3 text-start text-sm font-bold text-red-700 hover:bg-red-50 focus-visible:bg-red-50"
            >
              {t("delete")}
            </button>
          </div>
        )}
      </div>
      {confirming === "delete" && (
        <Modal
          title={t("deleteTitle")}
          description={t("deleteDescription", { title: listing.title })}
          onClose={closeConfirm}
          dismissDisabled={saving}
        >
          {errorMessage && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {errorMessage}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              autoFocus
              disabled={saving}
              onClick={closeConfirm}
              className="rounded-full border border-black/10 px-5 py-3 text-sm font-bold disabled:opacity-50"
            >
              {common("cancel")}
            </button>
            <Button
              type="button"
              loading={busy === "delete"}
              disabled={saving}
              onClick={() => void remove()}
              className="rounded-full bg-red-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {t("delete")}
            </Button>
          </div>
        </Modal>
      )}
      {confirming === "sold" && (
        <Modal
          title={t("markSoldTitle")}
          description={t("markSoldDescription", { title: listing.title })}
          onClose={closeConfirm}
          dismissDisabled={saving}
        >
          {errorMessage && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {errorMessage}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              autoFocus
              disabled={saving}
              onClick={closeConfirm}
              className="rounded-full border border-black/10 px-5 py-3 text-sm font-bold disabled:opacity-50"
            >
              {common("cancel")}
            </button>
            <Button
              type="button"
              loading={busy === "sold"}
              disabled={saving}
              onClick={() => void updateStatus("sold")}
              className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {t("markSold")}
            </Button>
          </div>
        </Modal>
      )}
      {confirming === "relist" && (
        <Modal
          title={t("relistTitle")}
          description={t("relistDescription", { title: listing.title })}
          onClose={closeConfirm}
          dismissDisabled={saving}
        >
          {errorMessage && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {errorMessage}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              autoFocus
              disabled={saving}
              onClick={closeConfirm}
              className="rounded-full border border-black/10 px-5 py-3 text-sm font-bold disabled:opacity-50"
            >
              {common("cancel")}
            </button>
            <Button
              type="button"
              loading={busy === "relist"}
              disabled={saving}
              onClick={() => void updateStatus("relist")}
              className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {t("relist")}
            </Button>
          </div>
        </Modal>
      )}
    </>
  )
}
