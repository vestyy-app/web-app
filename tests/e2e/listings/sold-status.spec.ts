import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"
import { randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"
import { setupAuthenticatedSession } from "../../helpers/api-mock"
import en from "../../../src/i18n/dictionaries/en"
import fr from "../../../src/i18n/dictionaries/fr"
import ar from "../../../src/i18n/dictionaries/ar"

const api = "http://localhost:8081"
const dictionaries = { en, fr, ar } as const
type Locale = keyof typeof dictionaries

async function createAccount(
  request: APIRequestContext,
  token: string,
  options: Record<string, unknown> = {},
) {
  const response = await request.post(`${api}/__test/store-access`, {
    data: { token, accountType: "REGULAR", stores: [], ...options },
  })
  expect(response.ok()).toBeTruthy()
  return response.json()
}

async function createListing(
  request: APIRequestContext,
  headers: Record<string, string> = {},
  data: Record<string, unknown> = {},
) {
  const response = await request.post(`${api}/api/listings`, {
    headers,
    data: {
      title: `Sold listing ${randomUUID()}`,
      description: "Listing used for sold and relist coverage.",
      price: 150,
      quantity: 1,
      contactTypes: ["MEETUP", "DELIVERY"],
      cityIds: ["1"],
      categoryId: "c1",
      ...data,
    },
  })
  expect(response.ok()).toBeTruthy()
  return response.json()
}

async function authenticate(
  page: Page,
  token: string,
  locale: Locale = "en",
  storeId?: string,
) {
  await setupAuthenticatedSession(page, token)
  await page.context().addCookies([
    { name: "vestio_locale", value: locale, domain: "localhost", path: "/" },
    ...(storeId
      ? [
          {
            name: "vestyy_store_id",
            value: storeId,
            domain: "localhost",
            path: "/",
            httpOnly: true,
          },
        ]
      : []),
  ])
}

async function blockRealtime(page: Page) {
  await page.route("**/api/auth/realtime", (route) =>
    route.fulfill({ status: 401 }),
  )
}

async function listingStatus(request: APIRequestContext, id: string) {
  const response = await request.get(`${api}/api/listings/${id}`)
  if (!response.ok()) return response.status()
  return (await response.json()).status as string
}

test("personal owners mark sold, view sold detail, and relist from profile or detail", async ({
  page,
  request,
}) => {
  const token = `sold-owner-${randomUUID()}`
  await createAccount(request, token)
  const listing = await createListing(request, {
    Authorization: `Bearer ${token}`,
  })
  try {
    await authenticate(page, token)
    await blockRealtime(page)
    await page.goto(`/listings/${listing.id}`)
    const manage = page.getByRole("button", {
      name: en.listingDetail.manage,
      exact: true,
    })
    await expect(manage).toBeVisible()
    await expect(page.getByText(en.listingDetail.sold, { exact: true }).filter({
        visible: true,
      })).toHaveCount(0)
    await expect(
      page.getByRole("heading", {
        name: en.listingDetail.suggestions,
        exact: true,
      }),
    ).toBeVisible()

    await manage.click()
    await page
      .getByRole("button", { name: en.listingDetail.markSold, exact: true })
      .click()
    const soldDialog = page.getByRole("dialog", {
      name: en.listingDetail.markSoldTitle,
      exact: true,
    })
    await expect(soldDialog).toContainText(listing.title)
    await expect(
      soldDialog.getByRole("button", { name: en.common.cancel, exact: true }),
    ).toBeFocused()
    expect(await listingStatus(request, listing.id)).toBe("AVAILABLE")
    await soldDialog
      .getByRole("button", { name: en.common.cancel, exact: true })
      .click()
    await expect(soldDialog).toHaveCount(0)
    await expect(manage).toBeFocused()

    await manage.click()
    await page
      .getByRole("button", { name: en.listingDetail.markSold, exact: true })
      .click()
    await soldDialog
      .getByRole("button", { name: en.listingDetail.markSold, exact: true })
      .click()
    await expect(soldDialog).toHaveCount(0)
    await expect(page.getByText(en.listingDetail.sold, { exact: true }).filter({
        visible: true,
      })).toBeVisible()
    await expect(
      page.locator('meta[name="robots"][content="noindex"]'),
    ).toHaveCount(1)
    await expect.poll(() => listingStatus(request, listing.id)).toBe("SOLD")
    await expect(
      page.getByRole("heading", {
        name: en.listingDetail.suggestions,
        exact: true,
      }),
    ).toHaveCount(0)
    await expect(
      page.getByRole("heading", {
        name: en.listingDetail.publisherListings,
        exact: true,
      }),
    ).toHaveCount(0)

    await page.goto(`/search?query=${encodeURIComponent(listing.title)}`)
    await expect(
      page.getByRole("heading", { name: listing.title, exact: true }),
    ).toHaveCount(0)

    await page.goto("/profile")
    const profileCard = page.getByRole("article").filter({
      has: page.getByRole("heading", { name: listing.title, exact: true }),
    })
    await expect(profileCard).toBeVisible()
    await expect(
      profileCard.getByText(en.listingDetail.sold, { exact: true }),
    ).toBeVisible()
    const cardRelist = profileCard.getByRole("button", {
      name: en.listingDetail.relist,
      exact: true,
    })
    await expect(cardRelist).toBeVisible()
    await cardRelist.click()
    const relistDialog = page.getByRole("dialog", {
      name: en.listingDetail.relistTitle,
      exact: true,
    })
    await expect(relistDialog).toContainText(listing.title)
    await relistDialog
      .getByRole("button", { name: en.common.cancel, exact: true })
      .click()
    await expect(relistDialog).toHaveCount(0)
    await cardRelist.click()
    await relistDialog
      .getByRole("button", { name: en.listingDetail.relist, exact: true })
      .click()
    await expect(relistDialog).toHaveCount(0)
    await expect
      .poll(() => listingStatus(request, listing.id))
      .toBe("AVAILABLE")
    await expect(
      profileCard.getByText(en.listingDetail.sold, { exact: true }),
    ).toHaveCount(0)
    await expect(
      profileCard.getByRole("button", {
        name: en.listingDetail.relist,
        exact: true,
      }),
    ).toHaveCount(0)

    await page.goto(`/listings/${listing.id}`)
    await page
      .getByRole("button", { name: en.listingDetail.manage, exact: true })
      .click()
    await page
      .getByRole("button", { name: en.listingDetail.markSold, exact: true })
      .click()
    await soldDialog
      .getByRole("button", { name: en.listingDetail.markSold, exact: true })
      .click()
    await expect.poll(() => listingStatus(request, listing.id)).toBe("SOLD")
    await page
      .getByRole("button", { name: en.listingDetail.manage, exact: true })
      .click()
    await expect(
      page.getByRole("button", {
        name: en.listingDetail.markSold,
        exact: true,
      }),
    ).toHaveCount(0)
    await page
      .getByRole("button", { name: en.listingDetail.relist, exact: true })
      .click()
    const detailRelist = page.getByRole("dialog", {
      name: en.listingDetail.relistTitle,
      exact: true,
    })
    await detailRelist
      .getByRole("button", { name: en.listingDetail.relist, exact: true })
      .click()
    await expect(detailRelist).toHaveCount(0)
    await expect
      .poll(() => listingStatus(request, listing.id))
      .toBe("AVAILABLE")
    await expect(page.getByText(en.listingDetail.sold, { exact: true }).filter({
        visible: true,
      })).toHaveCount(0)
  } finally {
    await request.delete(`${api}/api/listings/${listing.id}`)
  }
})

for (const role of ["OWNER", "MANAGER"] as const) {
  test(`selected-store ${role.toLowerCase()} marks sold and relists from own listings`, async ({
    page,
    request,
  }) => {
    const token = `sold-store-${role}-${randomUUID()}`
    const userId = randomUUID()
    const storeId = randomUUID()
    await createAccount(request, token, {
      userId,
      accountType: "PRO",
      firstName: role === "OWNER" ? "Store Owner" : "Store Manager",
      stores: [
        {
          id: storeId,
          ownerId: role === "OWNER" ? userId : randomUUID(),
          role,
          shopName: `Sold shop ${role}`,
          slug: `sold-shop-${randomUUID()}`,
          includeLocation: false,
        },
      ],
    })
    const listing = await createListing(request, {
      Authorization: `Bearer ${token}`,
      "X-Store-Id": storeId,
    })
    try {
      await authenticate(page, token, "en", storeId)
      await blockRealtime(page)
      await page.goto(`/listings/${listing.id}`)
      await page
        .getByRole("button", { name: en.listingDetail.manage, exact: true })
        .click()
      await page
        .getByRole("button", { name: en.listingDetail.markSold, exact: true })
        .click()
      const soldDialog = page.getByRole("dialog", {
        name: en.listingDetail.markSoldTitle,
        exact: true,
      })
      await soldDialog
        .getByRole("button", { name: en.listingDetail.markSold, exact: true })
        .click()
      await expect(soldDialog).toHaveCount(0)
      await expect.poll(() => listingStatus(request, listing.id)).toBe("SOLD")

      await page.goto("/profile")
      const card = page.getByRole("article").filter({
        has: page.getByRole("heading", { name: listing.title, exact: true }),
      })
      await expect(card).toBeVisible()
      await expect(
        card.getByText(en.listingDetail.sold, { exact: true }),
      ).toBeVisible()
      await card
        .getByRole("button", { name: en.listingDetail.relist, exact: true })
        .click()
      const relistDialog = page.getByRole("dialog", {
        name: en.listingDetail.relistTitle,
        exact: true,
      })
      await relistDialog
        .getByRole("button", { name: en.listingDetail.relist, exact: true })
        .click()
      await expect(relistDialog).toHaveCount(0)
      await expect
        .poll(() => listingStatus(request, listing.id))
        .toBe("AVAILABLE")
      await expect(
        card.getByText(en.listingDetail.sold, { exact: true }),
      ).toHaveCount(0)
    } finally {
      await request.delete(`${api}/api/listings/${listing.id}`)
    }
  })
}

test("sold details hide offers for buyers while favorites keep sold items and removal", async ({
  page,
  request,
}) => {
  const sellerToken = `sold-seller-${randomUUID()}`
  const buyerToken = `sold-buyer-${randomUUID()}`
  await createAccount(request, sellerToken)
  await createAccount(request, buyerToken)
  const listing = await createListing(request, {
    Authorization: `Bearer ${sellerToken}`,
  })
  try {
    await authenticate(page, buyerToken)
    await blockRealtime(page)
    await page.goto(`/listings/${listing.id}`)
    const save = page.getByRole("button", {
      name: en.listingDetail.save,
      exact: true,
    })
    await expect(save).toBeEnabled()
    await save.click()
    await expect(
      page.getByRole("button", { name: en.listingDetail.saved, exact: true }),
    ).toBeVisible()

    const soldResponse = await request.post(
      `${api}/api/listings/${listing.id}/sold`,
      { headers: { Authorization: `Bearer ${sellerToken}` } },
    )
    expect(soldResponse.ok()).toBeTruthy()

    const addFavorite = await request.post(
      `${api}/api/listings/${listing.id}/favorite`,
      { headers: { Authorization: `Bearer ${buyerToken}` } },
    )
    expect(addFavorite.status()).toBe(400)
    expect((await addFavorite.json()).error).toBe("ERR_LISTING_NOT_AVAILABLE")
    const offerGuard = await request.post(
      `${api}/api/listings/${listing.id}/offers`,
      {
        headers: { Authorization: `Bearer ${buyerToken}` },
        data: {
          price: 50,
          deliveryTypes: ["MEETUP"],
          message: "Still available?",
        },
      },
    )
    expect(offerGuard.status()).toBe(400)
    expect((await offerGuard.json()).error).toBe("ERR_LISTING_NOT_AVAILABLE")

    await page.reload()
    await expect(page.getByText(en.listingDetail.sold, { exact: true }).filter({
        visible: true,
      })).toBeVisible()
    await expect(
      page.locator('meta[name="robots"][content="noindex"]'),
    ).toHaveCount(1)
    await expect(
      page.getByRole("button", {
        name: en.listingDetail.sendOffer,
        exact: true,
      }),
    ).toHaveCount(0)
    await expect(
      page.getByRole("heading", {
        name: en.listingDetail.suggestions,
        exact: true,
      }),
    ).toHaveCount(0)
    await expect(
      page.getByRole("button", { name: en.listingDetail.saved, exact: true }),
    ).toBeVisible()

    await page.goto("/favorites")
    const favoriteCard = page.getByRole("article").filter({
      has: page.getByRole("heading", { name: listing.title, exact: true }),
    })
    await expect(favoriteCard).toBeVisible()
    await expect(
      favoriteCard.getByText(en.listingDetail.sold, { exact: true }),
    ).toBeVisible()
    await favoriteCard
      .getByRole("button", {
        name: en.productCard.removeFavorite.replace("{title}", listing.title),
        exact: true,
      })
      .click()
    await expect(favoriteCard).toHaveCount(0)

    await page.goto(`/listings/${listing.id}`)
    await page
      .getByRole("button", { name: en.listingDetail.save, exact: true })
      .click()
    await expect(
      page.getByRole("alert").filter({ hasText: en.favorites.soldUnavailable }),
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: en.listingDetail.save, exact: true }),
    ).toBeVisible()
    const favorites = await request.get(`${api}/api/listings/favorites`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    })
    expect((await favorites.json()).items).toHaveLength(0)
  } finally {
    await request.delete(`${api}/api/listings/${listing.id}`)
  }
})

