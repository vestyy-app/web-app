"use client"

import { useId, useRef, useState } from "react"
import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { X } from "lucide-react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { giveaway, giveawayValues } from "@/constants/giveaway"
import { defaultLocale, isLocale } from "@/i18n/config"
import { useApiQuery } from "@/hooks/use-api-query"
import { getMonthlyGiveawayEntriesAction } from "@/lib/actions/profile"
import {
  GiveawayPhotos,
  PhotoStack,
  StepVisual,
  useGiveawayPhotos,
} from "./GiveawayPhotos"

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#222]"
const textLink = `text-sm font-semibold underline underline-offset-4 ${focus}`
const overlay = "z-[110] bg-black/35 motion-reduce:!animate-none"

function CloseButton() {
  const t = useTranslations("common")
  return (
    <DialogClose
      aria-label={t("close")}
      className={`absolute end-4 top-4 z-10 grid size-10 place-items-center rounded-full border border-[#ebebeb] bg-white text-[#222] ${focus}`}
    >
      <X size={20} aria-hidden="true" />
    </DialogClose>
  )
}

export default function GiveawayBlock({
  authenticated,
}: {
  authenticated: boolean
}) {
  const t = useTranslations("home.giveaway")
  const locale = useLocale()
  const values = giveawayValues(isLocale(locale) ? locale : defaultLocale)
  const titleId = useId()
  const rulesId = useId()
  const rules = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  const dragStart = useRef<number | null>(null)
  const urls = useGiveawayPhotos(open)
  const { data: profile } = useApiQuery(getMonthlyGiveawayEntriesAction, {
    enabled: authenticated,
    deps: [authenticated],
    loading: false,
  })
  const count = authenticated ? (profile?.monthlyGiveawayEntries ?? 0) : 0
  const badge = (
    <span className="inline-flex rounded-full bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent">
      {t("badge")}
    </span>
  )
  const entries = count > 0 && (
    <p className="mt-3 text-[15px] font-semibold">{t("entries", { count })}</p>
  )
  const action = (
    <Link
      href={authenticated ? "/listings/new" : "/auth"}
      onClick={() => setOpen(false)}
      className={`flex min-h-12 items-center justify-center rounded-full bg-accent px-5 py-3 text-center text-[15px] font-semibold text-white hover:bg-accent-hover ${focus}`}
    >
      {t(count > 0 ? "another" : "action")}
    </Link>
  )
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <section
        data-giveaway
        aria-labelledby={titleId}
        className="bg-primary px-6 py-10 text-white [&_a:focus-visible]:outline-white"
      >
        <span className="inline-block rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold">
          {t("badge")}
        </span>
        <h2
          id={titleId}
          className="mt-7 text-[3.5rem] font-black leading-[0.98] tracking-tight rtl:leading-tight"
        >
          {t("cardTitle")}{" "}
          <span className="block text-sand">{t("cardHighlight")}</span>
        </h2>
        <div className="my-5">
          <PhotoStack large urls={urls} />
        </div>
        <div>
          <p className="text-xl font-bold leading-tight">
            {t("cardPrize", values)}
          </p>
          <p className="mt-3 text-[15px] leading-snug text-white/80">
            {t("chancesText")}
          </p>
          {entries}
          <DialogTrigger
            className={`my-5 text-start ${textLink} focus-visible:outline-white`}
          >
            {t("learnMore")}
          </DialogTrigger>
          {action}
          {!authenticated && (
            <p className="mt-2 text-center text-xs text-white/75">
              {t("signInHint")}
            </p>
          )}
        </div>
      </section>
      <DialogContent
        showCloseButton={false}
        overlayClassName={overlay}
        className="top-auto bottom-0 z-[111] flex max-h-[94dvh] max-w-none translate-y-0 flex-col gap-0 overflow-hidden rounded-t-[28px] rounded-b-none border-0 bg-white p-0 text-[#222] shadow-xl sm:max-w-none md:top-1/2 md:bottom-auto md:max-h-[calc(100dvh-3rem)] md:w-[calc(100%-3rem)] md:max-w-[920px] md:-translate-y-1/2 md:flex-row md:rounded-[28px] motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0"
      >
        <CloseButton />
        <div
          aria-hidden="true"
          className="grid h-8 shrink-0 touch-none place-items-center md:hidden"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            dragStart.current = event.clientY
          }}
          onPointerCancel={() => {
            dragStart.current = null
          }}
          onPointerUp={(event) => {
            if (
              dragStart.current !== null &&
              event.clientY - dragStart.current > 48
            )
              setOpen(false)
            dragStart.current = null
          }}
        >
          <span className="h-1 w-10 rounded-full bg-[#d2d2d2]" />
        </div>
        <GiveawayPhotos urls={urls} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div
            tabIndex={0}
            className="min-h-0 overflow-y-auto overscroll-contain px-5 py-3 md:py-5 focus-visible:outline-2 focus-visible:-outline-offset-2 md:px-8 md:pt-9"
          >
            <div className="pe-10">{badge}</div>
            <DialogTitle className="mt-3 md:mt-4 text-[32px] leading-[1.12] font-bold tracking-tight">
              {t("title", values)}
            </DialogTitle>
            <DialogDescription className="mt-3 text-[15px] leading-snug text-[#6a6a6a]">
              {t("subtitle")}
            </DialogDescription>
            {entries}
            <ol className="mt-2 divide-y divide-[#ebebeb]">
              {(["publish", "chances", "result"] as const).map(
                (step, index) => (
                  <li
                    key={step}
                    className="flex items-center gap-2 py-3 md:gap-4 md:py-4"
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-7 shrink-0 place-items-center self-start rounded-full bg-[#f4f4f4] text-sm font-semibold"
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <h3 className="text-lg font-semibold leading-snug">
                        {t(step, values)}
                      </h3>
                      <p className="mt-1 text-[15px] leading-snug text-[#6a6a6a]">
                        {t(`${step}Text`, values)}
                      </p>
                    </div>
                    <StepVisual step={step} urls={urls} />
                  </li>
                ),
              )}
            </ol>
            <p className="text-[13px] text-[#6a6a6a]">{t("finePrint")}</p>
            {!giveaway.rulesUrl && (
              <section
                hidden
                ref={rules}
                id={rulesId}
                tabIndex={-1}
                className="mt-4 border-t border-[#ebebeb] py-4 text-[15px] focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <h3 className="font-semibold">{t("rules")}</h3>
                <p className="mt-3">{t("result")}</p>
                <p className="mt-2">{t("subtitle")}</p>
                <p className="mt-2">{t("chancesText")}</p>
                <p className="mt-2">{t("resultText", values)}</p>
                <p className="mt-2">{t("finePrint")}</p>
              </section>
            )}
          </div>
          <footer className="mt-auto flex shrink-0 flex-col gap-3 border-t border-[#ebebeb] bg-white px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-between md:px-8 md:py-5">
            <a
              className={`text-center ${textLink}`}
              href={giveaway.rulesUrl ?? "#" + rulesId}
              aria-controls={giveaway.rulesUrl ? undefined : rulesId}
              onClick={(event) => {
                if (giveaway.rulesUrl || !rules.current) return
                event.preventDefault()
                rules.current.hidden = false
                rules.current.focus({ preventScroll: true })
                rules.current.scrollIntoView({
                  block: "nearest",
                  behavior: "instant",
                })
              }}
            >
              {t("rules")}
            </a>
            {action}
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  )
}
