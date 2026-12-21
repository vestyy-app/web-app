import { context, createContextKey, type Attributes } from "@opentelemetry/api"
import type { SpanProcessor } from "@opentelemetry/sdk-trace-base"

export type TelemetryIdentity = {
  userId?: string
  storeId?: string
}
const identityKey = createContextKey("vestyy.telemetry.identity")
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
let browserIdentity: TelemetryIdentity = {}

export function apiStoreId(
  endpoint: string,
  selected?: string,
): string | undefined {
  const target = /^\/api\/(?:account|pro)\/stores\/([^/?]+)/.exec(endpoint)?.[1]
  return target && uuid.test(target) ? target.toLowerCase() : selected
}

export function normalizeIdentity(
  identity: TelemetryIdentity,
): TelemetryIdentity {
  const userId =
    identity.userId && uuid.test(identity.userId)
      ? identity.userId.toLowerCase()
      : undefined
  const storeId =
    userId && identity.storeId && uuid.test(identity.storeId)
      ? identity.storeId.toLowerCase()
      : undefined
  return { ...(userId && { userId }), ...(storeId && { storeId }) }
}

export function setBrowserIdentity(identity: TelemetryIdentity): void {
  if (typeof window !== "undefined")
    browserIdentity = normalizeIdentity(identity)
}

export function telemetryIdentity(): TelemetryIdentity {
  return typeof window !== "undefined"
    ? browserIdentity
    : (context
        .active()
        .getValue(identityKey) as TelemetryIdentity | undefined ?? {})
}

export function withTelemetryIdentity<T>(
  identity: TelemetryIdentity,
  run: () => T,
): T {
  return context.with(
    context.active().setValue(identityKey, normalizeIdentity(identity)),
    run,
  )
}

export function identitySpanProcessor(delegate: SpanProcessor): SpanProcessor {
  return {
    onStart(span, parent) {
      const identity =
        typeof window !== "undefined"
          ? browserIdentity
          : (parent.getValue(identityKey) as TelemetryIdentity | undefined ??
            {})
      span.setAttributes(identity as Attributes)
      delegate.onStart(span, parent)
    },
    onEnd: (span) => delegate.onEnd(span),
    forceFlush: () => delegate.forceFlush(),
    shutdown: () => delegate.shutdown(),
  }
}
