"use client"

import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { localeDirection, type Locale } from "@/i18n/config"
import { useLocale, useTranslations } from "next-intl"

export function AuthHeading({
  title,
  description,
}: {
  title: string
  description?: string
}) {
  return (
    <>
      <h1
        id="auth-title"
        className="text-3xl leading-tight font-black tracking-tight sm:text-[2.1rem]"
      >
        {title}
      </h1>
      {description && (
        <p className="mt-2 mb-5 text-sm leading-relaxed text-primary/55">
          {description}
        </p>
      )}
    </>
  )
}

export default function AuthLayout({
  children,
  title,
  description,
  heroIsTitle = false,
}: {
  children: ReactNode
  title?: string
  description?: string
  heroIsTitle?: boolean
}) {
  const t = useTranslations("auth")
  const direction = localeDirection(useLocale() as Locale)
  const HeroHeading = heroIsTitle ? "h1" : "h2"
  return (
    <main className="min-h-dvh bg-white text-primary lg:h-dvh lg:overflow-hidden">
      <section
        data-auth-card
        dir="ltr"
        aria-labelledby="auth-title"
        className="grid min-h-dvh w-full lg:h-full lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]"
      >
        <aside
          data-auth-hero
          dir={direction}
          className="relative isolate min-h-[320px] overflow-hidden bg-background sm:min-h-[400px] lg:min-h-0"
        >
          <Image
            data-auth-illustration
            src="/illustrations/auth-signup-morocco-v2.webp"
            alt=""
            fill
            priority
            fetchPriority="high"
            sizes="(min-width: 1024px) 70vw, 100vw"
            className="-z-20 object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-linear-to-b from-black/55 via-black/20 to-transparent"
          />
          <div className="relative max-w-3xl px-6 py-8 text-start text-white [text-shadow:0_2px_12px_rgb(0_0_0/0.45)] sm:px-10 sm:py-10 lg:px-12 lg:py-14 xl:px-16">
            <HeroHeading
              id={heroIsTitle ? "auth-title" : undefined}
              className="text-[clamp(1.8rem,3.5vw,4rem)] leading-[1.12] font-black tracking-tight text-balance rtl:leading-[1.5] rtl:tracking-normal"
            >
              {t("card.registerTitle")}{" "}
              <span className="text-accent">{t("card.registerAccent")}</span>
            </HeroHeading>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/90 sm:text-base lg:text-lg">
              {t("card.registerDescription")}
            </p>
          </div>
        </aside>

        <div
          data-auth-form
          dir={direction}
          className="@container flex min-w-0 flex-col bg-white px-6 py-6 sm:px-10 lg:h-dvh lg:overflow-y-auto lg:px-5 xl:px-8 2xl:px-10"
        >
          <Link
            href="/"
            className="mb-6 inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-primary/10 px-3 py-2 text-sm font-semibold text-primary/65 transition hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
            {t("card.returnHome")}
          </Link>
          <div className="mx-auto my-auto w-full max-w-md py-4 sm:py-6">
            {title && <AuthHeading title={title} description={description} />}
            {children}
          </div>
        </div>
      </section>
    </main>
  )
}
