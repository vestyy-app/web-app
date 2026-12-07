"use server"

/** Count incoming offers across the whole unread inbox, including older pages. */

import { z } from "zod"
import { runAction } from "@/lib/api/action-result"
import { request } from "@/lib/api/request"
import { paginatedResponseSchema } from "@/lib/api/schemas"
import {
  NotificationSchema,
  NotificationPageSchema,
} from "@/lib/realtime-events"

export async function getNotificationsAction(page = 0) {
  return runAction(async () => {
    const number = z.number().int().nonnegative().parse(page)
    const [pageData, countData] = await Promise.all([
      request(`/api/notifications?page=${number}&size=20`, {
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
    const offers = []
    for (let page = 0; ; page++) {
      const data = paginatedResponseSchema(NotificationSchema).parse(
        await request(
          `/api/notifications?unreadOnly=true&page=${page}&size=100`,
          {
            cache: "no-store",
          },
        ),
      )
      offers.push(
        ...data.items.filter(
          (item) => item.type === "offer-sent" && !item.readAt,
        ),
      )
      if (page + 1 >= data.totalPages) break
    }
    return offers
  })
}

export async function markAllNotificationsReadAction() {
  return runAction(async () =>
    request<void>("/api/notifications/read-all", { method: "PUT" }),
  )
}
