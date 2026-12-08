"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import Modal from "@/components/shared/Modal"
import Button from "@/components/shared/Button"
import { useNotifications } from "@/components/shared/NotificationProvider"
import { useApiAction } from "@/hooks/use-api-action"
import { profileApi } from "@/lib/api"
import { clearAuthTracking, notifyAuthChanged } from "@/lib/auth"

export default function DeleteProfileSection() {
  const t = useTranslations("settings")
  const common = useTranslations("common")
  const router = useRouter()
  const { notify } = useNotifications()
  const [confirming, setConfirming] = useState(false)
  const { loading, error, execute, reset } = useApiAction(profileApi.delete, {
    loading: false,
    onSuccess: () => {
      clearAuthTracking()
      notifyAuthChanged()
      setConfirming(false)
      notify.success(t("deleteSuccess"))
      router.replace("/welcome")
      router.refresh()
    },
  })

  return (
    <section className="mt-8 rounded-[2rem] border border-red-200 bg-white p-6 sm:p-8">
      <h2 className="text-xl font-bold text-red-700">{t("deleteAccount")}</h2>
      <p className="mt-2 text-sm text-primary/70">{t("deleteWarning")}</p>
      <button
        type="button"
        onClick={() => {
          reset()
          setConfirming(true)
        }}
        className="mt-5 rounded-full border border-red-700 px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
      >
        {t("deleteAccount")}
      </button>
      {confirming && (
        <Modal
          title={t("deleteTitle")}
          description={t("deleteWarning")}
          onClose={() => setConfirming(false)}
          dismissDisabled={loading}
        >
          <p className="mb-3 text-sm font-semibold">{t("deleteIncludes")}</p>
          <ul className="mb-5 list-disc space-y-2 ps-5 text-sm text-primary/75">
            <li>{t("deleteProfileData")}</li>
            <li>{t("deleteListings")}</li>
            <li>{t("deleteActivity")}</li>
          </ul>
          {error && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {t("deleteError")}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              autoFocus
              disabled={loading}
              onClick={() => setConfirming(false)}
              className="rounded-full border border-black/10 px-5 py-3 text-sm font-bold disabled:opacity-50"
            >
              {common("cancel")}
            </button>
            <Button
              type="button"
              loading={loading}
              onClick={() => void execute()}
              className="rounded-full bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50"
            >
              {t(loading ? "deletingAccount" : "deleteConfirm")}
            </Button>
          </div>
        </Modal>
      )}
    </section>
  )
}
