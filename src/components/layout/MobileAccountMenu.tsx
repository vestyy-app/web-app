"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { BookOpen, Sparkles, Users } from "lucide-react"
import {
  ClockIcon,
  HeartIcon,
  HelpIcon,
  ContactIcon,
  LogOutIcon,
  SettingsIcon,
  UploadIcon,
  UserIcon,
} from "@/components/shared/Icons"
import { BellIcon as AnimatedBellIcon } from "iconimotion"
import OffersLink from "./OffersLink"
import MessagesLink from "./MessagesLink"
import PreferencesModal from "@/components/profile/PreferencesModal"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import StoreSwitcher from "./StoreSwitcher"
import { authApi } from "@/lib/api"
import { getProfileImageUrl } from "@/lib/profile-images"
import { getProUpgradeHref } from "@/lib/pro-upgrade"
import { getStoreImageUrl } from "@/lib/store-images"
import { storeProfileHref } from "@/lib/store-profile"
import { useApiAction } from "@/hooks/use-api-action"
import { clearAuthTracking, notifyAuthChanged } from "@/lib/auth"
import type { ProStore } from "@/lib/api/store-schemas"
import type { AccountDisplayName } from "@/lib/api/schemas"

interface MobileAccountMenuProps {
  displayName?: AccountDisplayName
  accountType?: "REGULAR" | "PRO"
  activeStore?: Pick<ProStore, "shopName" | "slug" | "profileImageKey" | "role"> | null
  activeIdentity?: string
  onNavigate?: () => void
  onOpenNotifications?: () => void
}

export default function MobileAccountMenu({
  displayName,
  accountType,
  activeStore,
  activeIdentity,
  onNavigate,
  onOpenNotifications,
}: MobileAccountMenuProps) {
  const t = useTranslations()
  const router = useRouter()
  const pathname = usePathname()
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false)
  const logout = useApiAction(authApi.logout, {
    onSuccess: () => {
      clearAuthTracking()
      notifyAuthChanged()
      router.push("/auth")
    },
  })

  const name =
    activeStore?.shopName ??
    [displayName?.firstName, displayName?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim()

  const handleLogout = async () => {
    await logout.execute()
    onNavigate?.()
    router.push("/auth")
  }

  const itemClass =
    "flex w-full items-center gap-3 px-4 py-3 text-start text-sm font-semibold text-primary/70 transition-colors hover:bg-background hover:text-deep-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"

  return (
    <div className="w-full">
      {name && (
        <div data-tour="account" className="mb-4 flex items-center gap-3">
          <ProfileAvatar
            src={
              activeStore
                ? getStoreImageUrl(activeStore.profileImageKey)
                : getProfileImageUrl(displayName?.profileImageKey)
            }
            alt={
              activeStore
                ? t("storeProfile.profilePicture")
                : t("settings.profileImage")
            }
            firstName={
              activeStore?.shopName ?? displayName?.firstName ?? undefined
            }
            lastName={
              activeStore ? undefined : (displayName?.lastName ?? undefined)
            }
            size="md"
          />
          <div className="min-w-0">
            <p className="text-xs text-primary/60">{t("userMenu.welcome")}</p>
            <p className="truncate text-sm font-bold text-primary">{name}</p>
          </div>
        </div>
      )}
      <div className="w-full overflow-hidden rounded-2xl border border-primary/10 bg-white">
        <div className="py-2">
          <div className="px-4 py-2">
            <StoreSwitcher
              activeIdentity={activeIdentity ?? activeStore?.shopName}
              displayName={displayName}
              inline
            />
          </div>
          <Link
            href="/listings/new"
            onClick={onNavigate}
            className={`${itemClass} font-bold text-accent`}
          >
            <UploadIcon className="h-5 w-5" aria-hidden="true" />
            <span>{t("header.sell")}</span>
          </Link>
          <OffersLink menu onNavigate={onNavigate} />
          <MessagesLink menu onNavigate={onNavigate} />
          <button
            type="button"
            onClick={() => {
              onNavigate?.()
              onOpenNotifications?.()
            }}
            className={itemClass}
          >
            <AnimatedBellIcon size={20} />
            {t("notifications.title")}
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate?.()
              window.dispatchEvent(new Event("vestyy:open-welcome-tour"))
            }}
            className={itemClass}
          >
            <BookOpen className="h-5 w-5 opacity-70" aria-hidden="true" />
            <span>{t("welcomeTour.replay")}</span>
          </button>
          {!activeStore && accountType === "REGULAR" && (
            <Link
              href={getProUpgradeHref(pathname)}
              onClick={onNavigate}
              onNavigate={(event) => {
                event.preventDefault()
                onNavigate?.()
                router.push(
                  getProUpgradeHref(
                    window.location.pathname +
                      window.location.search +
                      window.location.hash,
                  ),
                )
              }}
              className={`${itemClass} font-bold text-accent`}
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <span>{t("userMenu.upgradeToPro")}</span>
            </Link>
          )}
          <Link
            href={activeStore ? storeProfileHref(activeStore.slug) : "/profile"}
            onClick={onNavigate}
            className={itemClass}
          >
            <UserIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
            <span>
              {t(
                activeStore ? "storeSettings.viewProfile" : "userMenu.profile",
              )}
            </span>
          </Link>
          {!activeStore && (
            <Link href="/favorites" onClick={onNavigate} className={itemClass}>
              <HeartIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
              <span>{t("header.favorites")}</span>
            </Link>
          )}
          <Link
            href="/listings/pending"
            onClick={onNavigate}
            className={itemClass}
          >
            <ClockIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
            <span>{t("pendingListings.title")}</span>
          </Link>
          {activeStore ? (
            <>
              <Link
                href={`${storeProfileHref(activeStore.slug)}/settings`}
                onClick={onNavigate}
                className={itemClass}
              >
                <SettingsIcon
                  className="h-5 w-5 opacity-70"
                  aria-hidden="true"
                />
                <span>{t("storeSettings.title")}</span>
              </Link>
              {activeStore.role === "OWNER" && (
                <Link
                  href={`${storeProfileHref(activeStore.slug)}/settings?tab=team`}
                  onClick={onNavigate}
                  className={itemClass}
                >
                  <Users className="h-5 w-5 opacity-70" aria-hidden="true" />
                  <span>{t("proOnboarding.team")}</span>
                </Link>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsPreferencesOpen(true)}
              className={itemClass}
            >
              <SettingsIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
              <span>{t("userMenu.preferences")}</span>
            </button>
          )}
          <Link href="/faq" onClick={onNavigate} className={itemClass}>
            <HelpIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
            <span>{t("userMenu.help")}</span>
          </Link>
          <Link href="/contact" onClick={onNavigate} className={itemClass}>
            <ContactIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
            <span>{t("userMenu.contact")}</span>
          </Link>
        </div>
        <div className="border-t border-black/5 py-2">
          <button
            type="button"
            onClick={handleLogout}
            className={`${itemClass} text-red-600 hover:bg-red-50`}
          >
            <LogOutIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
            <span>{t("userMenu.logout")}</span>
          </button>
        </div>
      </div>
      <PreferencesModal
        isOpen={isPreferencesOpen}
        onClose={() => setIsPreferencesOpen(false)}
      />
    </div>
  )
}
