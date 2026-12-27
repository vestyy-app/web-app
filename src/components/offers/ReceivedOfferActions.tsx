"use client"

import { useRef, useState } from "react"
import { useTranslations } from "next-intl"
import Button from "@/components/shared/Button"
import Modal from "@/components/shared/Modal"
import { acceptOfferAction, refuseOfferAction } from "@/lib/actions/offers"

export default function ReceivedOfferActions({
  listingId,
  listingTitle,
  offerId,
  sold = false,
  onChanged,
}: {
  listingId: string
  listingTitle: string
  offerId: string
  sold?: boolean
  onChanged: () => void
}) {
  const t = useTranslations("offers")
  const common = useTranslations("common")
  const inFlight = useRef(false)
  const [pending, setPending] = useState<"accept" | "refuse" | null>(null)
  const [finished, setFinished] = useState(false)
  const [error, setError] = useState<string>()
  const [confirmingRefusal, setConfirmingRefusal] = useState(false)

  async function respond(action: "accept" | "refuse") {
    if (inFlight.current || finished) return
    inFlight.current = true
    setPending(action)
    setError(undefined)
    try {
      const result = await (
        action === "accept" ? acceptOfferAction : refuseOfferAction
      )(listingId, offerId)
      if (result.success) {
        setConfirmingRefusal(false)
        setFinished(true)
        onChanged()
      } else if (result.error.error === "ERR_OFFER_NOT_PENDING") {
        setConfirmingRefusal(false)
        setFinished(true)
        setError(t("decisionNotPending"))
        onChanged()
      } else if (result.error.error === "ERR_LISTING_NOT_AVAILABLE") {
        setConfirmingRefusal(false)
        setError(t("listingUnavailable"))
        onChanged()
      } else {
        setError(t(action === "accept" ? "acceptFailed" : "refuseFailed"))
      }
    } catch {
      setError(t(action === "accept" ? "acceptFailed" : "refuseFailed"))
    } finally {
      inFlight.current = false
      setPending(null)
    }
  }

  return (
    <div className="mt-4 border-t border-black/10 pt-4">
      {!finished && (
        <div
          role="group"
          aria-label={t("actionsFor", { title: listingTitle })}
          className="flex flex-wrap gap-2"
        >
          {sold && (
            <p className="w-full text-sm text-primary/65">
              {t("soldAcceptHint")}
            </p>
          )}
          {!sold && (
            <Button
              onClick={() => void respond("accept")}
              loading={pending === "accept"}
              disabled={pending !== null}
              className="rounded-full bg-deep-accent px-4 py-2 text-sm font-bold text-white enabled:hover:opacity-90 disabled:opacity-60"
            >
              {t("accept")}
            </Button>
          )}
          <Button
            aria-haspopup="dialog"
            onClick={() => {
              setError(undefined)
              setConfirmingRefusal(true)
            }}
            loading={pending === "refuse"}
            disabled={pending !== null}
            className="rounded-full border border-red-700 px-4 py-2 text-sm font-bold text-red-700 enabled:hover:bg-red-50 disabled:opacity-60"
          >
            {t("refuse")}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {confirmingRefusal && (
        <Modal
          title={t("refuseTitle")}
          description={t("refuseDescription", { title: listingTitle })}
          onClose={() => {
            if (pending === null) setConfirmingRefusal(false)
          }}
          dismissDisabled={pending !== null}
        >
          {error && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button
              type="button"
              autoFocus
              disabled={pending !== null}
              onClick={() => setConfirmingRefusal(false)}
              className="form-submit border border-primary/15"
            >
              {common("cancel")}
            </button>
            <Button
              loading={pending === "refuse"}
              onClick={() => void respond("refuse")}
              className="form-submit bg-red-700 text-white"
            >
              {t("refuse")}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
