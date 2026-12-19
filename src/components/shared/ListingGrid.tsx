"use client"

import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty"
import { listingHref } from "@/lib/listing-urls"
import ProductCard from "./ProductCard"
import type { ListingSummary } from "@/lib/api/schemas"
import { ListingGridSkeleton, ListingRowsSkeleton } from "./ListingSkeletons"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { OfferIcon } from "./Icons"

interface ListingGridProps {
  listings: ListingSummary[]
  isLoading?: boolean
  columns?: string
  emptyMessage?: string
  savedIds?: string[]
  onToggleSave?: (listing: ListingSummary) => void
  saveDisabled?: boolean
  compactImages?: boolean
  compactText?: boolean
  layout?: "card" | "row"
}

export default function ListingGrid({
  listings = [],
  isLoading = false,
  columns = "grid-cols-2 lg:grid-cols-4",
  emptyMessage,
  savedIds = [],
  onToggleSave,
  saveDisabled,
  compactImages = false,
  compactText = false,
  layout = "card",
}: ListingGridProps) {
  const t = useTranslations()

  if (isLoading) {
    if (layout === "row") return <ListingRowsSkeleton />
    return (
      <ListingGridSkeleton
        count={8}
        columns={columns}
        compactImages={compactImages}
      />
    )
  }

  if (!listings || listings.length === 0) {
    return (
      <Empty className="border border-primary/10 bg-paper py-12 md:py-16">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-paper-2 text-ink">
            <OfferIcon />
          </EmptyMedia>
          {emptyMessage ? (
            <EmptyDescription>{emptyMessage}</EmptyDescription>
          ) : (
            <>
              <EmptyTitle>
                <h2>{t("listings.empty")}</h2>
              </EmptyTitle>
              <EmptyDescription>
                {t("listings.emptyDescription")}
              </EmptyDescription>
            </>
          )}
        </EmptyHeader>
        {!emptyMessage && (
          <EmptyContent>
            <Link
              href="/listings/new"
              className="inline-flex items-center justify-center rounded-full bg-deep-accent px-6 py-3 text-sm font-bold text-white transition hover:bg-deep-accent/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep-accent"
            >
              {t("listings.addProduct")}
            </Link>
          </EmptyContent>
        )}
      </Empty>
    )
  }

  return (
    <div
      className={
        layout === "row"
          ? "grid grid-cols-1"
          : `grid auto-rows-fr ${columns} gap-x-4 gap-y-9 lg:gap-6`
      }
    >
      {listings.map((listing) => (
        <ProductCard
          key={listing.id}
          product={listing}
          compactImage={compactImages}
          compactText={compactText}
          layout={layout}
          href={
            !listing.status ||
            listing.status === "AVAILABLE" ||
            listing.status === "SOLD"
              ? listingHref(listing.id, listing.title)
              : undefined
          }
          isSaved={savedIds.includes(listing.id)}
          onToggleSave={onToggleSave && (() => onToggleSave(listing))}
          saveDisabled={saveDisabled}
        />
      ))}
    </div>
  )
}
