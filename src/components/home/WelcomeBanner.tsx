"use client"

import { useTranslations } from "next-intl"
import Button from "@/components/shared/Button"
import Link from "next/link"
import Image from "next/image"

export default function WelcomeBanner() {
  const t = useTranslations("home.welcome")

  return (
    <div className="relative w-full overflow-hidden bg-black text-white">
      <div className="relative flex h-[240px] items-center px-5 sm:h-[320px] lg:px-10">
        <div 
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{ 
            backgroundImage: 'url("/img.png")',
            backgroundSize: '50% auto',
            backgroundRepeat: 'repeat'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-[1440px]">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-black tracking-[-0.04em] sm:text-5xl lg:text-6xl">
              {t("banner.titlePrefix")}
              <span className="text-accent drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
                {t("banner.titleBrand")}
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-sm font-medium text-white/90 sm:text-base lg:text-lg">
              {t("banner.subtitle")}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button className="h-11 rounded-full bg-white px-8 text-sm font-bold text-black transition-colors hover:bg-white/90 sm:h-12 sm:px-10 sm:text-base">
                <Link
                  href="/shop"
                  className="flex h-full w-full items-center justify-center"
                >
                  {t("banner.primaryAction")}
                </Link>
              </Button>
              <Button className="h-11 rounded-full border-2 border-white bg-transparent px-8 text-sm font-bold text-white transition-colors hover:bg-white hover:text-black sm:h-12 sm:px-10 sm:text-base">
                <Link
                  href="/sell"
                  className="flex h-full w-full items-center justify-center"
                >
                  {t("banner.secondaryAction")}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
