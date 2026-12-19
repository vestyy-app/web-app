"use client"

import React, { useState, useEffect } from "react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import Image from "next/image"
import { useMetadataLabel } from "@/hooks/use-metadata-label"
import Button from "@/components/shared/Button"

const productImages = [
  "https://images.unsplash.com/photo-1551537482-f2075a1d41f2?q=80&w=400&h=500&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=400&h=500&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1581783898377-1c85bf937427?q=80&w=400&h=500&auto=format&fit=crop",
]

// Placeholder data: `pro` and `isNew` are demo flags until listings come from your API
const products = [
  { id: 1, title: "Veste en jean vintage", price: "180", city: "Casablanca", img: 0, flip: false },
  { id: 2, title: "Chemise en lin", price: "90", city: "Rabat", img: 1, flip: false },
  { id: 3, title: "Vase en céramique", price: "60", city: "Marrakech", img: 2, flip: false },
  { id: 4, title: "Veste en jean oversize", price: "220", city: "Rabat", img: 0, flip: true },
  { id: 5, title: "Chemise à pois", price: "75", city: "Casablanca", img: 1, flip: true },
  { id: 6, title: "Vase artisanal", price: "110", city: "Marrakech", img: 2, flip: true },
  { id: 7, title: "Chemise vintage", price: "85", city: "Marrakech", img: 1, flip: false },
  { id: 8, title: "Vase en grès", price: "95", city: "Rabat", img: 2, flip: false },
  { id: 9, title: "Veste en jean brodée", price: "150", city: "Casablanca", img: 0, flip: true },
  { id: 10, title: "Chemise bleue", price: "70", city: "Rabat", img: 1, flip: true },
  { id: 11, title: "Vase décoratif", price: "80", city: "Casablanca", img: 2, flip: true },
  { id: 12, title: "Veste en jean délavée", price: "130", city: "Marrakech", img: 0, flip: false },
].map((p, i) => ({ ...p, pro: i % 3 === 1, isNew: i % 4 === 2 }))

// 8 cards per row so the shelf still overflows both edges on very wide screens
const buildRow = (start: number, length: number) =>
    Array.from({ length }, (_, i) => products[(start + i) % products.length])

const rows = [buildRow(0, 8), buildRow(6, 8)]

