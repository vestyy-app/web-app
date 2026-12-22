"use client"

import Spinner from "@/components/shared/Spinner"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyDescription,
} from "@/components/ui/empty"
import { BellIcon } from "@/components/shared/Icons"
import { useTranslations } from "next-intl"
import { useRealtimeNotifications } from "@/components/shared/RealtimeProvider"
import { useNotificationResolver } from "@/components/events/resolvers/notification-resolver"
import NotificationItem from "./NotificationItem"

export default function NotificationFeed({
  preview = false,
  onNavigate,
}: {
  preview?: boolean
  onNavigate: () => void
}) {
  const t = useTranslations("notifications")
  const resolveNotification = useNotificationResolver()
  const { notifications, markRead, retry, loading, saving, error } =
    useRealtimeNotifications()
  const items = preview ? notifications.slice(0, 5) : notifications
  return (
    <div aria-busy={loading || saving}>
      {error && (
        <div role="alert" className="px-5 py-4 text-sm">
          <p>{t("loadError")}</p>
          <button
            type="button"
            className="mt-2 font-semibold text-accent underline"
            onClick={retry}
          >
            {t("retry")}
          </button>
        </div>
      )}
      {!error &&
        items.length === 0 &&
        (loading ? (
          <div className="flex justify-center px-5 py-10 text-primary/60">
            <Spinner label={t("loading")} />
          </div>
        ) : (
          <Empty className="px-5 py-10 md:px-5 md:py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BellIcon />
              </EmptyMedia>
              <EmptyDescription>{t("empty")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ))}
      <ul className="divide-y divide-primary/10">
        {items.map((item) => (
          <NotificationItem
            key={item.id}
            item={item}
            resolved={resolveNotification(item)}
            saving={saving}
            markRead={markRead}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </div>
  )
}
