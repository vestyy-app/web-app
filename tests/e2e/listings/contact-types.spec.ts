import { expect, test } from "@playwright/test"
import { randomUUID } from "node:crypto"
import { setupAuthenticatedSession } from "../../helpers/api-mock"

const backend = "http://localhost:8081"

for (const viewport of [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`posting and editing preserve multiple handover methods (${viewport.width}px)`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(viewport)
    await setupAuthenticatedSession(page)
    await page
      .context()
      .addCookies([
        { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
      ])
    // Image processing is separate from the listing payload tested here.
    await page.route("**/api/listings/*/assets", (route) =>
      route.fulfill({ status: 204 }),
    )
    const title = `Contact methods ${randomUUID()}`
    let id: string | undefined
    const next = page.getByRole("button", { name: "Continue", exact: true })
    try {
      await page.goto("/listings/new")
      await page.locator('input[type="file"]').setInputFiles({
        name: "item.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
          "base64",
        ),
      })
      await next.click()
      await page.getByRole("textbox", { name: "Listing title" }).fill(title)
      await next.click()
      await page
        .getByRole("button", { name: "Accessories", exact: true })
        .click()
      await page
        .getByRole("combobox", { name: "Subcategory" })
        .selectOption("a8b9fced-0ff9-4a0e-b309-e7c456754e02")
      await next.click()
      await page.getByRole("spinbutton", { name: /Price/ }).fill("90")
      await page.getByRole("button", { name: "Tangier", exact: true }).click()
      const methods = page.getByRole("group", { name: "Handover method" })
      await methods
        .getByRole("button", { name: "Meet in person", exact: true })
        .click()
      await next.click()
      await expect(page.locator("form").getByRole("alert")).toContainText(
        "Select at least one handover method.",
      )
      await methods
        .getByRole("button", { name: "Delivery", exact: true })
        .click()
      await methods
        .getByRole("button", { name: "Parcel shipping", exact: true })
        .click()
      await expect(
        methods.getByRole("button", { name: "Delivery", exact: true }),
      ).toHaveAttribute("aria-pressed", "true")
      await expect(
        methods.getByRole("button", { name: "Parcel shipping", exact: true }),
      ).toHaveAttribute("aria-pressed", "true")
      await next.click()
      await expect(
        page.locator("dd").filter({ hasText: "Delivery, Parcel shipping" }),
      ).toBeVisible()
      await page
        .getByRole("button", { name: "Publish listing", exact: true })
        .click()
      await expect(
        page.getByRole("heading", { name: "Item pending", exact: true }),
      ).toBeVisible()
      const response = await request.get(`${backend}/api/listings/search`, {
        params: { query: title },
      })
      const { items } = await response.json()
      id = items[0].id
      const saved = await (
        await request.get(`${backend}/api/listings/${id}`)
      ).json()
      expect(saved.contactTypes).toEqual(["DELIVERY", "PARCEL"])
      expect(saved.cityIds).toEqual(["a8b9fced-0ff9-4a0e-b309-e7c456754e01"])

      await page.goto(`/listings/${id}/edit`)
      await next.click()
      await next.click()
      await expect(
        methods.getByRole("button", { name: "Delivery", exact: true }),
      ).toHaveAttribute("aria-pressed", "true")
      await expect(
        methods.getByRole("button", { name: "Parcel shipping", exact: true }),
      ).toHaveAttribute("aria-pressed", "true")
      await methods
        .getByRole("button", { name: "Meet in person", exact: true })
        .click()
      await methods
        .getByRole("button", { name: "Parcel shipping", exact: true })
        .click()
      await next.click()
      await expect(
        page.locator("dd").filter({ hasText: "Delivery, Meet in person" }),
      ).toBeVisible()
      await page
        .getByRole("button", { name: "Save changes", exact: true })
        .click()
      await expect(page).not.toHaveURL(/\/edit$/)
      const updated = await (
        await request.get(`${backend}/api/listings/${id}`)
      ).json()
      expect(updated.contactTypes).toEqual(["DELIVERY", "MEETUP"])
    } finally {
      if (id) await request.delete(`${backend}/api/listings/${id}`)
    }
  })
}
