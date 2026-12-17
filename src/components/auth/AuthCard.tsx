"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import AuthLayout, { AuthHeading } from "./AuthLayout"

export default function AuthCard({
  mode,
  onModeChange,
  disabled = false,
  children,
}: {
  mode: "login" | "register"
  onModeChange: (mode: "login" | "register") => void
  disabled?: boolean
  children: ReactNode
}) {
  const t = useTranslations("auth")
  return (
    <AuthLayout heroIsTitle={mode === "register"}>
      <div
        role="tablist"
        data-auth-navigation
        aria-label={t("card.navigation")}
        className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-primary/5 p-1"
      >
        {(["login", "register"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`auth-${tab}-tab`}
            aria-controls={`auth-${tab}-panel`}
            aria-selected={mode === tab}
            tabIndex={mode === tab ? 0 : -1}
            disabled={disabled}
            onClick={() => onModeChange(tab)}
            onKeyDown={(event) => {
              if (
                !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
              )
                return
              event.preventDefault()
              const next =
                event.key === "Home"
                  ? "login"
                  : event.key === "End"
                    ? "register"
                    : tab === "login"
                      ? "register"
                      : "login"
              onModeChange(next)
              document.getElementById(`auth-${next}-tab`)?.focus()
            }}
            className={cn(
              "rounded-lg px-3 py-2.5 text-center text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              mode === tab
                ? "bg-white text-primary shadow-sm"
                : "text-primary/55 hover:text-primary",
            )}
          >
            {t(`card.${tab}Tab`)}
          </button>
        ))}
      </div>
      {mode === "login" && (
        <AuthHeading
          title={t("login.title")}
          description={t("login.subtitle")}
        />
      )}
      {children}
    </AuthLayout>
  )
}
