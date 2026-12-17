"use client"

import Spinner from "@/components/shared/Spinner"
import Link from "next/link"
import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import AuthLayout from "@/components/auth/AuthLayout"
import Field from "@/components/shared/forms/Field"
import Input from "@/components/shared/forms/Input"
import Button from "@/components/shared/Button"
import { authApi } from "@/lib/api"
import { useApiForm } from "@/hooks/use-api-form"
import { useNotifications } from "@/components/shared/NotificationProvider"

export default function ForgotPasswordPage() {
  const t = useTranslations("auth.reset")
  const common = useTranslations("common")
  return (
    <AuthLayout title={t("requestTitle")} description={t("requestDescription")}>
      <Suspense
        fallback={
          <div className="flex justify-center py-6">
            <Spinner label={common("loading")} />
          </div>
        }
      >
        <ForgotPasswordForm />
      </Suspense>
    </AuthLayout>
  )
}

function ForgotPasswordForm() {
  const searchParams = useSearchParams()
  const [email, setEmail] = useState(searchParams.get("email") ?? "")
  const [error, setError] = useState("")
  const t = useTranslations("auth.reset")
  const router = useRouter()
  const { notify } = useNotifications()
  const { formAction, pending } = useApiForm(
    (data) => {
      setError("")
      return authApi.forgotPassword(String(data.get("email") ?? ""))
    },
    {
      loading: false,
      errors: {
        ERR_EMAIL_NOT_FOUND: {
          message: t("emailNotFound"),
          action: (failure) => setError(failure.message),
        },
      },
      onSuccess: () => {
        notify.info(t("sent"))
        router.push("/reset-password?email=" + encodeURIComponent(email.trim()))
      },
    },
  )
  return (
    <>
      <form action={formAction} className="space-y-5">
        <Field id="email" label={t("email")} error={error || undefined}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setError("")
            }}
          />
        </Field>
        <Button
          type="submit"
          loading={pending}
          className="w-full rounded-full bg-deep-accent p-3 font-bold text-white"
        >
          {t("send")}
        </Button>
      </form>
      <Link
        href="/auth"
        className="mt-6 block text-center text-sm font-bold text-deep-accent hover:underline"
      >
        {t("backToLogin")}
      </Link>
    </>
  )
}
