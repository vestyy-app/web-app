"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import {
  ArrowUpRightIcon,
  HeartIcon,
  RecycleIcon,
  SparklesIcon,
} from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"

export default function AuthCard({
  mode,
  onModeChange,
  disabled = false,
  children,
}: {
  mode: "login" | "register"
  onModeChange: (mode: "login" | "register") => void
  disabled?: boolean
  children: ReactNode
}) {
  const t = useTranslations("auth")

  return (
    <main className="main-container pb-6 sm:pb-10 lg:pb-14">
      <section
        data-auth-card
        aria-labelledby="auth-title"
        className="relative isolate mx-auto grid max-w-[1240px] lg:grid-cols-[1.15fr_1fr] xl:grid-cols-[1.4fr_1fr]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-28 start-1/2 size-80 -translate-x-1/2 rounded-full border border-primary/8 lg:start-[53.5%] xl:start-[58.333%] rtl:translate-x-1/2" />
          <div className="absolute -top-16 start-1/2 size-56 -translate-x-1/2 rounded-full border border-primary/8 lg:start-[53.5%] xl:start-[58.333%] rtl:translate-x-1/2" />
        </div>
        <aside
          data-auth-hero
          className="relative flex flex-col overflow-hidden px-6 py-5 text-primary sm:px-8 sm:py-6 lg:px-10 xl:px-12"
        >
          <p className="mb-5 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] uppercase text-primary/60 lg:mb-6 lg:text-[11px]">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-accent"
            />
            {t("card.eyebrow")}
          </p>
          <h2 className="max-w-lg text-[clamp(1.8rem,3.2vw,3.3rem)] leading-[1.04] font-black tracking-[-0.045em] text-balance rtl:leading-[1.45] rtl:tracking-normal">
            {t(`card.${mode}Title`)}{" "}
            <span className="text-accent">{t(`card.${mode}Accent`)}</span>
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary/65 lg:mt-5 lg:text-[15px]">
            {t("card.description")}
          </p>

          <div className="relative mt-6 hidden flex-1 flex-col justify-end lg:flex">
            <div className="relative mt-2 overflow-hidden rounded-2xl border border-primary/10 bg-white/30">
              <Image
                src="/categories/women.png"
                alt=""
                width={1600}
                height={1140}
                className="aspect-[1.9] w-full object-cover"
              />
              <div className="absolute inset-0 bg-black/15" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4">
                <p className="max-w-44 text-lg leading-tight font-bold tracking-tight text-white">
                  {t("card.imageNote")}
                </p>
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-primary"
                >
                  <ArrowUpRightIcon className="size-5 rtl:-scale-x-100" />
                </span>
              </div>
            </div>
            <div className="absolute -end-3 -top-1 inline-flex rotate-[7deg] items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-xs font-bold text-primary shadow-lg rtl:-rotate-[7deg]">
              <SparklesIcon aria-hidden="true" className="size-4" />
              {t("card.findYourFavorite")}
            </div>
          </div>

          <ul className="mt-6 hidden flex-wrap gap-x-5 gap-y-2 border-t border-primary/10 pt-5 text-xs font-medium text-primary/65 sm:flex lg:mt-7">
            {[
              { icon: HeartIcon, label: "buy" },
              { icon: ArrowUpRightIcon, label: "sell" },
              { icon: RecycleIcon, label: "repeat" },
            ].map(({ icon: Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-1.5">
                <Icon aria-hidden="true" className="size-3.5 text-accent" />
                {t(`card.${label}`)}
              </li>
            ))}
          </ul>
        </aside>

        <div
          data-auth-form
          className="min-w-0 px-6 py-5 sm:px-10 sm:py-6 lg:flex lg:flex-col lg:justify-start lg:px-12 xl:px-14"
        >
          <div className="mx-auto w-full max-w-md">
            <div
              role="tablist"
              data-auth-navigation
              aria-label={t("card.navigation")}
              className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1"
            >
              {(["login", "register"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  id={`auth-${tab}-tab`}
                  aria-controls={`auth-${tab}-panel`}
                  aria-selected={mode === tab}
                  tabIndex={mode === tab ? 0 : -1}
                  disabled={disabled}
                  onClick={() => onModeChange(tab)}
                  onKeyDown={(event) => {
                    if (
                      !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                        event.key,
                      )
                    )
                      return
                    event.preventDefault()
                    const next =
                      event.key === "Home"
                        ? "login"
                        : event.key === "End"
                          ? "register"
                          : tab === "login"
                            ? "register"
                            : "login"
                    onModeChange(next)
                    document.getElementById(`auth-${next}-tab`)?.focus()
                  }}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-center text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    mode === tab
                      ? "bg-white text-primary shadow-sm"
                      : "text-primary/55 hover:text-primary",
                  )}
                >
                  {t(`card.${tab}Tab`)}
                </button>
              ))}
            </div>
            <h1
              id="auth-title"
              className="text-3xl leading-tight font-black tracking-tight sm:text-[2.1rem]"
            >
              {t(`${mode}.title`)}
            </h1>
            <p className="mt-2 mb-5 text-sm leading-relaxed text-primary/55">
              {t(`${mode}.subtitle`)}
            </p>
            {children}
          </div>
        </div>
      </section>
    </main>
  )
}
