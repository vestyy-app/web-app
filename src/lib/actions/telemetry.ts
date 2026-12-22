"use server"

import { runAction } from "@/lib/api/action-result"
import { readAccountIdentity } from "@/lib/api/account-identity"

export async function getTelemetryIdentityAction() {
  return runAction(async () => (await readAccountIdentity()).telemetry)
}
