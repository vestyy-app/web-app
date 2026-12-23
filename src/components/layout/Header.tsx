"use client"

import { useMetadataLabel } from "@/hooks/use-metadata-label"
import { useState, useEffect, useRef } from "react"
import {
  ArrowIcon,
  ChevronIcon,
  PinIcon,
  CloseIcon,
} from "@/components/shared/Icons"
import { MessagesIcon as AnimatedMessagesIcon } from "iconimotion"
import { useNotificationsPanel } from "@/components/notifications/NotificationsPanelProvider"
import HeaderActions from "@/components/layout/HeaderActions"
import MobileAccountMenu from "@/components/layout/MobileAccountMenu"
import LanguageSwitcher from "@/components/layout/LanguageSwitcher"
import { useAccountIdentity } from "@/components/shared/AccountIdentityProvider"
import { useSessionState } from "@/components/shared/SessionBootstrap"
import { readAccountDisplayName } from "@/lib/auth"
import { profileApi } from "@/lib/api"
import { useApiQuery } from "@/hooks/use-api-query"
import { useTranslations } from "next-intl"
import Link from "next/link"
import Image from "next/image"
import { HugeiconsIcon } from "@hugeicons/react"
import { getCategoryIcon } from "@/lib/category-icons"
import { categoryHref } from "@/lib/category-utils"
import HeaderSearch from "@/components/layout/HeaderSearch"
import {
  HeaderNavSkeleton,
  HeaderUserSkeleton,
} from "@/components/layout/HeaderSkeletons"

interface HeaderProps {
  searchQuery?: string
  searchCityIds?: string
  searchCategoryId?: string
  searchAction?: string
  searchFilters?: Record<string, string>
}

