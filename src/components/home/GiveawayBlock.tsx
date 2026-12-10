"use client"

import { useId, useState } from "react"
import Modal from "@/components/shared/Modal"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { GiftIcon, ArrowUpRightIcon, SparklesIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export default function GiveawayBlock({
  authenticated,
}: {
  authenticated: boolean
}) {
  const t = useTranslations("home.giveaway")
  const titleId = useId()
  const [detailsOpen, setDetailsOpen] = useState(false)

  return (
    <section
      aria-labelledby={titleId}
      data-giveaway
      className="relative isolate overflow-hidden rounded-none border border-white/10 bg-primary px-6 py-10 text-white shadow-[0_8px_28px_rgb(0_0_0/0.08)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-16 -top-16 -z-10 size-56 rounded-full bg-sub-accent/15 blur-3xl"
      />
      <GiftIcon
        aria-hidden="true"
        className="pointer-events-none absolute -end-6 top-20 -z-10 size-32 rotate-12 stroke-1 text-white/5 rtl:-rotate-12"
      />
      <div className="mb-10 flex items-center justify-between gap-3">
        <Badge
          variant="outline"
          className="rounded-none border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-white/85 uppercase"
        >
          {t("label")}
        </Badge>
        <SparklesIcon aria-hidden="true" className="size-4 text-sub-accent" />
      </div>
      <h2
        id={titleId}
        className="text-[3.5rem] leading-[0.95] font-black tracking-tight"
      >
        {t("title")}{" "}
        <span className="block text-sub-accent">{t("highlight")}</span>
      </h2>
      <p className="mt-4 text-sm leading-relaxed font-semibold text-white/90">
        {t("prize")}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-white/65">
        {t("description")}
      </p>
      <div className="mt-3">
        <p
          className="max-h-15 overflow-hidden text-xs leading-5 text-white/55"
          style={{
            maskImage:
              "linear-gradient(to bottom, black 40%, transparent 100%)",
          }}
        >
          {t("preview")}
        </p>
        <Button
          type="button"
          variant="link"
          aria-haspopup="dialog"
          onClick={() => setDetailsOpen(true)}
          className="mt-1 h-auto min-h-9 justify-start gap-1.5 px-0 text-xs font-medium text-white/55 hover:text-white"
        >
          {t("learnMore")}
          <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
        </Button>
      </div>
      <div aria-hidden="true" className="mt-8 h-px bg-white/10" />
      <Button
        asChild
        className="group mt-5 h-auto min-h-11 w-full justify-between rounded-none bg-sub-accent px-3.5 py-3 text-start text-xs font-bold text-primary whitespace-normal hover:bg-sub-accent/90"
      >
        <Link href={authenticated ? "/listings/new" : "/login"}>
          {t("action")}
          <ArrowUpRightIcon
            aria-hidden="true"
            className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
          />
        </Link>
      </Button>
      {!authenticated && (
        <p className="mt-2 text-center text-[11px] leading-relaxed text-white/45">
          {t("signInHint")}
        </p>
      )}
      {detailsOpen && (
        <Modal
          title={t("detailsTitle")}
          description={t("prize")}
          variant="dark"
          size="large"
          className="isolate overflow-hidden"
          onClose={() => setDetailsOpen(false)}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -end-24 -top-24 -z-10 size-64 rounded-full bg-sub-accent/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -start-24 -bottom-24 -z-10 size-64 rounded-full bg-sub-accent/10 blur-3xl"
          />
          <ol className="mt-6 space-y-6 sm:mt-8 sm:space-y-7">
            {(["publish", "chances", "prizes"] as const).map((step, index) => (
              <li key={step} className="flex items-start gap-4 sm:gap-5">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-2xl bg-sub-accent/20 text-sm font-black text-sub-accent ring-1 ring-sub-accent/40 sm:size-10 sm:text-base"
                >
                  {index + 1}
                </span>
                <div className="pt-0.5 sm:pt-1">
                  <h3 className="text-base font-bold text-white sm:text-lg">
                    {t(`steps.${step}.title`)}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/75 sm:text-base">
                    {t(`steps.${step}.description`)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <Button
            asChild
            className="group mt-8 h-auto min-h-12 w-full justify-center rounded-full bg-sub-accent py-3.5 text-base font-bold text-primary hover:bg-sub-accent/90"
          >
            <Link
              href={authenticated ? "/listings/new" : "/login"}
              onClick={() => setDetailsOpen(false)}
            >
              {t("action")}
              <ArrowUpRightIcon
                aria-hidden="true"
                className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
              />
            </Link>
          </Button>
        </Modal>
      )}
    </section>
  )
}
