"use client"
// Local completion keeps the optional guide dismissible while the account save is in flight.
import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react"
import GuidedTourStep from "./GuidedTourStep"
import Button from "@/components/shared/Button"
import { useSessionState } from "@/components/shared/SessionBootstrap"
import { isAuthenticated } from "@/lib/auth"
import { getTourStatusAction, completeTourAction } from "@/lib/actions/tour"
import type { TourStatus, TourType } from "@/lib/api/tour-schemas"
import { useStoreInvitations } from "@/components/pro/StoreInvitationsProvider"

const regularSteps = [
  "welcome",
  "browse",
  "sell",
  "messages",
  "selectStore",
  "switchAccount",
] as const
const proSteps = [
  "proWelcome",
  "createStore",
  "storeProfile",
  "selectStore",
  "switchAccount",
  "team",
] as const
const targets = {
  welcome: ['[data-tour="account"]'],
  browse: ['[data-tour="search"]', '[data-tour="browse"]'],
  sell: ['[data-tour="sell"]'],
  messages: ['[data-tour="messages"]'],
  proWelcome: ['[data-tour="stores"]'],
  createStore: ['[data-tour="create-store"]', '[data-tour="stores"]'],
  storeProfile: [
    '[data-tour="store-profile"]',
    '[data-tour="manage-stores"]',
    '[data-tour="stores"]',
  ],
  selectStore: [
    '[data-tour="select-store"][aria-pressed="false"]',
    '[data-tour="select-store"]',
    '[data-tour="stores"]',
  ],
  switchAccount: ['[data-tour="personal-account"]', '[data-tour="stores"]'],
  team: [
    '[data-tour="store-team"]',
    '[data-tour="manage-stores"]',
    '[data-tour="stores"]',
  ],
} as const
const entryPages = new Set([
  "/",
  "/welcome",
  "/profile",
  "/stores",
  "/stores/new",
])
function storageKey(id: string, type: TourType) {
  return `vestyy:welcome-tour:v1:${id}:${type}`
}
function hasLocalCompletion(key: string) {
  try {
    return localStorage.getItem(key) === "done"
  } catch {
    return false
  }
}

export default function FirstVisitTour() {
  const { ready } = useSessionState()
  const t = useTranslations("welcomeTour")
  const common = useTranslations("common")
  const pathname = usePathname()
  const router = useRouter()
  const invitations = useStoreInvitations()
  const [status, setStatus] = useState<TourStatus | null>(null)
  const [index, setIndex] = useState(0)
  const [replay, setReplay] = useState(false)
  const [otherModal, setOtherModal] = useState(false)
  const generation = useRef(0)
  const completed = useRef(new Set<string>())

  useEffect(() => {
    const load = async () => {
      const current = ++generation.current
      setStatus(null)
      setReplay(false)
      setIndex(0)
      if (!ready || !isAuthenticated()) return
      const result = await getTourStatusAction()
      if (
        current !== generation.current ||
        !isAuthenticated() ||
        !result.success
      )
        return
      const value = result.data
      setStatus(value)
      const type = value.accountType
      if (
        hasLocalCompletion(storageKey(value.userId, type)) &&
        !(type === "PRO" ? value.proCompleted : value.regularCompleted)
      )
        void completeTourAction(type)
    }
    void load()
    window.addEventListener("vestio:auth-changed", load)
    return () => {
      ++generation.current
      window.removeEventListener("vestio:auth-changed", load)
    }
  }, [pathname, ready])

  useEffect(() => {
    const open = () => {
      if (isAuthenticated()) {
        setIndex(0)
        setReplay(true)
      }
    }
    window.addEventListener("vestyy:open-welcome-tour", open)
    return () => window.removeEventListener("vestyy:open-welcome-tour", open)
  }, [])

  useEffect(() => {
    const update = () =>
      setOtherModal(
        Array.from(
          document.querySelectorAll(
            '[role="dialog"][data-state="open"], dialog[open]',
          ),
        ).some(
          (dialog) =>
            !dialog.closest("[data-onboarding-tour]") &&
            !dialog.hasAttribute("data-tour-host"),
        ),
      )
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["open", "data-state"],
    })
    return () => observer.disconnect()
  }, [])

  if (!status) return null
  const type = status.accountType
  const key = storageKey(status.userId, type)
  const serverCompleted =
    type === "PRO" ? status.proCompleted : status.regularCompleted
  const seen =
    serverCompleted || completed.current.has(key) || hasLocalCompletion(key)
  if (
    (!replay && (seen || !entryPages.has(pathname))) ||
    otherModal ||
    invitations.loading ||
    invitations.invitations.length
  )
    return null
  const steps = type === "PRO" ? proSteps : regularSteps
  const step = steps[Math.min(index, steps.length - 1)]
  const switching = step === "selectStore" || step === "switchAccount"
  const last = index === steps.length - 1
  const finish = (goToStores = false) => {
    completed.current.add(key)
    try {
      localStorage.setItem(key, "done")
    } catch {}
    setReplay(false)
    setStatus((current) =>
      current?.userId === status.userId
        ? {
            ...current,
            ...(type === "PRO"
              ? { proCompleted: true }
              : { regularCompleted: true }),
          }
        : current,
    )
    void completeTourAction(type)
    if (goToStores && type === "PRO") router.push("/stores")
  }
  return (
    <GuidedTourStep
      title={t(`${step}.title`)}
      target={[...targets[step]]}
      mobile={
        type === "PRO" || step === "welcome" || step === "messages" || switching
      }
      stores={switching || (type === "PRO" && step !== "proWelcome")}
      onClose={() => finish()}
    >
      <button
        type="button"
        aria-label={common("close")}
        onClick={() => finish()}
        className="absolute end-3 top-3 grid size-8 place-items-center rounded-full hover:bg-primary/5"
      >
        <X className="size-4" />
      </button>
      <div className="mt-3 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              type === "PRO"
                ? "bg-primary text-sub-accent"
                : "bg-accent/10 text-accent"
            }`}
          >
            {t(type === "PRO" ? "proLabel" : "regularLabel")}
          </span>
          <p
            aria-live="polite"
            className="text-xs font-semibold text-primary/55"
          >
            {t("progress", { step: index + 1, total: steps.length })}
          </p>
        </div>
        <p className="text-sm leading-relaxed text-primary/70">
          {t(`${step}.description`)}
        </p>
        <div className="flex gap-1.5" aria-hidden="true">
          {steps.map((value, i) => (
            <span
              key={value}
              className={`h-1.5 flex-1 rounded-full ${
                i <= index ? "bg-accent" : "bg-primary/10"
              }`}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-4">
          <button
            type="button"
            onClick={() => finish()}
            className="rounded-lg py-2 text-sm font-semibold text-primary/55 hover:text-primary"
          >
            {t("skip")}
          </button>
          <div className="form-actions">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((i) => i - 1)}
                className="form-submit gap-1.5 border border-primary/15"
              >
                <ArrowLeft
                  className="size-4 rtl:rotate-180"
                  aria-hidden="true"
                />
                {t("back")}
              </button>
            )}
            <Button
              onClick={() => (last ? finish(true) : setIndex((i) => i + 1))}
              className="form-submit gap-1.5 bg-accent text-white"
            >
              {t(
                last
                  ? type === "PRO"
                    ? "finishPro"
                    : "finishRegular"
                  : "next",
              )}
              {last ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <ArrowRight
                  className="size-4 rtl:rotate-180"
                  aria-hidden="true"
                />
              )}
            </Button>
          </div>
        </div>
      </div>
    </GuidedTourStep>
  )
}
