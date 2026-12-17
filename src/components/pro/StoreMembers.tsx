"use client"

import Spinner from "@/components/shared/Spinner"
import Button from "@/components/shared/Button"
import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { useRealtimeNotifications } from "@/components/shared/RealtimeProvider"
import { useApiQuery } from "@/hooks/use-api-query"
import {
  getStoreMembersAction,
  getStoreInvitationsAction,
  inviteStoreMemberAction,
  removeStoreManagerAction,
} from "@/lib/actions/stores"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import { getProfileImageUrl } from "@/lib/profile-images"
import { callApi } from "@/lib/api/call"

export default function StoreMembers({ storeId }: { storeId: string }) {
  const t = useTranslations("proOnboarding")
  const { notifications } = useRealtimeNotifications()
  const revision = notifications
    .filter(
      (n) =>
        n.type === "store-invitation-responded" &&
        n.payload.storeId === storeId,
    )
    .map((n) => n.id)
    .join(",")
  const [email, setEmail] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const team = useApiQuery(() => getStoreMembersAction(storeId), {
    loading: false,
    deps: [storeId, revision],
  })
  const invitations = useApiQuery(() => getStoreInvitationsAction(storeId), {
    loading: false,
    deps: [storeId, revision],
  })
  useEffect(() => {
    const refresh = () => {
      void team.refetch()
      void invitations.refetch()
    }
    window.addEventListener("focus", refresh)
    window.addEventListener("vestyy:stores-changed", refresh)
    return () => {
      window.removeEventListener("focus", refresh)
      window.removeEventListener("vestyy:stores-changed", refresh)
    }
  }, [team.refetch, invitations.refetch])
  async function mutate(
    action: ReturnType<typeof inviteStoreMemberAction> | ReturnType<typeof removeStoreManagerAction>,
  ) {
    setPending(true)
    setError(false)
    const result = await callApi(action, { onError: () => setError(true) })
    if (result.success) {
      setEmail("")
      await Promise.all([team.refetch(), invitations.refetch()])
    }
    setPending(false)
  }
  return (
    <section className="space-y-4 rounded-2xl border border-primary/10 bg-white/60 p-5 sm:p-6">
      <h2 className="text-lg font-bold">{t("team")}</h2>
      {(error || team.error || invitations.error) && (
        <p role="alert" className="text-red-700">
          {t("teamError")}
        </p>
      )}
      <ul className="space-y-2">
        {team.data?.map((member) => (
          <li
            key={member.userId}
            className="flex items-center justify-between gap-3"
          >
            <span className="flex min-w-0 items-center gap-3">
              <ProfileAvatar
                src={getProfileImageUrl(member.profileImageKey)}
                firstName={member.name.split(" ")[0]}
                lastName={member.name.split(" ").slice(1).join(" ")}
                alt={member.name}
                size="sm"
              />
              <span className="min-w-0 break-words">
                {member.name}{" "}
                <span className="text-sm text-primary/60">
                  {t(member.role === "OWNER" ? "owner" : "manager")}
                </span>
              </span>
            </span>
            {member.role !== "OWNER" && (
              <button
                disabled={pending}
                onClick={() =>
                  void mutate(removeStoreManagerAction(storeId, member.userId))
                }
                className="text-sm font-bold text-red-700 disabled:opacity-50"
              >
                {t("removeManager")}
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void mutate(inviteStoreMemberAction(storeId, email, "MANAGER"))
        }}
      >
        <label className="w-full">
          <span className="sr-only">{t("managerEmail")}</span>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t("managerEmail")}
            className="w-full rounded-xl border border-primary/20 p-3"
          />
        </label>
        <Button
          type="submit"
          loading={pending}
          className="form-submit self-end bg-primary text-white disabled:opacity-50"
        >
          {t("sendInvitation")}
        </Button>
      </form>
      <div className="border-t border-primary/10 pt-4">
        <h3 className="text-sm font-bold">{t("pendingInvitations")}</h3>
        {invitations.loading ? (
          <Spinner label={t("loadingInvitations")} />
        ) : invitations.error ? null : !invitations.data?.length ? (
          <p className="mt-2 text-sm text-primary/60">
            {t("noPendingInvitations")}
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {invitations.data.map((invitation) => (
              <li
                key={invitation.id}
                className="flex min-w-0 items-center gap-3"
              >
                <ProfileAvatar
                  src={getProfileImageUrl(invitation.profileImageKey)}
                  firstName={invitation.name?.split(" ")[0]}
                  lastName={invitation.name?.split(" ").slice(1).join(" ")}
                  alt={invitation.name || invitation.email}
                  size="sm"
                />
                <span className="min-w-0 flex-1">
                  {invitation.name && (
                    <strong className="block break-words text-sm">
                      {invitation.name}
                    </strong>
                  )}
                  <span className="block break-all text-sm text-primary/65">
                    {invitation.email}
                  </span>
                  <span className="block text-xs text-primary/60">
                    {t("manager")} · {t("invitationPending")}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
