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
import { canViewListing } from "@/lib/listing-status"
import ProductCard from "./ProductCard"
import MasonryGrid from "./MasonryGrid"
import type { ListingSummary } from "@/lib/api/schemas"
import { ListingGridSkeleton, ListingRowsSkeleton } from "./ListingSkeletons"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { useState } from "react"
import CategoryGrid from "@/components/home/CategoryGrid"
import Button from "./Button"
import { Shirt, Sparkles } from "lucide-react"
import { OfferIcon } from "./Icons"

interface ListingGridProps {
  listings: ListingSummary[]
  isLoading?: boolean
  columns?: string
  emptyMessage?: string
  savedIds?: string[]
  onToggleSave?: (listing: ListingSummary) => void
  onRelist?: (listing: ListingSummary) => void
  saveDisabled?: boolean
  relistDisabled?: boolean
  compactImages?: boolean
  compactText?: boolean
  layout?: "card" | "row" | "masonry"
}

export default function ListingGrid({
  listings = [],
  isLoading = false,
  columns = "grid-cols-2 lg:grid-cols-4",
  emptyMessage,
  savedIds = [],
  onToggleSave,
  onRelist,
  saveDisabled,
  relistDisabled,
  compactImages = false,
  compactText = false,
  layout = "card",
}: ListingGridProps) {
  const t = useTranslations()

  if (isLoading) {
    if (layout === "row") return <ListingRowsSkeleton />
    return (
      <ListingGridSkeleton
        masonry={layout === "masonry"}
        count={8}
        columns={columns}
        compactImages={compactImages}
      />
    )
  }

  if (!listings || listings.length === 0) {
    if (layout === "masonry") return <EmptyGallery />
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

  const sparse = layout === "masonry" && listings.length <= 3
  const cards = listings.map((listing) => (
    <ProductCard
      key={listing.id}
      sparse={sparse}
      product={listing}
      compactImage={compactImages}
      compactText={compactText}
      layout={layout}
      href={
        canViewListing(listing.status)
          ? listingHref(listing.id, listing.title)
          : undefined
      }
      isSaved={savedIds.includes(listing.id)}
      onToggleSave={onToggleSave && (() => onToggleSave(listing))}
      onRelist={onRelist && (() => onRelist(listing))}
      relistDisabled={relistDisabled}
      saveDisabled={saveDisabled}
    />
  ))

  if (layout === "masonry" && !sparse) return <MasonryGrid>{cards}</MasonryGrid>

  return (
    <div
      className={
        sparse
          ? "flex flex-wrap items-start gap-3 lg:gap-4"
          : layout === "row"
            ? "grid grid-cols-1"
            : `grid auto-rows-fr ${columns} gap-x-4 gap-y-9 lg:gap-6`
      }
    >
      {cards}
    </div>
  )
}

function EmptyGallery() {
  const t = useTranslations()
  const [expanded, setExpanded] = useState(false)
  return expanded ? (
    <CategoryGrid embedded />
  ) : (
    <Empty className="rounded-2xl bg-paper-2/60 py-14">
      <EmptyHeader>
        <div
          aria-hidden="true"
          className="relative mb-3 grid size-24 place-items-center rounded-full bg-sub-accent text-primary"
        >
          <Shirt className="size-14 -rotate-12 fill-paper" strokeWidth={1.2} />
          <Sparkles
            className="absolute -end-1 top-0 size-7 text-deep-accent"
            strokeWidth={1.5}
          />
        </div>
        <EmptyTitle>
          <h2>{t("listings.empty")}</h2>
        </EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button
          className="rounded-full bg-deep-accent px-6 py-3 text-sm font-bold text-white hover:bg-deep-accent/90"
          onClick={() => setExpanded(true)}
        >
          {t("listings.explore")}
        </Button>
      </EmptyContent>
    </Empty>
  )
}
