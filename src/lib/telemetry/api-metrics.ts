import { metrics } from "@opentelemetry/api"

const duration = metrics
  .getMeter("vestyy.api")
  .createHistogram("http.client.request.duration", {
    description: "Duration of outbound backend API requests",
    unit: "s",
  })

export function recordApiRequest(
  method: string,
  status: number,
  durationMs: number,
  backendUrl: string,
): void {
  try {
    const url = new URL(backendUrl)
    duration.record(durationMs / 1_000, {
      "http.request.method": method,
      "http.response.status_code": status,
      "server.address": url.hostname,
      "server.port": Number(url.port || (url.protocol === "https:" ? 443 : 80)),
    })
  } catch {
    // A metrics failure must not replace the API response or error.
  }
}
