"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { useSessionState } from "@/components/shared/SessionBootstrap"
import { isAuthenticated } from "@/lib/auth"
import {
  getPendingStoreInvitationsAction,
  respondToStoreInvitationAction,
} from "@/lib/actions/stores"
import type { StoreInvitation } from "@/lib/api/store-schemas"
import { useRealtimeNotifications } from "@/components/shared/RealtimeProvider"
import Modal from "@/components/shared/Modal"
import Button from "@/components/shared/Button"
import ProfileAvatar from "@/components/shared/ProfileAvatar"
import { getProfileImageUrl } from "@/lib/profile-images"

type State = {
  invitations: StoreInvitation[]
  loading: boolean
  error: boolean
  pending: string | null
  responseError: boolean
  refresh: () => Promise<void>
  respond: (id: string, status: "ACCEPTED" | "DECLINED") => Promise<void>
}
const Context = createContext<State | null>(null)
export function useStoreInvitations() {
  const value = useContext(Context)
  if (!value) throw new Error("StoreInvitationsProvider is required")
  return value
}
export function StoreInvitationCard({
  invitation,
}: {
  invitation: StoreInvitation
}) {
  const t = useTranslations("storeInvitations")
  const { pending, respond, responseError } = useStoreInvitations()
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <ProfileAvatar
          src={getProfileImageUrl(invitation.inviterProfileImageKey)}
          firstName={invitation.inviterName.split(" ")[0]}
          lastName={invitation.inviterName.split(" ").slice(1).join(" ")}
          alt={invitation.inviterName}
        />
        <div className="min-w-0">
          <strong className="block break-words">{invitation.storeName}</strong>
          <p className="text-sm text-primary/65">
            {t("invitedBy", {
              name: invitation.inviterName,
              role: t("manager"),
            })}
          </p>
        </div>
      </div>
      {responseError && (
        <p role="alert" className="text-sm text-red-700">
          {t("respondError")}
        </p>
      )}
      <div className="form-actions flex-wrap">
        <Button
          loading={pending === `${invitation.id}:DECLINED`}
          disabled={pending !== null}
          onClick={() => void respond(invitation.id, "DECLINED")}
          className="form-submit border border-primary/20 disabled:opacity-50"
        >
          {t("decline")}
        </Button>
        <Button
          loading={pending === `${invitation.id}:ACCEPTED`}
          disabled={pending !== null}
          onClick={() => void respond(invitation.id, "ACCEPTED")}
          className="form-submit bg-accent text-white disabled:opacity-50"
        >
          {t("accept")}
        </Button>
      </div>
    </div>
  )
}
export default function StoreInvitationsProvider({
  children,
}: {
  children: ReactNode
}) {
  const t = useTranslations("storeInvitations")
  const pathname = usePathname()
  const { notifications } = useRealtimeNotifications()
  const revision = notifications
    .filter((n) => n.type.startsWith("store-invitation-"))
    .map((n) => n.id)
    .join(",")
  const [invitations, setInvitations] = useState<StoreInvitation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [pending, setPending] = useState<string | null>(null)
  const [responseError, setResponseError] = useState(false)
  const [dismissed, setDismissed] = useState<string[]>([])
  const { ready } = useSessionState()
  const sessionReady = useRef(ready)
  sessionReady.current = ready
  const generation = useRef(0)
  const session = useRef(0)
  const responding = useRef(false)
  const mounted = useRef(true)
  const refresh = useCallback(async () => {
    const request = ++generation.current
    if (!sessionReady.current || !isAuthenticated()) {
      setInvitations([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const result = await getPendingStoreInvitationsAction()
      if (
        !mounted.current ||
        request !== generation.current ||
        !isAuthenticated()
      )
        return
      setError(!result.success)
      if (result.success) setInvitations(result.data)
      else setInvitations([])
    } catch {
      if (mounted.current && request === generation.current) {
        setError(true)
        setInvitations([])
      }
    } finally {
      if (mounted.current && request === generation.current) setLoading(false)
    }
  }, [])
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      ++generation.current
    }
  }, [])
  useEffect(() => {
    void refresh()
  }, [pathname, revision, refresh, ready])
  useEffect(() => {
    const update = () => void refresh()
    const auth = () => {
      ++session.current
      ++generation.current
      setInvitations([])
      setDismissed([])
      setPending(null)
      setResponseError(false)
      responding.current = false
      update()
    }
    const visible = () => {
      if (document.visibilityState === "visible") update()
    }
    window.addEventListener("focus", update)
    window.addEventListener("online", update)
    window.addEventListener("vestio:auth-changed", auth)
    document.addEventListener("visibilitychange", visible)
    return () => {
      window.removeEventListener("focus", update)
      window.removeEventListener("online", update)
      window.removeEventListener("vestio:auth-changed", auth)
      document.removeEventListener("visibilitychange", visible)
    }
  }, [refresh])
  const respond = useCallback(
    async (id: string, status: "ACCEPTED" | "DECLINED") => {
      if (responding.current) return
      responding.current = true
      setPending(`${id}:${status}`)
      setResponseError(false)
      const request = session.current
      try {
        const result = await respondToStoreInvitationAction(id, status)
        if (
          !mounted.current ||
          request !== session.current ||
          !isAuthenticated()
        )
          return
        if (result.success) {
          setInvitations((current) => current.filter((i) => i.id !== id))
          window.dispatchEvent(new Event("vestyy:stores-changed"))
          await refresh()
        } else {
          setResponseError(true)
          if (result.error.status === 404 || result.error.status === 409)
            await refresh()
        }
      } catch {
        if (mounted.current && request === session.current)
          setResponseError(true)
      } finally {
        if (mounted.current && request === session.current) {
          responding.current = false
          setPending(null)
        }
      }
    },
    [refresh],
  )
  const current = invitations.find(
    (i) => !dismissed.includes(`${i.id}:${i.createdAt}`),
  )
  const showPrompt =
    current &&
    pathname !== "/stores/invitations" &&
    !["/auth", "/login", "/register", "/confirm-email"].includes(pathname)
  return (
    <Context.Provider
      value={{
        invitations,
        loading,
        error,
        pending,
        responseError,
        refresh,
        respond,
      }}
    >
      {children}
      {showPrompt && (
        <Modal
          title={t("title")}
          description={t("description")}
          onClose={() =>
            setDismissed((ids) => [
              ...ids,
              `${current.id}:${current.createdAt}`,
            ])
          }
          dismissDisabled={pending !== null}
        >
          <StoreInvitationCard invitation={current} />
        </Modal>
      )}
    </Context.Provider>
  )
}
