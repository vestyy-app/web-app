"use client"

import { useTranslations } from "next-intl"

export default function FilterApplyButton({
  visible,
  className,
}: {
  visible: boolean
  className?: string
}) {
  const t = useTranslations()

  if (!visible) return null

  return (
    <div className={className ?? "mt-3 flex justify-end"}>
      <button
        type="submit"
        className="min-h-10 rounded-lg bg-deep-accent px-3 py-2 text-xs font-bold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-accent"
      >
        {t("search.apply")}
      </button>
    </div>
  )
}
