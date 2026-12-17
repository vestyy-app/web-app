"use client"

// Form state

import ProfileImageUpload from "@/components/profile/ProfileImageUpload"
import SettingsFormSkeleton from "@/components/profile/SettingsFormSkeleton"
import DeleteProfileSection from "@/components/profile/DeleteProfileSection"
import { useState } from "react"
import Link from "next/link"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import { profileApi } from "@/lib/api"
import { notifyAuthChanged } from "@/lib/auth"
import { useApiForm } from "@/hooks/use-api-form"
import { useApiQuery } from "@/hooks/use-api-query"
import { ArrowIcon, UserIcon } from "@/components/shared/Icons"
import Input from "@/components/shared/forms/Input"
import Field from "@/components/shared/forms/Field"
import SelectInput from "@/components/shared/forms/SelectInput"
import { useMetadataLabel } from "@/hooks/use-metadata-label"
import Textarea from "@/components/shared/forms/Textarea"
import Button from "@/components/shared/Button"
import { useNotifications } from "@/components/shared/NotificationProvider"
import { useTranslations } from "next-intl"
import { useRouter } from "next/navigation"

export default function SettingsPage() {
  const router = useRouter()
  const { notify } = useNotifications()
  const t = useTranslations()
  const label = useMetadataLabel()
  const [cityId, setCityId] = useState("")
  const citiesQuery = useApiQuery(profileApi.getCities, { loading: false })
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [bio, setBio] = useState("")
  const [profileImageKey, setProfileImageKey] =
    useState<string | null | undefined>()
  const [phoneNumber, setPhoneNumber] = useState("")

  const { loading: isLoading, data: profile } = useApiQuery(profileApi.get, {
    loading: false,
    onSuccess: (data) => {
      setProfileImageKey(data.profileImageKey)
      setFirstName(data.firstName)
      setLastName(data.lastName)
      setBio(data.bio || "")
      setPhoneNumber(data.phoneNumber || "")
      setCityId(data.cityId ?? "")
    },
  })

  const { formAction, pending } = useApiForm(
    (formData) =>
      profileApi.update({
        firstName: String(formData.get("firstName") ?? ""),
        lastName: String(formData.get("lastName") ?? ""),
        bio: String(formData.get("bio") ?? ""),
        phoneNumber: String(formData.get("phoneNumber") ?? ""),
        cityId: String(formData.get("cityId") ?? "") || null,
      }),
    {
      loading: false,
      onSuccess: () => {
        notifyAuthChanged()
        notify.success(t("settings.success"))
        router.push("/profile")
      },
      onError: () => {
        notify.error(t("settings.error"))
      },
    },
  )

  return (
    <div className="min-h-screen bg-[#f7f3ea] text-[#151515]">
      <Header />

      <main className="main-container page-main pb-12">
        <div className="w-full">
          <h1 className="text-4xl font-black tracking-tight mb-8">
            {t("settings.title")}
          </h1>

          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-black/5">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <UserIcon className="h-5 w-5 text-[#173fdb]" />{" "}
              {t("settings.personalInfo")}
            </h2>

            {isLoading ? (
              <SettingsFormSkeleton />
            ) : (
              <>
                <ProfileImageUpload
                  firstName={firstName}
                  lastName={lastName}
                  imageKey={profileImageKey}
                  onUploaded={setProfileImageKey}
                />
                <form action={formAction} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Field id="firstName" label={t("settings.firstName")}>
                      <Input
                        type="text"
                        id="firstName"
                        name="firstName"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                      />
                    </Field>
                    <Field id="lastName" label={t("settings.lastName")}>
                      <Input
                        type="text"
                        id="lastName"
                        name="lastName"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                      />
                    </Field>
                  </div>

                  <SelectInput
                    name="cityId"
                    label={t("settings.city")}
                    placeholder={t("settings.cityPlaceholder")}
                    options={(citiesQuery.data ?? []).map((city) => ({
                      value: city.id,
                      label: label(city.name),
                    }))}
                    value={cityId}
                    onChange={setCityId}
                    disabled={citiesQuery.loading || pending}
                  />

                  <Field id="bio" label={t("settings.bio")}>
                    <Textarea
                      id="bio"
                      name="bio"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder={t("settings.bioPlaceholder")}
                    />
                  </Field>

                  <Field id="phone" label={t("settings.phone")}>
                    <Input
                      type="tel"
                      id="phone"
                      name="phoneNumber"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder={t("settings.phonePlaceholder")}
                    />
                  </Field>

                  <div className="form-actions pt-4">
                    <Button
                      type="submit"
                      loading={pending}
                      className="form-submit bg-[#173fdb] text-white hover:bg-[#1335b8] transition disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {t("settings.submit")} <ArrowIcon className="h-5 w-5" />
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
          {profile && (
            <section className="mt-6 rounded-2xl border border-primary/10 bg-white/50 p-6">
              <h2 className="text-xl font-bold">{t("header.switchStore")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-primary/65">
                {t("proOnboarding.resumeDescription")}
              </p>
              <Link
                href="/stores"
                className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white"
              >
                {t("proOnboarding.resume")}
              </Link>
            </section>
          )}
          <DeleteProfileSection />
        </div>
      </main>

      <Footer />
    </div>
  )
}
