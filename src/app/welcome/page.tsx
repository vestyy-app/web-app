import { Suspense } from "react"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import InitialPopularCategories from "@/components/home/InitialPopularCategories"
import Skeleton, { SkeletonGroup } from "@/components/shared/Skeleton"
import InitialProductGrid from "@/components/home/InitialProductGrid"
import TwoDoorHero from "@/components/home/TwoDoorHero"
import { ListingGridSkeleton } from "@/components/shared/ListingSkeletons"

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <TwoDoorHero />
      <main className="main-container page-main mb-8 lg:mb-12">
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
          <InitialProductGrid source="latest" layout="masonry" />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
