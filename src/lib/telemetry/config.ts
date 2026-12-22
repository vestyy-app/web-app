export const TELEMETRY_NAMESPACE = "vestyy"
export const WEB_SERVICE_NAME = "vestyy-nextjs-server"
export const BROWSER_APP_NAME = "vestyy-web-app"
export const WEB_VERSION = "1.0.0"

export function deploymentEnvironment(): string {
  const environment = process.env.VERCEL_ENV || process.env.NODE_ENV
  if (environment === "production") return "prod"
  if (environment === "development") return "dev"
  return environment || "dev"
}

export function backendOriginPattern(): RegExp {
  try {
    const raw =
      process.env.API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8080"
    const origin = new URL(raw).origin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    return new RegExp(`^${origin}(?:/|$)`)
  } catch {
    return /^http:\/\/localhost:8080(?:\/|$)/
  }
}
