import "server-only"

import { after } from "next/server"
import { registerOTel } from "@vercel/otel"
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-proto"
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-proto"
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto"
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs"
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics"
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base"
import {
  backendOriginPattern,
  deploymentEnvironment,
  TELEMETRY_NAMESPACE,
  WEB_SERVICE_NAME,
  WEB_VERSION,
} from "./config"
import { setTelemetryFlushScheduler } from "./lifecycle"
import { identitySpanProcessor } from "./identity"

export function registerNodeTelemetry(): void {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT
  // Explicit processors keep Grafana export consistent even when Vercel also
  // supplies a platform collector. Exporters read standard OTLP URLs/headers.
  const traces =
    endpoint || process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT
      ? new BatchSpanProcessor(new OTLPTraceExporter(), {
          exportTimeoutMillis: 5_000,
        })
      : undefined
  const logs =
    endpoint || process.env.OTEL_EXPORTER_OTLP_LOGS_ENDPOINT
      ? new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter(),
          exportTimeoutMillis: 5_000,
        })
      : undefined
  const metrics =
    endpoint || process.env.OTEL_EXPORTER_OTLP_METRICS_ENDPOINT
      ? new PeriodicExportingMetricReader({
          exporter: new OTLPMetricExporter(),
          exportTimeoutMillis: 5_000,
        })
      : undefined

  registerOTel({
    serviceName: WEB_SERVICE_NAME,
    attributes: {
      "service.namespace": TELEMETRY_NAMESPACE,
      "service.version": process.env.VERCEL_GIT_COMMIT_SHA || WEB_VERSION,
      "deployment.environment.name": deploymentEnvironment(),
    },
    traceSampler: "parentbased_always_on",
    propagators: ["tracecontext", "baggage"],
    spanProcessors: traces ? [identitySpanProcessor(traces)] : ["auto"],
    logRecordProcessors: logs ? [logs] : [],
    metricReaders: metrics ? [metrics] : [],
    instrumentationConfig: {
      fetch: { propagateContextUrls: [backendOriginPattern()] },
    },
  })

  if (!traces && !logs && !metrics) return

  let pendingFlush: Promise<void> | undefined
  const flush = (): Promise<void> => {
    pendingFlush ??= Promise.allSettled([
      traces?.forceFlush(),
      logs?.forceFlush(),
      metrics?.forceFlush(),
    ])
      .then(() => undefined)
      .finally(() => {
        pendingFlush = undefined
      })
    return pendingFlush
  }
  setTelemetryFlushScheduler(() => {
    try {
      // Next.js extends the request lifetime for this work on Vercel, so queued
      // logs/metrics can export before a function is frozen after its response.
      after(flush)
    } catch {
      // Logs outside a Next.js request still export without blocking the caller.
      void flush()
    }
  })
}
