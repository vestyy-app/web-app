import { expect, test } from "@playwright/test"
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
  await page.goto("/")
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
  await expect(menu.locator('input[type="search"]')).toBeVisible()
  const category = menu.locator("details").first()
  await category.locator("summary").click()
  await expect(category.locator("a").first()).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(menu).toHaveCount(0)
  await expect(toggle).toBeFocused()
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .not.toBe("hidden")
  await toggle.click()
  await menu.getByRole("link", { name: "All categories", exact: true }).click()
  await expect(page).toHaveURL(/\/search/)
  await expect(menu).toHaveCount(0)
  await toggle.click()
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(menu).toHaveCount(0)
})

test("authenticated mobile navigation includes account actions and opens the offers panel", async ({
  page,
}) => {
  await setupAuthenticatedSession(page)
  await page.goto("/")
  await page.locator("#header-mobile-toggle").filter({ visible: true }).click()
  const menu = page.locator("#header-mobile-menu")
  await expect(menu.locator('a[href="/listings/new"]')).toBeVisible()
  await menu.getByRole("button", { name: "My account", exact: true }).click()
  await expect(menu.locator('a[href="/profile"]')).toBeVisible()
  await expect(menu.locator('a[href="/favorites"]')).toBeVisible()
  await menu.locator("[data-offers-trigger]").click()
  await expect(menu).toHaveCount(0)
  await expect(page.locator("dialog.offers-panel")).toBeVisible()
})

for (const submit of ["button", "Enter"] as const) {
  test(`mobile search submits before closing the menu (${submit})`, async ({
    page,
  }) => {
    await page.goto("/search?cityIds=1&conditions=GOOD,VERY_GOOD")
    await page
      .locator("#header-mobile-toggle")
      .filter({ visible: true })
      .click()
    const menu = page.locator("#header-mobile-menu")
    await menu.getByRole("button", { name: "Casablanca", exact: true }).click()
    await menu.getByRole("button", { name: "Rabat", exact: true }).click()
    const search = menu.getByRole("searchbox")
    await search.fill("hoodie")
    await expect(
      menu.getByText("Hoodie gris essentiel", { exact: true }),
    ).toBeVisible()
    if (submit === "Enter") await search.press("Enter")
    else
      await menu
        .getByRole("button", { name: "View all results", exact: true })
        .click()
    await expect
      .poll(() => new URL(page.url()).searchParams.get("query"))
      .toBe("hoodie")
    const params = new URL(page.url()).searchParams
    expect(params.get("cityIds")).toBe("2")
    expect(params.get("conditions")).toBe("GOOD,VERY_GOOD")
    await expect(menu).toHaveCount(0)
    await expect(
      page.getByRole("heading", { name: "Hoodie gris essentiel" }),
    ).toBeVisible()
    await expect
      .poll(() => page.evaluate(() => document.body.style.overflow))
      .not.toBe("hidden")
  })
}
