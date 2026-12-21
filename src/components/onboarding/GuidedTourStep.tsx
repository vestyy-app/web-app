"use client"

/** Position the guide beside a real control, including controls in the mobile top layer. */
// Each selector is an ordered fallback (e.g. Manage stores before a first store exists).

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"

type Layout = {
  host: HTMLElement
  x: number
  y: number
  width: number
  height: number
  left: number
  top: number
  panelWidth: number
}
export default function GuidedTourStep({
  target,
  mobile,
  stores,
  title,
  onClose,
  children,
}: {
  target: string[]
  mobile: boolean
  stores: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const [layout, setLayout] = useState<Layout | null>(null)
  const selectors = target.join(",")

  useEffect(() => {
    const previousFocus = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    document.body.dataset.tourOverflow = overflow
    document.body.dataset.tourActive = "true"
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        event.stopImmediatePropagation()
        close.current()
      }
      if (event.key === "Tab") {
        const buttons = Array.from(
          panel.current?.querySelectorAll<HTMLButtonElement>(
            "button:not(:disabled), a[href]",
          ) ?? [],
        )
        if (!buttons.length) return
        const current = buttons.indexOf(
          document.activeElement as HTMLButtonElement,
        )
        if (
          event.shiftKey
            ? current <= 0
            : current === -1 || current === buttons.length - 1
        ) {
          event.preventDefault()
          buttons[event.shiftKey ? buttons.length - 1 : 0].focus()
        }
      }
    }
    document.addEventListener("keydown", keyboard, true)
    return () => {
      document.removeEventListener("keydown", keyboard, true)
      document.body.style.overflow = overflow
      delete document.body.dataset.tourOverflow
      delete document.body.dataset.tourActive
      delete document.body.dataset.tourStores
      window.dispatchEvent(
        new CustomEvent("vestyy:tour-controls", { detail: { active: false } }),
      )
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    document.body.dataset.tourStores = String(stores)
    window.dispatchEvent(
      new CustomEvent("vestyy:tour-controls", {
        detail: { active: true, mobile, stores },
      }),
    )
    let frame = 0
    let scrolled: Element | null = null
    const measure = () => {
      const element = selectors
        .split(",")
        .flatMap((selector) =>
          Array.from(document.querySelectorAll<HTMLElement>(selector)),
        )
        .find(
          (node) =>
            node.getClientRects().length &&
            node.getBoundingClientRect().width > 0 &&
            !node.closest('[inert], [aria-hidden="true"]'),
        )
      if (!element) {
        setLayout(null)
        return
      }
      const box = element.getBoundingClientRect()
      if (
        scrolled !== element &&
        (box.top < 8 || box.bottom > innerHeight - 8)
      ) {
        scrolled = element
        element.scrollIntoView({ block: "center", behavior: "instant" })
        schedule()
        return
      }
      const host =
        element.closest<HTMLDialogElement>("dialog[open]") ?? document.body
      const x = Math.max(6, box.left - 5),
        y = Math.max(6, box.top - 5)
      const width = Math.min(innerWidth - x - 6, box.width + 10)
      const height = Math.min(innerHeight - y - 6, box.height + 10)
      const panelWidth = Math.min(352, innerWidth - 24)
      const panelHeight = panel.current?.offsetHeight ?? 300
      const gap = 16
      let left: number, top: number
      if (innerWidth - x - width >= panelWidth + gap + 12) {
        left = x + width + gap
        top = y
      } else if (x >= panelWidth + gap + 12) {
        left = x - panelWidth - gap
        top = y
      } else {
        left = x + width / 2 - panelWidth / 2
        top =
          y + height + gap + panelHeight <= innerHeight - 12
            ? y + height + gap
            : y - panelHeight - gap
      }
      left = Math.max(12, Math.min(left, innerWidth - panelWidth - 12))
      top = Math.max(12, Math.min(top, innerHeight - panelHeight - 12))
      const next = { host, x, y, width, height, panelWidth, left, top }
      setLayout((previous) =>
        previous &&
        Object.keys(next).every(
          (key) =>
            previous[(key as keyof Layout)] === next[(key as keyof Layout)],
        )
          ? previous
          : next,
      )
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    const observer = new MutationObserver(schedule)
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["open", "aria-expanded", "class"],
    })
    const resize = () => {
      window.dispatchEvent(
        new CustomEvent("vestyy:tour-controls", {
          detail: { active: true, mobile, stores },
        }),
      )
      schedule()
    }
    window.addEventListener("resize", resize)
    document.addEventListener("animationend", schedule, true)
    document.addEventListener("scroll", schedule, true)
    const size = new ResizeObserver(schedule)
    if (panel.current) size.observe(panel.current)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      window.removeEventListener("resize", resize)
      document.removeEventListener("animationend", schedule, true)
      document.removeEventListener("scroll", schedule, true)
    }
  }, [selectors, mobile, stores, layout?.host])

  useLayoutEffect(() => {
    panel.current?.focus({ preventScroll: true })
  }, [selectors, layout?.host])

  if (!layout) return null
  return createPortal(
    <div
      data-onboarding-tour
      className="fixed inset-0 z-(--z-tour) isolate"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <svg className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <mask id={id}>
            <rect width="100%" height="100%" fill="white" />
            <rect
              x={layout.x}
              y={layout.y}
              width={layout.width}
              height={layout.height}
              rx="12"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgb(0 0 0 / 0.55)"
          mask={`url(#${id})`}
        />
        <rect
          data-tour-highlight
          x={layout.x}
          y={layout.y}
          width={layout.width}
          height={layout.height}
          rx="12"
          fill="none"
          stroke="var(--color-accent, #ff623f)"
          strokeWidth="2"
        />
      </svg>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        className="fixed max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-primary/10 bg-white p-5 text-primary shadow-2xl outline-none"
        style={{ left: layout.left, top: layout.top, width: layout.panelWidth }}
      >
        <h2 id={`${id}-title`} className="pe-7 text-lg font-black leading-snug">
          {title}
        </h2>
        {children}
      </div>
    </div>,
    layout.host,
  )
}
