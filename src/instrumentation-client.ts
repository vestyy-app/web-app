import {
  faro,
  getWebInstrumentations,
  initializeFaro,
} from "@grafana/faro-web-sdk"
import { TracingInstrumentation } from "@grafana/faro-web-tracing"

if (process.env.NODE_ENV === "production" && !faro.config) {
  try {
    initializeFaro({
      url: "https://faro-collector-prod-ca-east-0.grafana.net/collect/08d6d27b43e339abda0a25a22d459b08",
      app: {
        name: "vestyy-web-app",
        version: "1.0.0",
        environment: "production",
      },
      sessionTracking: {
        samplingRate: 0.65,
      },
      instrumentations: [
        ...getWebInstrumentations(),
        new TracingInstrumentation(),
      ],
    })
  } catch {
    // Telemetry failures must not prevent app hydration.
    console.warn("Frontend observability could not be initialized")
  }
}