test("offers show sold states, hide blocked actions, and recover from stale errors", async ({
  page,
  request,
}) => {
  const token = `notification-test-${randomUUID()}`
  const headers = { Authorization: `Bearer ${token}` }
  const ownerHeaders = { Authorization: "Bearer mock-access-token" }
  const listingA = await createListing(request)
  const listingB = await createListing(request)
  const listingC = await createListing(request)
  try {
    expect(
      (
        await request.post(`${api}/api/listings/${listingB.id}/sold`, {
          headers: ownerHeaders,
        })
      ).ok(),
    ).toBeTruthy()
    const offer = (listingId: string, price: number, message: string) => ({
      id: randomUUID(),
      listingId,
      price,
      deliveryTypes: ["MEETUP"],
      message,
      status: "PENDING",
      createdAt: new Date().toISOString(),
    })
    const items = [
      {
        direction: "received",
        listingTitle: listingA.title,
        listingStatus: "AVAILABLE",
        listingDeliveryTypes: ["MEETUP"],
        senderName: "Buyer A",
        offer: offer(listingA.id, 90, "For listing A"),
      },
      {
        direction: "received",
        listingTitle: listingB.title,
        listingStatus: "SOLD",
        listingDeliveryTypes: ["MEETUP"],
        senderName: "Buyer B",
        offer: offer(listingB.id, 80, "For listing B"),
      },
      {
        direction: "sent",
        listingTitle: listingB.title,
        listingStatus: "SOLD",
        listingDeliveryTypes: ["MEETUP"],
        offer: offer(listingB.id, 70, "Sent for listing B"),
      },
      {
        direction: "sent",
        listingTitle: listingC.title,
        listingStatus: "AVAILABLE",
        listingDeliveryTypes: ["MEETUP"],
        offer: offer(listingC.id, 60, "Sent for listing C"),
      },
    ]
    expect(
      (
        await request.post(`${api}/__test/offers`, {
          headers,
          data: { items },
        })
      ).ok(),
    ).toBeTruthy()

    await authenticate(page, token)
    await blockRealtime(page)
    await page.goto("/welcome")
    await page
      .locator("[data-offers-trigger]")
      .filter({ visible: true })
      .click()
    const dialog = page.getByRole("dialog", {
      name: en.offers.title,
      exact: true,
    })
    const row = (title: string) => dialog.getByRole("listitem").filter({
        has: page.getByRole("heading", { name: title, exact: true }),
      })
    const soldB = row(listingB.title)
    await expect(
      soldB.getByText(en.offers.listingSold, { exact: true }),
    ).toBeVisible()
    await expect(soldB.getByText(en.offers.soldAcceptHint)).toBeVisible()
    await expect(
      soldB.getByRole("button", { name: en.offers.accept, exact: true }),
    ).toHaveCount(0)
    await expect(
      soldB.getByRole("button", { name: en.offers.refuse, exact: true }),
    ).toBeVisible()

    expect(
      (
        await request.post(`${api}/api/listings/${listingA.id}/sold`, {
          headers: ownerHeaders,
        })
      ).ok(),
    ).toBeTruthy()
    await row(listingA.title)
      .getByRole("button", { name: en.offers.accept, exact: true })
      .click()
    const staleA = row(listingA.title)
    await expect(staleA.getByRole("alert")).toHaveText(
      en.offers.listingUnavailable,
    )
    await expect(
      staleA.getByText(en.offers.listingSold, { exact: true }),
    ).toBeVisible()
    await expect(
      staleA.getByRole("button", { name: en.offers.accept, exact: true }),
    ).toHaveCount(0)
    await expect(
      staleA.getByRole("button", { name: en.offers.refuse, exact: true }),
    ).toBeVisible()

    expect(
      (
        await request.delete(`${api}/api/listings/${listingB.id}/sold`, {
          headers: ownerHeaders,
        })
      ).ok(),
    ).toBeTruthy()
    await dialog
      .getByRole("button", { name: en.offers.close, exact: true })
      .click()
    await expect(dialog).toHaveCount(0)
    await page
      .locator("[data-offers-trigger]")
      .filter({ visible: true })
      .click()
    const relistedB = row(listingB.title)
    await expect(
      relistedB.getByText(en.offers.listingSold, { exact: true }),
    ).toHaveCount(0)
    await expect(
      relistedB.getByRole("button", { name: en.offers.accept, exact: true }),
    ).toBeVisible()

    expect(
      (
        await request.post(`${api}/api/listings/${listingB.id}/sold`, {
          headers: ownerHeaders,
        })
      ).ok(),
    ).toBeTruthy()
    await dialog
      .getByRole("button", { name: en.offers.sent, exact: true })
      .click()
    const sentB = row(listingB.title)
    await expect(
      sentB.getByText(en.offers.listingSold, { exact: true }),
    ).toBeVisible()
    await expect(sentB.getByText(en.offers.soldEditHint)).toBeVisible()
    await expect(
      sentB.getByRole("button", { name: en.offers.edit, exact: true }),
    ).toHaveCount(0)
    const cancelB = sentB.getByRole("button", {
      name: en.offers.cancel,
      exact: true,
    })
    await expect(cancelB).toBeVisible()
    await cancelB.click()
    const cancelDialog = page.getByRole("dialog", {
      name: en.offers.cancel,
      exact: true,
    })
    await cancelDialog
      .getByRole("button", { name: en.offers.cancel, exact: true })
      .click()
    await expect(cancelDialog).toHaveCount(0)
    await expect(row(listingB.title)).toHaveCount(0)

    const sentC = row(listingC.title)
    await sentC
      .getByRole("button", { name: en.offers.edit, exact: true })
      .click()
    const editDialog = page.getByRole("dialog", {
      name: en.offers.edit,
      exact: true,
    })
    await editDialog.locator('input[name="price"]').fill("75")
    expect(
      (
        await request.post(`${api}/api/listings/${listingC.id}/sold`, {
          headers: ownerHeaders,
        })
      ).ok(),
    ).toBeTruthy()
    await editDialog
      .getByRole("button", { name: en.common.save, exact: true })
      .click()
    await expect(editDialog).toHaveCount(0)
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: en.listingDetail.offerUnavailable }),
    ).toBeVisible()
    const staleC = row(listingC.title)
    await expect(
      staleC.getByText(en.offers.listingSold, { exact: true }),
    ).toBeVisible()
    await expect(
      staleC.getByRole("button", { name: en.offers.edit, exact: true }),
    ).toHaveCount(0)
    await expect(
      staleC.getByRole("button", { name: en.offers.cancel, exact: true }),
    ).toBeVisible()
  } finally {
    for (const listing of [listingA, listingB, listingC])
      await request.delete(`${api}/api/listings/${listing.id}`)
  }
})

