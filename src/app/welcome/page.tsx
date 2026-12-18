"use client"

import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import CategoryListings from "@/components/home/CategoryListings"
import Manifesto from "@/components/home/Manifesto"
import WelcomeBanner from "@/components/home/WelcomeBanner"

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-[#f7f3ea] text-[#151515] selection:bg-[#ff5d39] selection:text-white">
      <Header />
      <WelcomeBanner />
      <main className="main-container page-main">
        <CategoryListings />
        <Manifesto />
      </main>
      <Footer />
    </div>
  )
}
