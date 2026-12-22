"use client"
// Public server reads can render as a guest while refresh is pending.
// Reconcile viewer-specific saved status once the new cookies are stored.
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { isPublicPath } from "@/constants/routes"
import { isAuthenticated, notifyAuthChanged } from "@/lib/auth"

const SessionContext = createContext({ ready: true, authenticated: false })
export const useSessionState = () => useContext(SessionContext)

export default function SessionBootstrap({
  needsRefresh,
  initialAuthenticated,
  children,
}: {
  needsRefresh: boolean
  initialAuthenticated: boolean
  children: ReactNode
}) {
  const [session, setSession] = useState({
    ready: !needsRefresh,
    authenticated: initialAuthenticated,
  })
  const refresh = useRef<Promise<Response> | null>(null)
  const router = useRouter()

  useEffect(() => {
    const sync = () =>
      setSession({ ready: true, authenticated: isAuthenticated() })
    window.addEventListener("vestio:auth-changed", sync)
    return () => window.removeEventListener("vestio:auth-changed", sync)
  }, [])

  useEffect(() => {
    if (session.ready) return
    let active = true
    refresh.current ??= fetch("/api/auth/session", {
      method: "POST",
      signal: AbortSignal.timeout(7_000),
    })
    void refresh.current
      .catch(() => null)
      .then((response) => {
        if (!active) return
        const { pathname } = window.location
        if (response?.status === 401 && !isPublicPath(pathname)) {
          window.location.replace(
            pathname === "/favorites" ? "/auth" : "/welcome",
          )
          return
        }
        setSession({ ready: true, authenticated: isAuthenticated() })
        notifyAuthChanged()
        if (response?.ok) router.refresh()
      })
    return () => {
      active = false
    }
  }, [session.ready, router])

  return (
    <SessionContext.Provider value={session}>
      {children}
    </SessionContext.Provider>
  )
}
