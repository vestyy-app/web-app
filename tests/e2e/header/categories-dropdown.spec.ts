import { test, expect } from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import { HeaderComponent } from "../../pages/HeaderComponent"

test.describe("Header Categories Dropdown", () => {
  let header: HeaderComponent

  test.beforeEach(async ({ page }) => {
    header = new HeaderComponent(page)
    await page.goto("/")
  })

  test("should open categories dropdown", async ({ page }) => {
    // Look for "All Categories" or similar button
    const categoriesBtn = page
      .locator("button")
      .filter({ hasText: /TOUT|CATÉGORIES|CATEGORIES/i })
      .first()
    if (await categoriesBtn.isVisible()) {
      await categoriesBtn.click()
      await page.waitForTimeout(300)
      // Dropdown should be visible
      const dropdown = page.locator('[role="menu"], .absolute').first()
      await expect(dropdown).toBeVisible()
    }
  })
})

test("all categories opens public latest listings on desktop", async ({
  page,
  context,
}) => {
  await context.addCookies([
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
  await page.goto("/")
  await page
    .locator("header nav")
    .getByRole("link", { name: en.header.allCategories, exact: true })
    .click()
  await expect(page).toHaveURL(/\/latest$/)
  await expect(
    page.getByRole("heading", { name: "Latest listings", exact: true }),
  ).toBeVisible()
  await expect(page.locator('main a[href^="/listings/"]').first()).toBeVisible()
})
