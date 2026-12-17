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
import { ArrowRight, Settings, Store, Trash2, UserRound } from "lucide-react"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import ProOnboarding from "@/components/pro/ProOnboarding"
import { useApiQuery } from "@/hooks/use-api-query"
import { deleteStoreAction, getStoreSetupAction } from "@/lib/actions/stores"
import {
  selectStoreAction,
  clearStoreSelectionAction,
} from "@/lib/actions/auth"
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
    "inline-flex min-h-8 items-center gap-2 rounded-lg px-3 py-1.5"
  const cardClass =
    "relative flex aspect-square w-full min-w-0 flex-col items-start gap-2 rounded-2xl border border-primary/15 bg-white/50 p-5 text-start transition hover:border-accent/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50 aria-pressed:border-accent aria-pressed:bg-accent/5"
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
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <li>
                <button
                  disabled={selecting !== null}
                  className={cardClass}
                  aria-label={t("personalAccount")}
                  aria-pressed={!data?.activeStoreId}
                  onClick={() =>
                    requestSwitch({ id: null, name: t("personalAccount") })
                  }
                >
                  <UserRound
                    className="size-9 text-primary/60"
                    aria-hidden="true"
                  />
                  <strong className="text-lg">{t("personalAccount")}</strong>
                  {!data?.activeStoreId && (
                    <span className="text-sm text-accent">{t("active")}</span>
                  )}
                  <span
                    className={`${cardActionClass} mt-auto text-sm font-bold`}
                  >
                    {selecting === "personal" ? (
                      <Spinner label={common("common.loading")} />
                    ) : (
                      t("selectMyAccount")
                    )}
                  </span>
                </button>
              </li>
              {data?.stores.map((store) => (
                <li key={store.id} className="relative">
                  <button
                    disabled={selecting !== null}
                    className={cardClass}
                    aria-pressed={data?.activeStoreId === store.id}
                    onClick={() =>
                      requestSwitch({ id: store.id, name: store.shopName })
                    }
                  >
                    <Store
                      className="size-9 shrink-0 text-primary/60"
                      aria-hidden="true"
                    />
                    <strong className="line-clamp-2 break-words text-lg">
                      {store.shopName}
                    </strong>
                    <span className="text-sm text-primary/65">
                      {t(store.role === "OWNER" ? "owner" : "manager")}
                    </span>
                    <span className="text-sm text-primary/65">
                      {store.createdAt
                        ? t("createdOn", {
                            date: format.dateTime(new Date(store.createdAt), {
                              dateStyle: "medium",
                              timeZone: "UTC",
                            }),
                          })
                        : t("creationDateUnavailable")}
                    </span>
                    {data?.activeStoreId === store.id && (
                      <span className="absolute end-5 top-5 max-w-[60%] truncate text-sm font-semibold text-accent">
                        {t("active")}
                      </span>
                    )}
                    <span
                      data-store-select-action
                      className={`${cardActionClass} mt-auto text-sm font-bold ${
                        store.role === "OWNER"
                          ? "mb-18"
                          : store.role === "MANAGER"
                            ? "mb-9"
                            : ""
                      }`}
                    >
                      <ArrowRight className="size-4" aria-hidden="true" />
                      {selecting === store.id ? (
                        <Spinner label={common("common.loading")} />
                      ) : (
                        t("selectStore")
                      )}
                    </span>
                  </button>
                  {(store.role === "OWNER" || store.role === "MANAGER") && (
                    <div className="absolute bottom-5 start-5 ms-px flex flex-col items-start gap-1">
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
                          aria-label={t("deleteFor", { name: store.shopName })}
                          className={`${cardActionClass} text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700 disabled:opacity-50`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          {t("deleteStore")}
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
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
