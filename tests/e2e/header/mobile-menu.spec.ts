import { expect, test } from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import { setupAuthenticatedSession } from "../../helpers/api-mock"

test.use({ viewport: { width: 390, height: 844 } })

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
})

test("mobile navigation fills the viewport and restores the page when dismissed", async ({
  page,
}) => {
  await page.goto("/welcome")
  const toggle = page.locator("#header-mobile-toggle").filter({ visible: true })
  await toggle.click()
  const menu = page.locator("#header-mobile-menu")
  await expect(menu).toBeVisible()
  await expect
    .poll(async () => {
      const box = await menu.boundingBox()
      return (
        box && {
          x: Math.round(box.x),
          y: Math.round(box.y),
          width: box.width,
          height: box.height,
        }
      )
    })
    .toEqual({ x: 0, y: 0, width: 390, height: 844 })
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .toBe("hidden")
  // Search is now a separate overlay opened via the button in the nav bar.
  await expect(
    page
      .locator("header nav")
      .getByRole("button", { name: en.header.searchAria, exact: true }),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(menu).toHaveCount(0)
  await expect(toggle).toBeFocused()
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .not.toBe("hidden")
  await toggle.click()
  await menu.getByRole("link", { name: en.header.buy, exact: true }).click()
  await expect(page).toHaveURL(/\/search$/)
  await expect(
    page.getByRole("heading", { name: "Search results", exact: true }),
  ).toBeVisible()
  await expect(menu).toHaveCount(0)
  await toggle.click()
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(menu).toHaveCount(0)
})

for (const { action, trigger, panel } of [
  { action: "Offers", trigger: "[data-offers-trigger]", panel: "offers-panel" },
  { action: "Messages", trigger: "[data-chat-trigger]", panel: "chat-panel" },
  {
    action: "Notifications",
    trigger: 'button:has-text("Notifications")',
    panel: "notifications-panel",
  },
]) {
  test(`authenticated mobile navigation opens ${action} from the account menu`, async ({
    page,
  }) => {
    await setupAuthenticatedSession(page)
    await page.goto("/welcome")
    await page
      .locator("#header-mobile-toggle")
      .filter({ visible: true })
      .click()
    const menu = page.locator("#header-mobile-menu")
    await expect(menu.locator('a[href="/listings/new"]')).toBeVisible()
    await menu.locator(trigger).click()
    await expect(menu).toHaveCount(0)
    await expect(page.locator(`dialog.${panel}`)).toBeVisible()
  })
}

test("mobile search opens an overlay and submits the query", async ({
  page,
}) => {
  await page.goto("/search?conditions=GOOD,VERY_GOOD")
  const searchButton = page
    .locator("header nav")
    .getByRole("button", { name: en.header.searchAria, exact: true })
  await searchButton.click()
  const search = page.getByRole("searchbox", { name: en.header.searchAria })
  await expect(search).toBeVisible()
  await search.fill("hoodie")
  await expect(
    page.getByText("Hoodie gris essentiel", { exact: true }),
  ).toBeVisible()
  await search.press("Enter")
  await expect
    .poll(() => new URL(page.url()).searchParams.get("query"))
    .toBe("hoodie")
  await expect(
    page.getByRole("heading", { name: "Hoodie gris essentiel" }),
  ).toBeVisible()
})

test("guests can start selling from the header without opening the menu", async ({
  page,
}) => {
  await page.goto("/welcome")
  const sell = page
    .locator("header")
    .getByRole("link", { name: en.header.sell, exact: true })
  await expect(sell).toBeInViewport()
  await sell.click()
  await expect(page).toHaveURL(/\/auth$/)
})

test("guest login stays beside Sell on mobile", async ({ page }) => {
  await page.goto("/welcome")
  const header = page.locator("header")
  const login = header.getByRole("link", { name: en.header.login, exact: true })
  await expect(login.locator("span")).toBeInViewport()
  await page.setViewportSize({ width: 320, height: 700 })
  await expect(login).toBeInViewport({ ratio: 1 })
  await expect(header.locator("#header-mobile-toggle:visible")).toBeInViewport({
    ratio: 1,
  })
  await login.click()
  await expect(page).toHaveURL(/\/auth$/)
})
