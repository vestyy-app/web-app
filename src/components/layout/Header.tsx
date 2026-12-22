"use client"

import { useMetadataLabel } from "@/hooks/use-metadata-label"
import { useState, useEffect, useRef } from "react"
import {
  MessageIcon,
  ArrowIcon,
  ChevronIcon,
  PinIcon,
  CloseIcon,
  BellIcon,
  ListIcon,
} from "@/components/shared/Icons"
import {
  BellIcon as AnimatedBellIcon,
  MessagesIcon as AnimatedMessagesIcon,
} from "iconimotion"
import { useNotificationsPanel } from "@/components/notifications/NotificationsPanelProvider"
import MessagesLink from "@/components/layout/MessagesLink"
import OffersLink from "@/components/layout/OffersLink"
import HeaderActions from "@/components/layout/HeaderActions"
import UserDropdown from "@/components/layout/UserDropdown"
import LanguageSwitcher from "@/components/layout/LanguageSwitcher"
import StoreSwitcher from "./StoreSwitcher"
import { getHeaderIdentityAction } from "@/lib/actions/auth"
import { profileApi } from "@/lib/api"
import { useApiQuery } from "@/hooks/use-api-query"
import {
  isAuthenticated as hasAuthSession,
  readAccountDisplayName,
} from "@/lib/auth"
import type { AccountDisplayName } from "@/lib/api/schemas"
import { useTranslations } from "next-intl"
import Link from "next/link"
import Image from "next/image"
import { HugeiconsIcon } from "@hugeicons/react"
import { getCategoryIcon } from "@/lib/category-icons"
import { categoryHref } from "@/lib/category-utils"
import HeaderSearch from "@/components/layout/HeaderSearch"
import { HeaderNavSkeleton } from "@/components/layout/HeaderSkeletons"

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
  const [searchFocused, setSearchFocused] = useState(false)
  const [selectedCityId, setSelectedCityId] = useState(
    searchCityIds.split(",")[0] ?? "",
  )
  const [citySelectorOpen, setCitySelectorOpen] = useState(false)
  const citySelectorRef = useRef<HTMLDivElement>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [displayName, setDisplayName] = useState<AccountDisplayName>()
  const mobileMenuRef = useRef<HTMLDialogElement>(null)
  const { openNotifications } = useNotificationsPanel()

  const identity = useApiQuery(getHeaderIdentityAction, {
    enabled: isAuthenticated,
    deps: [isAuthenticated],
    loading: false,
  })

  const citiesQuery = useApiQuery(profileApi.getCities, {
    critical: true,
    loading: false,
  })
  const categoriesQuery = useApiQuery(profileApi.getCategories, {
    critical: true,
    loading: false,
  })

  useEffect(() => {
    const refreshStores = () => {
      void identity.refetch()
    }
    window.addEventListener("vestyy:stores-changed", refreshStores)
    return () =>
      window.removeEventListener("vestyy:stores-changed", refreshStores)
  }, [identity.refetch])
  const cities = citiesQuery.data ?? []
  const selectedCity = cities.find((city) => city.id === selectedCityId)
  const categories = categoriesQuery.data ?? []
  const loading = citiesQuery.loading || categoriesQuery.loading

  useEffect(() => {
    const updateAuthentication = () => {
      setIsAuthenticated(hasAuthSession())
      setDisplayName(readAccountDisplayName())
    }
    updateAuthentication()
    window.addEventListener("vestio:auth-changed", updateAuthentication)
    return () =>
      window.removeEventListener("vestio:auth-changed", updateAuthentication)
  }, [])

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

  const activeSearchFilters = selectedCityId
    ? { ...searchFilters, cityIds: selectedCityId }
    : searchFilters

  return (
    <header className="sticky top-0 z-(--z-header) border-b border-primary/8 bg-[#E8DFD3] shadow-sm">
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
          accountType={identity.data?.accountType}
          activeStore={isAuthenticated ? identity.data?.activeStore : null}
          activeIdentity={identity.data?.storeName ?? undefined}
          searchFocused={searchFocused}
          displayName={displayName}
          mobileOpen={mobileOpen}
          onMenuToggle={() => {
            setCitySelectorOpen(false)
            setMobileOpen(!mobileOpen)
          }}
        />
      </div>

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
                className="flex h-full items-center gap-2 border-e border-primary/10 pe-3 text-deep-accent sm:pe-4"
              >
                <ListIcon className="h-4 w-4" /> {t("header.allCategories")}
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

                  {parent.subCategories && parent.subCategories.length > 0 && (
                    <div
                      hidden={hoveredCategory !== parent.id}
                      className="absolute top-full end-0 start-0 border-t border-black/10 bg-background shadow-[0_22px_50px_rgba(0,0,0,0.16)]"
                    >
                      <div className="main-container py-6">
                        <ul className="grid grid-flow-col grid-rows-5 gap-x-20 gap-y-3 text-xs font-medium tracking-normal normal-case text-black/60">
                          {parent.subCategories.slice(0, 14).map((child) => (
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
          <LanguageSwitcher className="shrink-0 border-s border-primary/10 ps-3 sm:ps-5" />
        </div>
      </div>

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
            <div className="flex items-center gap-3">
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
            <div className="mb-5 flex items-center gap-3 border-b border-primary/8 pb-4">
              {isAuthenticated ? (
                <UserDropdown
                  displayName={displayName}
                  accountType={identity.data?.accountType}
                  activeStore={identity.data?.activeStore}
                  inline
                />
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="w-full px-4 py-3 text-center text-sm font-bold transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {t("header.login")}
                </Link>
              )}
            </div>
            {isAuthenticated && (
              <StoreSwitcher
                activeIdentity={identity.data?.storeName ?? undefined}
                inline
              />
            )}
            <Link
              data-tour="sell"
              href={isAuthenticated ? "/listings/new" : "/auth?mode=register"}
              className="mb-5 block rounded-full bg-accent px-5 py-3.5 text-center text-sm font-bold text-white transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {t(isAuthenticated ? "header.sell" : "header.createAccount")}
            </Link>
            <div className="mb-5 flex flex-col gap-3">
              <div className="relative" ref={citySelectorRef}>
                <button
                  onClick={() => setCitySelectorOpen(!citySelectorOpen)}
                  className="flex h-12 w-full items-center justify-between rounded-xl border border-black/15 bg-white px-4 text-sm font-bold"
                >
                  <span className="flex items-center gap-2">
                    <PinIcon className="h-4 w-4 text-accent" />
                    {selectedCity
                      ? label(selectedCity.name)
                      : t("header.allCities")}
                  </span>
                  <ChevronIcon
                    className={`h-4 w-4 transition ${
                      citySelectorOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {citySelectorOpen && (
                  <div className="mt-2 max-h-60 overflow-y-auto rounded-xl border border-black/10 bg-white py-2 shadow-lg">
                    <button
                      onClick={() => {
                        setSelectedCityId("")
                        setCitySelectorOpen(false)
                      }}
                      className="flex w-full items-center px-4 py-2.5 text-sm hover:bg-deep-accent/5"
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
                        className="flex w-full items-center px-4 py-2.5 text-sm hover:bg-deep-accent/5"
                      >
                        {label(city.name)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <HeaderSearch
                initialQuery={searchQuery}
                filters={activeSearchFilters}
                categoryId={searchCategoryId}
                action={searchAction}
                mobile
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
              {isAuthenticated ? (
                <>
                  <OffersLink menu onNavigate={() => setMobileOpen(false)} />
                  <MessagesLink menu onNavigate={() => setMobileOpen(false)} />
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      openNotifications()
                    }}
                    className="col-span-2 flex items-center gap-3 rounded-2xl border border-primary/8 bg-white px-4 py-4 text-start"
                  >
                    <AnimatedBellIcon size={20} />
                    {t("notifications.title")}
                  </button>
                </>
              ) : (
                <Link
                  href="/search"
                  onClick={() => setMobileOpen(false)}
                  className="col-span-2 flex items-center gap-3 rounded-2xl border border-primary/8 bg-background/50 px-4 py-4"
                >
                  <AnimatedMessagesIcon size={20} className="text-primary/60" />
                  {t("header.buy")}
                </Link>
              )}
            </div>
            <nav
              data-tour="browse"
              aria-label={t("header.categoriesAria")}
              className="mt-6 border-t border-primary/8 pt-5"
            >
              <Link
                href="/latest"
                className="mb-1 flex flex-row rtl:flex-row-reverse items-center justify-between text-sm font-black text-deep-accent"
              >
                <span className="flex items-center gap-2.5">
                  <ListIcon className="h-4 w-4" />
                  {t("header.allCategories")}
                </span>
                <ArrowIcon className="h-4 w-4" />
              </Link>
              {loading ? (
                <HeaderNavSkeleton />
              ) : (
                categories.map((parent) => (
                  <details
                    key={parent.id}
                    className="border-b border-primary/8"
                  >
                    <summary className="cursor-pointer py-4 text-sm font-bold">
                      {label(parent.code)}
                    </summary>
                    <div className="flex flex-col gap-1 pb-4 ps-4 text-[13px]">
                      <Link
                        href={categoryHref(parent)}
                        className="rounded-lg px-3 py-2.5 font-bold text-deep-accent"
                      >
                        {label(parent.code)}
                      </Link>
                      {parent.subCategories?.map((child) => (
                        <Link
                          key={child.id}
                          href={categoryHref(parent, child)}
                          className="group/item flex flex-row rtl:flex-row-reverse items-center justify-between rounded-lg px-3 py-2.5 hover:bg-white"
                        >
                          <SubcategoryLabel
                            code={child.code}
                            name={label(child.code)}
                          />
                          <ArrowIcon className="h-3 w-3 text-black/20 transition-colors group-hover/item:text-black" />
                        </Link>
                      ))}
                      <Link
                        key={`show-all-${parent.id}`}
                        href={categoryHref(parent)}
                        className="group/item flex flex-row rtl:flex-row-reverse items-center justify-between rounded-lg px-3 py-2.5 font-bold text-deep-accent hover:bg-white"
                      >
                        {t("header.showAll")}
                        <ArrowIcon className="h-3 w-3 transition-colors group-hover/item:text-black" />
                      </Link>
                    </div>
                  </details>
                ))
              )}
            </nav>
          </div>
        </dialog>
      )}
    </header>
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
