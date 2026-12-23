"use client"

import Link from "next/link"
import { useFormatter, useTranslations } from "next-intl"
import { useEffect, useState, type ReactNode } from "react"
import { storeProfileHref } from "@/lib/store-profile"
import { userProfileHref } from "@/lib/user-urls"
import { getPublicProfileAction } from "@/lib/actions/users"
import { getPublicStoreAction } from "@/lib/actions/stores"
import type { StoreDetails } from "@/lib/api/store-schemas"
import { useMetadataLabel } from "@/hooks/use-metadata-label"
import { ArrowUpRightIcon, MapPin } from "lucide-react"
import ProfileCity from "@/components/profile/ProfileCity"
import ProfileAvatar from "./ProfileAvatar"
import { Badge } from "@/components/ui/badge"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card"

export default function SellerHoverCard({
  userId,
  storeId,
  slug,
  name,
  firstName,
  lastName,
  avatarSrc,
  variant = "card",
  subtitle,
  joinedAt: sellerJoinedAt,
  location: sellerLocation,
}: {
  userId?: string | null
  storeId?: string | null
  slug?: string | null
  name: string
  firstName?: string | null
  lastName?: string | null
  avatarSrc?: string
  variant?: "card" | "detail" | "gallery"
  subtitle?: ReactNode
  joinedAt?: string | null
  location?: string | null
}) {
  const t = useTranslations()
  const format = useFormatter()
  const label = useMetadataLabel()
  const [storeDetails, setStoreDetails] = useState<StoreDetails | null>(null)
  const [open, setOpen] = useState(false)
  const [details, setDetails] = useState<{
    userId: string
    slug: string
    joinedAt: string
    city?: string | null
  } | null>(null)
  useEffect(() => {
    if (!open || storeId || !userId || details?.userId === userId) return
    let active = true
    void getPublicProfileAction(slug || userId).then((result) => {
      if (active && result.success)
        setDetails({
          userId,
          slug: result.data.slug,
          joinedAt: result.data.joinedAt,
          city: result.data.city,
        })
    })
    return () => {
      active = false
    }
  }, [open, storeId, userId, slug, details?.userId])
  const currentStore =
    storeDetails?.id === storeId && storeDetails?.slug === slug
      ? storeDetails
      : null
  useEffect(() => {
    if (!open || !storeId || !slug || currentStore) return
    let active = true
    void getPublicStoreAction(slug).then((result) => {
      if (active && result.success && result.data.id === storeId)
        setStoreDetails(result.data)
    })
    return () => {
      active = false
    }
  }, [open, storeId, slug, currentStore])
  const personalDetails =
    !storeId && details?.userId === userId ? details : null
  const joinedAt = storeId
    ? currentStore?.createdAt || sellerJoinedAt
    : sellerJoinedAt || personalDetails?.joinedAt
  const storeCity = currentStore?.includeLocation
    ? currentStore.city?.trim()
    : null
  const storeAddress = currentStore?.includeLocation
    ? [currentStore.address?.trim(), currentStore.postalCode?.trim()]
        .filter(Boolean)
        .join(", ")
    : null
  const profileHref =
    storeId && slug
      ? storeProfileHref(slug)
      : userId
        ? userProfileHref(
            slug ||
              (details?.userId === userId ? details.slug : undefined) ||
              userId,
          )
        : undefined
  const avatarProps = {
    src: avatarSrc,
    firstName: storeId ? name.trim().split(/\s+/)[0] : (firstName ?? undefined),
    lastName: storeId
      ? name.trim().split(/\s+/).slice(1).join(" ")
      : (lastName ?? undefined),
    alt: t("profile.avatarAlt", { name }),
  }
  const identity =
    variant === "gallery" ? (
      <span className="truncate">{name}</span>
    ) : (
      <>
        <ProfileAvatar
          {...avatarProps}
          size="sm"
          className={
            variant === "detail" ? "h-10 w-10 text-sm" : "h-9 w-9 text-xs"
          }
        />
        <span className="min-w-0">
          <span className="block truncate">{name}</span>
          {subtitle && (
            <span className="block text-xs font-normal text-black/50">
              {subtitle}
            </span>
          )}
        </span>
      </>
    )
  const triggerClass =
    variant === "gallery"
      ? "relative z-10 flex max-w-full text-start text-xs text-white/90 hover:underline focus-visible:outline-white"
      : `relative z-10 flex min-w-0 items-center rounded text-start transition hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-accent ${
          variant === "detail"
            ? "gap-3 text-sm font-semibold"
            : "gap-2 text-[13px]"
        }`

  return (
    <HoverCard openDelay={200} closeDelay={150} onOpenChange={setOpen}>
      <HoverCardTrigger asChild>
        {profileHref ? (
          <Link
            href={profileHref}
            className={triggerClass}
            aria-label={t("productCard.openSeller", { name })}
          >
            {identity}
          </Link>
        ) : (
          <button type="button" className={triggerClass}>
            {identity}
          </button>
        )}
      </HoverCardTrigger>
      <HoverCardContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border-primary/5 pt-3 pb-4 shadow-[0_4px_16px_rgb(0_0_0/0.06)]"
      >
        <div className="flex items-center gap-3">
          <ProfileAvatar
            {...avatarProps}
            size="lg"
            className="h-14 w-14 text-base"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div>
              <p className="break-words text-sm leading-tight font-semibold text-primary">
                {name}
              </p>
              {storeId ? (
                (storeCity || storeAddress) && (
                  <div className="mt-1 mb-1 flex items-start gap-1 text-xs leading-snug text-black/60">
                    <MapPin
                      className="mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      {storeCity && (
                        <p className="break-words">{label(storeCity)}</p>
                      )}
                      {storeAddress && (
                        <p className="break-words">{storeAddress}</p>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <ProfileCity
                  city={sellerLocation ?? personalDetails?.city}
                  className="mt-1 mb-1 gap-0.5 text-xs leading-tight"
                />
              )}
              {joinedAt && (
                <p className="text-xs leading-tight text-muted-foreground">
                  {t("productCard.joined", {
                    date: format.dateTime(new Date(joinedAt), {
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    }),
                  })}
                </p>
              )}
            </div>
            {profileHref && (
              <Badge asChild variant="outline" className="max-w-full">
                <Link href={profileHref}>
                  {t("productCard.openProfile")}
                  <ArrowUpRightIcon data-icon="inline-end" aria-hidden="true" />
                </Link>
              </Badge>
            )}
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  )
}
