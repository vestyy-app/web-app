import { expect, test } from "@playwright/test"

test("listing cards keep equal heights across rows with different content", async ({
  page,
  request,
}) => {
  const prefix = "Equal height card"
  const ids: string[] = []
  try {
    for (let index = 0; index < 6; index++) {
      const response = await request.post(
        "http://localhost:8081/api/listings",
        {
          data: {
            title: `${prefix} ${index}${
              index % 2
                ? " with a very long title that wraps over more than three lines on narrow cards"
                : ""
            }`,
            price: 90,
            cityIds: index % 2 ? ["1", "2", "3"] : [],
            sizeIds: index % 2 ? ["s1", "s2", "s3"] : [],
            colors: index % 2 ? ["#FFFFFF", "#173fdb", "#151515"] : [],
          },
        },
      )
      const { id } = await response.json()
      ids.push(id)
      if (index % 2) {
        await request.put(`http://localhost:8081/api/listings/${id}`, {
          data: {
            sizeNames: ["Small", "Medium", "Large", "Extra large"],
            sellerFirstName: "A seller with a very long name",
          },
        })
      }
    }
    await page
      .context()
      .addCookies([
        { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
      ])
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`/search?query=${encodeURIComponent(prefix)}`)
      const cards = page.locator("article").filter({ hasText: prefix })
      await expect(cards).toHaveCount(6)
      await page.evaluate(() => document.fonts.ready)
      const measurements = await cards.evaluateAll((elements) =>
        elements.map((element) => {
          const heading = element.querySelector("h3")!
          const footer = element.lastElementChild!.lastElementChild!
          return {
            height: element.getBoundingClientRect().height,
            titleHeight: heading.getBoundingClientRect().height,
            titleBottomOffset:
              heading.getBoundingClientRect().bottom -
              element.getBoundingClientRect().top,
            lineHeight: parseFloat(getComputedStyle(heading).lineHeight),
            clamp: getComputedStyle(heading).webkitLineClamp,
            footerOffset:
              footer.getBoundingClientRect().top -
              element.getBoundingClientRect().top,
          }
        }),
      )
      for (const card of measurements) {
        expect(Math.abs(card.height - measurements[0].height)).toBeLessThan(1)
        expect(
          Math.abs(card.footerOffset - measurements[0].footerOffset),
        ).toBeLessThan(1)
        expect(card.titleHeight).toBeLessThanOrEqual(card.lineHeight * 3)
        expect(
          Math.abs(card.titleBottomOffset - measurements[0].titleBottomOffset),
        ).toBeLessThan(1)
        expect(card.clamp).toBe("3")
      }
    }
  } finally {
    for (const id of ids) {
      await request.delete(`http://localhost:8081/api/listings/${id}`)
    }
  }
})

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
