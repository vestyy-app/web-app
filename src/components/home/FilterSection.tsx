"use client"

import { useEffect, useRef, type ReactNode } from "react"
import FilterPill from "@/components/shared/FilterPill"
import { Badge } from "@/components/ui/badge"
import { ChevronIcon } from "@/components/shared/Icons"

export default function FilterSection({
  name,
  group,
  label,
  count = 0,
  active = count > 0,
  alignEnd = false,
  children,
}: {
  name: string
  group: string
  label: string
  count?: number
  active?: boolean
  alignEnd?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (
        ref.current?.open &&
        event.target instanceof Node &&
        !ref.current.contains(event.target)
      ) {
        if (ref.current) ref.current.open = false
      }
    }
    const closeWithEscape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        ref.current?.open
      ) {
        ref.current.open = false
        ref.current.querySelector("summary")?.focus()
      }
    }
    document.addEventListener("pointerdown", closeOutside)
    document.addEventListener("keydown", closeWithEscape)
    return () => {
      document.removeEventListener("pointerdown", closeOutside)
      document.removeEventListener("keydown", closeWithEscape)
    }
  }, [])

  return (
    <details
      ref={ref}
      name={group}
      data-filter={name}
      className="group min-w-0 flex-1 basis-[calc(50%-0.25rem)] sm:flex-none sm:basis-auto lg:relative"
    >
      <FilterPill
        asChild
        active={active}
        className="w-full justify-between group-open:border-deep-accent group-open:text-deep-accent"
      >
        <summary>
          <span className="min-w-0 leading-5">{label}</span>
          {count > 0 && (
            <Badge className="size-5 shrink-0 justify-center bg-deep-accent p-0 text-[11px] font-bold text-white">
              {count}
            </Badge>
          )}
          <ChevronIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 transition-transform group-open:rotate-180"
          />
        </summary>
      </FilterPill>
      <div
        className={`absolute inset-x-0 top-full z-40 mt-3 rounded-2xl border border-primary/10 bg-white p-4 shadow-xl lg:w-80 ${
          alignEnd ? "lg:start-auto lg:end-0" : "lg:start-0 lg:end-auto"
        }`}
      >
        {children}
      </div>
    </details>
  )
}
