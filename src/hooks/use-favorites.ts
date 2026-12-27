"use client"

import { useSessionState } from "@/components/shared/SessionBootstrap"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"
import { useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { useNotifications } from "@/components/shared/NotificationProvider"
import { useApiAction } from "@/hooks/use-api-action"
import { useApiQuery } from "@/hooks/use-api-query"
import { listingsApi, type Listing, type ListingSummary } from "@/lib/api"
import { canAddFavorite } from "@/lib/listing-status"

import { toListingSummary } from "@/lib/listing-summary"

export function useFavorites(
  enabled = true,
  visibleListings?: readonly (Listing | ListingSummary)[],
) {
  const { ready } = useSessionState()
  const t = useTranslations("favorites")
  const { notify } = useNotifications()
  const [listings, setListings] = useState<ListingSummary[]>([])
  const [overrides, setOverrides] = useState<Record<string, boolean>>({})
  const saving = useRef(false)
  const [page, setPage] = useState(0)
  const inline = visibleListings !== undefined
  const savedIds = (visibleListings ?? listings)
    .filter((listing) => overrides[listing.id] ?? listing.liked)
    .map(({ id }) => id)
  const query = useApiQuery<{
    items: ListingSummary[]
    totalPages: number
  }>(
    async () => {
      const result = await listingsApi.favorites(page, DEFAULT_PAGE_SIZE)
      return result.success
        ? {
            success: true,
            data: {
              items: result.data.items,
              totalPages: result.data.totalPages,
            },
          }
        : result
    },
    {
      enabled: enabled && !inline,
      deps: [enabled, page, inline],
      loading: false,
      onSuccess: (result) => {
        setListings(result.items)
        setOverrides({})
        if (!inline && page > 0 && page >= result.totalPages)
          setPage(Math.max(0, result.totalPages - 1))
      },
    },
  )
  const mutation = useApiAction(listingsApi.setFavorite, {
    loading: false,
    errors: {
      ERR_CANNOT_FAVORITE_OWN_LISTING: {
        message: t("ownListing"),
        action: (error) => {
          notify.error(error.message)
        },
      },
      ERR_LISTING_NOT_AVAILABLE: {
        message: t("soldUnavailable"),
        action: (error) => {
          notify.error(error.message)
        },
      },
    },
  })

  async function toggle(listing: Listing | ListingSummary) {
    if (
      !ready ||
      !enabled ||
      (!inline && (!query.data || query.loading || query.error)) ||
      saving.current
    )
      return

    const save = !savedIds.includes(listing.id)
    if (save && !canAddFavorite(listing.status)) {
      notify.error(t("soldUnavailable"))
      return
    }

    saving.current = true
    try {
      const result = await mutation.execute(listing.id, save)
      if (result.success) {
        setOverrides((current) => ({ ...current, [listing.id]: save }))
        if (!inline) {
          setListings((current) =>
            save
              ? [toListingSummary(listing), ...current]
              : current.filter(({ id }) => id !== listing.id),
          )
          if (!save && listings.length === 1 && page > 0) setPage(page - 1)
          else await query.refetch()
        }
      }
    } finally {
      saving.current = false
    }
  }

  return {
    listings,
    page,
    setPage,
    totalPages: query.data?.totalPages ?? 0,
    savedIds,
    loading: query.loading,
    error: query.error,
    refetch: query.refetch,
    saving: mutation.loading || !ready,
    toggle,
  }
}
