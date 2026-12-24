import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import { setupAuthenticatedSession } from "../../helpers/api-mock"

const api = "http://localhost:8081"
const labels = {
  en: {
    all: "View notifications",
    close: "Close notifications",
    more: "Load more",
    read: "Mark as read",
    readAll: "Mark all as read",
    offers: "Offers",
    viewOffer: "View offer",
  },
  ar: {
    all: "عرض الإشعارات",
    close: "إغلاق الإشعارات",
    more: "عرض المزيد",
    read: "تحديد كمقروء",
    readAll: "تحديد الكل كمقروء",
    offers: "العروض",
    viewOffer: "عرض العرض",
  },
}

for (const locale of ["en", "ar"] as const) {
  test(`view all notifications opens a panel with history, automatic reading and mobile support (${locale})`, async ({
    page,
    request,
  }) => {
    const text = labels[locale]
    const token = `notification-test-${randomUUID()}`
    const headers = { Authorization: `Bearer ${token}` }
    const userId = randomUUID()
    const items = Array.from({ length: 25 }, (_, index) => ({
      id: randomUUID(),
      userId,
      type: index === 0 ? "offer-sent" : "listing-created",
      payload:
        index === 0
          ? {
              offerId: randomUUID(),
              senderId: randomUUID(),
              senderName: "Buyer",
              amount: 50,
              listingTitle: "Old offer jacket",
            }
          : { listingTitle: `Saved item ${index}` },
      listingId: randomUUID(),
      readAt: null,
      createdAt: new Date(Date.now() - index * 60000).toISOString(),
    }))
    expect(
      (
        await request.post(`${api}/__test/notifications`, {
          headers,
          data: items,
        })
      ).ok(),
    ).toBeTruthy()
    await setupAuthenticatedSession(page)
    await page.context().addCookies([
      { name: "vestio_token", value: token, domain: "localhost", path: "/" },
      { name: "vestio_locale", value: locale, domain: "localhost", path: "/" },
    ])
    await page.route("**/api/auth/realtime", (route) =>
      route.fulfill({ status: 401 }),
    )
    await page.goto("/search?query=jacket")
    const backgroundUrl = page.url()
    const bell = page.locator("[data-notifications-trigger]")
    await bell.click()
    const preview = page.getByRole("region", {
      name: locale === "en" ? "Notifications" : "الإشعارات",
      exact: true,
    })
    await expect(preview.getByRole("listitem")).toHaveCount(5)
    await preview.getByRole("button", { name: text.all, exact: true }).click()
    const dialog = page.locator("dialog[data-notifications-panel]")
    await expect(dialog).toBeVisible()
    await expect(preview).toHaveCount(0)
    await expect(page).toHaveURL(backgroundUrl)
    await expect(dialog).toHaveCSS("transform", "none")
    await expect(
      dialog.getByRole("button", { name: text.close, exact: true }),
    ).toBeFocused()
    await expect(dialog.getByRole("listitem")).toHaveCount(5)
    await expect(
      dialog.getByRole("button", { name: text.more, exact: true }),
    ).toHaveCount(0)
    await expect
      .poll(async () => {
        const response = await request.get(
          `${api}/api/notifications/unread-count`,
          { headers },
        )
        return (await response.json()).unreadCount
      })
      .toBe(0)
    await expect(
      dialog.getByRole("button", { name: text.readAll, exact: true }),
    ).toHaveCount(0)
    await expect(
      dialog.getByRole("button", { name: text.read, exact: true }),
    ).toHaveCount(0)
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(bell).toBeFocused()
    await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden")
    await page.goForward()
    await expect(dialog).toBeVisible()
    await page.goBack()
    await expect(dialog).toHaveCount(0)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.locator("#header-mobile-toggle").click()
    await page
      .locator("#header-mobile-menu")
      .getByRole("button", {
        name: locale === "en" ? "Notifications" : "الإشعارات",
        exact: true,
      })
      .click()
    await expect(dialog).toHaveCSS("width", "390px")
    await expect(dialog.getByRole("listitem")).toHaveCount(5)
    await dialog
      .getByRole("button", { name: text.viewOffer, exact: true })
      .click()
    await expect(dialog).toHaveCount(0)
    const offers = page.getByRole("dialog", { name: text.offers, exact: true })
    await expect(offers).toBeVisible()
    await expect(page.locator("dialog[open]")).toHaveCount(1)
    await expect(page.locator("html")).toHaveCSS("overflow", "hidden")
    await expect(page).toHaveURL(backgroundUrl)
    await page.keyboard.press("Escape")
    await expect(offers).toHaveCount(0)
    await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden")
  })
}
