"use client"

import HomeHero from "./HomeHero"
import FilterPanel from "./FilterPanel"
import BrowseSidebar from "./BrowseSidebar"
import ProductGrid from "./ProductGrid"
import { useTranslations } from "next-intl"

export default function AuthenticatedHome() {
  const t = useTranslations()

  return (
    <div className="space-y-6 bg-[#f7f3ea] sm:space-y-8">
      <HomeHero />
      <div className="w-full pb-12">
        <div className="flex flex-col gap-8 lg:flex-row">
          <BrowseSidebar authenticated />
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            <FilterPanel />
            <div className="flex-1">
              <ProductGrid
                title={t("home.authenticated.title")}
                subtitle={t("home.authenticated.subtitle")}
                limit={20}
                compact
                authenticated
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
