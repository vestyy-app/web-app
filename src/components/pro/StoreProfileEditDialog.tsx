"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import Modal from "@/components/shared/Modal"
import Button from "@/components/shared/Button"
import Field from "@/components/shared/forms/Field"
import Input from "@/components/shared/forms/Input"
import Textarea from "@/components/shared/forms/Textarea"
import { StorePicturePicker } from "./StorePictures"
import {
  storeToInput,
  storeWeekdays,
  type StoreProfileField,
} from "@/lib/store-profile"
import {
  updateStoreProfileFieldAction,
  uploadStorePicturesAction,
} from "@/lib/actions/stores"
import type { StoreDetails, StoreInput } from "@/lib/api/store-schemas"

export type StoreProfileEditTarget = StoreProfileField | "profile" | "cover"
export default function StoreProfileEditDialog({
  store,
  target,
  onClose,
  onSaved,
}: {
  store: StoreDetails
  target: StoreProfileEditTarget
  onClose: () => void
  onSaved: (value: Partial<StoreDetails>) => void
}) {
  const t = useTranslations("storeProfile")
  const fields = useTranslations("proOnboarding")
  const common = useTranslations("common")
  const [draft, setDraft] = useState(() => storeToInput(store))
  const [image, setImage] = useState<File>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const picture = target === "profile" || target === "cover"
  const label = picture
    ? t(target === "profile" ? "profilePicture" : "coverPicture")
    : target === "location" || target === "hours"
      ? t(target)
      : fields(`fields.${target}`)
  const update = <K extends keyof StoreInput>(key: K, value: StoreInput[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setError(false)
  }
  const input = (
    key: "shopName" | "phone" | "city" | "address" | "postalCode" | "instagram" | "facebook" | "tiktok" | "website",
    type = "text",
    required = false,
  ) => (
    <Field label={fields(`fields.${key}`)}>
      <Input
        value={draft[key]}
        onChange={(event) => update(key, event.target.value)}
        type={type}
        required={required}
        maxLength={
          key === "phone"
            ? 30
            : key === "postalCode"
              ? 20
              : key === "address"
                ? 250
                : type === "url"
                  ? 500
                  : 100
        }
        autoFocus={key !== "address" && key !== "postalCode"}
      />
    </Field>
  )
  return (
    <Modal
      title={t("editField", { field: label })}
      onClose={onClose}
      dismissDisabled={saving}
      size={target === "hours" ? "large" : "default"}
    >
      <form
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault()
          if (saving) return
          setSaving(true)
          setError(false)
          try {
            if (picture) {
              if (!image) return
              const body = new FormData()
              body.set(target, image)
              const result = await uploadStorePicturesAction(store.id, body)
              if (result.success && result.data) {
                onSaved(result.data)
                onClose()
              } else setError(true)
            } else {
              const result = await updateStoreProfileFieldAction(
                store.id,
                target,
                draft,
              )
              if (result.success) {
                onSaved(result.data)
                onClose()
              } else setError(true)
            }
          } catch {
            setError(true)
          } finally {
            setSaving(false)
          }
        }}
      >
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          {picture ? (
            <StorePicturePicker
              kind={target}
              imageKey={
                target === "profile"
                  ? store.profileImageKey
                  : store.coverImageKey
              }
              file={image}
              onChange={setImage}
              disabled={saving}
            />
          ) : target === "description" ? (
            <Field label={fields("fields.description")}>
              <Textarea
                value={draft.description}
                onChange={(event) => update("description", event.target.value)}
                maxLength={500}
                rows={5}
                autoFocus
                className="w-full rounded-xl border border-primary/15 bg-white px-4 py-3 text-sm"
              />
            </Field>
          ) : target === "location" ? (
            <>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={draft.includeLocation}
                  onChange={(event) =>
                    update("includeLocation", event.target.checked)
                  }
                  className="size-4 accent-primary"
                />
                {fields("includeLocation")}
              </label>
              {draft.includeLocation && (
                <>
                  {input("city", "text", true)}
                  {input("address")}
                  {input("postalCode")}
                </>
              )}
            </>
          ) : target === "hours" ? (
            <>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={draft.includeOpeningHours}
                  onChange={(event) =>
                    update("includeOpeningHours", event.target.checked)
                  }
                  className="size-4 accent-primary"
                />
                {fields("includeOpeningHours")}
              </label>
              {draft.includeOpeningHours && (
                <div className="space-y-4">
                  {storeWeekdays.map((day) => (
                    <div
                      key={day}
                      className="flex flex-wrap items-center gap-3"
                    >
                      <label className="flex min-w-28 items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={draft.openingHours[day].enabled}
                          onChange={(event) =>
                            update("openingHours", {
                              ...draft.openingHours,
                              [day]: {
                                ...draft.openingHours[day],
                                enabled: event.target.checked,
                              },
                            })
                          }
                          className="size-4 accent-primary"
                        />
                        {fields(`hours.days.${day}`)}
                      </label>
                      {draft.openingHours[day].enabled && (
                        <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
                          {(["opensAt", "closesAt"] as const).map((time) => (
                            <Input
                              key={time}
                              aria-label={fields(`hours.${time}`, {
                                day: fields(`hours.days.${day}`),
                              })}
                              type="time"
                              value={draft.openingHours[day][time]}
                              required
                              onChange={(event) =>
                                update("openingHours", {
                                  ...draft.openingHours,
                                  [day]: {
                                    ...draft.openingHours[day],
                                    [time]: event.target.value,
                                  },
                                })
                              }
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            input(
              target,
              target === "phone"
                ? "tel"
                : target === "shopName"
                  ? "text"
                  : "url",
              target === "shopName",
            )
          )}
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {t("saveError")}
          </p>
        )}
        <div className="form-actions flex-wrap">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="form-submit border border-primary/15 disabled:opacity-50"
          >
            {common("cancel")}
          </button>
          <Button
            type="submit"
            loading={saving}
            disabled={picture && !image}
            className="form-submit bg-accent text-white disabled:opacity-50"
          >
            {t("save")}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
