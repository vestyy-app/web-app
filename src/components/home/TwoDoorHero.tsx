"use client"

import React, { useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import Link from "next/link"
import Image from "next/image"
import { useMetadataLabel } from "@/hooks/use-metadata-label"
import Button from "@/components/shared/Button"

// Local photos in /public/clothing (img.png, img_1.png ... img_9.png).
// They go through next/image, which resizes per device, serves AVIF/WebP and caches the result
// (see `images` and `headers` in next.config).
const productImages = [
  "/clothing/img.png",
  "/clothing/img_1.png",
  "/clothing/img_2.png",
  "/clothing/img_3.png",
  "/clothing/img_4.png",
  "/clothing/img_5.png",
  "/clothing/img_6.png",
  "/clothing/img_7.png",
  "/clothing/img_8.png",
  "/clothing/img_9.png",
]

// slightly varied crops so the cards don't all frame their photo the same way
const crops = ["50% 25%", "50% 60%", "40% 40%", "60% 30%"]

// Placeholder data: `pro` and `isNew` are demo flags until listings come from your API.
// `img` indexes productImages; titles are placeholders, match them to each photo.
const products = [
  { id: 1, title: "Veste en jean vintage", price: "180", city: "Casablanca", img: 0 },
  { id: 2, title: "Chemise en lin", price: "90", city: "Rabat", img: 1 },
  { id: 3, title: "Vase en céramique", price: "60", city: "Marrakech", img: 2 },
  { id: 4, title: "Veste en jean oversize", price: "220", city: "Rabat", img: 3 },
  { id: 5, title: "Chemise à pois", price: "75", city: "Casablanca", img: 4 },
  { id: 6, title: "Vase artisanal", price: "110", city: "Marrakech", img: 5 },
  { id: 7, title: "Chemise vintage", price: "85", city: "Marrakech", img: 6 },
  { id: 8, title: "Vase en grès", price: "95", city: "Rabat", img: 7 },
  { id: 9, title: "Veste en jean brodée", price: "150", city: "Casablanca", img: 8 },
  { id: 10, title: "Chemise bleue", price: "70", city: "Rabat", img: 9 },
  { id: 11, title: "Vase décoratif", price: "80", city: "Casablanca", img: 0 },
  { id: 12, title: "Veste en jean délavée", price: "130", city: "Marrakech", img: 1 },
].map((p, i) => ({ ...p, pro: i % 3 === 1, isNew: i % 4 === 2 }))

// ONE row, 9 cards so it still overflows both edges on very wide screens
const shelf = Array.from({ length: 9 }, (_, i) => products[i % products.length])

// ───────────── seller cards (Sell side) ─────────────
// Decorative previews of the two seller types. Text is placeholder French, like the rest of the mockup.
const cardShadow = "shadow-[0_18px_32px_-18px_rgba(20,17,15,0.5)]"

function ParticulierCard({ className = "" }: { className?: string }) {
  return (
      <div
          className={`flex flex-col overflow-hidden rounded-2xl bg-white p-3 font-sans text-ink ${cardShadow} ${className}`}
      >
        <div className="mb-2.5 flex items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[13px] font-bold text-accent">
            Y
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[12px] font-bold">Yasmine</div>
            <div className="text-[10px] font-medium text-ink/50">Particulier</div>
          </div>
        </div>
        <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-xl bg-paper-2">
          <Image
              src={productImages[0]}
              alt="Veste en jean vintage"
              fill
              sizes="190px"
              className="object-cover"
          />
          <div className="absolute right-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
            180 DH
          </div>
        </div>
        <div className="mt-2 truncate text-[12px] font-semibold">Veste en jean vintage</div>
        <div className="mt-auto flex gap-1.5 pt-2.5">
        <span className="flex h-8 flex-1 items-center justify-center rounded-lg bg-ink text-[11px] font-bold text-white">
          Message
        </span>
          <span className="flex h-8 flex-1 items-center justify-center rounded-lg border border-ink/10 text-[11px] font-bold text-ink">
          Appeler
        </span>
        </div>
      </div>
  )
}

function ProCard({ className = "" }: { className?: string }) {
  return (
      <div
          className={`flex flex-col overflow-hidden rounded-2xl bg-white font-sans text-ink ${cardShadow} ${className}`}
      >
        <div className="flex flex-1 flex-col p-3">
          <div className="mb-2.5 flex items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink text-[13px] font-bold text-paper">
              A
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[12px] font-bold">Atelier Médina</span>
                <span className="shrink-0 rounded-full bg-ink px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-paper">
                Pro
              </span>
              </div>
              <div className="text-[10px] font-medium text-ink/50">24 articles</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {products.slice(0, 4).map((p) => (
                <div
                    key={p.id}
                    className="relative aspect-square overflow-hidden rounded-lg bg-paper-2"
                >
                  <Image
                      src={productImages[p.img]}
                      alt={p.title}
                      fill
                      sizes="100px"
                      className="object-cover"
                  />
                  <div className="absolute bottom-1.5 left-1.5 rounded-full bg-paper/90 px-1.5 py-px text-[9px] font-bold tabular-nums text-ink">
                    {p.price} DH
                  </div>
                </div>
            ))}
          </div>
          <div className="mt-auto pt-3">
          <span className="flex h-8 items-center justify-center rounded-lg bg-ink text-[11px] font-bold text-white">
            Voir la boutique
          </span>
          </div>
        </div>
      </div>
  )
}

export default function TwoDoorHero() {
  const t = useTranslations()
  const locale = useLocale()
  // text direction only: the desktop layout itself stays LTR so Shop/Sell never swap sides
  const dir = locale === "ar" ? "rtl" : "ltr"
  const label = useMetadataLabel()
  const [mobileActiveTab, setMobileActiveTab] = useState<"shop" | "sell">("shop")

  return (
      <div className="hero mb-5 paper-grain relative w-full overflow-hidden bg-sand lg:h-[clamp(348px,40.8svh,396px)] lg:[background:linear-gradient(90deg,var(--color-sand)_var(--split),var(--color-forest)_var(--split))]">
        {/* ───────────── DESKTOP (dir="ltr" keeps Shop left / Sell right in every language; text blocks set their own dir) ───────────── */}
        <div dir="ltr" className="hidden h-full w-full pt-3 lg:grid lg:grid-cols-[var(--split)_calc(100%-var(--split))] lg:grid-rows-[auto_minmax(0,1fr)]">
          {/* ROW 1: one-line headline, centered across the full hero */}
          <div className="col-span-2 row-start-1 flex justify-center pb-2">
            <h1
                dir={dir}
                className="pointer-events-none w-full select-none whitespace-nowrap text-center font-serif text-[clamp(1.5rem,2.6vw,2.6rem)] font-normal leading-[1.1] tracking-[-0.03em]"
                style={{
                  background:
                      "linear-gradient(90deg, var(--color-ink) var(--split), var(--color-paper) var(--split))",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  color: "transparent",
                }}
            >
              {t("home.hero.new.headlineA")}{" "}
              <span className="italic">{t("home.hero.new.headlineB")}</span>.
            </h1>
          </div>

          {/* ROW 2 LEFT: Shop */}
          <div className="left-half col-start-1 row-start-2 flex min-h-0 flex-col items-center">
            <div dir={dir} className="flex flex-col items-center px-8 text-center">
              <p className="mb-2 text-[15px] leading-snug text-ink/60">
                {t("home.hero.new.shopSubcopy")}
              </p>
              <Link href="/search">
                <button className="mb-3 h-10 rounded-full bg-ink px-6 text-[14px] font-bold text-paper transition-colors hover:bg-ink/90">
                  {t("home.hero.new.shopCta")}
                </button>
              </Link>
            </div>

            {/* single shelf: cards run past the bottom edge and are cut by the banner height; sides stay faded */}
            <div className="relative min-h-0 w-full flex-1 overflow-hidden">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 backdrop-blur-[4px] [mask-image:linear-gradient(to_right,#000,transparent)]" />
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 backdrop-blur-[4px] [mask-image:linear-gradient(to_left,#000,transparent)]" />

              <div className="flex justify-center gap-5 pt-0.5 [mask-image:linear-gradient(to_right,transparent,#000_20%,#000_80%,transparent)]">
                {shelf.map((p, i) => (
                    <div key={i} className="w-[172px] shrink-0">
                      <div className="relative aspect-[3/5] overflow-hidden rounded-[20px] bg-paper-2 shadow-[0_14px_24px_-18px_rgba(20,17,15,0.28)]">
                        <Image
                            src={productImages[p.img]}
                            alt={p.title}
                            fill
                            sizes="172px"
                            style={{ objectPosition: crops[i % crops.length] }}
                            className="object-cover"
                        />
                        {p.pro && (
                            <div className="absolute left-2.5 top-2.5 rounded-full bg-paper/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-ink backdrop-blur">
                              Pro
                            </div>
                        )}
                        <div className="absolute right-2.5 top-2.5 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                          {p.price} DH
                        </div>
                      </div>
                    </div>
                ))}
              </div>
            </div>
          </div>

          {/* ROW 2 RIGHT: Sell */}
          <div className="right-half col-start-2 row-start-2 flex min-h-0 flex-col items-center">
            <div dir={dir} className="flex flex-col items-center px-8 text-center">
              <p className="mb-2 text-[15px] leading-snug text-paper/60">
                {t("home.hero.new.sellSubcopy")}
              </p>
              {/* main CTA + a quiet entry point for shops, on one row so both halves keep the same height */}
              <div className="mb-3 flex items-center gap-5">
                <Link href="/listings/new">
                  <button className="h-10 whitespace-nowrap rounded-full border border-paper/25 px-6 text-[14px] font-bold text-paper transition-all hover:bg-paper hover:text-ink">
                    {t("home.hero.new.sellCta")}
                  </button>
                </Link>
                <Link
                    href="/listings/new?type=pro"
                    className="whitespace-nowrap text-[13px] font-semibold text-paper/70 underline underline-offset-4 transition-colors hover:text-paper"
                >
                  {t("home.hero.new.sellProLink")}
                </Link>
              </div>
            </div>

            {/* seller cards: Particulier behind, Boutique Pro in front, cut by the bottom edge like the shop cards */}
            <div className="relative flex min-h-0 w-full flex-1 justify-center overflow-hidden pt-0.5">
              <div className="animate-float relative h-[340px] w-[390px] shrink-0">
                <ParticulierCard className="absolute left-0 top-3 z-10 w-[190px] origin-bottom -rotate-3" />
                <ProCard className="absolute right-0 top-0 z-20 w-[220px] rotate-2" />
              </div>
            </div>
          </div>

          {/* hairline divider */}
          <div className="pointer-events-none absolute inset-y-0 left-[var(--split)] z-40 hidden w-px bg-paper/10 lg:block" />
        </div>

        {/* ───────────── MOBILE ───────────── */}
        <div className="flex flex-col pb-28 pt-8 lg:hidden">
          <div className="flex flex-col items-center px-6">
            <h1 className="mb-6 text-center font-serif text-[clamp(1.9rem,8vw,2.6rem)] leading-[1] tracking-[-0.035em] text-ink">
              {t("home.hero.new.headlineA")}{" "}
              <span className="italic">{t("home.hero.new.headlineB")}</span>.
            </h1>

            <div className="mb-6 flex w-full max-w-sm rounded-full bg-ink/5 p-1">
              <button
                  onClick={() => setMobileActiveTab("shop")}
                  className={`flex-1 rounded-full py-2.5 text-[13px] font-bold transition-all ${
                      mobileActiveTab === "shop"
                          ? "bg-white text-ink shadow-sm"
                          : "text-ink/40"
                  }`}
              >
                Acheter
              </button>
              <button
                  onClick={() => setMobileActiveTab("sell")}
                  className={`flex-1 rounded-full py-2.5 text-[13px] font-bold transition-all ${
                      mobileActiveTab === "sell"
                          ? "bg-white text-ink shadow-sm"
                          : "text-ink/40"
                  }`}
              >
                Vendre
              </button>
            </div>

            <div className="relative flex w-full justify-center">
              <div
                  className={`w-full transition-all duration-500 ${
                      mobileActiveTab === "shop"
                          ? "scale-100 opacity-100"
                          : "pointer-events-none absolute scale-95 opacity-0"
                  }`}
              >
                <div className="grid grid-cols-2 gap-4">
                  {products.slice(0, 4).map((p) => (
                      <div key={p.id} className="flex flex-col gap-2">
                        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl shadow-lg">
                          <Image
                              src={productImages[p.img]}
                              alt={p.title}
                              fill
                              sizes="45vw"
                              className="object-cover"
                          />
                          {p.pro && (
                              <div className="absolute left-2 top-2 rounded-full bg-paper/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-ink backdrop-blur">
                                Pro
                              </div>
                          )}
                          <div className="absolute right-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">
                            {p.price} DH
                          </div>
                        </div>
                        <div className="flex flex-col">
                      <span className="text-[12px] font-semibold text-ink">
                        {p.title}
                      </span>
                          <span className="text-[10px] uppercase tracking-wider text-ink/55">
                        {label(p.city)} · {p.isNew ? "Neuf" : "Occasion"}
                      </span>
                        </div>
                      </div>
                  ))}
                </div>
              </div>

              <div
                  className={`flex w-full justify-center transition-all duration-500 ${
                      mobileActiveTab === "sell"
                          ? "scale-100 opacity-100"
                          : "pointer-events-none absolute scale-95 opacity-0"
                  }`}
              >
                <div className="grid w-full max-w-sm grid-cols-2 gap-3">
                  <ParticulierCard />
                  <ProCard />
                </div>
              </div>
            </div>
          </div>

          {/* sticky mobile CTA */}
          <div className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-t from-sand to-transparent p-6">
            <Link
                href={mobileActiveTab === "shop" ? "/search" : "/listings/new"}
                className="block"
            >
              <Button className="h-14 w-full rounded-full bg-accent text-[16px] font-bold text-white shadow-xl hover:bg-accent-hover">
                {mobileActiveTab === "shop"
                    ? t("home.hero.new.shopCta")
                    : t("home.hero.new.sellCta")}
              </Button>
            </Link>
          </div>
        </div>

        {/* trust bar (desktop only): floats over the faded crop line */}
        <div className="absolute bottom-2 left-1/2 z-50 hidden w-full max-w-fit -translate-x-1/2 px-6 lg:block">
          <div className="overflow-hidden whitespace-nowrap rounded-full border border-ink/5 bg-paper/85 px-5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.08)] backdrop-blur-md">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.1em] text-ink">
              {t("home.hero.new.trustBar")}
            </p>
          </div>
        </div>

        <style jsx>{`
          .hero {
            --split: 50%;
            transition: --split 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
          }
          @media (min-width: 1024px) and (hover: hover) {
            .hero:has(.left-half:hover) {
              --split: 56%;
            }
            .hero:has(.right-half:hover) {
              --split: 44%;
            }
          }
          @keyframes float {
            0%,
            100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-4px);
            }
          }
          .animate-float {
            animation: float 4s ease-in-out infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .animate-float {
              animation: none;
            }
          }
        `}</style>
      </div>
  )
}