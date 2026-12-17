"use client"
// A store may already have been created in another tab, or a
// previous request succeeded before the connection dropped.
import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import {
  Check,
  Store,
  MapPin,
  Link as LinkIcon,
  ClipboardCheck,
} from "lucide-react"
import { z } from "zod"
import { useRouter } from "next/navigation"
import { StorePicturePicker } from "./StorePictures"
import {
  createStoreAction,
  uploadStorePicturesAction,
} from "@/lib/actions/stores"
import { callApi } from "@/lib/api/call"
import { StoreInputSchema } from "@/lib/api/store-schemas"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import Field from "@/components/shared/forms/Field"
import Input from "@/components/shared/forms/Input"

const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const
const defaultHours = Object.fromEntries(
  weekdays.map((day) => [
    day,
    { enabled: false, opensAt: "09:00", closesAt: "18:00" },
  ]),
) as Record<typeof weekdays[number], {
  enabled: boolean
  opensAt: string
  closesAt: string
}>
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const DraftSchema = z.object({
  includeLocation: z.boolean().default(false),
  includeOpeningHours: z.boolean().default(false),
  openingHours: z
    .record(
      z.enum(weekdays),
      z.object({
        enabled: z.boolean(),
        opensAt: timeSchema.or(z.literal("")),
        closesAt: timeSchema.or(z.literal("")),
      }),
    )
    .default(defaultHours),
  shopName: z.string().max(100),
  description: z.string().max(500),
  phone: z.string().max(30),
  city: z.string().max(100),
  address: z.string().max(250),
  postalCode: z.string().max(20),
  instagram: z.string().max(500),
  facebook: z.string().max(500),
  tiktok: z.string().max(500),
  website: z.string().max(500),
})
type Draft = z.infer<typeof DraftSchema>
type TextField = Exclude<keyof Draft, "includeLocation" | "includeOpeningHours" | "openingHours">
const emptyDraft: Draft = {
  includeLocation: false,
  includeOpeningHours: false,
  openingHours: defaultHours,
  shopName: "",
  description: "",
  phone: "",
  city: "",
  address: "",
  postalCode: "",
  instagram: "",
  facebook: "",
  tiktok: "",
  website: "",
}
const steps = ["details", "location", "social", "review"] as const
const stepIcons = [Store, MapPin, LinkIcon, ClipboardCheck]
const primaryClass = "form-submit bg-primary text-white disabled:opacity-50"

