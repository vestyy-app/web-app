import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"

test("profile city is saved, reloaded and cleared", async ({ page }) => {
  const token = `profile-city-test-${randomUUID()}`
  await page.context().addCookies([
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ...[
      ["vestio_authenticated", "1"],
      ["vestio_token", token],
      ["vestio_refresh_token", "mock-refresh-token"],
      ["vestio_id_token", "mock-id-token"],
    ].map(([name, value]) => ({ name, value, domain: "localhost", path: "/" })),
  ])
  await page.goto("/settings")
  const city = page.getByRole("combobox", { name: "City", exact: true })
  await city.fill("Tangier")
  await page.getByRole("option", { name: "Tangier", exact: true }).click()
  await page.getByRole("button", { name: "Save changes", exact: true }).click()
  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.getByText("Tangier", { exact: true })).toBeVisible()
  await page.goto("/settings")
  await expect(page.locator('input[name="cityId"]')).toHaveValue(
    "a8b9fced-0ff9-4a0e-b309-e7c456754e01",
  )
  await city.focus()
  await page.keyboard.press("Backspace")
  await expect(page.locator('input[name="cityId"]')).toHaveValue("")
  await page.getByRole("button", { name: "Save changes", exact: true }).click()
  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.getByText("Tangier", { exact: true })).toHaveCount(0)
  await page.goto("/settings")
  await expect(city).toBeVisible()
  await expect(page.locator('input[name="cityId"]')).toHaveValue("")
})
