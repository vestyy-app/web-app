"use client"

import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import CategoryListings from "@/components/home/CategoryListings"
import Manifesto from "@/components/home/Manifesto"
import TwoDoorHero from "@/components/home/TwoDoorHero"

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <TwoDoorHero />
      <main className="main-container page-main">
        <CategoryListings />
        <Manifesto />
      </main>
      <Footer />
    </div>
  )
}
