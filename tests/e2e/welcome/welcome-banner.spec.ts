import { test, expect } from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
const hero = en.home.hero.new

test.describe("Welcome Banner", () => {
  test.beforeEach(async ({ page, context }) => {
    // Force English locale for consistent text matching
    await context.addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
    await page.goto("/welcome")
  })

  test("should display welcome banner with correct text", async ({ page }) => {
    const banner = page.getByRole("heading", { level: 1 })
    await expect(banner).toHaveText(hero.headlineA + " " + hero.headlineB + ".")
    await expect(
      page.getByText(hero.shopSubcopy, { exact: true }),
    ).toBeVisible()
    await expect(
      page.getByText(hero.sellSubcopy, { exact: true }),
    ).toBeVisible()
  })
  test("should display action buttons", async ({ page }) => {
    const shop = page.getByRole("link", { name: hero.shopCta, exact: true })
    const sell = page.getByRole("link", { name: hero.sellCta, exact: true })
    await expect(shop).toBeVisible()
    await expect(shop).toHaveAttribute("href", "/search")
    await expect(sell).toBeVisible()
    await expect(sell).toHaveAttribute("href", "/listings/new")
  })
})
