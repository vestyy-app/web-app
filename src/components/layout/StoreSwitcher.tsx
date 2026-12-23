"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import {
  ArrowLeftRight,
  Check,
  Eye,
  ChevronDown,
  Plus,
  Settings,
} from "lucide-react"
import MenuTooltip from "./MenuTooltip"
import { headerPillClassName } from "./header-styles"
import ConfirmAccountSwitch, {
  type AccountSwitchTarget,
} from "@/components/shared/ConfirmAccountSwitch"
import Spinner from "@/components/shared/Spinner"
import { useApiQuery } from "@/hooks/use-api-query"
import { getStoreSetupAction } from "@/lib/actions/stores"
import {
  clearStoreSelectionAction,
  selectStoreAction,
} from "@/lib/actions/auth"
import { callApi } from "@/lib/api/call"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import { getProfileImageUrl } from "@/lib/profile-images"
import { getProUpgradeHref } from "@/lib/pro-upgrade"
import { getStoreImageUrl } from "@/lib/store-images"
import { storeProfileHref } from "@/lib/store-profile"
import type { AccountDisplayName } from "@/lib/api/schemas"

export default function StoreSwitcher({
  activeIdentity,
  displayName,
  inline = false,
}: {
  activeIdentity?: string
  displayName?: AccountDisplayName
  inline?: boolean
}) {
  const t = useTranslations()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState<string | null | undefined>(undefined)
  const [selectionError, setSelectionError] = useState(false)
  const [switchTarget, setSwitchTarget] = useState<AccountSwitchTarget | null>(
    null,
  )
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const setup = useApiQuery(getStoreSetupAction, {
    enabled: open,
    deps: [open],
    loading: false,
  })
  useEffect(() => {
    const refreshStores = () => {
      void setup.refetch()
    }
    window.addEventListener("vestyy:stores-changed", refreshStores)
    return () =>
      window.removeEventListener("vestyy:stores-changed", refreshStores)
  }, [setup.refetch])
  useEffect(() => {
    let previous: boolean | undefined
    const update = () => {
      if (document.body.dataset.tourActive === "true") {
        previous ??=
          root.current
            ?.querySelector("button")
            ?.getAttribute("aria-expanded") === "true"
        setOpen(document.body.dataset.tourStores === "true")
      } else if (previous !== undefined) {
        setOpen(previous)
        previous = undefined
      }
    }
    update()
    window.addEventListener("vestyy:tour-controls", update)
    return () => window.removeEventListener("vestyy:tour-controls", update)
  }, [])
  const data = setup.data
  const busy = pending !== undefined
  const personalName =
    [displayName?.firstName, displayName?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() || t("proOnboarding.personalAccount")

  useEffect(() => {
    if (!open) {
      return
    }
    const outside = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-onboarding-tour]")
      )
        return
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", outside)
    return () => document.removeEventListener("mousedown", outside)
  }, [open])

  useEffect(() => {
    if (
      open &&
      data &&
      document.body.dataset.tourActive !== "true" &&
      document.activeElement === trigger.current
    ) {
      root.current
        ?.querySelector<HTMLButtonElement>("[data-store-option]")
        ?.focus()
    }
  }, [open, data])

  const requestSwitch = (target: AccountSwitchTarget) => {
    if (busy) return
    setOpen(false)
    if (target.id && target.id === data?.activeStoreId) {
      const store = data.stores.find((store) => store.id === target.id)
      if (store) window.location.assign(storeProfileHref(store.slug))
      return
    }
    if (!target.id && !data?.activeStoreId) return
    setSelectionError(false)
    setSwitchTarget(target)
  }
  const select = async (id: string | null) => {
    if (busy) {
      return
    }
    setPending(id)
    setSelectionError(false)
    const result = await callApi<{ storeId: string | null }>(
      id ? selectStoreAction(id) : clearStoreSelectionAction(),
      {
        onError: () => setSelectionError(true),
      },
    )
    if (result.success) {
      window.location.assign("/")
    } else {
      setPending(undefined)
      void setup.refetch()
    }
  }
  const rowClass =
    "flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-3 text-start text-sm transition-colors hover:bg-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:opacity-50"

  return (
    <div
      ref={root}
      className={inline ? "relative mb-4" : "relative hidden shrink-0 lg:block"}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget) &&
          !(
            event.relatedTarget instanceof Element &&
            event.relatedTarget.closest("[data-onboarding-tour]")
          )
        ) {
          setOpen(false)
        }
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
          trigger.current?.focus()
        }
      }}
    >
      <MenuTooltip label={t("header.switchStore")} disabled={open || inline}>
        <button
          ref={trigger}
          data-tour="stores"
          type="button"
          aria-label={t("header.switchStore")}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
          className={`${headerPillClassName} flex h-11 items-center gap-2 px-3 text-sm font-bold text-primary/70 ${
            inline ? "w-full justify-center" : ""
          }`}
        >
          <ArrowLeftRight className="size-5 shrink-0" aria-hidden="true" />
          <span>{t("header.switchStore")}</span>
          {activeIdentity && (
            <span className="hidden max-w-36 truncate text-primary/60 xl:inline">
              · {activeIdentity}
            </span>
          )}
          <ChevronDown
            className={`size-3.5 shrink-0 transition-transform ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>
      </MenuTooltip>
      {open && (
        <section
          id={panelId}
          data-tour="store-options"
          aria-label={t("header.switchStore")}
          className={`${
            inline
              ? "mt-3"
              : "absolute end-0 top-full z-[70] mt-3 w-80 max-w-[calc(100vw-2.5rem)] shadow-xl"
          } overflow-hidden rounded-2xl border border-primary/10 bg-white text-primary`}
        >
          <div className="border-b border-primary/8 px-4 py-3 text-xs font-bold uppercase tracking-wider text-primary/50">
            {t("header.switchStore")}
          </div>
          {setup.error ? (
            <div role="alert" className="space-y-3 p-4 text-sm">
              <p>{t("proOnboarding.loadError")}</p>
              <button
                type="button"
                onClick={() => void setup.refetch()}
                className="font-bold text-accent"
              >
                {t("common.retry")}
              </button>
            </div>
          ) : !data ? (
            <div className="flex justify-center p-8">
              <Spinner label={t("common.loading")} />
            </div>
          ) : (
            <>
              <div className="max-h-80 space-y-1 overflow-y-auto overscroll-contain p-2">
                <button
                  data-store-option
                  data-tour="personal-account"
                  type="button"
                  disabled={busy}
                  aria-pressed={!data.activeStoreId}
                  className={rowClass}
                  onClick={() =>
                    requestSwitch({
                      id: null,
                      name: personalName,
                    })
                  }
                >
                  <span aria-hidden="true" className="shrink-0">
                    <ProfileAvatar
                      src={getProfileImageUrl(data.profile.profileImageKey)}
                      firstName={data.profile.firstName}
                      lastName={data.profile.lastName}
                      alt={t("settings.profileImage")}
                      size="sm"
                      className="size-9 text-xs"
                    />
                  </span>
                  <span className="flex-1 font-semibold">{personalName}</span>
                  {pending === null ? (
                    <Spinner />
                  ) : (
                    !data.activeStoreId && (
                      <Check
                        className="size-4 text-accent"
                        aria-hidden="true"
                      />
                    )
                  )}
                </button>
                {data.stores.map((store) => (
                  <div key={store.id} className="flex items-center gap-1">
                    <button
                      data-tour="select-store"
                      data-store-option
                      type="button"
                      disabled={busy}
                      aria-pressed={data.activeStoreId === store.id}
                      className={`${rowClass} min-w-0 flex-1`}
                      onClick={() =>
                        requestSwitch({ id: store.id, name: store.shopName })
                      }
                    >
                      <span aria-hidden="true" className="shrink-0">
                        <ProfileAvatar
                          src={getStoreImageUrl(store.profileImageKey)}
                          firstName={store.shopName}
                          alt={t("storeProfile.profilePicture")}
                          size="sm"
                          className="size-9 text-xs"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {store.shopName}
                        </span>
                        <span className="mt-0.5 block text-xs text-primary/50">
                          {t(
                            `proOnboarding.${(store.role ?? "OWNER").toLowerCase()}`,
                          )}
                        </span>
                      </span>
                      {pending === store.id ? (
                        <Spinner />
                      ) : (
                        data.activeStoreId === store.id && (
                          <Check
                            className="size-4 text-accent"
                            aria-hidden="true"
                          />
                        )
                      )}
                    </button>
                    <MenuTooltip
                      label={t("storeProfile.openFor", {
                        name: store.shopName,
                      })}
                    >
                      <Link
                        data-tour="store-profile"
                        href={`/stores/${encodeURIComponent(store.slug)}`}
                        aria-label={t("storeProfile.openFor", {
                          name: store.shopName,
                        })}
                        onClick={() => setOpen(false)}
                        className="grid size-9 shrink-0 place-items-center rounded-full text-primary/50 hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <Eye className="size-4" aria-hidden="true" />
                      </Link>
                    </MenuTooltip>
                    {(store.role === "OWNER" || store.role === "MANAGER") && (
                      <MenuTooltip
                        side="right"
                        label={t("storeSettings.openFor", {
                          name: store.shopName,
                        })}
                      >
                        <Link
                          data-tour="store-team"
                          href={`/stores/${encodeURIComponent(store.slug)}/settings`}
                          aria-label={t("storeSettings.openFor", {
                            name: store.shopName,
                          })}
                          onClick={() => setOpen(false)}
                          className="me-1 grid size-9 shrink-0 place-items-center rounded-full text-primary/50 hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          <Settings className="size-4" aria-hidden="true" />
                        </Link>
                      </MenuTooltip>
                    )}
                  </div>
                ))}
                {data.stores.length === 0 && (
                  <p className="px-3 py-2 text-xs leading-relaxed text-primary/50">
                    {t("proOnboarding.noStores")}
                  </p>
                )}
              </div>
              {selectionError && (
                <p role="alert" className="px-4 pb-3 text-sm text-red-700">
                  {t("proOnboarding.selectError")}
                </p>
              )}
              <div className="border-t border-primary/8 p-2">
                <Link
                  data-tour="manage-stores"
                  href="/stores"
                  onClick={() => setOpen(false)}
                  className={rowClass}
                >
                  <Settings className="size-4" aria-hidden="true" />
                  {t("proUpgrade.continue")}
                </Link>
                <Link
                  data-tour="create-store"
                  href={
                    data.profile.accountType === "PRO"
                      ? "/stores/new"
                      : getProUpgradeHref("/stores/new")
                  }
                  onClick={() => setOpen(false)}
                  className={`${rowClass} font-semibold text-accent`}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {t("proOnboarding.createStore")}
                </Link>
              </div>
            </>
          )}
        </section>
      )}
      {switchTarget && (
        <ConfirmAccountSwitch
          currentName={
            data?.stores.find((store) => store.id === data.activeStoreId)
              ?.shopName ?? personalName
          }
          target={switchTarget}
          busy={busy}
          error={selectionError}
          onClose={() => {
            setSwitchTarget(null)
            trigger.current?.focus({ preventScroll: true })
          }}
          onConfirm={() => void select(switchTarget.id)}
        />
      )}
    </div>
  )
}
