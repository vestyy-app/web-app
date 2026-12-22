"use server"

/** Read compact incoming-offer references without scanning notification history. */

import { z } from "zod"
import { runAction } from "@/lib/api/action-result"
import { request } from "@/lib/api/request"
import { paginatedResponseSchema } from "@/lib/api/schemas"
import {
  NotificationSchema,
  NotificationPageSchema,
} from "@/lib/realtime-events"

export async function getNotificationsAction() {
  return runAction(async () => {
    const [pageData, countData] = await Promise.all([
      request("/api/notifications?page=0&size=5", {
        cache: "no-store",
      }),
      request(`/api/notifications/unread-count`, { cache: "no-store" }),
    ])
    const notifications =
      paginatedResponseSchema(NotificationSchema).parse(pageData)
    const { unreadCount } = z
      .object({ unreadCount: z.number().int().nonnegative() })
      .parse(countData)
    return NotificationPageSchema.parse({ ...notifications, unreadCount })
  })
}

export async function markNotificationReadAction(id: string) {
  return runAction(async () =>
    NotificationSchema.parse(
      await request(`/api/notifications/${z.uuid().parse(id)}/read`, {
        method: "PUT",
      }),
    ),
  )
}
export async function getUnreadOffersAction() {
  return runAction(async () => {
    return z
      .array(z.object({ id: z.uuid(), offerId: z.string().nullable() }))
      .parse(
        await request("/api/notifications/unread-offers", {
          cache: "no-store",
        }),
      )
  })
}

export async function markAllNotificationsReadAction() {
  return runAction(async () =>
    request<void>("/api/notifications/read-all", { method: "PUT" }),
  )
}
