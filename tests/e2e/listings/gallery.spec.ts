import { expect, test } from "@playwright/test"

for (const count of [0, 1, 2, 3, 4, 5, 7]) {
  test(`listing gallery with ${count} photos`, async ({
    page,
    request,
  }, testInfo) => {
    const title = `Gallery ${count} photos`
    const response = await request.post("http://localhost:8081/api/listings", {
      data: { title, price: 90, categoryId: "c1" },
    })
    const { id } = await response.json()
    const keys = Array.from({ length: count }, (_, index) => `gallery-${index}`)
    try {
      await request.put(`http://localhost:8081/api/listings/${id}`, {
        data: { assetKeys: keys },
      })
      await page.context().addCookies([
        {
          name: "vestio_locale",
          value: "en",
          domain: "localhost",
          path: "/",
        },
      ])
      await page.route("https://**/listings/**", (route) => {
        // The second photo only exists at the legacy URL.
        if (route.request().url().endsWith("gallery-1.webp")) {
          return route.fulfill({ status: 404, body: "Missing flat image" })
        }
        return route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#566c80"/></svg>',
        })
      })
      await page.goto(`/listings/${id}`)
      const tiles = page.getByRole("button", { name: /^Open photo/ })
      await expect(tiles).toHaveCount(Math.min(count, 5))
      if (count === 0) {
        await expect(
          page.getByRole("button", { name: /View all/ }),
        ).toHaveCount(0)
        return
      }
      if (count === 5)
        await page.screenshot({
          path: testInfo.outputPath("gallery-desktop.png"),
        })
      const selected = Math.min(count, 5) - 1
      const trigger = tiles.nth(selected)
      await trigger.click()
      const dialog = page.getByRole("dialog", { name: title })
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveCSS("width", `${page.viewportSize()!.width}px`)
      await expect(page.locator("body")).toHaveCSS("overflow", "hidden")
      await expect(
        dialog.getByText(`${selected + 1} of ${count}`, { exact: true }),
      ).toBeVisible()
      if (count > 1) {
        // Keyboard navigation must work while the close button has focus.
        await page.keyboard.press("ArrowRight")
        const next = (selected + 1) % count
        await expect(
          dialog.getByText(`${next + 1} of ${count}`, { exact: true }),
        ).toBeVisible()
        await dialog
          .getByRole("button", {
            name: `Open photo 2 of ${count}`,
            exact: true,
          })
          .click()
        const fullImage = dialog.locator("img").first()
        await expect(fullImage).toHaveAttribute(
          "src",
          /gallery-1\/original.webp$/,
        )
        await expect(fullImage).not.toHaveJSProperty("naturalWidth", 0)
      } else {
        await expect(
          dialog.getByRole("button", { name: "Next photo" }),
        ).toHaveCount(0)
      }
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden")

      await page.setViewportSize({ width: 390, height: 844 })
      await page
        .getByRole("button", { name: `View all ${count} photos` })
        .click()
      await expect(dialog).toHaveCSS("width", "390px")
      await expect(dialog).toHaveCSS("height", "844px")
      if (count === 5)
        await page.screenshot({
          path: testInfo.outputPath("viewer-mobile.png"),
        })
      if (count > 1) {
        const stage = dialog.locator("img").first().locator("..")
        await stage.dispatchEvent("touchstart", {
          touches: [{ identifier: 0, clientX: 300, clientY: 300 }],
        })
        await stage.dispatchEvent("touchend", {
          changedTouches: [{ identifier: 0, clientX: 100, clientY: 305 }],
        })
        await expect(
          dialog.getByText(`2 of ${count}`, { exact: true }),
        ).toBeVisible()
      }
      await dialog.getByRole("button", { name: "Close", exact: true }).click()
      await expect(dialog).toHaveCount(0)
      if (count === 5)
        await page.screenshot({
          path: testInfo.outputPath("gallery-mobile.png"),
        })
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    } finally {
      await request.delete(`http://localhost:8081/api/listings/${id}`)
    }
  })
}
