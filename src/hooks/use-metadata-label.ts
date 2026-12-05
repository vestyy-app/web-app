"use client"

import { useLocale } from "next-intl"
import { metadataLabel } from "@/i18n/metadata-labels"

export function useMetadataLabel() {
  const locale = useLocale()
  return (name: string) => metadataLabel(name, locale)
}
