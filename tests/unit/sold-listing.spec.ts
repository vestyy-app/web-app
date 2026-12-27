import { expect, test } from "@playwright/test"
import {
  ListingSchema,
  ListingStatusSchema,
  ListingSummarySchema,
} from "../../src/lib/api/schemas"
import {
  ListingSoldNotificationPayloadSchema,
  NotificationEventSchema,
} from "../../src/lib/realtime-events"
import {
  canAddFavorite,
  canViewListing,
  isSoldListing,
} from "../../src/lib/listing-status"
import { mergeListingPages } from "../../src/lib/listing-pages"

test("listing schemas accept the SOLD status", () => {
  expect(ListingStatusSchema.parse("SOLD")).toBe("SOLD")
  expect(ListingStatusSchema.safeParse("ARCHIVED").success).toBe(false)

  const listing = ListingSchema.parse({
    id: "listing-1",
    title: "Sold jacket",
    price: 100,
    contactTypes: ["MEETUP"],
    condition: "GOOD",
    status: "SOLD",
    quantity: 1,
    cityIds: ["1"],
    categoryId: "c1",
  })
  expect(listing.status).toBe("SOLD")
  expect(listing.liked).toBe(false)

  const summary = ListingSummarySchema.parse({
    id: "listing-1",
    title: "Sold jacket",
    price: 100,
    condition: "GOOD",
    status: "SOLD",
    coverAssetKey: null,
    colors: [],
    cityNames: [],
    sizeNames: [],
  })
  expect(summary.status).toBe("SOLD")
})

test("listing-sold notifications validate the shared payload shape", () => {
  expect(
    ListingSoldNotificationPayloadSchema.parse({ listingTitle: "Sold jacket" }),
  ).toEqual({ listingTitle: "Sold jacket" })
  expect(ListingSoldNotificationPayloadSchema.safeParse({}).success).toBe(false)
  expect(
    ListingSoldNotificationPayloadSchema.safeParse({ listingTitle: 4 }).success,
  ).toBe(false)

  const event = NotificationEventSchema.parse({
    id: "1e6f2f9a-5a3b-4c7d-8e9f-0a1b2c3d4e5f",
    type: "notification",
    occurredAt: "2026-12-20T12:00:00Z",
    payload: {
      id: "1e6f2f9a-5a3b-4c7d-8e9f-0a1b2c3d4e5f",
      userId: "2f7a3b0c-6b4c-4d8e-9f0a-1b2c3d4e5f6a",
      type: "listing-sold",
      payload: { listingTitle: "Sold jacket" },
      listingId: "3a8b4c1d-7c5d-4e9f-8a1b-2c3d4e5f6a7b",
      readAt: null,
      createdAt: "2026-12-20T12:00:00Z",
    },
  })
  expect(event.payload.type).toBe("listing-sold")
})

test("sold guards keep sold details viewable while blocking favorites", () => {
  expect(isSoldListing("SOLD")).toBe(true)
  expect(isSoldListing("AVAILABLE")).toBe(false)
  expect(isSoldListing(null)).toBe(false)

  expect(canViewListing("AVAILABLE")).toBe(true)
  expect(canViewListing("SOLD")).toBe(true)
  expect(canViewListing(undefined)).toBe(true)
  expect(canViewListing("PENDING")).toBe(false)
  expect(canViewListing("REJECTED_CONTENT")).toBe(false)
  expect(canViewListing("HIDDEN")).toBe(false)

  expect(canAddFavorite("AVAILABLE")).toBe(true)
  expect(canAddFavorite(undefined)).toBe(true)
  expect(canAddFavorite("SOLD")).toBe(false)
})

test("own listings merge available and sold pages in recency order", () => {
  const item = (id: string, createdAt?: string) => ({
    id,
    title: id,
    price: 100,
    condition: "GOOD" as const,
    status: "AVAILABLE" as const,
    coverAssetKey: null,
    colors: [],
    cityNames: [],
    sizeNames: [],
    ...(createdAt ? { createdAt } : {}),
  })
  const merged = mergeListingPages(
    {
      items: [
        item("available-new", "2026-12-20T12:00:00Z"),
        item("available-old", "2026-12-18T12:00:00Z"),
      ],
      totalElements: 3,
    },
    {
      items: [item("sold-middle", "2026-12-19T12:00:00Z")],
      totalElements: 1,
    },
    0,
    2,
  )
  expect(merged.items.map(({ id }) => id)).toEqual([
    "available-new",
    "sold-middle",
  ])
  expect(merged.totalElements).toBe(4)
  expect(merged.totalPages).toBe(2)

  const untimestamped = mergeListingPages(
    { items: [item("a")], totalElements: 1 },
    { items: [item("b")], totalElements: 1 },
    0,
    20,
  )
  expect(untimestamped.items.map(({ id }) => id)).toEqual(["a", "b"])
})