export default function TwoDoorHero() {
  const t = useTranslations()
  const label = useMetadataLabel()
  const [showNotification, setShowNotification] = useState(false)
  const [mobileActiveTab, setMobileActiveTab] = useState<"shop" | "sell">("shop")

  useEffect(() => {
    const timer = setTimeout(() => setShowNotification(true), 1200)
    return () => clearTimeout(timer)
  }, [])

  return (
      <div className="hero paper-grain relative w-full overflow-hidden bg-sand lg:h-[clamp(492px,60svh,552px)] lg:[background:linear-gradient(90deg,var(--color-sand)_var(--split),var(--color-forest)_var(--split))]">        {/* ───────────── DESKTOP ───────────── */}
        <div className="hidden h-full w-full pt-4 lg:grid lg:grid-cols-[var(--split)_calc(100%-var(--split))] lg:grid-rows-[auto_minmax(0,1fr)]">
          {/* ROW 1: one-line headline, centered across the full hero */}
          <div className="col-span-2 row-start-1 flex justify-center pb-3 pt-1">
            <h1
                className="pointer-events-none w-full select-none whitespace-nowrap text-center font-serif text-[clamp(1.75rem,3.1vw,3.25rem)] font-normal leading-[1.1] tracking-[-0.03em]"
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
            <div className="flex flex-col items-center px-8 text-center">
              <p className="mb-2.5 text-[16px] leading-snug text-ink/60">
                {t("home.hero.new.shopSubcopy")}
              </p>
              <Link href="/search">
                <button className="mb-4 h-[42px] rounded-full bg-ink px-7 text-[15px] font-bold text-paper transition-colors hover:bg-ink/90">
                  {t("home.hero.new.shopCta")}
                </button>
              </Link>
            </div>

            {/* two-row shelf: overflows left/right, blurred + faded edges, faded bottom */}
            <div className="relative min-h-0 w-full flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,#000_85%,transparent_100%)]">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-28 backdrop-blur-[6px] [mask-image:linear-gradient(to_right,#000,transparent)]" />
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-28 backdrop-blur-[6px] [mask-image:linear-gradient(to_left,#000,transparent)]" />

              <div className="flex flex-col gap-3 pt-1 [mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)]">
                {rows.map((row, r) => (
                    <div
                        key={r}
                        className={`flex justify-center gap-4 ${
                            r === 1 ? "translate-x-[94px]" : ""
                        }`}
                    >
                      {row.map((p, i) => (
                          <div
                              key={`${r}-${i}`}
                              className="flex w-[172px] shrink-0 flex-col gap-2.5"
                          >
                            <div className="relative aspect-square overflow-hidden rounded-[20px] bg-paper-2 shadow-[0_22px_36px_-22px_rgba(20,17,15,0.35)]">
                              <Image
                                  src={productImages[p.img]}
                                  alt={p.title}
                                  fill
                                  sizes="172px"
                                  className={`object-cover ${
                                      p.flip ? "scale-x-[-1]" : ""
                                  }`}
                              />
                              {p.pro && (
                                  <div className="absolute left-2.5 top-2.5 rounded-full bg-ink/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-paper backdrop-blur">
                                    Pro
                                  </div>
                              )}
                              <div className="absolute right-2.5 top-2.5 rounded-full bg-accent px-2.5 py-1 text-[12px] font-bold tabular-nums text-white">
                                {p.price} DH
                              </div>
                            </div>
                            <div className="flex flex-col px-0.5">
                        <span className="truncate font-sans text-[13px] font-semibold text-ink">
                          {p.title}
                        </span>
                              <span className="font-sans text-[10px] uppercase tracking-[0.08em] text-ink/40">
                          {label(p.city)} · {p.isNew ? "Neuf" : "Occasion"}
                        </span>
                            </div>
                          </div>
                      ))}
                    </div>
                ))}
              </div>
            </div>
          </div>

          {/* ROW 2 RIGHT: Sell */}
          <div className="right-half col-start-2 row-start-2 flex min-h-0 flex-col items-center">
            <div className="flex flex-col items-center px-8 text-center">
              <p className="mb-2.5 text-[16px] leading-snug text-paper/60">
                {t("home.hero.new.sellSubcopy")}
              </p>
              <Link href="/listings/new">
                <button className="mb-4 h-[42px] rounded-full border border-paper/25 px-7 text-[15px] font-bold text-paper transition-all hover:bg-paper hover:text-ink">
                  {t("home.hero.new.sellCta")}
                </button>
              </Link>
            </div>

            <div className="relative flex min-h-0 w-full flex-1 justify-center overflow-hidden pt-1 [mask-image:linear-gradient(to_bottom,#000_78%,transparent_100%)]">
              {/* glow */}
              <div className="pointer-events-none absolute left-1/2 top-1/3 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(207,67,23,0.18)_0%,rgba(60,44,34,0.45)_50%,transparent_100%)]" />

              <div className="animate-float relative h-fit w-[230px]">
                {/* phone */}
                <div className="relative aspect-[9/18.5] w-full rounded-[34px] border border-paper/10 bg-ink p-[7px] shadow-2xl">
                  <div className="flex h-full w-full flex-col overflow-hidden rounded-[27px] bg-paper-2 font-sans">
                    <div className="flex h-10 shrink-0 items-center justify-center border-b border-ink/5 bg-white px-4">
                      <span className="text-[11px] font-bold">Nouvelle annonce</span>
                    </div>
                    <div className="flex flex-1 flex-col gap-2.5 overflow-hidden p-3">
                      <div className="relative h-[104px] shrink-0 overflow-hidden rounded-xl bg-white shadow-inner">
                        <Image
                            src={productImages[0]}
                            alt="Selected"
                            fill
                            sizes="210px"
                            className="object-cover"
                        />
                      </div>
                      <div className="flex shrink-0 flex-col gap-1.5">
                        <div className="truncate rounded-lg border border-ink/5 bg-white/50 px-3 py-1.5 text-[12px] font-medium text-ink">
                          Veste en jean vintage
                        </div>
                        <div className="rounded-lg border border-ink/5 bg-white/50 px-3 py-1.5 text-[12px] font-bold text-ink">
                          180 DH
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                      <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-bold text-accent">
                        Mode
                      </span>
                        <span className="rounded-full border border-ink/5 bg-white/50 px-2.5 py-1 text-[10px] font-medium text-ink/40">
                        Maison
                      </span>
                        <span className="rounded-full border border-ink/5 bg-white/50 px-2.5 py-1 text-[10px] font-medium text-ink/40">
                        Autre
                      </span>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                      <span className="rounded-full border border-ink/5 bg-white/50 px-2.5 py-1 text-[10px] font-medium text-ink/40">
                        Neuf
                      </span>
                        <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-bold text-accent">
                        Occasion
                      </span>
                      </div>
                      <button className="mt-auto h-10 w-full shrink-0 rounded-xl bg-ink text-[12px] font-bold text-paper">
                        Publier l&apos;annonce
                      </button>
                    </div>
                  </div>
                </div>

                {/* notification: sits on the photo, never on the form fields */}
                {showNotification && (
                    <div className="animate-pop-in absolute -right-[92px] top-[9%] z-50 flex w-[236px] flex-col gap-2.5 rounded-2xl bg-white p-3 shadow-[0_20px_50px_rgba(0,0,0,0.15)]">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[13px] font-bold text-accent">
                          S
                        </div>
                        <span className="text-[12px] font-bold leading-tight text-ink">
                      Sara est intéressée par votre veste
                    </span>
                      </div>
                      <div className="flex gap-2">
                        <button className="h-8 flex-1 rounded-lg bg-ink text-[11px] font-bold text-white hover:bg-ink/90">
                          Message
                        </button>
                        <button className="h-8 flex-1 rounded-lg border border-ink/10 text-[11px] font-bold text-ink hover:bg-ink/5">
                          Appeler
                        </button>
                      </div>
                    </div>
                )}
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
                              className={`object-cover ${p.flip ? "scale-x-[-1]" : ""}`}
                          />
                          {p.pro && (
                              <div className="absolute left-2 top-2 rounded-full bg-ink/85 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-paper backdrop-blur">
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
                          <span className="text-[10px] uppercase tracking-wider text-ink/40">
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
                <div className="aspect-[9/18.5] w-[180px] rounded-[28px] bg-ink p-[6px] shadow-xl">
                  <div className="flex h-full w-full flex-col overflow-hidden rounded-[22px] bg-paper-2 p-3">
                    <div className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-white shadow-sm">
                      <Image
                          src={productImages[0]}
                          alt="Selected"
                          fill
                          sizes="160px"
                          className="object-cover"
                      />
                    </div>
                    <div className="mb-2 h-4 w-full rounded bg-white/50" />
                    <div className="mb-4 h-4 w-2/3 rounded bg-white/50" />
                    <div className="mt-auto h-8 w-full rounded-lg bg-ink" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* sticky mobile CTA */}
          <div className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-t from-paper to-transparent p-6">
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

        {/* trust bar (desktop only) */}
        <div className="absolute bottom-3 left-1/2 z-50 hidden w-full max-w-fit -translate-x-1/2 px-6 lg:block">
          <div className="overflow-hidden whitespace-nowrap rounded-full border border-ink/5 bg-paper/85 px-5 py-2 shadow-[0_8px_32px_rgba(0,0,0,0.08)] backdrop-blur-md">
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
          @keyframes pop-in {
            from {
              opacity: 0;
              transform: scale(0.9) translateY(10px);
            }
            to {
              opacity: 1;
              transform: scale(1) translateY(0);
            }
          }
          .animate-float {
            animation: float 4s ease-in-out infinite;
          }
          .animate-pop-in {
            animation: pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
          }
          @media (prefers-reduced-motion: reduce) {
            .animate-float,
            .animate-pop-in {
              animation: none;
            }
          }
        `}</style>
      </div>
  )
}