"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { UserIcon } from "@/components/shared/Icons"

type ProfileAvatarProps = {
  src?: string | null
  alt?: string
  firstName?: string
  lastName?: string
  className?: string
  shape?: "circle" | "square"
  size?: "sm" | "md" | "lg" | "xl"
}

export default function ProfileAvatar({
  src,
  alt = "Photo de profil",
  firstName,
  lastName,
  size = "md",
  className,
  shape = "circle",
}: ProfileAvatarProps) {
  const initials = [firstName, lastName]
    .filter(Boolean)
    .map((name) => name![0])
    .join("")
    .toUpperCase()

  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-20 w-20 text-xl",
    xl: "h-32 w-32 text-3xl",
  }

  return (
    <Avatar
      className={cn(
        "bg-background font-bold text-[#173fdb]",
        shape === "circle"
          ? "rounded-full border border-black/15"
          : "rounded-none",
        sizeClasses[size],
        className,
      )}
      role="img"
      aria-label={alt}
    >
      <AvatarImage src={src ?? undefined} alt="" />
      <AvatarFallback className="bg-background">
        {initials ? (
          <span>{initials}</span>
        ) : (
          <UserIcon
            aria-hidden="true"
            className={
              size === "xl"
                ? "h-12 w-12"
                : size === "lg"
                  ? "h-10 w-10"
                  : "h-5 w-5"
            }
          />
        )}
      </AvatarFallback>
    </Avatar>
  )
}
