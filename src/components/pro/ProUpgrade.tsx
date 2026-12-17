"use client"

import { useEffect, useState } from "react"
import { useNotifications } from "@/components/shared/NotificationProvider"
import Button from "@/components/shared/Button"
import Spinner from "@/components/shared/Spinner"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import {
  ArrowRight,
  ArrowLeftRight,
  Check,
  CircleCheck,
  Store,
  UserRound,
} from "lucide-react"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import { useApiAction } from "@/hooks/use-api-action"
import { useApiQuery } from "@/hooks/use-api-query"
import { getProfileAction, upgradeToProAction } from "@/lib/actions/profile"

export default function ProUpgrade({ returnTo }: { returnTo: string }) {
  const t = useTranslations("proUpgrade")
  const common = useTranslations("common")
  const router = useRouter()
  const { notify } = useNotifications()
  const [upgraded, setUpgraded] = useState(false)
  useEffect(() => {
    if (!upgraded) {
      return
    }
    const timer = window.setTimeout(
      () => window.location.replace(returnTo),
      1600,
    )
    return () => window.clearTimeout(timer)
  }, [upgraded, returnTo])
  const profile = useApiQuery(getProfileAction, {
    loading: false,
    onError: (error) => {
      if (error.status === 401) {
        router.replace("/auth")
      }
    },
  })
  const upgrade = useApiAction(upgradeToProAction, {
    loading: false,
    onSuccess: () => {
      setUpgraded(true)
      notify.success(t("successTitle"))
    },
  })

  const primaryClassName =
    "flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-accent px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
  const features = ["stores", "team", "personal"] as const

  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <Header />
      <main className="main-container page-main flex-1 pb-7 sm:pb-10 lg:pb-14">
        <div className="w-full">
          <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16 xl:gap-24">
            <div>
              <h1 className="max-w-lg text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
                {t("title")}
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-primary/65 sm:text-lg">
                {t("description")}
              </p>
              <ul className="mt-9 hidden space-y-6 lg:block">
                {features.map((key) => (
                  <li key={key} className="flex items-center gap-5">
                    <Image
                      src={`/illustrations/pro-benefits/${key}.webp`}
                      alt=""
                      width={112}
                      height={112}
                      sizes="112px"
                      className="size-28 shrink-0 object-contain"
                    />
                    <div>
                      <h2 className="text-sm font-bold">{t(`${key}Title`)}</h2>
                      <p className="mt-1 max-w-sm text-sm leading-relaxed text-primary/60">
                        {t(key)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <section
              aria-labelledby="pro-upgrade-card-title"
              className="overflow-hidden rounded-[2rem] border border-primary/10 bg-white shadow-[0_16px_48px_-24px_rgba(21,21,21,0.2)]"
            >
              <div
                className="relative isolate overflow-hidden bg-primary px-6 pt-6 pb-7 sm:px-8"
                aria-hidden="true"
              >
                <div className="pointer-events-none absolute -end-12 -top-24 size-64 rounded-full border-[36px] border-white/5" />
                <div className="relative mb-7 flex items-center justify-between">
                  <span className="text-sm font-bold text-white">
                    Vestyy <span className="text-sub-accent">Pro</span>
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/70">
                    {t("preview")}
                  </span>
                </div>
                <div className="relative rounded-2xl bg-background p-4 shadow-xl sm:p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-white">
                      <Store className="size-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{t("previewStore")}</p>
                      <div className="mt-2 h-1.5 w-24 rounded-full bg-primary/10" />
                    </div>
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sub-accent">
                      <Check className="size-4" />
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    {[
                      "bg-muted-accent/50",
                      "bg-femme/50",
                      "bg-sub-accent/40",
                    ].map((color) => (
                      <div
                        key={color}
                        className={`flex h-12 items-end rounded-lg p-2 ${color}`}
                      >
                        <div className="h-1 w-8 rounded-full bg-primary/15" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="relative mx-auto -mt-1 flex w-fit items-center gap-2 rounded-b-xl bg-sub-accent px-4 py-2 text-xs font-bold">
                  <UserRound className="size-3.5" />
                  {t("personalTitle")}
                  <ArrowLeftRight className="size-3.5" />
                  <Store className="size-3.5" />
                </div>
              </div>

              <div className="p-6 sm:p-8">
                <h2
                  id="pro-upgrade-card-title"
                  className="text-2xl font-extrabold tracking-tight"
                >
                  {t("cardTitle")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-primary/60">
                  {t("cardDescription")}
                </p>
                <ul className="my-6 space-y-3 lg:hidden">
                  {features.map((key) => (
                    <li key={key} className="flex items-center gap-3 text-sm">
                      <Image
                        src={`/illustrations/pro-benefits/${key}.webp`}
                        alt=""
                        width={64}
                        height={64}
                        sizes="64px"
                        className="size-16 shrink-0 object-contain"
                      />
                      <span>{t(`${key}Title`)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  {upgraded ? (
                    <div role="status" className="space-y-4">
                      <CircleCheck
                        className="size-10 text-accent"
                        aria-hidden="true"
                      />
                      <h3 className="text-xl font-bold">{t("successTitle")}</h3>
                      <p className="text-sm leading-relaxed text-primary/60">
                        {t("successDescription")}
                      </p>
                      <a href={returnTo} className={primaryClassName}>
                        {t("returnToPage")}
                        <ArrowRight
                          className="size-4 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  ) : profile.error ? (
                    <div role="alert" className="space-y-4">
                      <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                        {t("error")}
                      </p>
                      <button
                        type="button"
                        onClick={() => void profile.refetch()}
                        className={primaryClassName}
                      >
                        {common("retry")}
                      </button>
                    </div>
                  ) : !profile.data ? (
                    <div className="flex min-h-12 items-center justify-center text-primary/60">
                      <Spinner label={common("loading")} />
                    </div>
                  ) : profile.data.accountType === "PRO" ? (
                    <div className="space-y-4">
                      <p
                        role="status"
                        className="flex items-center gap-2 text-sm font-semibold"
                      >
                        <CircleCheck
                          className="size-5 text-accent"
                          aria-hidden="true"
                        />
                        {t("alreadyPro")}
                      </p>
                      <Link href="/stores" className={primaryClassName}>
                        {t("continue")}
                        <ArrowRight
                          className="size-4 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  ) : (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault()
                        if (!upgrade.loading) {
                          void upgrade.execute()
                        }
                      }}
                    >
                      {upgrade.error && (
                        <p
                          role="alert"
                          className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                        >
                          {t("error")}
                        </p>
                      )}
                      <Button
                        type="submit"
                        loading={upgrade.loading}
                        className={primaryClassName}
                      >
                        {t("action")}
                        <ArrowRight
                          className="size-4 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </Button>
                    </form>
                  )}
                </div>
                <p className="mt-4 text-center text-xs leading-relaxed text-primary/50">
                  {t("nextStep")}
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
