"use client"

import CallToAction from "./CallToAction"

export default function HomeHero() {
  return (
    <div className="w-full">
      <CallToAction authenticated compact tone="orange" />
    </div>
  )
}
