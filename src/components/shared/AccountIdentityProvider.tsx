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
import { useSessionState } from "./SessionBootstrap"
import { isAuthenticated } from "@/lib/auth"
import {
  AccountIdentitySchema,
  type AccountIdentity,
} from "@/lib/api/account-identity-schema"
import { getApiError } from "@/lib/api/errors"
import { callApi } from "@/lib/api/call"
import type { ApiResult } from "@/lib/api/result"

type State = {
  data: AccountIdentity | null
  loading: boolean
  error: boolean
  refetch: () => void
}
const Context = createContext<State | null>(null)
export function useAccountIdentity() {
  const value = useContext(Context)
  if (!value) throw new Error("AccountIdentityProvider is required")
  return value
}

export default function AccountIdentityProvider({
  children,
}: {
  children: ReactNode
}) {
  const { ready, authenticated } = useSessionState()
  const [data, setData] = useState<AccountIdentity | null>(null)
  const [loading, setLoading] = useState(authenticated)
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  const generation = useRef(0)
  const pending = useRef<{
    revision: number
    promise: Promise<AccountIdentity>
  } | null>(null)
  const refetch = useCallback(() => {
    ++generation.current
    pending.current = null
    setData(null)
    setLoading(true)
    setError(false)
    setRevision((value) => value + 1)
  }, [])
  useEffect(() => {
    window.addEventListener("vestio:auth-changed", refetch)
    window.addEventListener("vestyy:stores-changed", refetch)
    return () => {
      window.removeEventListener("vestio:auth-changed", refetch)
      window.removeEventListener("vestyy:stores-changed", refetch)
    }
  }, [refetch])

  useEffect(() => {
    const current = ++generation.current
    setData(null)
    setError(false)
    if (!ready || !authenticated) {
      pending.current = null
      setLoading(!ready)
      return () => {
        ++generation.current
      }
    }
    setLoading(true)
    if (!pending.current || pending.current.revision !== revision) {
      pending.current = {
        revision,
        promise: fetch("/api/account/identity", {
          cache: "no-store",
          signal: AbortSignal.timeout(20_000),
        }).then(async (response) => {
          if (!response.ok) throw new Error("Unable to read account identity")
          const result: ApiResult<unknown> = await response.json()
          if (!result.success) throw getApiError(result.error)
          return AccountIdentitySchema.parse(result.data)
        }),
      }
    }
    void pending.current.promise
      .then((value) => {
        if (current === generation.current && isAuthenticated()) setData(value)
      })
      .catch(async (error) => {
        if (current !== generation.current) return
        const failure = getApiError(error)
        if (failure.status === 401) {
          await callApi(
            Promise.resolve({ success: false as const, error: failure }),
          )
        } else setError(true)
      })
      .finally(() => {
        if (current === generation.current) setLoading(false)
      })
    return () => {
      ++generation.current
    }
  }, [ready, authenticated, revision])

  return (
    <Context.Provider
      value={{
        data: ready && authenticated ? data : null,
        loading: !ready || (authenticated && loading),
        error,
        refetch,
      }}
    >
      {children}
    </Context.Provider>
  )
}
