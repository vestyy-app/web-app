import { expect, test } from "@playwright/test"
import { listingHref } from "../../../src/lib/listing-urls"

for (const legacyThumbnail of [false, true]) {
  test(`card images open the listing page with ${
    legacyThumbnail ? "legacy" : "current"
  } thumbnails`, async ({ page, request }) => {
    const title = `Summary cover ${
      legacyThumbnail ? "legacy" : "current"
    } assets`
    const description = "A full description available on the detail page."
    const first = "10000000-0000-4000-8000-000000000001"
    const second = "10000000-0000-4000-8000-000000000002"
    const created = await request.post("http://localhost:8081/api/listings", {
      data: { title, description, price: 90, cityIds: ["1"], categoryId: "c1" },
    })
    const { id } = await created.json()
    try {
      await request.put(`http://localhost:8081/api/listings/${id}`, {
        data: { assetKeys: [first, second] },
      })
      const response = await request.get(
        "http://localhost:8081/api/listings/search",
        {
          params: { query: title },
        },
      )
      const {
        items: [summary],
      } = await response.json()
      expect(summary.coverAssetKey).toBe(first)
      expect(summary).not.toHaveProperty("assetKeys")
      expect(summary).not.toHaveProperty("description")
      expect(summary).not.toHaveProperty("descriptionPreview")
      expect(summary).not.toHaveProperty("contactTypes")

      await page.route("https://**/listings/**", (route) => {
        if (
          legacyThumbnail &&
          /_thumbnail(?:_mobile)?[.]webp$/.test(route.request().url())
        ) {
          return route.fulfill({ status: 404, body: "Missing flat thumbnail" })
        }
        return route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="blue"/></svg>',
        })
      })
      await page.context().addCookies([
        {
          name: "vestio_locale",
          value: "en",
          domain: "localhost",
          path: "/",
        },
      ])
      await page.goto(`/search?query=${encodeURIComponent(title)}`)
      const cover = page.getByRole("img", { name: title, exact: true })
      const waitForCover = async () => {
        await expect(cover).toHaveAttribute(
          "src",
          new RegExp(
            `${first}${
              legacyThumbnail ? "/original-thumbnail" : "_thumbnail"
            }[.]webp$`,
          ),
        )
        await expect(cover).toHaveAttribute(
          "srcset",
          new RegExp(
            `${first}${
              legacyThumbnail
                ? "/original-thumbnail-mobile"
                : "_thumbnail_mobile"
            }[.]webp`,
          ),
        )
        await expect(cover).toHaveJSProperty("complete", true)
        await expect(cover).not.toHaveJSProperty("naturalWidth", 0)
      }
      await waitForCover()
      await cover.scrollIntoViewIfNeeded()
      const desktopImage = (await cover.boundingBox())!
      await page.mouse.move(
        desktopImage.x + desktopImage.width / 2,
        desktopImage.y + desktopImage.height / 2,
      )
      await expect(cover).toHaveCSS("scale", "none")
      await page.mouse.click(
        desktopImage.x + desktopImage.width / 2,
        desktopImage.y + desktopImage.height / 2,
      )
      await expect(page).toHaveURL(
        `/listings/summary-cover-${
          legacyThumbnail ? "legacy" : "current"
        }-assets-${id}`,
      )
      await expect(page.getByRole("dialog")).toHaveCount(0)
      await expect(page.getByText(description, { exact: true })).toBeVisible()
      {
        const photo = page.getByRole("button", {
          name: "Open photo 1 of 2",
          exact: true,
        })
        await photo.click()
        const viewer = page.getByRole("dialog", { name: title, exact: true })
        await expect(viewer).toBeVisible()
        await expect
          .poll(() => viewer.boundingBox())
          .toEqual({
            x: 0,
            y: 0,
            width: await page.evaluate(() => window.innerWidth),
            height: await page.evaluate(() => window.innerHeight),
          })
        await expect
          .poll(() =>
            viewer.evaluate((el) =>
              el.contains(document.elementFromPoint(window.innerWidth / 2, 40)),
            ),
          )
          .toBe(true)
        await viewer
          .getByRole("button", { name: "Next photo", exact: true })
          .click()
        await expect(viewer.getByText("2 of 2", { exact: true })).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(viewer).toHaveCount(0)
        await expect(photo).toBeFocused()
      }

      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(`/search?query=${encodeURIComponent(title)}`)
      await waitForCover()
      await cover.scrollIntoViewIfNeeded()
      const mobileImage = (await cover.boundingBox())!
      await page.mouse.click(
        mobileImage.x + mobileImage.width / 2,
        mobileImage.y + mobileImage.height / 2,
      )
      await expect(page).toHaveURL(
        `/listings/summary-cover-${
          legacyThumbnail ? "legacy" : "current"
        }-assets-${id}`,
      )
      await expect(page.getByRole("dialog")).toHaveCount(0)
      await expect(page.getByText(description, { exact: true })).toBeVisible()
      {
        const photo = page.getByRole("button", {
          name: "Open photo 1 of 2",
          exact: true,
        })
        await photo.click()
        const viewer = page.getByRole("dialog", { name: title, exact: true })
        await expect(viewer).toBeVisible()
        await expect
          .poll(() => viewer.boundingBox())
          .toEqual({
            x: 0,
            y: 0,
            width: await page.evaluate(() => window.innerWidth),
            height: await page.evaluate(() => window.innerHeight),
          })
        await expect
          .poll(() =>
            viewer.evaluate((el) =>
              el.contains(document.elementFromPoint(window.innerWidth / 2, 40)),
            ),
          )
          .toBe(true)
        await viewer
          .getByRole("button", { name: "Next photo", exact: true })
          .click()
        await expect(viewer.getByText("2 of 2", { exact: true })).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(viewer).toHaveCount(0)
        await expect(photo).toBeFocused()
      }
      const detail = await (
        await request.get(`http://localhost:8081/api/listings/${id}`)
      ).json()
      expect(detail.assetKeys).toEqual([first, second])
      expect(detail.description).toBe(description)
    } finally {
      await request.delete(`http://localhost:8081/api/listings/${id}`)
    }
  })
}

