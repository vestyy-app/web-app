"use client"

import Link from "next/link"
import { useFormatter, useTranslations } from "next-intl"
import { useEffect, useState, type ReactNode } from "react"
import { userProfileHref } from "@/lib/user-urls"
import { getPublicProfileAction } from "@/lib/actions/users"
import { ArrowUpRightIcon } from "lucide-react"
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
  slug,
  name,
  firstName,
  lastName,
  avatarSrc,
  variant = "card",
  subtitle,
}: {
  userId?: string | null
  slug?: string | null
  name: string
  firstName?: string | null
  lastName?: string | null
  avatarSrc?: string
  variant?: "card" | "detail"
  subtitle?: ReactNode
}) {
  const t = useTranslations()
  const format = useFormatter()
  const [open, setOpen] = useState(false)
  const [details, setDetails] = useState<{
    userId: string
    slug: string
    joinedAt: string
    city?: string | null
  } | null>(null)
  useEffect(() => {
    if (!open || !userId || details?.userId === userId) return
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
  }, [open, userId, slug, details?.userId])
  const joinedAt = details?.userId === userId ? details?.joinedAt : undefined
  const profileHref = userId
    ? userProfileHref(
        slug ||
          (details?.userId === userId ? details.slug : undefined) ||
          userId,
      )
    : undefined
  const avatarProps = {
    src: avatarSrc,
    firstName: firstName ?? undefined,
    lastName: lastName ?? undefined,
    alt: t("profile.avatarAlt", { name }),
  }
  const identity = (
    <>
      <ProfileAvatar
        {...avatarProps}
        size="sm"
        className={
          variant === "detail" ? "h-8 w-8 text-xs" : "h-7 w-7 text-[10px]"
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
  const triggerClass = `relative z-10 flex min-w-0 items-center rounded text-start transition hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-accent ${
    variant === "detail" ? "gap-2 text-sm font-semibold" : "gap-1.5"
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
              <ProfileCity
                city={details?.userId === userId ? details?.city : null}
                className="mt-1 mb-1 gap-0.5 text-xs leading-tight"
              />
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
