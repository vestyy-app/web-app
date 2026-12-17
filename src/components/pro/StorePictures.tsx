"use client"

import Spinner from "@/components/shared/Spinner"
import { useEffect, useId, useState } from "react"
import { useTranslations } from "next-intl"
import { ImagePlus } from "lucide-react"
import { getStoreImageUrl } from "@/lib/store-images"
import { uploadStorePicturesAction } from "@/lib/actions/stores"
import type { ProStore } from "@/lib/api/store-schemas"

export function StorePicturePicker({
  kind,
  imageKey,
  file,
  onChange,
  disabled = false,
}: {
  kind: "profile" | "cover"
  imageKey?: string | null
  file?: File
  onChange: (file?: File) => void
  disabled?: boolean
}) {
  const t = useTranslations("proOnboarding")
  const id = useId()
  const [preview, setPreview] = useState<string>()
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!file) {
      setPreview(undefined)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const src = preview ?? getStoreImageUrl(imageKey)
  return (
    <div className="min-w-0 space-y-3">
      <label htmlFor={id} className="block text-sm font-bold">
        {t(kind === "profile" ? "profilePicture" : "coverPicture")}
      </label>
      <div
        className={`grid place-items-center overflow-hidden border border-primary/15 bg-primary/5 ${
          kind === "profile"
            ? "size-24 rounded-full"
            : "aspect-[3/1] w-full rounded-xl"
        }`}
      >
        {src ? (
          <img
            src={src}
            alt={t(kind === "profile" ? "profilePicture" : "coverPicture")}
            className="size-full object-cover"
          />
        ) : (
          <ImagePlus className="size-7 text-primary/40" aria-hidden="true" />
        )}
      </div>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        aria-invalid={error || undefined}
        className="block w-full min-w-0 text-xs file:me-2 file:cursor-pointer file:rounded-lg file:border file:border-primary/15 file:bg-white file:px-3 file:py-2 file:font-bold"
        onChange={(event) => {
          const image = event.target.files?.[0]
          event.target.value = ""
          if (!image) return
          if (
            !image.size ||
            image.size > 10 * 1024 * 1024 ||
            !["image/jpeg", "image/png", "image/webp"].includes(image.type)
          ) {
            setError(true)
            return
          }
          setError(false)
          onChange(image)
        }}
      />
      <p id={`${id}-hint`} className="text-xs text-primary/60">
        {t("pictureHint")}
      </p>
      {file && !imageKey && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(undefined)}
          className="text-xs font-bold underline"
        >
          {t("removePicture")}
        </button>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-700">
          {t("pictureInvalid")}
        </p>
      )}
    </div>
  )
}

export default function StorePicturesEditor({
  store,
  onSaved,
  readOnly = false,
}: {
  store: ProStore
  readOnly?: boolean
  onSaved?: () => void
}) {
  const t = useTranslations("proOnboarding")
  const [current, setCurrent] = useState(store)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(false)
  const [saved, setSaved] = useState(false)
  return (
    <section className="rounded-2xl border border-primary/10 bg-white/60 p-5 sm:p-6">
      <h2 className="text-lg font-bold">{t("picturesTitle")}</h2>
      <div className="mt-4 grid gap-6 sm:grid-cols-2" aria-busy={uploading}>
        {(["profile", "cover"] as const).map((kind) => (
          <StorePicturePicker
            key={kind}
            kind={kind}
            imageKey={
              kind === "profile"
                ? current.profileImageKey
                : current.coverImageKey
            }
            disabled={readOnly || uploading}
            onChange={async (image) => {
              if (readOnly || !image) return
              setUploading(true)
              setError(false)
              setSaved(false)
              try {
                const data = new FormData()
                data.set(kind, image)
                const result = await uploadStorePicturesAction(store.id, data)
                if (result.success && result.data) {
                  setCurrent(result.data)
                  setSaved(true)
                  onSaved?.()
                } else setError(true)
              } catch {
                setError(true)
              } finally {
                setUploading(false)
              }
            }}
          />
        ))}
      </div>
      {uploading && (
        <div className="mt-3">
          <Spinner label={t("uploadingPictures")} />
        </div>
      )}
      {saved && (
        <p role="status" className="mt-3 text-sm text-green-800">
          {t("picturesSaved")}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {t("pictureUploadError")}
        </p>
      )}
    </section>
  )
}
