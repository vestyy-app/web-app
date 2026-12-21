import {
  faro,
  getWebInstrumentations,
  initializeFaro,
} from "@grafana/faro-web-sdk"
import { TracingInstrumentation } from "@grafana/faro-web-tracing"

const collectorUrl = process.env.NEXT_PUBLIC_FARO_URL

// Next.js runs this before hydration. Leave the URL unset to disable collection
// in local development and tests; the guard also prevents duplicate HMR setup.
// Faro exposes a no-op API before initialization, so check its config instead.
if (collectorUrl && !faro.config) {
  try {
    const configuredRate = Number(
      process.env.NEXT_PUBLIC_FARO_SESSION_SAMPLING_RATE ?? "0.6",
    )

    initializeFaro({
      url: collectorUrl,
      app: {
        name: "vestyy-web-app",
        namespace: "vestyy",
        version: process.env.NEXT_PUBLIC_FARO_APP_VERSION || "1.0.0",
        environment:
          process.env.NEXT_PUBLIC_FARO_ENVIRONMENT ||
          process.env.NEXT_PUBLIC_VERCEL_ENV ||
          process.env.NODE_ENV,
      },
      sessionTracking: {
        samplingRate:
          Number.isFinite(configuredRate) &&
          configuredRate >= 0 &&
          configuredRate <= 1
            ? configuredRate
            : 0.6,
      },
      instrumentations: [
        ...getWebInstrumentations(),
        // Same-origin fetch/XHR calls (including Server Actions) propagate
        // trace context by default. Do not send it to third-party services.
        new TracingInstrumentation(),
      ],
    })
  } catch {
    // A telemetry initialization failure must not prevent app hydration.
    console.warn("Frontend observability could not be initialized")
  }
}