test("listing cards and details display a plain seller address", async ({
  page,
  request,
}) => {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  const title = "Store address contract regression"
  const address = "12 Rue du Parc, Casablanca"
  const created = await request.post("http://localhost:8081/api/listings", {
    data: {
      title,
      description: "Details only",
      price: 90,
      cityIds: ["1"],
      categoryId: "c1",
    },
  })
  const { id } = await created.json()
  try {
    await request.put(`http://localhost:8081/api/listings/${id}`, {
      data: {
        sellerLocation: address,
        sellerName: "Atelier Nora",
        sellerJoinedDate: "2024-03-15T12:00:00Z",
      },
    })
    await page.goto(`/search?query=${encodeURIComponent(title)}`)
    const card = page
      .locator("article")
      .filter({ has: page.getByRole("heading", { name: title, exact: true }) })
    await card.locator('[data-slot="hover-card-trigger"]').hover()
    await expect(
      page
        .locator('[data-slot="hover-card-content"]')
        .getByText(address, { exact: true }),
    ).toBeVisible()
    await page.mouse.move(0, 0)
    await page.goto(listingHref(id, title))
    await page
      .getByRole("heading", { level: 1 })
      .locator("..")
      .locator('[data-slot="hover-card-trigger"]')
      .hover()
    await expect(
      page
        .locator('[data-slot="hover-card-content"]')
        .getByText(address, { exact: true }),
    ).toBeVisible()
    await expect(page.getByText("Details only", { exact: true })).toBeVisible()
  } finally {
    await request.delete(`http://localhost:8081/api/listings/${id}`)
  }
})
