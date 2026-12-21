"use client"
// Identity enrichment must never interrupt the application.
import { useEffect } from "react"
import { faro } from "@grafana/faro-web-sdk"
import { isAuthenticated } from "@/lib/auth"
import { getTelemetryIdentityAction } from "@/lib/actions/telemetry"
import {
  setBrowserIdentity,
  type TelemetryIdentity,
} from "@/lib/telemetry/identity"

export default function TelemetryIdentity() {
  useEffect(() => {
    let generation = 0
    const apply = (identity: TelemetryIdentity) => {
      setBrowserIdentity(identity)
      if (!faro.config) return
      if (identity.userId) {
        faro.api.setUser({
          id: identity.userId,
          attributes: {
            userId: identity.userId,
            ...(identity.storeId && { storeId: identity.storeId }),
          },
        })
      } else {
        faro.api.resetUser()
      }
    }
    const refresh = async () => {
      const current = ++generation
      apply({})
      if (!isAuthenticated()) return
      try {
        const result = await getTelemetryIdentityAction()
        if (current === generation && isAuthenticated() && result.success)
          apply(result.data)
      } catch {}
    }
    void refresh()
    window.addEventListener("vestio:auth-changed", refresh)
    return () => {
      generation++
      window.removeEventListener("vestio:auth-changed", refresh)
      apply({})
    }
  }, [])
  return null
}
