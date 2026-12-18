"use client"
// Helper to handle both mock data and real API Listing
// A server-rendered image can fail before hydration attaches onError.
import { PinIcon, ClockIcon } from "@/components/shared/Icons"
import FavoriteButton from "@/components/shared/FavoriteButton"
import { Badge } from "@/components/ui/badge"
import SellerHoverCard from "@/components/shared/SellerHoverCard"
import { TagIcon } from "lucide-react"
import type { Condition, ListingSummary } from "@/lib/api/schemas"
import { getListingImageUrls } from "@/lib/listing-images"
import { getProfileImageUrl } from "@/lib/profile-images"
import { useMetadataLabel } from "@/hooks/use-metadata-label"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

const fallbackImage = "/listing-image-unavailable.png"
const visibleCityLimit = 2

interface ProductCardProps {
  product: ListingSummary | {
    title: string
    size: string
    condition?: Condition
    price: string | number
    city?: string
    cityNames?: string[]
    image: string
    seller: string
    colors?: string[]
  }
  isSaved: boolean
  href?: string
  onToggleSave?: () => void
  saveDisabled?: boolean
  compactImage?: boolean
  compactText?: boolean
  layout?: "card" | "row"
}

export default function ProductCard({
  product,
  isSaved,
  href,
  onToggleSave,
  saveDisabled,
  compactImage = false,
  compactText = false,
  layout = "card",
}: ProductCardProps) {
  const t = useTranslations()
  const label = useMetadataLabel()
  const conditionLabel = product.condition
    ? t(`conditions.${product.condition}.label`)
    : undefined
  const conditionBadge = conditionLabel ? (
    <Badge
      variant="secondary"
      className="min-w-0 max-w-full shrink border-primary/10"
      title={conditionLabel}
    >
      <span className="truncate">{conditionLabel}</span>
    </Badge>
  ) : null
  const [failedImages, setFailedImages] = useState<string[]>([])
  const imageRef = useRef<HTMLImageElement>(null)
  const sizes =
    "sizeNames" in product
      ? (product.sizeNames?.filter(Boolean) ?? [])
      : "size" in product && product.size
        ? [product.size]
        : []
  const displaySize = sizes[0]
  const extraSizes = sizes.slice(1)
  const displayPrice =
    typeof product.price === "number"
      ? `${product.price} ${t("common.currency")}`
      : product.price
  const cityNames = (
    product.cityNames ??
    ("city" in product && product.city ? [product.city] : [])
  ).map(label)
  const displayCities = cityNames
    .slice(0, visibleCityLimit)
    .join(t("productCard.citySeparator"))
  const hiddenCityCount = cityNames.length - visibleCityLimit
  const displaySeller =
    typeof product.seller === "string"
      ? product.seller
      : product.seller?.name || t("common.seller")
  const sellerFirstName =
    "sellerFirstName" in product ? product.sellerFirstName : undefined
  const sellerLastName =
    "sellerLastName" in product ? product.sellerLastName : undefined
  const sellerProfileImageKey =
    "sellerProfileImageKey" in product
      ? product.sellerProfileImageKey
      : undefined
  const sellerAvatarSrc = getProfileImageUrl(sellerProfileImageKey)
  const sellerName =
    ("sellerName" in product ? product.sellerName : undefined) ||
    [sellerFirstName, sellerLastName].filter(Boolean).join(" ") ||
    displaySeller
  const listing = "id" in product ? product : undefined
  const isRefused = listing?.status === "REJECTED_CONTENT"
  const pendingLabel = isRefused
    ? t("pendingListings.refusedBadge")
    : listing?.status === "AWAITING_ASSETS"
      ? t("pendingListings.processingBadge")
      : listing?.status === "PENDING"
        ? t("pendingListings.pendingBadge")
        : undefined
  const imageSource = listing
    ? {
        id: listing.id,
        status: listing.status,
        assetKeys: listing.coverAssetKey ? [listing.coverAssetKey] : [],
      }
    : undefined
  const flatImage = imageSource
    ? getListingImageUrls(imageSource, "thumbnail")[0]
    : undefined
  const imageLayout =
    flatImage && failedImages.includes(flatImage) ? "nested" : "flat"
  const image = imageSource
    ? getListingImageUrls(imageSource, "thumbnail", imageLayout)[0]
    : "image" in product
      ? product.image?.trim()
      : undefined
  const mobileImage = imageSource
    ? getListingImageUrls(imageSource, "mobile", imageLayout)[0]
    : undefined
  const showFallback = !image || failedImages.includes(image)
  const responsive = !showFallback && mobileImage && mobileImage !== image

  useEffect(() => {
    const element = imageRef.current
    if (
      !showFallback &&
      image &&
      element?.complete &&
      element.naturalWidth === 0
    ) {
      setFailedImages((failed) =>
        failed.includes(image) ? failed : [...failed, image],
      )
    }
  }, [image, showFallback])

  const cardImage = (
    <img
      key={image}
      ref={imageRef}
      src={showFallback ? fallbackImage : image}
      srcSet={responsive ? `${mobileImage} 480w, ${image} 960w` : undefined}
      sizes={
        responsive
          ? layout === "row"
            ? "80px"
            : "(max-width: 639px) 50vw, 480px"
          : undefined
      }
      alt={product.title}
      onError={
        showFallback
          ? undefined
          : () => setFailedImages((failed) => [...failed, image])
      }
      className={
        showFallback
          ? "h-full w-full object-contain"
          : "h-full w-full object-cover"
      }
    />
  )
  if (layout === "row") {
    return (
      <article className="group relative flex min-w-0 items-center gap-3 border-b border-black/10 py-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-[#e9ecf0] sm:size-20">
          {cardImage}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 break-words text-sm font-bold leading-5">
            {href ? (
              <Link
                href={href}
                className="after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-deep-accent"
              >
                {product.title}
              </Link>
            ) : (
              product.title
            )}
          </h3>
          <p className="mt-1 text-sm font-bold">
            <TagIcon
              aria-hidden="true"
              className="me-1.5 inline size-[1em] align-[-0.125em] text-primary/30"
            />
            {displayPrice}
          </p>
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            {conditionBadge}
            {displayCities && (
              <span className="min-w-0 truncate text-xs text-black/50">
                {displayCities}
              </span>
            )}
          </div>
        </div>
        {onToggleSave && (
          <FavoriteButton
            title={product.title}
            saved={isSaved}
            onToggle={onToggleSave}
            disabled={saveDisabled}
            compact
            placement="inline"
          />
        )}
      </article>
    )
  }
  return (
    <article className="group relative flex min-w-0 flex-col">
      <div
        className={`relative shrink-0 rounded-2xl ${
          compactImage ? "aspect-square" : "aspect-[4/5]"
        } overflow-hidden ${showFallback ? "bg-[#e9ecf0]" : "bg-[#e9e4d9]"}`}
      >
        {cardImage}
        {pendingLabel && (
          <span
            className={`pointer-events-none absolute start-3 top-3 z-[2] inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold shadow-sm ${
              isRefused
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-primary/15 bg-sub-accent text-primary"
            }`}
          >
            {!isRefused && (
              <ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{pendingLabel}</span>
          </span>
        )}
        {onToggleSave && (
          <FavoriteButton
            title={product.title}
            saved={isSaved}
            onToggle={onToggleSave}
            disabled={saveDisabled}
            compact
          />
        )}
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <h3
          className={`w-full shrink-0 line-clamp-2 break-words font-bold ${
            compactText ? "text-sm leading-5" : "leading-6"
          }`}
        >
          {href ? (
            <Link
              href={href}
              className="after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-deep-accent"
            >
              {product.title}
            </Link>
          ) : (
            product.title
          )}
        </h3>
        {(conditionBadge || displaySize) && (
          <div className="mt-3 flex h-6 min-w-0 shrink-0 items-center gap-2">
            {conditionBadge}
            {displaySize && (
              <Badge
                variant="outline"
                className="min-w-0 max-w-full shrink"
                title={displaySize}
              >
                <span className="truncate">{displaySize}</span>
              </Badge>
            )}
            {extraSizes.length > 0 && (
              <Badge
                variant="outline"
                className="shrink-0 tabular-nums"
                title={extraSizes.join(", ")}
                aria-label={t("productCard.moreSizes", {
                  count: extraSizes.length,
                })}
              >
                +{extraSizes.length}
              </Badge>
            )}
          </div>
        )}
        {Boolean(product.colors?.length) && (
          <div className="mt-3 flex h-3 shrink-0 items-center gap-1.5 overflow-hidden">
            {product.colors?.map((color, index) => (
              <span
                key={index}
                className="size-3 shrink-0 rounded-full border border-black/15 shadow-sm"
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        )}
        <strong
          className={`mt-3 block shrink-0 tabular-nums ${
            compactText ? "text-sm" : "text-base"
          }`}
        >
          <TagIcon
            aria-hidden="true"
            className="me-1.5 inline size-[1em] align-[-0.125em] text-primary/30"
          />
          {displayPrice}
        </strong>
        <div aria-hidden="true" className="min-h-4 flex-1" />
        <div className="grid shrink-0 grid-cols-2 items-center gap-2 border-t border-black/10 pt-3 text-[11px] text-black/55">
          <SellerHoverCard
            userId={listing?.userId}
            storeId={listing?.storeId}
            slug={listing?.sellerSlug}
            name={sellerName}
            joinedAt={listing?.sellerJoinedDate}
            location={listing?.sellerLocation}
            firstName={sellerFirstName}
            lastName={sellerLastName}
            avatarSrc={sellerAvatarSrc}
          />
          {displayCities && (
            <span
              className="flex min-w-0 items-center justify-end gap-1"
              title={cityNames.join(t("productCard.citySeparator"))}
            >
              <PinIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {displayCities}
                {hiddenCityCount > 0 && (
                  <>
                    {" "}
                    <span className="whitespace-nowrap">
                      {t("productCard.moreCities", { count: hiddenCityCount })}
                    </span>
                  </>
                )}
              </span>
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