export default function ProOnboarding({ userId }: { userId: string }) {
  const t = useTranslations("proOnboarding")
  const accountTypes = useTranslations("auth.register.accountTypes")
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [step, setStep] = useState(0)
  const [ready, setReady] = useState(false)
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [pictures, setPictures] =
    useState<Partial<Record<"profile" | "cover", File>>>({})
  const [createdStoreId, setCreatedStoreId] = useState<string>()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [hoursError, setHoursError] = useState<string | null>(null)
  const [storageError, setStorageError] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const storageKey = `vestyy:pro-onboarding:${userId}`

  useEffect(() => {
    setReady(false)
    setPictures({})
    setCreatedStoreId(undefined)
    setDraft(emptyDraft)
    setStep(0)
    setSubmitError(null)
    setStorageError(false)
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const stored = JSON.parse(raw)
        const parsed = DraftSchema.safeParse({
          ...stored,
          includeLocation:
            stored.includeLocation ?? Boolean(stored.city || stored.address),
        })
        if (parsed.success) setDraft(parsed.data)
      }
    } catch {
      setStorageError(true)
    }
    setReady(true)
  }, [storageKey])

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setSubmitError(null)
    setHoursError(null)
  }
  const saveDraft = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft))
      setStorageError(false)
      return true
    } catch {
      setStorageError(true)
      return false
    }
  }
  const goTo = (index: number) => {
    if (createdStoreId) return
    saveDraft()
    setStep(index)
    setSubmitError(null)
    setHoursError(null)
    requestAnimationFrame(() => title.current?.focus())
  }
  const field = (
    key: TextField,
    options: {
      required?: boolean
      type?: string
      placeholder?: string
      maxLength?: number
    } = {},
  ) => (
    <Field key={key} id={`pro-${key}`} label={t(`fields.${key}`)}>
      <Input
        id={`pro-${key}`}
        name={key}
        value={draft[key]}
        onChange={(event) => update(key, event.target.value)}
        maxLength={options.maxLength ?? (options.type === "url" ? 500 : 100)}
        required={options.required}
        type={options.type ?? "text"}
        dir={options.type === "tel" || options.type === "url" ? "ltr" : "auto"}
        pattern={
          options.type === "url"
            ? "https?://.+"
            : options.required
              ? ".*\\S.*"
              : undefined
        }
        placeholder={options.placeholder}
        autoComplete={
          key === "shopName"
            ? "organization"
            : key === "phone"
              ? "tel"
              : key === "city"
                ? "address-level2"
                : key === "address"
                  ? "street-address"
                  : key === "postalCode"
                    ? "postal-code"
                    : "off"
        }
      />
    </Field>
  )
  const reviewFields: Array<Array<TextField>> = [
    ["shopName", "description", "phone"],
    ["city", "address", "postalCode"],
    ["instagram", "facebook", "tiktok", "website"],
  ]

  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <Header />
      <main className="main-container page-main flex-1 pb-8 sm:pb-12">
        <div className="w-full">
          <p className="mb-3 text-sm font-bold text-accent">
            {accountTypes("pro")}
          </p>
          <h1 className="text-3xl font-black sm:text-4xl">{t("title")}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-primary/65">
            {t("description")}
          </p>
          <p
            className="mt-5 rounded-xl border border-primary/10 bg-white/40 p-4 text-sm leading-relaxed"
            role="note"
          >
            {t("draftNotice")}
          </p>

          <nav className="my-8" aria-label={t("progress")}>
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {steps.map((key, index) => {
                const Icon = index < step ? Check : stepIcons[index]
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => goTo(index)}
                      disabled={index >= step || !ready}
                      aria-current={index === step ? "step" : undefined}
                      className={`flex w-full items-center gap-2 rounded-xl border p-3 text-start text-xs font-bold sm:text-sm ${
                        index === step
                          ? "border-primary bg-primary text-white"
                          : "border-primary/10 bg-white/40"
                      }`}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span>{t(`steps.${key}`)}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>

          <section
            className="rounded-2xl border border-primary/10 bg-white/50 p-5 sm:p-8"
            aria-labelledby="pro-step-title"
          >
            <div className="mb-6">
              <p className="mb-2 text-xs font-bold text-primary/50">
                {t("stepCount", {
                  current: step + 1,
                  total: steps.length,
                })}
              </p>
              <h2
                id="pro-step-title"
                ref={title}
                tabIndex={-1}
                className="text-2xl font-bold outline-none"
              >
                {t(`steps.${steps[step]}`)}
              </h2>
              <p className="mt-2 text-sm text-primary/65">
                {t(`hints.${steps[step]}`)}
              </p>
            </div>
            <form
              onSubmit={async (event) => {
                event.preventDefault()
                if (submitting) return
                if (step === 1 && draft.includeOpeningHours) {
                  const openDays = weekdays.filter(
                    (day) => draft.openingHours[day].enabled,
                  )
                  if (openDays.length === 0) {
                    setHoursError(t("hours.chooseDay"))
                    return
                  }
                  if (
                    openDays.some(
                      (day) =>
                        draft.openingHours[day].opensAt >=
                        draft.openingHours[day].closesAt,
                    )
                  ) {
                    setHoursError(t("hours.invalidRange"))
                    return
                  }
                }
                if (step < 3) {
                  goTo(step + 1)
                } else {
                  const parsed = StoreInputSchema.safeParse(draft)
                  if (!parsed.success) {
                    setSubmitError(t("invalidDetails"))
                    return
                  }
                  saveDraft()
                  setSubmitting(true)
                  setSubmitError(null)
                  let storeId = createdStoreId
                  if (!storeId) {
                    const result = await callApi(
                      createStoreAction(parsed.data),
                      {
                        onError: (error) => {
                          setSubmitError(t("createError"))
                          if (error.status === 409) router.replace("/stores")
                        },
                      },
                    )
                    if (!result.success) {
                      setSubmitting(false)
                      return
                    }
                    storeId = result.data.id
                    setCreatedStoreId(storeId)
                  }
                  if (pictures.profile || pictures.cover) {
                    const data = new FormData()
                    if (pictures.profile) data.set("profile", pictures.profile)
                    if (pictures.cover) data.set("cover", pictures.cover)
                    const uploaded = await callApi(
                      uploadStorePicturesAction(storeId, data),
                      {
                        onError: () => setSubmitError(t("pictureUploadError")),
                      },
                    )
                    if (!uploaded.success) {
                      setSubmitting(false)
                      return
                    }
                  }
                  try {
                    localStorage.removeItem(storageKey)
                  } catch {}
                  router.replace("/")
                  router.refresh()
                }
              }}
            >
              <fieldset disabled={!ready || submitting} className="space-y-5">
                {step === 0 && (
                  <>
                    {field("shopName", { required: true, maxLength: 100 })}
                    <div className="grid gap-6 sm:grid-cols-2">
                      {(["profile", "cover"] as const).map((kind) => (
                        <StorePicturePicker
                          key={kind}
                          kind={kind}
                          file={pictures[kind]}
                          onChange={(file) =>
                            setPictures((current) => ({
                              ...current,
                              [kind]: file,
                            }))
                          }
                        />
                      ))}
                    </div>
                    <p className="text-xs text-primary/60">
                      {t("pictureDraftNotice")}
                    </p>
                    <Field id="pro-description" label={t("fields.description")}>
                      <textarea
                        id="pro-description"
                        name="description"
                        rows={4}
                        maxLength={500}
                        value={draft.description}
                        onChange={(event) =>
                          update("description", event.target.value)
                        }
                        className="w-full rounded-xl border border-primary/15 bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-primary"
                      />
                    </Field>
                    {field("phone", {
                      type: "tel",
                      placeholder: "+212 6 00 00 00 00",
                      maxLength: 30,
                    })}
                  </>
                )}
                {step === 1 && (
                  <div className="space-y-6">
                    <section className="space-y-4">
                      <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
                        <input
                          type="checkbox"
                          checked={draft.includeLocation}
                          onChange={(event) =>
                            update("includeLocation", event.target.checked)
                          }
                          className="size-5 shrink-0 accent-primary"
                        />
                        {t("includeLocation")}
                      </label>
                      <p className="text-sm text-primary/65">
                        {t("locationOptional")}
                      </p>
                      {draft.includeLocation && (
                        <div className="space-y-5">
                          <div className="grid gap-5 sm:grid-cols-2">
                            {field("city", { required: true })}
                            {field("postalCode", { maxLength: 20 })}
                          </div>
                          {field("address", { maxLength: 250 })}
                        </div>
                      )}
                    </section>
                    <section className="space-y-4 border-t border-primary/10 pt-6">
                      <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
                        <input
                          type="checkbox"
                          checked={draft.includeOpeningHours}
                          onChange={(event) =>
                            update("includeOpeningHours", event.target.checked)
                          }
                          className="size-5 shrink-0 accent-primary"
                        />
                        {t("includeOpeningHours")}
                      </label>
                      <p className="text-sm text-primary/65">
                        {t("hours.optional")}
                      </p>
                      {draft.includeOpeningHours && (
                        <div className="space-y-3">
                          {weekdays.map((day) => {
                            const hours = draft.openingHours[day]
                            const updateDay = (value: Partial<typeof hours>) =>
                              update("openingHours", {
                                ...draft.openingHours,
                                [day]: { ...hours, ...value },
                              })
                            return (
                              <div
                                key={day}
                                className="rounded-xl border border-primary/10 p-4"
                              >
                                <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
                                  <input
                                    type="checkbox"
                                    checked={hours.enabled}
                                    aria-label={t(`hours.days.${day}`)}
                                    onChange={(event) =>
                                      updateDay({
                                        enabled: event.target.checked,
                                      })
                                    }
                                    className="size-4 accent-primary"
                                  />
                                  {t(`hours.days.${day}`)}
                                  {!hours.enabled && (
                                    <span className="ms-auto text-xs font-normal text-primary/50">
                                      {t("hours.closed")}
                                    </span>
                                  )}
                                </label>
                                {hours.enabled && (
                                  <div className="mt-3 grid grid-cols-2 gap-3">
                                    <Field
                                      id={`pro-${day}-opens`}
                                      label={t("hours.opens")}
                                    >
                                      <Input
                                        id={`pro-${day}-opens`}
                                        type="time"
                                        dir="ltr"
                                        required
                                        aria-label={t("hours.opensAt", {
                                          day: t(`hours.days.${day}`),
                                        })}
                                        value={hours.opensAt}
                                        onChange={(event) =>
                                          updateDay({
                                            opensAt: event.target.value,
                                          })
                                        }
                                      />
                                    </Field>
                                    <Field
                                      id={`pro-${day}-closes`}
                                      label={t("hours.closes")}
                                    >
                                      <Input
                                        id={`pro-${day}-closes`}
                                        type="time"
                                        dir="ltr"
                                        required
                                        aria-label={t("hours.closesAt", {
                                          day: t(`hours.days.${day}`),
                                        })}
                                        value={hours.closesAt}
                                        onChange={(event) =>
                                          updateDay({
                                            closesAt: event.target.value,
                                          })
                                        }
                                      />
                                    </Field>
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                      {hoursError && (
                        <p role="alert" className="text-sm text-red-700">
                          {hoursError}
                        </p>
                      )}
                    </section>
                  </div>
                )}
                {step === 2 && (
                  <>
                    <p className="text-xs text-primary/60">{t("urlHint")}</p>
                    {field("instagram", {
                      type: "url",
                      placeholder: "https://www.instagram.com/yourshop",
                    })}
                    {field("facebook", {
                      type: "url",
                      placeholder: "https://www.facebook.com/yourshop",
                    })}
                    {field("tiktok", {
                      type: "url",
                      placeholder: "https://www.tiktok.com/@yourshop",
                    })}
                    {field("website", {
                      type: "url",
                      placeholder: "https://yourshop.com",
                    })}
                  </>
                )}
                {step === 3 && (
                  <div className="space-y-6">
                    <div className="grid gap-6 sm:grid-cols-2">
                      {(["profile", "cover"] as const).map((kind) => (
                        <StorePicturePicker
                          key={kind}
                          kind={kind}
                          file={pictures[kind]}
                          onChange={(file) =>
                            setPictures((current) => ({
                              ...current,
                              [kind]: file,
                            }))
                          }
                        />
                      ))}
                    </div>
                    {reviewFields.map((fields, index) => (
                      <section
                        key={index}
                        className="rounded-xl border border-primary/10 p-4"
                      >
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h3 className="font-bold">
                            {t(`steps.${steps[index]}`)}
                          </h3>
                          <button
                            type="button"
                            onClick={() => goTo(index)}
                            disabled={Boolean(createdStoreId)}
                            className="text-sm font-bold underline underline-offset-4 disabled:opacity-50"
                            aria-label={t("editSection", {
                              section: t(`steps.${steps[index]}`),
                            })}
                          >
                            {t("edit")}
                          </button>
                        </div>
                        <dl className="space-y-3">
                          {(index === 1 && !draft.includeLocation
                            ? []
                            : fields
                          ).map((key) => (
                            <div
                              key={key}
                              className="grid gap-1 sm:grid-cols-[10rem_1fr]"
                            >
                              <dt className="text-sm text-primary/60">
                                {t(`fields.${key}`)}
                              </dt>
                              <dd
                                dir={
                                  key === "phone" ||
                                  [
                                    "instagram",
                                    "facebook",
                                    "tiktok",
                                    "website",
                                  ].includes(key)
                                    ? "ltr"
                                    : "auto"
                                }
                                className="break-words text-sm [overflow-wrap:anywhere]"
                              >
                                {draft[key] || t("notProvided")}
                              </dd>
                            </div>
                          ))}
                        </dl>
                        {index === 1 && (
                          <div className="space-y-4">
                            {!draft.includeLocation && (
                              <p className="text-sm text-primary/60">
                                {t("locationNotAdded")}
                              </p>
                            )}
                            <div className="mt-4 border-t border-primary/10 pt-4">
                              <h4 className="mb-3 text-sm font-bold">
                                {t("hours.title")}
                              </h4>
                              {draft.includeOpeningHours ? (
                                <dl className="space-y-2">
                                  {weekdays.map((day) => (
                                    <div
                                      key={day}
                                      className="flex justify-between gap-3 text-sm"
                                    >
                                      <dt className="text-primary/60">
                                        {t(`hours.days.${day}`)}
                                      </dt>
                                      <dd dir="ltr">
                                        {draft.openingHours[day].enabled
                                          ? `${draft.openingHours[day].opensAt} – ${draft.openingHours[day].closesAt}`
                                          : t("hours.closed")}
                                      </dd>
                                    </div>
                                  ))}
                                </dl>
                              ) : (
                                <p className="text-sm text-primary/60">
                                  {t("hours.notAdded")}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </section>
                    ))}
                  </div>
                )}
                {storageError && (
                  <p role="alert" className="text-sm text-red-700">
                    {t("storageError")}
                  </p>
                )}
                {createdStoreId && submitError && (
                  <button
                    type="button"
                    className="text-sm font-bold underline"
                    onClick={() => {
                      try {
                        localStorage.removeItem(storageKey)
                      } catch {}
                      router.replace("/")
                      router.refresh()
                    }}
                  >
                    {t("skipPictures")}
                  </button>
                )}
                {submitError && (
                  <p
                    role="alert"
                    className="rounded-xl bg-red-50 p-4 text-sm text-red-900"
                  >
                    {submitError}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-5">
                  {step > 0 ? (
                    <button
                      type="button"
                      onClick={() => goTo(step - 1)}
                      disabled={Boolean(createdStoreId)}
                      className="rounded-xl border border-primary/20 px-5 py-3 text-sm font-bold"
                    >
                      {t("back")}
                    </button>
                  ) : (
                    <Link
                      href="/settings"
                      onClick={(event) => {
                        if (!saveDraft()) event.preventDefault()
                      }}
                      className="text-sm font-bold underline underline-offset-4"
                    >
                      {t("later")}
                    </Link>
                  )}
                  <button type="submit" className={primaryClass}>
                    {t(
                      submitting
                        ? "creating"
                        : step === 3
                          ? createdStoreId
                            ? "retryPictures"
                            : "createStore"
                          : "continue",
                    )}
                  </button>
                </div>
              </fieldset>
            </form>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  )
}
