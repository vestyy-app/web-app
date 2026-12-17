"use client"
// A portal inside an existing native dialog must stay in its top layer.
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { CloseIcon } from "./Icons"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

export default function Modal({
  title,
  description,
  onClose,
  dismissDisabled = false,
  size = "default",
  variant = "default",
  className,
  children,
}: {
  title: string
  description?: ReactNode
  onClose: () => void
  dismissDisabled?: boolean
  size?: "default" | "large" | "full"
  variant?: "default" | "dark"
  className?: string
  children: ReactNode
}) {
  const t = useTranslations("common")
  const descriptionId = useId()
  const anchor = useRef<HTMLSpanElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const [container, setContainer] = useState<HTMLElement>()

  useLayoutEffect(() => {
    const activeElement = document.activeElement
    previousFocus.current =
      activeElement instanceof HTMLElement ? activeElement : null
    setContainer(anchor.current?.closest("dialog") ?? document.body)
  }, [])

  return (
    <>
      <span ref={anchor} hidden />
      {container && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !dismissDisabled) onClose()
          }}
        >
          <DialogContent
            container={container}
            showCloseButton={false}
            aria-describedby={description ? descriptionId : undefined}
            onEscapeKeyDown={(event) => {
              if (dismissDisabled) event.preventDefault()
            }}
            onInteractOutside={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              if (previousFocus.current?.isConnected)
                previousFocus.current.focus({ preventScroll: true })
            }}
            onClick={(event) => {
              if (
                size === "full" &&
                event.target === event.currentTarget &&
                !dismissDisabled
              )
                onClose()
            }}
            overlayClassName={
              size === "full"
                ? "bg-black/80"
                : variant === "dark"
                  ? "bg-black/70 backdrop-blur-xs"
                  : "bg-black/45"
            }
            className={
              size === "full"
                ? "inset-0 flex h-dvh max-h-none w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-black/95 p-4 text-white sm:max-w-none sm:p-6"
                : variant === "dark"
                  ? `block max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${
                      size === "large"
                        ? "max-w-xl sm:max-w-2xl"
                        : "max-w-md sm:max-w-md"
                    } gap-0 overflow-y-auto rounded-3xl border border-white/10 bg-primary p-6 text-white shadow-2xl ${
                      size === "large" ? "sm:p-10" : "sm:p-8"
                    } ${className ?? ""}`
                  : `block max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${
                      size === "large"
                        ? "max-w-xl sm:max-w-2xl"
                        : "max-w-md sm:max-w-md"
                    } gap-0 overflow-y-auto rounded-3xl border-0 bg-white p-6 text-primary shadow-xl ${
                      size === "large" ? "sm:p-10" : "sm:p-8"
                    } ${className ?? ""}`
            }
          >
            <div
              className={`mb-5 flex shrink-0 items-start justify-between gap-4 ${
                size === "large" ? "sm:mb-6" : ""
              }`}
            >
              <div className="min-w-0">
                <DialogTitle
                  className={`line-clamp-2 ${
                    size === "large"
                      ? "text-2xl sm:text-3xl sm:leading-tight"
                      : "text-xl leading-7"
                  } font-black ${variant === "dark" ? "text-white" : ""}`}
                >
                  {title}
                </DialogTitle>
                {description && (
                  <DialogDescription
                    id={descriptionId}
                    className={`mt-1 break-words ${
                      size === "large" ? "text-base sm:text-lg" : "text-sm"
                    } ${
                      variant === "dark" ? "text-white/70" : "text-primary/70"
                    }`}
                  >
                    {description}
                  </DialogDescription>
                )}
              </div>
              <DialogClose asChild>
                <button
                  type="button"
                  aria-label={t("close")}
                  disabled={dismissDisabled}
                  className={`-me-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full disabled:opacity-60 ${
                    size === "full" || variant === "dark"
                      ? "text-white/80 enabled:hover:bg-white/15 enabled:hover:text-white"
                      : "text-primary enabled:hover:bg-primary/5"
                  }`}
                >
                  <CloseIcon aria-hidden="true" className="size-5" />
                </button>
              </DialogClose>
            </div>
            {size === "full" ? (
              <div className="min-h-0 flex-1">{children}</div>
            ) : (
              children
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
