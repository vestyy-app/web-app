"use client"
// Helper to handle both mock data and real API Listing
// A server-rendered image can fail before hydration attaches onError.
import { PinIcon, ClockIcon } from "@/components/shared/Icons"
import FavoriteButton from "@/components/shared/FavoriteButton"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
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
  const [failedImages, setFailedImages] = useState<string[]>([])
  const imageRef = useRef<HTMLImageElement>(null)
  const displaySize =
    "sizeNames" in product
      ? product.sizeNames?.join(", ") || ""
      : (product as any).size || ""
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
    "userId" in product
      ? (product as any).seller || t("common.seller")
      : (product as any).seller
  const sellerFirstName =
    "sellerFirstName" in product ? product.sellerFirstName : undefined
  const sellerLastName =
    "sellerLastName" in product ? product.sellerLastName : undefined
  const sellerProfileImageKey =
    "sellerProfileImageKey" in product
      ? product.sellerProfileImageKey
      : undefined
  const sellerAvatarSrc = getProfileImageUrl(sellerProfileImageKey)
  const sellerName = sellerFirstName
    ? [sellerFirstName, sellerLastName].filter(Boolean).join(" ")
    : displaySeller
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
        <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-[#e9ecf0] sm:size-20">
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
          <p className="mt-1 text-sm font-bold">{displayPrice}</p>
          <p className="mt-1 truncate text-xs text-black/50">
            {[
              product.condition && t(`conditions.${product.condition}.label`),
              displayCities,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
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
    <article className="group relative min-w-0">
      <div
        className={`relative ${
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
      <div className="pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className={compactText ? "h-10" : "h-12"}>
              <h3
                className={`line-clamp-2 break-words font-bold ${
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
            </div>
            {compactText && (
              <strong className="mt-1 block text-sm">{displayPrice}</strong>
            )}
            <div className="mt-2 flex h-3 items-center gap-1.5 overflow-hidden">
              {product.colors?.map((color, index) => (
                <span
                  key={index}
                  className="h-3 w-3 shrink-0 rounded-full border border-black/15 shadow-sm"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
            <p className="mt-1 h-4 truncate text-xs leading-4 text-black/50">
              {product.condition && t(`conditions.${product.condition}.label`)}
            </p>
            <p
              className="mt-1 h-4 truncate text-xs leading-4 text-black/50"
              title={displaySize || undefined}
            >
              {displaySize}
            </p>
          </div>
          {!compactText && <strong className="shrink-0">{displayPrice}</strong>}
        </div>
        <div className="mt-4 grid grid-cols-2 items-center gap-2 border-t border-black/10 pt-3 text-[11px] text-black/55">
          <span className="flex items-center gap-1.5 min-w-0">
            <ProfileAvatar
              src={sellerAvatarSrc}
              firstName={sellerFirstName ?? undefined}
              lastName={sellerLastName ?? undefined}
              size="sm"
              className="h-7 w-7 text-[10px]"
            />
            <span className="truncate">{sellerName}</span>
          </span>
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
