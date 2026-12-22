"use client"

import { useTranslations } from "next-intl"
import Modal from "./Modal"
import Button from "./Button"

export type AccountSwitchTarget = {
  id: string | null
  name: string
}

export default function ConfirmAccountSwitch({
  currentName,
  target,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  currentName: string
  target: AccountSwitchTarget
  busy: boolean
  error: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  const t = useTranslations("accountSwitch")
  const common = useTranslations("common")
  return (
    <Modal
      title={t("title")}
      description={t.rich("description", {
        current: currentName,
        target: target.name,
        impact: (chunks) => (
          <span
            role="note"
            className="mt-3 block rounded-xl border border-accent/20 bg-accent/10 p-3 text-primary"
          >
            {chunks}
          </span>
        ),
        account: (chunks) => (
          <strong className="font-bold text-primary">
            <bdi>{chunks}</bdi>
          </strong>
        ),
      })}
      onClose={onClose}
      dismissDisabled={busy}
    >
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {t("error")}
        </p>
      )}
      <div className="form-actions flex-wrap">
        <button
          type="button"
          autoFocus
          disabled={busy}
          onClick={onClose}
          className="form-submit border border-primary/15 disabled:opacity-50"
        >
          {common("cancel")}
        </button>
        <Button
          loading={busy}
          onClick={onConfirm}
          className="form-submit bg-accent text-white disabled:opacity-50"
        >
          {t("confirm")}
        </Button>
      </div>
    </Modal>
  )
}
