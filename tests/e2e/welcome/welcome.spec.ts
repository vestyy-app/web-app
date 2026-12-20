import { test, expect } from "@playwright/test"

test.describe("Welcome Page", () => {
  test("should load welcome page for unauthenticated users", async ({
    page,
  }) => {
    await page.goto("/welcome")
    await expect(page).toHaveURL(/\/welcome/)
    await expect(page.locator("body")).toBeVisible()
  })

  test("should be publicly accessible", async ({ page }) => {
    const response = await page.goto("/welcome")
    expect(response?.status()).toBeLessThan(400)
  })

  test("shows the latest listings in one gallery without category sections", async ({
    page,
    request,
  }) => {
    const response = await request.get(
      "http://localhost:8081/api/listings/latest?page=0&size=20",
    )
    expect(response.ok()).toBeTruthy()
    const latest = await response.json()
    await page.goto("/welcome")
    const shop = page.locator("main #shop")
    await expect(shop.getByRole("heading", { level: 2 })).toHaveText(
      "Dernières annonces",
    )
    await expect(shop.locator("article h3")).toHaveText(
      latest.items.map((item: { title: string }) => item.title),
    )
    await expect(shop.locator('a[href^="/categories/"]')).toHaveCount(0)
    await expect(shop.locator(":scope > section")).toHaveCount(0)
    await expect(shop.getByRole("link", { name: "Voir plus" })).toHaveAttribute(
      "href",
      "/latest",
    )
  })
})
