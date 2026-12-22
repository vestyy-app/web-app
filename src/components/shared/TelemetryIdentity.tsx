"use client"

import { useEffect } from "react"
import { faro } from "@grafana/faro-web-sdk"
import { useAccountIdentity } from "./AccountIdentityProvider"
import { setBrowserIdentity } from "@/lib/telemetry/identity"

export default function TelemetryIdentity() {
  const { data } = useAccountIdentity()
  useEffect(() => {
    const identity = data?.telemetry ?? {}
    setBrowserIdentity(identity)
    if (faro.config) {
      if (identity.userId)
        faro.api.setUser({
          id: identity.userId,
          attributes: {
            userId: identity.userId,
            ...(identity.storeId && { storeId: identity.storeId }),
          },
        })
      else faro.api.resetUser()
    }
    return () => {
      setBrowserIdentity({})
      if (faro.config) faro.api.resetUser()
    }
  }, [data])
  return null
}
