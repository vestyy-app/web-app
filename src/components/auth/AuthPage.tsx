"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Mars, Venus, Store, UserRound } from "lucide-react"
import AuthCard from "./AuthCard"
import styles from "./AuthPage.module.css"
import { ArrowIcon } from "@/components/shared/Icons"
import Input from "@/components/shared/forms/Input"
import PasswordInput from "@/components/shared/forms/PasswordInput"
import SelectInput from "@/components/shared/forms/SelectInput"
import Field from "@/components/shared/forms/Field"
import Button from "@/components/shared/Button"
import { authApi, profileApi } from "@/lib/api"
import { useApiForm } from "@/hooks/use-api-form"
import { useApiQuery } from "@/hooks/use-api-query"
import { useMetadataLabel } from "@/hooks/use-metadata-label"
import { markAuthenticated, notifyAuthChanged } from "@/lib/auth"
import { useNotifications } from "@/components/shared/NotificationProvider"
import type { SignupInput } from "@/lib/api/schemas"

export type AuthMode = "login" | "register"

export default function AuthPage({ initialMode }: { initialMode: AuthMode }) {
  const t = useTranslations()
  const router = useRouter()
  const { notify } = useNotifications()
  const label = useMetadataLabel()
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [email, setEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [signupPassword, setSignupPassword] = useState("")
  const [name, setName] = useState("")
  const [cityId, setCityId] = useState("")
  const [gender, setGender] = useState<SignupInput["gender"]>(null)
  const [accountType, setAccountType] = useState<"REGULAR" | "PRO">("REGULAR")
  const [loginError, setLoginError] = useState("")
  const [signupError, setSignupError] = useState("")
  const cities = useApiQuery(profileApi.getCities, {
    loading: false,
    enabled: mode === "register",
    deps: [mode],
  })

  useEffect(() => setReady(true), [])
  useEffect(() => setMode(initialMode), [initialMode])
  useEffect(() => {
    const restoreMode = () => {
      setMode(
        new URLSearchParams(window.location.search).get("mode") === "register"
          ? "register"
          : "login",
      )
      setLoginError("")
      setSignupError("")
    }
    window.addEventListener("popstate", restoreMode)
    return () => window.removeEventListener("popstate", restoreMode)
  }, [])

  const login = useApiForm(
    (formData) => {
      setLoginError("")
      return authApi.login({
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
      })
    },
    {
      loading: false,
      errors: {
        VALIDATION_ERROR: {
          message: t("auth.invalidFields"),
          action: (error) => setLoginError(error.message),
        },
        VALIDATION_FAILED: {
          message: t("auth.invalidFields"),
          action: (error) => setLoginError(error.message),
        },
        ERR_EMAIL_NOT_VERIFIED: {
          action: () =>
            router.push(
              "/confirm-email?email=" +
                encodeURIComponent(email) +
                (new URLSearchParams(window.location.search).get("next") ===
                "pro"
                  ? "&next=pro"
                  : ""),
            ),
        },
        ERR_UNAUTHORIZED: {
          message: t("auth.login.invalidCredentials"),
          action: (error) => setLoginError(error.message),
        },
      },
      onSuccess: ({ nextPath }) => {
        markAuthenticated()
        notifyAuthChanged()
        notify.success(t("auth.login.success"))
        router.push(nextPath)
        router.refresh()
      },
    },
  )
  const signup = useApiForm(
    (formData) => {
      setSignupError("")
      const [firstName = "", ...lastName] = String(formData.get("name") ?? "")
        .trim()
        .split(/\s+/)
      return authApi.signup({
        accountType,
        firstName,
        lastName: lastName.join(" "),
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
        cityId: String(formData.get("cityId") ?? "") || null,
        gender: accountType === "PRO" ? null : gender,
      })
    },
    {
      loading: false,
      errors: {
        VALIDATION_ERROR: {
          message: t("auth.invalidFields"),
          action: (error) => setSignupError(error.message),
        },
        VALIDATION_FAILED: {
          message: t("auth.invalidFields"),
          action: (error) => setSignupError(error.message),
        },
        ERR_EMAIL_ALREADY_ASSOCIATED_WITH_ANOTHER_ACCOUNT: {
          message: t("auth.register.emailInUse"),
          action: (error) => setSignupError(error.message),
        },
        ERR_PASSWORD_POLICY: {
          message: t("auth.register.passwordPolicy"),
          action: (error) => setSignupError(error.message),
        },
      },
      onSuccess: () => {
        notify.success(t("auth.register.success"))
        router.push(
          "/confirm-email?email=" +
            encodeURIComponent(email) +
            (accountType === "PRO" ? "&next=pro" : ""),
        )
      },
    },
  )
  const pending = login.pending || signup.pending
  const registering = mode === "register"
  const proSignup = registering && accountType === "PRO"
  const error = registering ? signupError : loginError
  const errorId = registering ? "signup-error" : "login-error"
  const clearErrors = () => {
    setLoginError("")
    setSignupError("")
  }
  const switchMode = (next: AuthMode) => {
    if (pending || next === mode) return
    clearErrors()
    setMode(next)
    const url = new URL(window.location.href)
    if (next === "register") url.searchParams.set("mode", "register")
    else url.searchParams.delete("mode")
    window.history.pushState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    )
  }

  return (
    <div className="min-h-dvh bg-white text-primary">
      <AuthCard
        mode={mode}
        onModeChange={switchMode}
        disabled={!ready || pending}
      >
        <div
          key={mode}
          id={`auth-${mode}-panel`}
          role="tabpanel"
          aria-labelledby={`auth-${mode}-tab`}
          className={styles.panel}
        >
          <form
            action={registering ? signup.formAction : login.formAction}
            className="min-w-0"
            onChange={clearErrors}
            aria-describedby={error ? errorId : undefined}
            aria-busy={!ready || pending}
          >
            <fieldset
              disabled={!ready || pending}
              className="min-w-0 space-y-4"
            >
              {registering && (
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-sm font-bold">
                    {t("auth.register.accountType")}
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      { value: "REGULAR", icon: UserRound, label: "personal" },
                      { value: "PRO", icon: Store, label: "pro" },
                    ] as const).map(({ value, icon: Icon, label: option }) => (
                      <label key={value} className="relative cursor-pointer">
                        <input
                          type="radio"
                          name="accountType"
                          value={value}
                          checked={accountType === value}
                          onChange={() => setAccountType(value)}
                          className="peer sr-only"
                        />
                        <span className="flex h-full flex-col items-start rounded-xl border border-primary/15 p-3 transition peer-checked:border-primary peer-checked:bg-[#ebe5d9] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:opacity-60">
                          <Icon aria-hidden="true" className="mb-2 size-5" />
                          <span className="text-sm font-bold">
                            {t(`auth.register.accountTypes.${option}`)}
                          </span>
                          <span className="mt-1 text-xs leading-relaxed text-primary/65">
                            {t(
                              `auth.register.accountTypes.${option}Description`,
                            )}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {registering && (
                <Field id="name" label={t("auth.register.fullName")}>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={t("auth.register.fullNamePlaceholder")}
                  />
                </Field>
              )}
              <Field id="email" label={t("auth.register.email")}>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t("auth.register.emailPlaceholder")}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                />
              </Field>
              {registering && (
                <div
                  className={
                    proSignup
                      ? "grid gap-4"
                      : "grid gap-4 @min-[420px]:grid-cols-2"
                  }
                >
                  <SelectInput
                    name="cityId"
                    label={t("settings.city")}
                    placeholder={t("settings.cityPlaceholder")}
                    options={(cities.data ?? []).map((city) => ({
                      value: city.id,
                      label: label(city.name),
                    }))}
                    value={cityId}
                    onChange={(value) => {
                      setCityId(value)
                      clearErrors()
                    }}
                    disabled={cities.loading || pending}
                  />
                  {!proSignup && (
                    <fieldset className="min-w-0">
                      <legend className="mb-2 text-sm font-bold">
                        {t("auth.register.gender")}
                      </legend>
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          { value: "FEMALE", icon: Venus, label: "female" },
                          { value: "MALE", icon: Mars, label: "male" },
                        ] as const).map(
                          ({ value, icon: Icon, label: optionLabel }) => (
                            <label
                              key={optionLabel}
                              className="relative cursor-pointer"
                            >
                              <input
                                type="radio"
                                name="gender"
                                value={value ?? ""}
                                checked={gender === value}
                                onChange={() => setGender(value)}
                                className="peer sr-only"
                              />
                              <span className="flex h-full min-h-12 items-center gap-2 rounded-xl border border-primary/15 px-3 py-2 text-sm font-medium transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:cursor-not-allowed peer-disabled:opacity-60">
                                <Icon
                                  aria-hidden="true"
                                  className="size-5 shrink-0"
                                />
                                {t(`auth.register.genders.${optionLabel}`)}
                              </span>
                            </label>
                          ),
                        )}
                      </div>
                    </fieldset>
                  )}
                </div>
              )}
              <Field
                id="password"
                label={t("auth.register.password")}
                description={
                  registering ? t("auth.register.passwordPolicy") : undefined
                }
              >
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete={
                    registering ? "new-password" : "current-password"
                  }
                  required
                  minLength={registering ? 12 : undefined}
                  maxLength={registering ? 256 : undefined}
                  value={registering ? signupPassword : loginPassword}
                  onChange={(event) =>
                    (registering ? setSignupPassword : setLoginPassword)(
                      event.target.value,
                    )
                  }
                  placeholder={
                    registering
                      ? t("auth.register.passwordPlaceholder")
                      : "••••••••"
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                />
              </Field>
              {error && (
                <p
                  id={errorId}
                  role="alert"
                  className="text-sm font-medium text-red-700"
                >
                  {error}
                </p>
              )}
              <Button
                type="submit"
                loading={pending}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-bold text-white transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t(`auth.${mode}.submit`)}{" "}
                <ArrowIcon
                  aria-hidden="true"
                  className="size-4 rtl:rotate-180"
                />
              </Button>
              {!registering && (
                <Link
                  href={
                    email
                      ? "/forgot-password?email=" + encodeURIComponent(email)
                      : "/forgot-password"
                  }
                  className="block text-center text-sm font-bold text-primary hover:underline"
                >
                  {t("auth.reset.forgotLink")}
                </Link>
              )}
            </fieldset>
          </form>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-primary/8 pt-5 text-center">
            <p className="text-sm text-primary/55">
              {t(
                registering
                  ? "auth.register.alreadyMember"
                  : "auth.login.noAccount",
              )}
            </p>
            <button
              type="button"
              disabled={!ready || pending}
              onClick={() => switchMode(registering ? "login" : "register")}
              className="text-sm font-bold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {t(registering ? "auth.register.loginLink" : "auth.login.join")}
            </button>
          </div>
        </div>
      </AuthCard>
    </div>
  )
}
