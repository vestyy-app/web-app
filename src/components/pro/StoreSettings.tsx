"use client" // eslint-disable-line react-hooks/exhaustive-deps
import { useEffect, useId, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  Globe,
  MapPin,
  Phone,
} from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import Spinner from "@/components/shared/Spinner"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import { getStoreImageUrl } from "@/lib/store-images"
import Button from "@/components/shared/Button"
import Field from "@/components/shared/forms/Field"
import Input from "@/components/shared/forms/Input"
import StoreMembers from "./StoreMembers"
import StorePicturesEditor from "./StorePictures"
import { useApiQuery } from "@/hooks/use-api-query"
import { useApiAction } from "@/hooks/use-api-action"
import { useNotifications } from "@/components/shared/NotificationProvider"
import { getStoreSettingsAction, updateStoreAction } from "@/lib/actions/stores"
import {
  StoreInputSchema,
  type StoreDetails,
  type StoreInput,
} from "@/lib/api/store-schemas"

const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const

export default function StoreSettings({
  slug,
  defaultTab,
}: {
  slug: string
  defaultTab?: string
}) {
  const t = useTranslations("storeSettings")
  const common = useTranslations("common")
  const onboarding = useTranslations("proOnboarding")
  const format = useFormatter()
  const validTabs = ["general", "pictures", "team"]
  const [activeTab, setActiveTab] = useState(
    defaultTab && validTabs.includes(defaultTab) ? defaultTab : "general",
  )
  const tabsId = useId()
  const tabs = [
    { id: "general", label: t("general") },
    { id: "pictures", label: onboarding("picturesTitle") },
    { id: "team", label: onboarding("team") },
  ]
  useEffect(
    () =>
      setActiveTab(
        defaultTab && validTabs.includes(defaultTab) ? defaultTab : "general",
      ),
    [slug],
  )
  const query = useApiQuery(() => getStoreSettingsAction(slug), {
    deps: [slug],
    loading: false,
  })
  const data = query.data
  const nameParts = data?.store.shopName.trim().split(/\s+/) ?? []
  const website =
    data?.store.website && /^https?:\/\//i.test(data.store.website)
      ? data.store.website
      : undefined
  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <Header />
      <main className="main-container page-main flex-1 pb-8 sm:pb-12">
        <div className="w-full">
          <Link
            href="/stores"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary/60 hover:text-primary"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t("back")}
          </Link>
          {query.error ? (
            <div
              role="alert"
              className="rounded-2xl border border-primary/10 bg-white p-6"
            >
              <h1 className="text-2xl font-bold">{t("title")}</h1>
              <p className="my-4">
                {t(
                  query.error.status === 403
                    ? "forbidden"
                    : query.error.status === 404
                      ? "missing"
                      : "loadError",
                )}
              </p>
              {query.error.status !== 403 && query.error.status !== 404 && (
                <Button
                  onClick={() => void query.refetch()}
                  className="font-bold text-accent"
                >
                  {common("retry")}
                </Button>
              )}
            </div>
          ) : !data ? (
            <div className="flex justify-center py-16">
              <Spinner label={common("loading")} />
            </div>
          ) : (
            <div className="grid items-start gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-10">
              <aside className="min-w-0 space-y-5 lg:sticky lg:top-6">
                <div className="flex items-center gap-5 lg:flex-col lg:items-start">
                  <div className="relative shrink-0">
                    <ProfileAvatar
                      src={getStoreImageUrl(data.store.profileImageKey)}
                      alt={data.store.shopName}
                      firstName={nameParts[0]}
                      lastName={nameParts.slice(1).join(" ")}
                      className="h-24 w-24 bg-white text-3xl sm:h-32 sm:w-32 sm:text-4xl lg:h-64 lg:w-64 lg:text-7xl xl:h-72 xl:w-72 [&_[data-slot=avatar-fallback]]:bg-white"
                    />
                    {data.role === "OWNER" && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("pictures")}
                        aria-label={onboarding("profilePicture")}
                        className="absolute bottom-1 end-1 inline-flex size-9 items-center justify-center rounded-full border border-primary/10 bg-white shadow-md text-primary/65 transition hover:bg-background hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <Camera className="size-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="min-w-0 space-y-2">
                    <h2 className="break-words text-2xl font-extrabold tracking-tight">
                      {data.store.shopName}
                    </h2>
                    <p className="break-all text-base text-primary/50">
                      @{data.store.slug}
                    </p>
                    <span className="inline-flex rounded-full border border-primary/15 px-2.5 py-1 text-xs font-semibold text-primary/65">
                      {onboarding(data.role === "OWNER" ? "owner" : "manager")}
                    </span>
                  </div>
                </div>
                {data.store.description && (
                  <p className="whitespace-pre-line break-words text-sm leading-relaxed text-primary/70">
                    {data.store.description}
                  </p>
                )}
                {data.role === "OWNER" && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("general")}
                    className="flex min-h-10 w-full items-center justify-center rounded-xl border border-primary/15 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {t("editStore")}
                  </button>
                )}
                <ul className="space-y-3 border-t border-primary/10 pt-5 text-sm text-primary/70">
                  {data.store.includeLocation &&
                    (data.store.address || data.store.city) && (
                      <li className="flex items-start gap-2.5">
                        <MapPin
                          className="mt-0.5 size-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="break-words">
                          {[data.store.address, data.store.city]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </li>
                    )}
                  {data.store.phone && (
                    <li className="flex items-start gap-2.5">
                      <Phone
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="break-words" dir="auto">
                        {data.store.phone}
                      </span>
                    </li>
                  )}
                  {website && (
                    <li className="flex items-start gap-2.5">
                      <Globe
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <a
                        href={website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 break-all hover:text-accent hover:underline"
                      >
                        {website
                          .replace(/^https?:\/\//i, "")
                          .replace(/\/$/, "")}
                      </a>
                    </li>
                  )}
                  {data.store.createdAt && (
                    <li className="flex items-start gap-2.5">
                      <CalendarDays
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {onboarding("createdOn", {
                          date: format.dateTime(
                            new Date(data.store.createdAt),
                            { dateStyle: "medium", timeZone: "UTC" },
                          ),
                        })}
                      </span>
                    </li>
                  )}
                </ul>
              </aside>
              <div className="min-w-0 space-y-6">
                <div className="space-y-2">
                  <h1 className="text-3xl font-extrabold tracking-tight">
                    {t("title")}
                  </h1>
                  <p className="text-sm leading-relaxed text-primary/60">
                    {t("description")}
                  </p>
                  {data.role !== "OWNER" && (
                    <p className="text-sm font-medium text-primary/70">
                      {t("ownerOnly")}
                    </p>
                  )}
                </div>
                <div
                  role="tablist"
                  aria-label={t("navigation")}
                  className="flex flex-wrap gap-x-6 gap-y-3 border-b border-primary/10 text-sm font-semibold"
                  onKeyDown={(event) => {
                    const index = tabs.findIndex((tab) => tab.id === activeTab)
                    const rtl =
                      event.currentTarget.closest('[dir="rtl"]') !== null
                    let next = index
                    if (event.key === "ArrowRight") next += rtl ? -1 : 1
                    else if (event.key === "ArrowLeft") next += rtl ? 1 : -1
                    else if (event.key === "Home") next = 0
                    else if (event.key === "End") next = tabs.length - 1
                    else return
                    event.preventDefault()
                    const selected = tabs[(next + tabs.length) % tabs.length]
                    setActiveTab(selected.id)
                    document
                      .getElementById(`${tabsId}-${selected.id}-tab`)
                      ?.focus({ preventScroll: true })
                  }}
                >
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      id={`${tabsId}-${tab.id}-tab`}
                      aria-controls={`${tabsId}-${tab.id}-panel`}
                      aria-selected={activeTab === tab.id}
                      tabIndex={activeTab === tab.id ? 0 : -1}
                      onClick={() => setActiveTab(tab.id)}
                      className={`border-b-2 pb-4 transition focus-visible:outline-2 focus-visible:outline-accent ${
                        activeTab === tab.id
                          ? "border-accent text-accent"
                          : "border-transparent text-primary/60 hover:text-primary"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                {tabs.map((tab) => (
                  <div
                    key={tab.id}
                    id={`${tabsId}-${tab.id}-panel`}
                    role="tabpanel"
                    aria-labelledby={`${tabsId}-${tab.id}-tab`}
                    hidden={activeTab !== tab.id}
                    tabIndex={0}
                    className="min-w-0 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {tab.id === "general" ? (
                      <StoreDetailsForm
                        key={data.store.id}
                        store={data.store}
                        readOnly={data.role !== "OWNER"}
                        onSaved={() => void query.refetch()}
                      />
                    ) : tab.id === "pictures" ? (
                      <StorePicturesEditor
                        key={data.store.id}
                        store={data.store}
                        readOnly={data.role !== "OWNER"}
                        onSaved={() => void query.refetch()}
                      />
                    ) : (
                      <StoreMembers storeId={data.store.id} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}

function StoreDetailsForm({
  store,
  onSaved,
  readOnly = false,
}: {
  store: StoreDetails
  readOnly?: boolean
  onSaved: () => void
}) {
  const t = useTranslations("storeSettings")
  const fields = useTranslations("proOnboarding")
  const { notify } = useNotifications()
  const [invalid, setInvalid] = useState(false)
  const [draft, setDraft] = useState<StoreInput>(() => ({
    shopName: store.shopName,
    description: store.description ?? "",
    phone: store.phone ?? "",
    includeLocation: store.includeLocation,
    city: store.city ?? "",
    address: store.address ?? "",
    postalCode: store.postalCode ?? "",
    includeOpeningHours: store.includeOpeningHours,
    openingHours: Object.fromEntries(
      weekdays.map((day) => [
        day,
        {
          enabled: store.openingHours[day]?.enabled ?? false,
          opensAt: store.openingHours[day]?.opensAt ?? "09:00",
          closesAt: store.openingHours[day]?.closesAt ?? "18:00",
        },
      ]),
    ) as StoreInput["openingHours"],
    instagram: store.instagram ?? "",
    facebook: store.facebook ?? "",
    tiktok: store.tiktok ?? "",
    website: store.website ?? "",
  }))
  const save = useApiAction(
    (input: StoreInput) => updateStoreAction(store.id, input),
    {
      loading: false,
      onSuccess: () => {
        notify.success(t("saved"))
        onSaved()
      },
    },
  )
  const update = <K extends keyof StoreInput>(key: K, value: StoreInput[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setInvalid(false)
  }
  const field = (
    key: "shopName" | "phone" | "city" | "address" | "postalCode" | "instagram" | "facebook" | "tiktok" | "website",
    type = "text",
    required = false,
  ) => (
    <Field id={`store-${key}`} label={fields(`fields.${key}`)}>
      <Input
        id={`store-${key}`}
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
      />
    </Field>
  )
  const sectionClass =
    "space-y-5 rounded-2xl border border-primary/10 bg-white/60 p-5 sm:p-6"
  return (
    <form
      className="min-w-0 space-y-6"
      onSubmit={(event) => {
        event.preventDefault()
        const result = StoreInputSchema.safeParse(draft)
        if (!result.success) {
          setInvalid(true)
          return
        }
        void save.execute(result.data)
      }}
    >
      <fieldset
        disabled={readOnly || save.loading}
        className="grid min-w-0 grid-cols-1 items-start gap-6"
      >
        <section className={sectionClass}>
          <h2 className="text-lg font-bold">{t("general")}</h2>
          {field("shopName", "text", true)}
          <Field id="store-description" label={fields("fields.description")}>
            <textarea
              id="store-description"
              rows={4}
              maxLength={500}
              value={draft.description}
              onChange={(event) => update("description", event.target.value)}
              className="w-full rounded-xl border border-primary/15 bg-white px-4 py-3 text-sm"
            />
          </Field>
          {field("phone", "tel")}
        </section>
        <section className={sectionClass}>
          <h2 className="text-lg font-bold">{t("location")}</h2>
          <label className="flex items-center gap-3 text-sm font-semibold">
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
              {field("city", "text", true)}
              {field("address")}
              {field("postalCode")}
            </>
          )}
        </section>
        <section className={sectionClass}>
          <h2 className="text-lg font-bold">{t("hours")}</h2>
          <label className="flex items-center gap-3 text-sm font-semibold">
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
            <div className="space-y-3">
              {weekdays.map((day) => {
                const hours = draft.openingHours[day]
                const change = (value: Partial<typeof hours>) =>
                  update("openingHours", {
                    ...draft.openingHours,
                    [day]: { ...hours, ...value },
                  })
                return (
                  <div
                    key={day}
                    className="flex flex-wrap items-center gap-3 text-sm"
                  >
                    <label className="flex min-w-28 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={hours.enabled}
                        onChange={(event) =>
                          change({ enabled: event.target.checked })
                        }
                        className="size-4 accent-primary"
                      />
                      {fields(`hours.days.${day}`)}
                    </label>
                    {hours.enabled && (
                      <div className="flex min-w-0 gap-2">
                        <Input
                          aria-label={fields("hours.opensAt", {
                            day: fields(`hours.days.${day}`),
                          })}
                          type="time"
                          value={hours.opensAt}
                          onChange={(event) =>
                            change({ opensAt: event.target.value })
                          }
                          required
                          className="min-w-0"
                        />
                        <Input
                          aria-label={fields("hours.closesAt", {
                            day: fields(`hours.days.${day}`),
                          })}
                          type="time"
                          value={hours.closesAt}
                          onChange={(event) =>
                            change({ closesAt: event.target.value })
                          }
                          required
                          className="min-w-0"
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
        <section className={sectionClass}>
          <h2 className="text-lg font-bold">{t("social")}</h2>
          {field("instagram", "url")}
          {field("facebook", "url")}
          {field("tiktok", "url")}
          {field("website", "url")}
        </section>
        {(invalid || save.error) && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {invalid ? fields("invalidDetails") : t("saveError")}
          </p>
        )}
        {!readOnly && (
          <div className="form-actions">
            <Button
              type="submit"
              loading={save.loading}
              className="form-submit bg-accent text-white"
            >
              {t("save")}
            </Button>
          </div>
        )}
      </fieldset>
    </form>
  )
}
