"use client"

import { useTranslations } from "next-intl"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

const colorLabels = {
  black: "black",
  white: "white",
  gray: "gray",
  grey: "gray",
  brown: "brown",
  beige: "beige",
  red: "red",
  orange: "orange",
  yellow: "yellow",
  green: "green",
  "neon green": "neonGreen",
  blue: "blue",
  purple: "purple",
  pink: "pink",
} as const

export default function ColorSwatch({
  color,
  className,
}: {
  color: string
  className?: string
}) {
  const t = useTranslations("filters.colors")
  const key = color.trim().toLowerCase()
  const labelKey = colorLabels[(key as keyof typeof colorLabels)]
  const label = labelKey ? t(labelKey) : color

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          aria-label={label}
          className={cn(
            "relative z-10 block shrink-0 rounded-full border border-black/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-accent",
            className,
          )}
          style={{ backgroundColor: key === "neon green" ? "#88e52c" : color }}
        />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
