import HomeHero from "./HomeHero"
import FilterPanel from "./FilterPanel"
import BrowseSidebar from "./BrowseSidebar"
import GiveawayBlock from "./GiveawayBlock"
import InitialProductGrid from "./InitialProductGrid"
import { Suspense } from "react"
import { ListingGridSkeleton } from "@/components/shared/ListingSkeletons"
import { getTranslations } from "next-intl/server"

export default async function AuthenticatedHome() {
  const t = await getTranslations()

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="hidden lg:block">
        <HomeHero />
      </div>
      <div className="lg:hidden">
        <GiveawayBlock authenticated />
      </div>
      <div className="w-full pb-12">
        <div className="flex flex-col gap-8 lg:flex-row">
          <BrowseSidebar authenticated />
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            <FilterPanel />
            <div className="flex-1">
              <Suspense fallback={<ListingGridSkeleton />}>
                <InitialProductGrid
                  title={t("home.authenticated.title")}
                  subtitle={t("home.authenticated.subtitle")}
                  compact
                  authenticated
                />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
