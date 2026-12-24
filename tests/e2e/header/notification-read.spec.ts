import { expect, test } from "@playwright/test"
import { randomUUID } from "node:crypto"

for (const width of [1280, 390]) {
  test(`opening the bell and full inbox marks notifications read (${width}px)`, async ({
    page,
    request,
  }) => {
    const token = `notification-test-${randomUUID()}`
    const headers = { Authorization: `Bearer ${token}` }
    const items = Array.from({ length: 25 }, (_, index) => ({
      id: randomUUID(),
      userId: randomUUID(),
      type: "listing-published",
      payload: { listingTitle: `Ready item ${index}` },
      listingId: randomUUID(),
      readAt: null,
      createdAt: new Date(Date.now() - index * 1000).toISOString(),
    }))
    const seed = async (notifications: typeof items) => {
      const response = await request.post(
        "http://localhost:8081/__test/notifications",
        { headers, data: notifications },
      )
      expect(response.ok()).toBeTruthy()
    }
    const unread = async () => {
      const response = await request.get(
        "http://localhost:8081/api/notifications/unread-count",
        { headers },
      )
      return (await response.json()).unreadCount
    }
    await seed(items)
    await page.setViewportSize({ width, height: 900 })
    await page.context().addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
      {
        name: "vestio_authenticated",
        value: "1",
        domain: "localhost",
        path: "/",
      },
      { name: "vestio_token", value: token, domain: "localhost", path: "/" },
    ])
    await page.goto("/welcome")
    const bell = page
      .locator("[data-notifications-trigger]")
      .filter({ visible: true })
      .first()
    const drawer = page.getByRole("dialog", {
      name: "Notifications",
      exact: true,
    })
    const openMobile = async () => {
      await page.locator("#header-mobile-toggle").click()
      await page
        .locator("#header-mobile-menu")
        .getByRole("button", { name: "Notifications", exact: true })
        .click()
      await expect(drawer).toBeVisible()
    }
    expect(await unread()).toBe(25)
    if (width < 1024) await openMobile()
    else {
      await expect(bell).toHaveAttribute(
        "aria-label",
        "Notifications, 25 unread",
      )
      await bell.click()
      await expect(bell).toHaveAttribute(
        "aria-label",
        "Notifications, 0 unread",
      )
    }
    await expect.poll(unread).toBe(0)
    const preview = page.getByRole("region", {
      name: "Notifications",
      exact: true,
    })
    await expect(
      preview.getByRole("button", { name: "Mark as read", exact: true }),
    ).toHaveCount(0)
    await expect(
      preview.getByRole("button", { name: "Mark all as read", exact: true }),
    ).toHaveCount(0)

    // A notification arriving after the bell was opened is read when the bell and full inbox reopen.
    await seed([
      {
        ...items[0],
        id: randomUUID(),
        payload: { listingTitle: "New arrival" },
        createdAt: new Date().toISOString(),
      },
    ])
    await page.reload()
    if (width < 1024) {
      // The panel is restored after reload; reopening it reads the new arrival.
      await expect(drawer).toBeVisible()
    } else {
      await expect(bell).toHaveAttribute(
        "aria-label",
        "Notifications, 1 unread",
      )
      await bell.click()
      await expect(bell).toHaveAttribute(
        "aria-label",
        "Notifications, 0 unread",
      )
      await page
        .getByRole("button", { name: "View notifications", exact: true })
        .click()
    }
    await expect(drawer).toBeVisible()
    await expect.poll(unread).toBe(0)
    await expect(
      drawer.getByText("Your item “New arrival” is ready and live.", {
        exact: true,
      }),
    ).toBeVisible()
    await expect(
      drawer.getByRole("button", { name: "Mark as read", exact: true }),
    ).toHaveCount(0)
    await page
      .getByRole("button", { name: "Close notifications", exact: true })
      .click()
    await expect(drawer).toBeHidden()
    await page.reload()
    if (width >= 1024)
      await expect(bell).toHaveAttribute(
        "aria-label",
        "Notifications, 0 unread",
      )
    expect(await unread()).toBe(0)
  })
}
