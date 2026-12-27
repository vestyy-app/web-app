"use client"

/** Resolves saved and live notifications through the same presentation rules. */

import { listingHref } from "@/lib/listing-urls"
import type { ReactNode } from "react"
import type { ActionTarget } from "@/components/shared/NotificationAction"
import { z } from "zod"
import { useFormatter, useTranslations } from "next-intl"
import {
  StoreInvitationNotificationPayloadSchema,
  StoreMemberRemovedNotificationPayloadSchema,
  ListingSoldNotificationPayloadSchema,
  OfferAcceptedNotificationPayloadSchema,
  OfferRefusedNotificationPayloadSchema,
  OfferSentNotificationPayloadSchema,
  type Notification,
} from "@/lib/realtime-events"

export interface ResolvedNotification {
  content: ReactNode
  action?: ActionTarget & { label: string }
}
export function useNotificationResolver() {
  const t = useTranslations("notifications")
  const common = useTranslations("common")
  const format = useFormatter()

  return (item: Notification): ResolvedNotification => {
    if (item.type === "store-member-removed") {
      const removed = StoreMemberRemovedNotificationPayloadSchema.safeParse(
        item.payload,
      )
      if (removed.success)
        return {
          content: (
            <span>
              {t("storeMemberRemoved", { store: removed.data.storeName })}
            </span>
          ),
          action: { href: "/stores", label: t("viewStores") },
        }
    }
    if (
      item.type === "store-invitation-sent" ||
      item.type === "store-invitation-responded"
    ) {
      const invitation = StoreInvitationNotificationPayloadSchema.safeParse(
        item.payload,
      )
      if (invitation.success) {
        const value = invitation.data
        const pending = value.status === "PENDING"
        return {
          content: (
            <span>
              {t(
                pending
                  ? "storeInvitation"
                  : value.status === "ACCEPTED"
                    ? "storeInvitationAccepted"
                    : "storeInvitationDeclined",
                {
                  name: pending ? value.inviterName : value.recipientName,
                  store: value.storeName,
                },
              )}
            </span>
          ),
          action: {
            href: pending ? "/stores/invitations" : "/stores",
            label: t(pending ? "viewInvitation" : "viewStores"),
          },
        }
      }
    }
    const isPending = item.type === "listing-created"
    const isReady = item.type === "listing-published"
    const listingId = z.uuid().safeParse(item.listingId).data
    const offerResult =
      item.type === "offer-sent"
        ? OfferSentNotificationPayloadSchema.safeParse(item.payload)
        : undefined
    const offer = offerResult?.success ? offerResult.data : undefined
    const acceptedResult =
      item.type === "offer-accepted"
        ? OfferAcceptedNotificationPayloadSchema.safeParse(item.payload)
        : undefined
    const acceptedOffer = acceptedResult?.success
      ? acceptedResult.data
      : undefined
    const refusedResult =
      item.type === "offer-refused"
        ? OfferRefusedNotificationPayloadSchema.safeParse(item.payload)
        : undefined
    const refusedOffer = refusedResult?.success ? refusedResult.data : undefined
    const soldResult =
      item.type === "listing-sold"
        ? ListingSoldNotificationPayloadSchema.safeParse(item.payload)
        : undefined
    const soldListing = soldResult?.success ? soldResult.data : undefined
    let text = t("newActivity")
    let target: ActionTarget | undefined
    let linkLabel: "viewChat" | "viewOffer" | "viewReadyListing" | "viewListing" | "viewSoldListing" =
      "viewOffer"
    if (acceptedOffer) {
      text = t("offerAccepted", {
        amount: format.number(acceptedOffer.amount, {
          style: "currency",
          currency: acceptedOffer.currency,
          currencyDisplay: "code",
        }),
        owner: acceptedOffer.ownerName.trim() || t("unknownSender"),
        title: acceptedOffer.listingTitle,
      })
      target = { panel: { type: "chat", chatId: acceptedOffer.chatId } }
      linkLabel = "viewChat"
    } else if (refusedOffer) {
      text = t("offerRefused", {
        amount: format.number(refusedOffer.amount, {
          style: "currency",
          currency: refusedOffer.currency,
          currencyDisplay: "code",
        }),
        owner: refusedOffer.ownerName.trim() || t("unknownSender"),
        title: refusedOffer.listingTitle,
      })
      target = { panel: { type: "offers", direction: "sent" } }
    } else if (offer) {
      text = t("offerReceived", {
        amount: format.number(offer.amount, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        currency: common("currency"),
        sender: offer.senderName.trim() || t("unknownSender"),
        title: offer.listingTitle,
      })
      target = { panel: { type: "offers", direction: "received" } }
    } else if (soldListing) {
      text = t("listingSold", { title: soldListing.listingTitle })
      if (listingId) {
        target = {
          href: listingHref(listingId, soldListing.listingTitle),
        }
        linkLabel = "viewSoldListing"
      }
    } else if (isPending || isReady) {
      text = t(isReady ? "listingReady" : "listingPending", {
        title:
          typeof item.payload.listingTitle === "string"
            ? item.payload.listingTitle
            : "",
      })
      if (isPending || listingId) {
        target = {
          href:
            isReady && listingId
              ? listingHref(
                  listingId,
                  typeof item.payload.listingTitle === "string"
                    ? item.payload.listingTitle
                    : undefined,
                )
              : "/listings/pending",
        }
        linkLabel = isReady ? "viewReadyListing" : "viewListing"
      }
    }
    return {
      content: <span>{text}</span>,
      action: target ? { ...target, label: t(linkLabel) } : undefined,
    }
  }
}
