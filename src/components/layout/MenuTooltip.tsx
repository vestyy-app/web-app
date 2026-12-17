"use client"
// Native panels can restore focus to a header trigger while another panel opens.
// Close background tooltips so they cannot consume the panel's Escape key.
import { useEffect, useState, type ReactElement } from "react"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export default function MenuTooltip({
  label,
  children,
  disabled = false,
  side = "bottom",
}: {
  label: string
  children: ReactElement
  disabled?: boolean
  side?: "top" | "right" | "bottom" | "left"
}) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) {
      return
    }
    const closeBehindModal = () => {
      if (document.querySelector("dialog, [role='dialog']")) {
        setOpen(false)
      }
    }
    closeBehindModal()
    const observer = new MutationObserver(closeBehindModal)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    })
    return () => observer.disconnect()
  }, [open])
  const onOpenChange = (next: boolean) => {
    setOpen(
      next && !disabled && !document.querySelector("dialog, [role='dialog']"),
    )
  }
  return (
    <Tooltip open={!disabled && open} onOpenChange={onOpenChange}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        className={side === "right" ? "max-w-32" : undefined}
      >
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
