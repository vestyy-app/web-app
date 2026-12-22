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
    const keys = Array.from(
      { length: count },
      (_, index) =>
        `10000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    )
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
      const imageRequests: string[] = []
      page.on("request", (request) => {
        if (
          request.resourceType() === "image" &&
          request.url().includes(`/listings/${id}/`)
        )
          imageRequests.push(request.url())
      })
      const originals = () =>
        imageRequests.filter((url) => !url.includes("thumbnail"))
      await page.route("https://**/listings/**", (route) => {
        // The second photo only exists at the legacy URL.
        if (
          keys[1] &&
          new RegExp(`${keys[1]}(?:_thumbnail(?:_mobile)?)?[.]webp$`).test(
            route.request().url(),
          )
        ) {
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
      await expect(page.getByRole("button", { name: /View all/ })).toHaveCount(
        0,
      )
      if (count === 0) return
      for (const tile of await tiles.all()) {
        await expect(tile.locator("img")).not.toHaveJSProperty(
          "naturalWidth",
          0,
        )
        await expect(tile.locator("img")).toHaveAttribute("src", /thumbnail/)
      }
      expect(originals()).toEqual([])
      const checkHeroLayout = async () => {
        const grid = await tiles.first().locator("..").boundingBox()
        const hero = await tiles.first().boundingBox()
        expect(grid).not.toBeNull()
        expect(hero).not.toBeNull()
        expect(Math.abs(hero!.height - grid!.height)).toBeLessThanOrEqual(1)
        const expectedWidth = count === 1 ? grid!.width : (grid!.width - 4) / 2
        expect(Math.abs(hero!.width - expectedWidth)).toBeLessThanOrEqual(1)
      }
      await checkHeroLayout()
      if (count > 5) {
        await expect(
          tiles.last().getByText(`+${count - 5}`, { exact: true }),
        ).toBeVisible()
        await expect(
          tiles.last().getByText("View more photos", { exact: true }),
        ).toBeVisible()
      }
      if (count === 5 || count === 7)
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
      await expect(dialog.locator("img").first()).not.toHaveJSProperty(
        "naturalWidth",
        0,
      )
      expect(originals().length).toBeGreaterThan(0)
      expect(originals().every((url) => url.includes(keys[selected]))).toBe(
        true,
      )
      const stripImages = dialog
        .getByRole("button", { name: /^Open photo/ })
        .locator("img")
      for (const strip of await stripImages.all())
        await expect(strip).toHaveAttribute("src", /thumbnail/)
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
          new RegExp(`${keys[1]}/original[.]webp$`),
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
      await checkHeroLayout()
      await tiles.first().click()
      await expect(dialog).toHaveCSS("width", "390px")
      await expect(dialog).toHaveCSS("height", "844px")
      if (count === 5 || count === 7)
        await page.screenshot({
          path: testInfo.outputPath("viewer-mobile.png"),
        })
      if (count > 1) {
        const stage = dialog.locator("img").first().locator("..")
        await stage.dispatchEvent("touchstart", {
          touches: [{ identifier: 0, clientX: 300, clientY: 300 }],
          changedTouches: [{ identifier: 0, clientX: 300, clientY: 300 }],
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
      if (count === 5 || count === 7)
        await page.screenshot({
          path: testInfo.outputPath("gallery-mobile.png"),
        })
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    } finally {
      await page.goto("about:blank")
      await request.delete(`http://localhost:8081/api/listings/${id}`)
    }
  })
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]) {
  test(`gallery chooses a small preview at ${viewport.width}px and defers originals`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(viewport)
    const title = `Responsive gallery ${viewport.width}`
    const response = await request.post("http://localhost:8081/api/listings", {
      data: { title, price: 90, categoryId: "c1" },
    })
    const { id } = await response.json()
    const key = "20000000-0000-4000-8000-000000000001"
    const requested: string[] = []
    try {
      await request.put(`http://localhost:8081/api/listings/${id}`, {
        data: { assetKeys: [key] },
      })
      await page.context().addCookies([
        {
          name: "vestio_locale",
          value: "en",
          domain: "localhost",
          path: "/",
        },
      ])
      await page.route(`https://**/listings/${id}/**`, (route) => {
        requested.push(route.request().url())
        return route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960"/>',
        })
      })
      await page.goto(`/listings/${id}`)
      const photo = page.getByRole("button", {
        name: "Open photo 1 of 1",
        exact: true,
      })
      const image = photo.locator("img")
      await expect(image).not.toHaveJSProperty("naturalWidth", 0)
      await expect
        .poll(() =>
          image.evaluate((element: HTMLImageElement) => element.currentSrc),
        )
        .toMatch(
          viewport.width === 390
            ? /_thumbnail_mobile[.]webp$/
            : /_thumbnail[.]webp$/,
        )
      expect(requested.every((url) => url.includes("thumbnail"))).toBe(true)
      await photo.click()
      const zoom = page
        .getByRole("dialog", { name: title })
        .locator("img")
        .first()
      await expect(zoom).toHaveAttribute("src", new RegExp(`${key}[.]webp$`))
      await expect(zoom).not.toHaveJSProperty("naturalWidth", 0)
      expect(requested.some((url) => url.endsWith(`${key}.webp`))).toBe(true)
    } finally {
      await page.goto("about:blank")
      await request.delete(`http://localhost:8081/api/listings/${id}`)
    }
  })
}

test("missing gallery thumbnails never trigger an original until zoom opens", async ({
  page,
  request,
}) => {
  const title = "Missing gallery previews"
  const response = await request.post("http://localhost:8081/api/listings", {
    data: { title, price: 90, categoryId: "c1" },
  })
  const { id } = await response.json()
  const key = "30000000-0000-4000-8000-000000000001"
  const requested: string[] = []
  try {
    await request.put(`http://localhost:8081/api/listings/${id}`, {
      data: { assetKeys: [key] },
    })
    await page
      .context()
      .addCookies([
        { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
      ])
    await page.route(`https://**/listings/${id}/**`, (route) => {
      const url = route.request().url()
      requested.push(url)
      if (url.includes("thumbnail"))
        return route.fulfill({ status: 404, body: "Missing preview" })
      return route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960"/>',
      })
    })
    await page.goto(`/listings/${id}`)
    const photo = page.getByRole("button", {
      name: "Open photo 1 of 1",
      exact: true,
    })
    await expect(photo.locator("img")).toHaveAttribute(
      "src",
      "/listing-image-unavailable.webp",
    )
    expect(requested.length).toBeGreaterThan(0)
    expect(requested.every((url) => url.includes("thumbnail"))).toBe(true)
    await photo.click()
    const zoom = page
      .getByRole("dialog", { name: title })
      .locator("img")
      .first()
    await expect(zoom).toHaveAttribute("src", new RegExp(`${key}[.]webp$`))
    await expect(zoom).not.toHaveJSProperty("naturalWidth", 0)
  } finally {
    await page.goto("about:blank")
    await request.delete(`http://localhost:8081/api/listings/${id}`)
  }
})
