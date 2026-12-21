import {
  faro,
  getWebInstrumentations,
  initializeFaro,
} from "@grafana/faro-web-sdk"
import {
  TracingInstrumentation,
  FaroTraceExporter,
  FaroMetaAttributesSpanProcessor,
} from "@grafana/faro-web-tracing"
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base"
import { identitySpanProcessor } from "@/lib/telemetry/identity"
import {
  BROWSER_APP_NAME,
  TELEMETRY_NAMESPACE,
  WEB_VERSION,
} from "@/lib/telemetry/config"

// Runs before hydration. Faro exposes a no-op API before initialization, so use
// its config to guard against duplicate setup during hot reloads.
if (process.env.NODE_ENV === "production" && !faro.config) {
  try {
    initializeFaro({
      url: "https://faro-collector-prod-ca-east-0.grafana.net/collect/08d6d27b43e339abda0a25a22d459b08",
      app: {
        name: BROWSER_APP_NAME,
        namespace: TELEMETRY_NAMESPACE,
        version: WEB_VERSION,
        environment: "production",
      },
      sessionTracking: {
        samplingRate: 0.8,
      },
      instrumentations: getWebInstrumentations(),
    })
    faro.instrumentations.add(
      // Same-origin requests, including Server Actions, carry trace context.
      new TracingInstrumentation({
        spanProcessor: identitySpanProcessor(
          new FaroMetaAttributesSpanProcessor(
            new BatchSpanProcessor(new FaroTraceExporter({ api: faro.api }), {
              scheduledDelayMillis: 1_000,
              maxExportBatchSize: 30,
            }),
            faro.metas,
          ),
        ),
        resourceAttributes: {
          "service.namespace": TELEMETRY_NAMESPACE,
          "deployment.environment.name": "prod",
        },
      }),
    )
  } catch {
    // Telemetry failures must not prevent app hydration.
    console.warn("Frontend observability could not be initialized")
  }
}
