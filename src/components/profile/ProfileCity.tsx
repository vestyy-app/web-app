"use client"

import { PinIcon } from "@/components/shared/Icons"
import { useMetadataLabel } from "@/hooks/use-metadata-label"

export default function ProfileCity({
  city,
  className = "",
}: {
  city?: string | null
  className?: string
}) {
  const label = useMetadataLabel()
  if (!city) return null

  return (
    <p className={`flex items-center gap-1.5 text-black/60 ${className}`}>
      <PinIcon className="size-4 shrink-0" aria-hidden="true" />
      <span className="break-words">{label(city)}</span>
    </p>
  )
}