for (const locale of ["en", "fr", "ar"] as const) {
  test(`listing-sold notifications render with a reachable sold listing link (${locale})`, async ({
    page,
    request,
  }) => {
    const messages = dictionaries[locale]
    const sellerToken = `sold-notice-seller-${randomUUID()}`
    await createAccount(request, sellerToken)
    const listing = await createListing(request, {
      Authorization: `Bearer ${sellerToken}`,
    })
    const token = `notification-test-${randomUUID()}`
    const userId = randomUUID()
    try {
      expect(
        (
          await request.post(`${api}/api/listings/${listing.id}/sold`, {
            headers: { Authorization: `Bearer ${sellerToken}` },
          })
        ).ok(),
      ).toBeTruthy()
      const fixture = JSON.parse(
        readFileSync(
          new URL("../../fixtures/listing-sold-event.json", import.meta.url),
          "utf8",
        ),
      )
      const eventId = randomUUID()
      const occurredAt = new Date().toISOString()
      fixture.id = eventId
      fixture.occurredAt = occurredAt
      fixture.payload = {
        ...fixture.payload,
        id: eventId,
        userId,
        type: "listing-sold",
        payload: { listingTitle: listing.title },
        listingId: listing.id,
        readAt: null,
        createdAt: occurredAt,
      }
      const seed = await request.post(`${api}/__test/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
        data: [fixture.payload],
      })
      expect(seed.ok()).toBeTruthy()

      await authenticate(page, token, locale)
      await blockRealtime(page)
      if (locale === "ar")
        await page.setViewportSize({ width: 390, height: 844 })
      await page.goto("/welcome")
      const drawer = page.locator("dialog[data-notifications-panel]")
      if (locale === "ar") {
        await page.locator("#header-mobile-toggle").click()
        await page
          .locator("#header-mobile-menu")
          .getByRole("button", {
            name: messages.notifications.title,
            exact: true,
          })
          .click()
      } else {
        await page
          .locator("[data-notifications-trigger]")
          .filter({ visible: true })
          .click()
        await page
          .getByRole("button", {
            name: messages.notifications.viewAll,
            exact: true,
          })
          .click()
      }
      await expect(drawer).toBeVisible()
      const text = messages.notifications.listingSold.replace(
        "{title}",
        listing.title,
      )
      const row = drawer.getByRole("listitem").filter({ hasText: text })
      await expect(row).toBeVisible()
      const link = row.getByRole("link", {
        name: messages.notifications.viewSoldListing,
        exact: true,
      })
      await expect(link).toHaveAttribute(
        "href",
        new RegExp(`/listings/.*${listing.id}$`),
      )
      await link.click()
      await expect(page).toHaveURL(new RegExp(`/listings/.*${listing.id}$`))
      await expect(
        page.getByRole("heading", { level: 1, name: listing.title }),
      ).toBeVisible()
      await expect(
        page.getByText(messages.listingDetail.sold, { exact: true }).filter({
          visible: true,
        }),
      ).toBeVisible()
      await expect(
        page.locator('meta[name="robots"][content="noindex"]'),
      ).toHaveCount(1)
      if (locale === "ar") {
        await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true)
        await page.screenshot({
          path: "/tmp/vestyy-sold-notification-ar-mobile.png",
          fullPage: true,
        })
      }
    } finally {
      await request.delete(`${api}/api/listings/${listing.id}`)
    }
  })
}
