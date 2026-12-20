"use client"

// Listen for auth changes

import PageSkeleton from "@/components/shared/PageSkeleton"
import Skeleton, { SkeletonGroup } from "@/components/shared/Skeleton"
import { ListingGridSkeleton } from "@/components/shared/ListingSkeletons"
import { useState, useEffect } from "react"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import TwoDoorHero from "@/components/home/TwoDoorHero"
import CategoryGrid from "@/components/home/CategoryGrid"
import ProductGrid from "@/components/home/ProductGrid"
import CallToAction from "@/components/home/CallToAction"
import Manifesto from "@/components/home/Manifesto"
import AuthenticatedHome from "@/components/home/AuthenticatedHome"
import { isAuthenticated as hasAuthSession } from "@/lib/auth"

export default function Page() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const updateAuthentication = () => setIsAuthenticated(hasAuthSession())
    updateAuthentication()
    window.addEventListener("vestio:auth-changed", updateAuthentication)

    setLoading(false)
    return () =>
      window.removeEventListener("vestio:auth-changed", updateAuthentication)
  }, [])

  if (loading) {
    return (
      <PageSkeleton>
        <main className="main-container page-main space-y-10 pb-12">
          <SkeletonGroup className="space-y-5">
            <Skeleton className="h-56 rounded-3xl" />
            <Skeleton className="h-8 w-48" />
          </SkeletonGroup>
          <ListingGridSkeleton masonry />
        </main>
      </PageSkeleton>
    )
  }

  return (
    <div className="min-h-screen bg-background text-primary selection:bg-accent selection:text-white">
      {isAuthenticated && <Header />}
      <main className={isAuthenticated ? "main-container page-main" : ""}>
        {isAuthenticated ? (
          <AuthenticatedHome />
        ) : (
          <>
            <Header />
            <TwoDoorHero />
            <div className="main-container">
              <CategoryGrid />
              <ProductGrid />
              <CallToAction />
              <Manifesto />
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
