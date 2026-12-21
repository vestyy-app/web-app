"use client"

import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import PopularCategories from "@/components/home/PopularCategories"
import ProductGrid from "@/components/home/ProductGrid"
import TwoDoorHero from "@/components/home/TwoDoorHero"

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <TwoDoorHero />
      <main className="main-container page-main mb-8 lg:mb-12">
        <PopularCategories />
        <ProductGrid source="latest" layout="masonry" />
      </main>
      <Footer />
    </div>
  )
}
