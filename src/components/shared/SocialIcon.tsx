import { Globe } from "lucide-react"

export type SocialPlatform = "website" | "instagram" | "facebook" | "tiktok"

export default function SocialIcon({
  platform,
  className = "size-4",
}: {
  platform: SocialPlatform
  className?: string
}) {
  if (platform === "website")
    return <Globe className={className} aria-hidden="true" />
  return (
    <svg
      viewBox="0 0 24 24"
      fill={platform === "instagram" ? "none" : "currentColor"}
      stroke={platform === "instagram" ? "currentColor" : undefined}
      strokeWidth={platform === "instagram" ? 2 : undefined}
      className={className}
      aria-hidden="true"
      focusable="false"
      data-social-icon={platform}
    >
      {platform === "instagram" ? (
        <>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </>
      ) : platform === "facebook" ? (
        <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.5-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.62.77-1.62 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
      ) : (
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2-2.75V9.4a6.33 6.33 0 1 0 5.45 6.27V8.69A8.16 8.16 0 0 0 20.6 10V6.6a4.85 4.85 0 0 1-1.01.09Z" />
      )}
    </svg>
  )
}
