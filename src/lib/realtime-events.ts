import { z } from "zod"
import { paginatedResponseSchema } from "@/lib/api/schemas"

export const NotificationSchema = z.object({
  id: z.uuid(),
  // Match the backend's canonical UUID format without imposing RFC version/variant bits.
  userId: z.guid(),
  type: z.string(),
  payload: z.record(z.string(), z.unknown()),
  listingId: z.uuid().nullish(),
  readAt: z.iso.datetime({ offset: true }).nullish(),
  createdAt: z.iso.datetime({ offset: true }),
})
export type Notification = z.infer<typeof NotificationSchema>

// Shared keys from com.vestio.common.event.payload.OfferSentNotificationPayload.
export const OfferSentNotificationPayloadSchema = z.object({
  offerId: z.uuid(),
  amount: z.number().finite().positive(),
  senderId: z.guid(),
  senderName: z.string(),
  listingTitle: z.string(),
})

// Shared keys from com.vestio.common.event.payload.OfferAcceptedNotificationPayload.
export const OfferAcceptedNotificationPayloadSchema = z.object({
  offerId: z.uuid(),
  chatId: z.uuid(),
  amount: z.number().finite().positive(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  ownerName: z.string(),
  buyerName: z.string(),
  listingTitle: z.string(),
})

export const OfferRefusedNotificationPayloadSchema = z.object({
  offerId: z.uuid(),
  amount: z.number().finite().positive(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  ownerName: z.string(),
  listingTitle: z.string(),
})

export const StoreMemberRemovedNotificationPayloadSchema = z.object({
  storeId: z.uuid(),
  storeName: z.string(),
})

// Shared keys from com.vestio.common.event.payload.ListingSoldNotificationPayload.
export const ListingSoldNotificationPayloadSchema = z.object({
  listingTitle: z.string(),
})

// The backend page uses the shared contract; the UI combines it with /unread-count.
export const NotificationPageSchema = paginatedResponseSchema(
  NotificationSchema,
).extend({
  unreadCount: z.number().int().nonnegative(),
})

// Matches Event with EventType.NOTIFICATION in vestio-common.
export const NotificationEventSchema = z.object({
  id: z.uuid(),
  type: z.literal("notification"),
  occurredAt: z.iso.datetime({ offset: true }),
  payload: NotificationSchema.extend({
    createdAt: z.iso.datetime({ offset: true }).nullish(),
  }),
})

export type NotificationEvent = z.infer<typeof NotificationEventSchema>

// Matches MessageDto and com.vestio.common.event.ChatEvent.Payload.
const messageFields = {
  id: z.uuid(),
  chatId: z.uuid(),
  createdAt: z.iso.datetime({ offset: true }),
}
export const MessageSchema = z.discriminatedUnion("system", [
  z.object({
    ...messageFields,
    system: z.literal(false),
    senderId: z.guid(),
    content: z
      .string()
      .min(1)
      .max(4000)
      .refine((text) => text.trim().length > 0),
    systemType: z.null(),
    params: z.null(),
  }),
  z.object({
    ...messageFields,
    system: z.literal(true),
    senderId: z.guid().nullable(),
    content: z.string().nullable(),
    systemType: z.string().min(1),
    params: z.record(z.string(), z.unknown()),
  }),
])
export type ChatMessage = z.infer<typeof MessageSchema>
export const ChatEventSchema = z
  .object({
    id: z.uuid(),
    type: z.literal("chat"),
    occurredAt: z.iso.datetime({ offset: true }),
    payload: MessageSchema,
  })
  .refine((event) => event.id === event.payload.id)
export type ChatEvent = z.infer<typeof ChatEventSchema>

export interface RealtimeEvent {
  channel: string
  payload: unknown
}
export const notificationsNamespace =
  process.env.NEXT_PUBLIC_APPSYNC_EVENTS_NOTIFICATIONS_NAMESPACE ||
  "notifications"
export const chatNamespace =
  process.env.NEXT_PUBLIC_APPSYNC_EVENTS_CHAT_NAMESPACE || "chat"

export const StoreInvitationNotificationPayloadSchema = z.object({
  invitationId: z.uuid(),
  storeId: z.uuid(),
  storeName: z.string(),
  storeSlug: z.string(),
  inviterName: z.string(),
  recipientName: z.string(),
  role: z.preprocess(
    (role) => (role === "EDITOR" ? "MANAGER" : role),
    z.literal("MANAGER"),
  ),
  status: z.enum(["PENDING", "ACCEPTED", "DECLINED"]),
})
