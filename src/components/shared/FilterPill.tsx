import type { ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function FilterPill({
  active = false,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "variant"> & { active?: boolean }) {
  return (
    <Button
      {...props}
      variant="outline"
      data-filter-pill=""
      data-active={active || undefined}
      className={cn(
        "h-auto min-h-10 cursor-pointer list-none gap-2 rounded-full px-4 py-2 text-sm leading-5 font-semibold whitespace-normal shadow-none transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-accent focus-visible:ring-0 has-[>svg]:px-4 [&::-webkit-details-marker]:hidden",
        active
          ? "border-deep-accent/30 bg-transparent text-deep-accent hover:bg-transparent hover:text-deep-accent"
          : "border-primary/15 bg-transparent text-primary/75 hover:border-primary/30 hover:bg-transparent hover:text-primary/75",
        className,
      )}
    />
  )
}
