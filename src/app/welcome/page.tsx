import { Suspense } from "react"
import { cookies } from "next/headers"
import { AUTH_INDICATOR_COOKIE } from "@/constants/auth"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import InitialPopularCategories from "@/components/home/InitialPopularCategories"
import Skeleton, { SkeletonGroup } from "@/components/shared/Skeleton"
import InitialProductGrid from "@/components/home/InitialProductGrid"
import TwoDoorHero from "@/components/home/TwoDoorHero"
import GiveawayBlock from "@/components/home/GiveawayBlock"
import { ListingGridSkeleton } from "@/components/shared/ListingSkeletons"

export default async function WelcomePage() {
  const authenticated =
    (await cookies()).get(AUTH_INDICATOR_COOKIE)?.value === "1"
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <div className="hidden lg:block">
        <TwoDoorHero />
      </div>
      <main className="main-container page-main mb-8 lg:mb-12">
        <div className="mb-6 lg:hidden">
          <GiveawayBlock authenticated={authenticated} />
        </div>
        <Suspense
          fallback={
            <SkeletonGroup className="mb-5 flex gap-3">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-24 flex-1 rounded-2xl" />
              ))}
            </SkeletonGroup>
          }
        >
          <InitialPopularCategories />
        </Suspense>
        <Suspense fallback={<ListingGridSkeleton masonry />}>
          <InitialProductGrid
            source="latest"
            layout="masonry"
            authenticated={authenticated}
          />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
