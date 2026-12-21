import { registerOTel } from "@vercel/otel"
import {
  backendOriginPattern,
  deploymentEnvironment,
  TELEMETRY_NAMESPACE,
  WEB_SERVICE_NAME,
} from "@/lib/telemetry/config"

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerNodeTelemetry } = await import("@/lib/telemetry/server")
    registerNodeTelemetry()
    return
  }

  registerOTel({
    serviceName: WEB_SERVICE_NAME,
    attributes: {
      "service.namespace": TELEMETRY_NAMESPACE,
      "deployment.environment.name": deploymentEnvironment(),
    },
    instrumentationConfig: {
      fetch: {
        propagateContextUrls: [backendOriginPattern()],
      },
    },
  })
}
