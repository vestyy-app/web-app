"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import Header from "@/components/layout/Header"
import Footer from "@/components/layout/Footer"
import Spinner from "@/components/shared/Spinner"
import {
  StoreInvitationCard,
  useStoreInvitations,
} from "@/components/pro/StoreInvitationsProvider"

export default function StoreInvitationsPage() {
  const t = useTranslations("storeInvitations")
  const { invitations, loading, error, refresh } = useStoreInvitations()
  return (
    <div className="flex min-h-screen flex-col bg-background text-primary">
      <Header />
      <main className="main-container page-main flex-1 space-y-6 pb-12">
        <h1 className="text-3xl font-black">{t("title")}</h1>
        <p className="text-primary/65">{t("description")}</p>
        {loading ? (
          <Spinner label={t("loading")} />
        ) : error ? (
          <div role="alert">
            <p>{t("loadError")}</p>
            <button
              onClick={() => void refresh()}
              className="mt-3 font-bold text-accent"
            >
              {t("retry")}
            </button>
          </div>
        ) : !invitations.length ? (
          <p>{t("empty")}</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {invitations.map((invitation) => (
              <li
                key={invitation.id}
                className="rounded-2xl border border-primary/15 bg-white p-5"
              >
                <StoreInvitationCard invitation={invitation} />
              </li>
            ))}
          </ul>
        )}
        <Link href="/stores" className="inline-flex font-bold text-accent">
          {t("viewStores")}
        </Link>
      </main>
      <Footer />
    </div>
  )
}
