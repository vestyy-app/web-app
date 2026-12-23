"use client"

import ConfirmAccountSwitch, {
  type AccountSwitchTarget,
} from "@/components/shared/ConfirmAccountSwitch"
import Spinner from "@/components/shared/Spinner"
import Button from "@/components/shared/Button"
import Modal from "@/components/shared/Modal"
import { useApiAction } from "@/hooks/use-api-action"
import type { ProStore } from "@/lib/api/store-schemas"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useFormatter, useTranslations } from "next-intl"
import Link from "next/link"
import { Check, Settings, Trash2 } from "lucide-react"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import ProOnboarding from "@/components/pro/ProOnboarding"
import { useApiQuery } from "@/hooks/use-api-query"
import { deleteStoreAction, getStoreSetupAction } from "@/lib/actions/stores"
import {
  selectStoreAction,
  clearStoreSelectionAction,
} from "@/lib/actions/auth"
import { getProfileImageUrl } from "@/lib/profile-images"
import { getStoreImageUrl } from "@/lib/store-images"
import { getProUpgradeHref } from "@/lib/pro-upgrade"
import { callApi } from "@/lib/api/call"

export default function ProStoreSetup({
  onboarding = false,
}: {
  onboarding?: boolean
}) {
  const t = useTranslations("proOnboarding")
  const common = useTranslations()
  const format = useFormatter()
  const router = useRouter()
  const [selecting, setSelecting] = useState<string | null>(null)
  const [selectionError, setSelectionError] = useState(false)
  const [switchTarget, setSwitchTarget] = useState<AccountSwitchTarget | null>(
    null,
  )
  const [deletingStore, setDeletingStore] = useState<ProStore | null>(null)
  const deletion = useApiAction(deleteStoreAction, {
    loading: false,
    onSuccess: () => window.location.assign("/stores"),
  })
  const setup = useApiQuery(getStoreSetupAction, {
    loading: false,
    onError: (error) => {
      if (error.status === 401) router.replace("/auth?next=pro")
    },
  })
  useEffect(() => {
    const refreshStores = () => {
      void setup.refetch()
    }
    window.addEventListener("vestyy:stores-changed", refreshStores)
    return () =>
      window.removeEventListener("vestyy:stores-changed", refreshStores)
  }, [setup.refetch])
  const data = setup.data
  useEffect(() => {
    if (!data) {
      return
    }
    if (onboarding && data.profile.accountType !== "PRO") {
      router.replace(
        getProUpgradeHref(
          window.location.pathname +
            window.location.search +
            window.location.hash,
        ),
      )
    }
  }, [data, onboarding, router])

  const requestSwitch = (target: AccountSwitchTarget) => {
    if (selecting !== null) return
    if (
      target.id === data?.activeStoreId ||
      (!target.id && !data?.activeStoreId)
    ) {
      window.location.assign("/")
      return
    }
    setSelectionError(false)
    setSwitchTarget(target)
  }
  const confirmSwitch = async () => {
    if (!switchTarget || selecting !== null) return
    setSelecting(switchTarget.id ?? "personal")
    setSelectionError(false)
    const result = await callApi<{ storeId: string | null }>(
      switchTarget.id
        ? selectStoreAction(switchTarget.id)
        : clearStoreSelectionAction(),
      { onError: () => setSelectionError(true) },
    )
    if (result.success) window.location.assign("/")
    else {
      setSelecting(null)
      void setup.refetch()
    }
  }

  if (data?.profile.accountType === "PRO" && onboarding) {
    return <ProOnboarding userId={data.profile.id} />
  }
  const showStores = Boolean(data) && !onboarding
  const cardActionClass =
    "inline-flex min-h-8 w-fit items-center gap-2 rounded-lg px-3 py-1.5"
  const cardClass =
    "flex w-full min-w-0 flex-col gap-3 rounded-2xl border p-4 text-start transition hover:border-accent/40 focus-within:outline-2 focus-within:outline-accent disabled:opacity-50"
  const selectedCardClass = "border-accent bg-accent/5 ring-1 ring-accent"
  const defaultCardClass = "border-primary/10 bg-white"
  const selectButtonClass =
    "inline-flex min-h-9 w-fit items-center justify-center gap-2 rounded-full border border-primary/15 px-4 py-1.5 text-sm font-bold text-primary/70 transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <Header />
      <main className="main-container page-main flex-1 pb-12">
        {setup.error ? (
          <div role="alert" className="space-y-4">
            <p>{t("loadError")}</p>
            <button
              onClick={() => void setup.refetch()}
              className="rounded-xl bg-primary px-5 py-3 text-white"
            >
              {common("errorPage.retry")}
            </button>
          </div>
        ) : showStores ? (
          <div className="w-full space-y-6">
            <h1 className="text-3xl font-black">{t("selectTitle")}</h1>
            <p className="text-primary/65">{t("selectDescription")}</p>
            {data?.profile.accountType === "PRO" && (
              <Link
                href="/stores/new"
                className="inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-white"
              >
                {t("createStore")}
              </Link>
            )}
            {data?.profile.accountType === "REGULAR" && (
              <Link
                href={getProUpgradeHref("/stores")}
                onNavigate={(event) => {
                  event.preventDefault()
                  router.push(
                    getProUpgradeHref(
                      window.location.pathname +
                        window.location.search +
                        window.location.hash,
                    ),
                  )
                }}
                className="inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-white"
              >
                {common("userMenu.upgradeToPro")}
              </Link>
            )}
            <Link
              href="/stores/invitations"
              className="ms-4 inline-flex text-sm font-bold text-accent"
            >
              {common("storeInvitations.title")}
            </Link>
            {!data?.stores.length && <p>{t("noStores")}</p>}
            {selectionError && (
              <p role="alert" className="text-red-700">
                {t("selectError")}
              </p>
            )}
            <ul className="space-y-3">
              <li>
                <div
                  className={`${cardClass} ${
                    !data?.activeStoreId ? selectedCardClass : defaultCardClass
                  }`}
                >
                  <button
                    type="button"
                    disabled={selecting !== null}
                    aria-label={t("personalAccount")}
                    aria-pressed={!data?.activeStoreId}
                    onClick={() =>
                      requestSwitch({ id: null, name: t("personalAccount") })
                    }
                    className="flex w-full min-w-0 items-center gap-4 text-start focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span aria-hidden="true" className="shrink-0">
                      <ProfileAvatar
                        src={getProfileImageUrl(data?.profile.profileImageKey)}
                        firstName={data?.profile.firstName}
                        lastName={data?.profile.lastName}
                        alt={common("settings.profileImage")}
                        size="md"
                        className="size-14 text-lg"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-lg">
                        {t("personalAccount")}
                      </strong>
                      {!data?.activeStoreId && (
                        <span className="mt-0.5 block text-sm font-semibold text-accent">
                          {t("active")}
                        </span>
                      )}
                    </span>
                  </button>
                  <div className="flex flex-col items-start gap-1.5 ps-[4.5rem]">
                    <button
                      type="button"
                      data-store-select-action
                      disabled={selecting !== null}
                      onClick={() =>
                        requestSwitch({ id: null, name: t("personalAccount") })
                      }
                      className={
                        !data?.activeStoreId
                          ? "inline-flex min-h-9 w-fit items-center gap-1 rounded-full bg-accent/10 px-4 py-1.5 text-sm font-bold text-accent"
                          : selectButtonClass
                      }
                    >
                      {selecting === "personal" ? (
                        <Spinner label={common("common.loading")} />
                      ) : !data?.activeStoreId ? (
                        <>
                          <Check className="size-4" aria-hidden="true" />
                          {t("selected")}
                        </>
                      ) : (
                        t("selectMyAccount")
                      )}
                    </button>
                  </div>
                </div>
              </li>
              {data?.stores.map((store) => {
                const active = data.activeStoreId === store.id
                return (
                  <li key={store.id}>
                    <div
                      className={`${cardClass} ${
                        active ? selectedCardClass : defaultCardClass
                      }`}
                    >
                      <button
                        type="button"
                        disabled={selecting !== null}
                        aria-pressed={active}
                        onClick={() =>
                          requestSwitch({ id: store.id, name: store.shopName })
                        }
                        className="flex w-full min-w-0 items-center gap-4 text-start focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <span aria-hidden="true" className="shrink-0">
                          <ProfileAvatar
                            src={getStoreImageUrl(store.profileImageKey)}
                            firstName={store.shopName}
                            alt={common("storeProfile.profilePicture")}
                            size="md"
                            className="size-14 text-lg"
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <strong className="block truncate text-lg">
                            {store.shopName}
                          </strong>
                          <span className="mt-0.5 block text-sm text-primary/65">
                            {t(store.role === "OWNER" ? "owner" : "manager")}
                            {" · "}
                            {store.createdAt
                              ? t("createdOn", {
                                  date: format.dateTime(
                                    new Date(store.createdAt),
                                    {
                                      dateStyle: "medium",
                                      timeZone: "UTC",
                                    },
                                  ),
                                })
                              : t("creationDateUnavailable")}
                          </span>
                          {active && (
                            <span className="mt-0.5 block text-sm font-semibold text-accent">
                              {t("active")}
                            </span>
                          )}
                        </span>
                      </button>
                      <div className="flex flex-col items-start gap-1.5 ps-[4.5rem]">
                        <button
                          type="button"
                          data-store-select-action
                          disabled={selecting !== null}
                          onClick={() =>
                            requestSwitch({
                              id: store.id,
                              name: store.shopName,
                            })
                          }
                          className={
                            active
                              ? "inline-flex min-h-9 w-fit items-center gap-1 rounded-full bg-accent/10 px-4 py-1.5 text-sm font-bold text-accent"
                              : selectButtonClass
                          }
                        >
                          {selecting === store.id ? (
                            <Spinner label={common("common.loading")} />
                          ) : active ? (
                            <>
                              <Check className="size-4" aria-hidden="true" />
                              {t("selected")}
                            </>
                          ) : (
                            t("selectStore")
                          )}
                        </button>
                        {(store.role === "OWNER" ||
                          store.role === "MANAGER") && (
                          <div className="flex flex-col items-start gap-1">
                            <Link
                              href={`/stores/${encodeURIComponent(store.slug)}/settings`}
                              aria-label={common("storeSettings.openFor", {
                                name: store.shopName,
                              })}
                              className={`${cardActionClass} text-sm font-semibold text-primary/70 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-accent`}
                            >
                              <Settings className="size-4" aria-hidden="true" />
                              {common("storeSettings.title")}
                            </Link>
                            {store.role === "OWNER" && (
                              <button
                                type="button"
                                disabled={selecting !== null}
                                onClick={() => {
                                  deletion.reset()
                                  setDeletingStore(store)
                                }}
                                aria-label={t("deleteFor", {
                                  name: store.shopName,
                                })}
                                className={`${cardActionClass} text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700 disabled:opacity-50`}
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                                {t("deleteStore")}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <div className="flex justify-center py-12">
            <Spinner label={common("common.loading")} />
          </div>
        )}
      </main>
      {switchTarget && (
        <ConfirmAccountSwitch
          currentName={
            data?.stores.find((store) => store.id === data.activeStoreId)
              ?.shopName ?? t("personalAccount")
          }
          target={switchTarget}
          busy={selecting !== null}
          error={selectionError}
          onClose={() => setSwitchTarget(null)}
          onConfirm={() => void confirmSwitch()}
        />
      )}
      {deletingStore && (
        <Modal
          title={t("deleteTitle", { name: deletingStore.shopName })}
          description={t("deleteWarning")}
          onClose={() => setDeletingStore(null)}
          dismissDisabled={deletion.loading}
        >
          {deletion.error && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {t("deleteError")}
            </p>
          )}
          <div className="form-actions flex-wrap">
            <button
              type="button"
              autoFocus
              disabled={deletion.loading}
              onClick={() => setDeletingStore(null)}
              className="form-submit border border-primary/15 disabled:opacity-50"
            >
              {common("common.cancel")}
            </button>
            <Button
              loading={deletion.loading}
              onClick={() => void deletion.execute(deletingStore.id)}
              className="form-submit bg-red-700 text-white hover:bg-red-800 disabled:opacity-50"
            >
              {t("deleteConfirm")}
            </Button>
          </div>
        </Modal>
      )}
      <Footer />
    </div>
  )
}
