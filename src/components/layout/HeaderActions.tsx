"use client"

import { HeaderUserSkeleton } from "./HeaderSkeletons"
import MenuTooltip from "./MenuTooltip"

import Link from "next/link"
import StoreSwitcher from "./StoreSwitcher"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import {
  UserIcon,
  UploadIcon,
  MenuIcon,
  CloseIcon,
  HeartIcon,
} from "@/components/shared/Icons"
import NotificationBell from "./NotificationBell"
import MessagesLink from "./MessagesLink"
import OffersLink from "./OffersLink"
import CountBadge from "@/components/shared/CountBadge"
import { useRealtimeChat } from "@/components/shared/RealtimeProvider"
import UserDropdown from "./UserDropdown"
import { headerActionClassName, headerPillClassName } from "./header-styles"
import type { AccountDisplayName } from "@/lib/api/schemas"

import type { ProStore } from "@/lib/api/store-schemas"

interface HeaderActionsProps {
  accountLoading: boolean
  accountError: boolean
  onAccountRetry: () => void
  activeStore?: Pick<ProStore, "shopName" | "slug" | "profileImageKey"> | null
  authenticated: boolean
  searchFocused?: boolean
  accountType?: "REGULAR" | "PRO"
  activeIdentity?: string
  displayName?: AccountDisplayName
  mobileOpen: boolean
  onMenuToggle: () => void
}

export default function HeaderActions({
  authenticated,
  accountLoading,
  accountError,
  onAccountRetry,
  searchFocused = false,
  accountType,
  activeIdentity,
  activeStore,
  displayName,
  mobileOpen,
  onMenuToggle,
}: HeaderActionsProps) {
  const t = useTranslations()
  const pathname = usePathname()
  const { unreadCount } = useRealtimeChat()
  return (
    <nav
      aria-label={t("header.mainActionsAria")}
      className="ms-auto flex shrink-0 items-center gap-1.5 lg:gap-2"
    >
      {accountLoading ? (
        <HeaderUserSkeleton />
      ) : accountError ? (
        <>
          <button
            type="button"
            onClick={onAccountRetry}
            className={headerPillClassName}
          >
            {t("favorites.retry")}
          </button>
          {authenticated && <StoreSwitcher activeIdentity={activeIdentity} />}
        </>
      ) : (
        <>
          {authenticated && (
            <div
              data-header-search-actions
              aria-hidden={searchFocused}
              inert={searchFocused}
              className={`grid transition-[grid-template-columns,opacity] duration-300 ease-out motion-reduce:transition-none ${
                searchFocused
                  ? "grid-cols-[0fr] opacity-0"
                  : "grid-cols-[1fr] opacity-100"
              }`}
            >
              <div
                className={`min-w-0 ${
                  searchFocused ? "overflow-hidden" : "overflow-visible"
                }`}
              >
                <div className="flex w-max items-center gap-1.5 lg:gap-2">
                  <OffersLink />
                  {!activeStore && (
                    <MenuTooltip label={t("header.favorites")}>
                      <Link
                        href="/favorites"
                        aria-label={t("header.favorites")}
                        aria-current={
                          pathname === "/favorites" ? "page" : undefined
                        }
                        className={headerActionClassName}
                        onClick={mobileOpen ? onMenuToggle : undefined}
                      >
                        <HeartIcon className="size-5" aria-hidden="true" />
                      </Link>
                    </MenuTooltip>
                  )}
                  <MessagesLink />
                  <NotificationBell
                    onOpen={mobileOpen ? onMenuToggle : undefined}
                  />
                </div>
              </div>
            </div>
          )}
          <span
            aria-hidden="true"
            className="mx-1 hidden h-6 w-px bg-primary/10 lg:block"
          />
          {authenticated ? (
            <div className="hidden lg:block">
              <UserDropdown
                displayName={displayName}
                accountType={accountType}
                activeStore={activeStore}
              />
            </div>
          ) : (
            <Link
              href="/auth"
              className={`${headerPillClassName} flex h-10 min-w-10 items-center justify-center gap-2 whitespace-nowrap px-2 text-xs font-semibold text-primary/75 sm:px-3 lg:h-11 lg:pt-0.5 lg:text-sm`}
            >
              <UserIcon
                aria-hidden="true"
                className="size-4 min-[380px]:hidden sm:block"
              />
              <span className="max-[380px]:sr-only">{t("header.login")}</span>
            </Link>
          )}
          {authenticated && <StoreSwitcher activeIdentity={activeIdentity} />}
          {!authenticated && (
            <Link
              href="/auth?mode=register"
              className={`${headerPillClassName} hidden h-11 items-center px-3 text-sm font-semibold text-primary/75 lg:flex`}
            >
              {t("header.createAccount")}
            </Link>
          )}
        </>
      )}
      <MenuTooltip label={t("header.sell")}>
        <Link
          data-tour="sell"
          href={authenticated ? "/listings/new" : "/auth"}
          className="ms-1 flex h-10 shrink-0 items-center gap-2 rounded-full bg-accent px-2.5 min-[380px]:px-4 text-xs font-bold text-white shadow-sm shadow-accent/15 transition hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:h-11 lg:px-5 lg:text-sm"
        >
          <UploadIcon
            aria-hidden="true"
            className="hidden size-4 shrink-0 -translate-y-px sm:block"
          />
          <span className="inline-flex min-h-4 translate-y-px items-center leading-none">
            {t("header.sell")}
          </span>
        </Link>
      </MenuTooltip>
      <MenuTooltip
        label={mobileOpen ? t("header.closeMenu") : t("header.openMenu")}
        disabled={mobileOpen}
      >
        <button
          id="header-mobile-toggle"
          type="button"
          aria-label={mobileOpen ? t("header.closeMenu") : t("header.openMenu")}
          aria-expanded={mobileOpen}
          aria-controls="header-mobile-menu"
          onClick={onMenuToggle}
          className={`${headerActionClassName} lg:hidden`}
        >
          {authenticated && <CountBadge count={unreadCount} />}
          {mobileOpen ? (
            <CloseIcon className="size-5" />
          ) : (
            <MenuIcon className="size-5" />
          )}
        </button>
      </MenuTooltip>
    </nav>
  )
}