export default function Header({
  searchQuery = "",
  searchCityIds = "",
  searchCategoryId,
  searchAction,
  searchFilters = {},
}: HeaderProps) {
  const t = useTranslations()
  const label = useMetadataLabel()
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [headerHidden, setHeaderHidden] = useState(false)
  const [headerHeight, setHeaderHeight] = useState(0)
  const lastScrollY = useRef(0)
  const headerRef = useRef<HTMLElement>(null)
  const [selectedCityId, setSelectedCityId] = useState(
    searchCityIds.split(",")[0] ?? "",
  )
  const [citySelectorOpen, setCitySelectorOpen] = useState(false)
  const citySelectorRef = useRef<HTMLDivElement>(null)
  const { authenticated: isAuthenticated } = useSessionState()
  const account = useAccountIdentity()
  const identity = account.data?.header
  const displayName = readAccountDisplayName() ?? identity?.displayName
  const mobileMenuRef = useRef<HTMLDialogElement>(null)
  const { openNotifications } = useNotificationsPanel()

  const citiesQuery = useApiQuery(profileApi.getCities, {
    critical: true,
    loading: false,
  })
  const categoriesQuery = useApiQuery(profileApi.getCategories, {
    critical: true,
    loading: false,
  })

  const cities = citiesQuery.data ?? []
  const selectedCity = cities.find((city) => city.id === selectedCityId)
  const categories = categoriesQuery.data ?? []
  const loading = categoriesQuery.loading

  useEffect(() => {
    let previous: boolean | undefined
    const tour = (event: Event) => {
      const detail = (event as CustomEvent).detail
      if (detail.active) {
        previous ??= mobileMenuRef.current?.open ?? false
        setCitySelectorOpen(false)
        setMobileOpen(
          window.matchMedia("(max-width: 1023px)").matches && detail.mobile,
        )
      } else if (previous !== undefined) {
        setMobileOpen(previous)
        previous = undefined
      }
    }
    window.addEventListener("vestyy:tour-controls", tour)
    return () => window.removeEventListener("vestyy:tour-controls", tour)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const dialog = mobileMenuRef.current
    if (!dialog) return
    const previousFocus = document.activeElement
    const previousOverflow =
      document.body.dataset.tourOverflow ?? document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialog.showModal()
    const desktop = window.matchMedia("(min-width: 1024px)")
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false)
    }
    desktop.addEventListener("change", closeOnDesktop)
    closeOnDesktop()
    return () => {
      dialog.close()
      document.body.style.overflow =
        document.body.dataset.tourActive === "true"
          ? "hidden"
          : previousOverflow
      desktop.removeEventListener("change", closeOnDesktop)
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus()
      }
    }
  }, [mobileOpen])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        citySelectorRef.current &&
        !citySelectorRef.current.contains(event.target as Node)
      ) {
        setCitySelectorOpen(false)
      }
    }

    if (citySelectorOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [citySelectorOpen])

  useEffect(() => {
    if (mobileOpen || mobileSearchOpen || searchFocused) setHeaderHidden(false)
  }, [mobileOpen, mobileSearchOpen, searchFocused])

  useEffect(() => {
    lastScrollY.current = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const delta = y - lastScrollY.current
      if (mobileOpen || mobileSearchOpen || searchFocused) {
        lastScrollY.current = y
        setHeaderHidden(false)
        return
      }
      if (Math.abs(delta) < 8) return
      setHeaderHidden(y > 80 && delta > 0)
      lastScrollY.current = y
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [mobileOpen, mobileSearchOpen, searchFocused])

  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    const update = () => setHeaderHeight(el.offsetHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const activeSearchFilters = selectedCityId
    ? { ...searchFilters, cityIds: selectedCityId }
    : searchFilters

  return (
    <>
      <header
        ref={headerRef}
        style={{ top: headerHidden ? -headerHeight : 0 }}
        className="sticky z-(--z-header) border-b border-primary/8 bg-[#E8DFD3] shadow-sm transition-[top] duration-300 motion-reduce:transition-none"
      >
        <div className="flex h-20 items-center gap-3 main-container lg:gap-5 xl:gap-7">
          <Link
            href="/"
            className="min-w-0 sm:shrink-0"
            aria-label={t("header.homeAria")}
          >
            <Image
              src="https://static.vestyy.com/static/logo.png"
              alt="Vestyy"
              width={809}
              height={308}
              sizes="(min-width: 640px) 128px, 112px"
              priority
              className="h-auto w-28 sm:w-32"
            />
          </Link>

          <div className="relative hidden min-w-0 flex-1 lg:block">
            <div className="flex min-w-0 items-center rounded-full border border-primary/10 bg-white">
              <div
                className="relative border-e border-black/10"
                ref={mobileOpen ? undefined : citySelectorRef}
              >
                <button
                  onClick={() => setCitySelectorOpen(!citySelectorOpen)}
                  aria-label={
                    selectedCity
                      ? label(selectedCity.name)
                      : t("header.allCities")
                  }
                  className="flex h-12 items-center gap-2 px-5 text-sm font-bold whitespace-nowrap hover:bg-black/5 rounded-s-full transition"
                >
                  <PinIcon className="h-4 w-4 text-accent" />
                  {selectedCity
                    ? label(selectedCity.name)
                    : t("header.allCities")}
                  <ChevronIcon
                    className={`h-4 w-4 transition ${
                      citySelectorOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {citySelectorOpen && (
                  <div className="absolute top-full start-0 mt-2 w-56 overflow-hidden bg-white shadow-2xl rounded-xl border border-black/10 z-50 py-2">
                    <div className="max-h-80 overflow-y-auto">
                      <button
                        onClick={() => {
                          setSelectedCityId("")
                          setCitySelectorOpen(false)
                        }}
                        className={`flex w-full items-center px-5 py-2.5 text-sm transition hover:bg-deep-accent/5 ${
                          !selectedCityId
                            ? "bg-deep-accent/10 font-bold text-deep-accent"
                            : "text-black/70"
                        }`}
                      >
                        {t("header.allCities")}
                      </button>
                      {cities.map((city) => (
                        <button
                          key={city.id}
                          onClick={() => {
                            setSelectedCityId(city.id)
                            setCitySelectorOpen(false)
                          }}
                          className={`flex w-full items-center px-5 py-2.5 text-sm transition hover:bg-deep-accent/5 ${
                            selectedCityId === city.id
                              ? "bg-deep-accent/10 font-bold text-deep-accent"
                              : "text-black/70"
                          }`}
                        >
                          {label(city.name)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <HeaderSearch
                initialQuery={searchQuery}
                filters={activeSearchFilters}
                categoryId={searchCategoryId}
                action={searchAction}
                onFocusChange={setSearchFocused}
              />
            </div>
          </div>

          <HeaderActions
            authenticated={isAuthenticated}
            accountLoading={account.loading}
            accountError={account.error}
            onAccountRetry={account.refetch}
            accountType={identity?.accountType}
            activeStore={isAuthenticated ? identity?.activeStore : null}
            activeIdentity={identity?.storeName ?? undefined}
            searchFocused={searchFocused}
            displayName={displayName}
            mobileOpen={mobileOpen}
            onMenuToggle={() => {
              setCitySelectorOpen(false)
              setMobileSearchOpen(false)
              setMobileOpen(!mobileOpen)
            }}
            onSearchClick={() => {
              setMobileOpen(false)
              setMobileSearchOpen((v) => !v)
            }}
          />
        </div>

        {mobileSearchOpen && (
          <div
            className="border-t border-primary/8 px-4 py-3 lg:hidden"
            onKeyDown={(event) => {
              if (event.key === "Escape") setMobileSearchOpen(false)
            }}
          >
            <HeaderSearch
              initialQuery={searchQuery}
              filters={activeSearchFilters}
              categoryId={searchCategoryId}
              action={searchAction}
              mobile
            />
          </div>
        )}

        <div className="border-t border-primary/8">
          <div className="main-container flex items-center gap-3 sm:gap-6">
            {loading ? (
              <HeaderNavSkeleton />
            ) : (
              <nav
                className="flex h-12 min-w-0 flex-1 items-center gap-5 overflow-x-auto text-[11px] font-bold tracking-[0.06em] whitespace-nowrap uppercase sm:gap-8"
                data-tour="browse"
                aria-label={t("header.categoriesAria")}
              >
                <Link
                  href="/latest"
                  className="hidden h-full items-center gap-2 border-e border-primary/10 pe-3 text-deep-accent sm:pe-4 lg:flex"
                >
                  {t("header.allCategories")}
                </Link>
                {categories.map((parent, index) => (
                  <div
                    key={parent.id}
                    className="h-full flex items-center gap-5 sm:gap-8"
                    onPointerMove={(event) => {
                      if (
                        event.pointerType !== "touch" &&
                        hoveredCategory !== parent.id
                      )
                        setHoveredCategory(parent.id)
                    }}
                    onPointerLeave={() => setHoveredCategory(null)}
                    onClick={() => setHoveredCategory(null)}
                  >
                    <Link
                      href={categoryHref(parent)}
                      className="flex h-full items-center hover:text-deep-accent"
                    >
                      {label(parent.code)}
                    </Link>

                    {index < categories.length - 1 && (
                      <div
                        className="h-4 w-px bg-primary/10"
                        aria-hidden="true"
                      />
                    )}

                    {parent.subCategories &&
                      parent.subCategories.length > 0 && (
                        <div
                          hidden={hoveredCategory !== parent.id}
                          className="absolute top-full end-0 start-0 border-t border-black/10 bg-background shadow-[0_22px_50px_rgba(0,0,0,0.16)]"
                        >
                          <div className="main-container py-6">
                            <ul className="grid grid-flow-col grid-rows-5 gap-x-20 gap-y-3 text-xs font-medium tracking-normal normal-case text-black/60">
                              {parent.subCategories
                                .slice(0, 14)
                                .map((child) => (
                                  <li key={child.id}>
                                    <Link
                                      href={categoryHref(parent, child)}
                                      title={label(child.code)}
                                      className="group/item flex flex-row rtl:flex-row-reverse items-center justify-between truncate hover:text-deep-accent hover:underline"
                                    >
                                      <SubcategoryLabel
                                        code={child.code}
                                        name={label(child.code)}
                                      />
                                      <ArrowIcon className="h-3 w-3 text-black/20 transition-colors group-hover/item:text-black" />
                                    </Link>
                                  </li>
                                ))}
                              <li>
                                <Link
                                  href={categoryHref(parent)}
                                  className="group/item flex flex-row rtl:flex-row-reverse items-center justify-between truncate text-deep-accent hover:underline"
                                >
                                  {t("header.showAll")}
                                  <ArrowIcon className="h-3 w-3 transition-colors group-hover/item:text-black" />
                                </Link>
                              </li>
                            </ul>
                          </div>
                        </div>
                      )}
                  </div>
                ))}
              </nav>
            )}
            <LanguageSwitcher className="hidden shrink-0 border-s border-primary/10 ps-3 sm:ps-5 lg:block" />
          </div>
        </div>
      </header>

      {mobileOpen && (
        <dialog
          ref={mobileMenuRef}
          id="header-mobile-menu"
          data-tour-host
          aria-label={t("header.mainActionsAria")}
          onCancel={(event) => {
            event.preventDefault()
            setMobileOpen(false)
          }}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a[href]"))
              setMobileOpen(false)
          }}
          onSubmit={() => setMobileOpen(false)}
          className="mobile-menu fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-background p-0 text-primary backdrop:bg-black/30 open:flex open:flex-col lg:hidden"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-primary/8 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
            <Link href="/" aria-label={t("header.homeAria")}>
              <Image
                src="https://static.vestyy.com/static/logo.png"
                alt="Vestyy"
                width={809}
                height={308}
                priority
                className="h-auto w-28"
              />
            </Link>
            <div className="flex items-center gap-1.5">
              <LanguageSwitcher />
              <button
                type="button"
                aria-label={t("header.closeMenu")}
                onClick={() => setMobileOpen(false)}
                className="grid size-11 place-items-center text-primary/70 transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
              >
                <CloseIcon className="size-5" />
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className="mb-5">
              {account.loading ? (
                <HeaderUserSkeleton />
              ) : account.error ? (
                <button type="button" onClick={account.refetch}>
                  {t("favorites.retry")}
                </button>
              ) : isAuthenticated ? (
                <MobileAccountMenu
                  displayName={displayName}
                  accountType={identity?.accountType}
                  activeStore={identity?.activeStore}
                  activeIdentity={identity?.storeName ?? undefined}
                  onNavigate={() => setMobileOpen(false)}
                  onOpenNotifications={openNotifications}
                />
              ) : (
                <div className="flex flex-col gap-3 border-b border-primary/8 pb-4">
                  <Link
                    href="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-xl border border-primary/10 px-4 py-3 text-center text-sm font-bold transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {t("header.login")}
                  </Link>
                  <Link
                    href="/auth?mode=register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-xl bg-accent px-4 py-3 text-center text-sm font-bold text-white transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {t("header.createAccount")}
                  </Link>
                </div>
              )}
            </div>
            {(!isAuthenticated || account.loading || account.error) && (
              <Link
                href="/search"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-primary/8 bg-background/50 px-4 py-4 text-sm font-semibold"
              >
                <AnimatedMessagesIcon size={20} className="text-primary/60" />
                {t("header.buy")}
              </Link>
            )}
          </div>
        </dialog>
      )}
    </>
  )
}

interface SubcategoryLabelProps {
  code: string
  name: string
}

function SubcategoryLabel({ code, name }: SubcategoryLabelProps) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <HugeiconsIcon
        icon={getCategoryIcon(code)}
        size={20}
        strokeWidth={1.6}
        aria-hidden="true"
        className="shrink-0 text-deep-accent"
      />
      <span className="truncate">{name}</span>
    </span>
  )
}
