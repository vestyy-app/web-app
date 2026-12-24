import { randomUUID } from "node:crypto"
import { expect, test, type APIRequestContext } from "@playwright/test"

const backend = "http://localhost:8081"

async function fixture(request: APIRequestContext, publisherCount: number) {
  const ids: string[] = []
  const owner = randomUUID()
  const category = randomUUID()
  const city = randomUUID()
  async function create(title: string, data: Record<string, unknown>) {
    const response = await request.post(`${backend}/api/listings`, {
      data: { title, price: 90, categoryId: category, cityIds: [city] },
    })
    const { id } = await response.json()
    ids.push(id)
    await request.put(`${backend}/api/listings/${id}`, {
      data: { assetKeys: [randomUUID()], ...data },
    })
    return id as string
  }
  const source = await create("Blue linen shirt source", {
    userId: owner,
    assetKeys: [randomUUID()],
    description: "A blue linen shirt in good condition.",
  })
  for (let index = 0; index < 9; index++) {
    await create(`Suggested shirt ${index}`, { userId: randomUUID() })
  }
  for (let index = 0; index < publisherCount; index++) {
    await create(`Publisher item ${index}`, {
      userId: owner,
      categoryId: randomUUID(),
      cityIds: [randomUUID()],
    })
  }
  await create("Hidden publisher item", { userId: owner, status: "PENDING" })
  return {
    source,
    cleanup: () =>
      Promise.all(
        ids.map((id) => request.delete(`${backend}/api/listings/${id}`)),
      ),
  }
}

for (const width of [1280, 390]) {
  test(`real suggestion blocks and publisher pagination at ${width}px`, async ({
    page,
    request,
  }, testInfo) => {
    const data = await fixture(request, 5)
    try {
      await page.setViewportSize({ width, height: 844 })
      await page.context().addCookies([
        {
          name: "vestio_locale",
          value: "en",
          domain: "localhost",
          path: "/",
        },
      ])
      await page.route("https://**/listings/**", (route) =>
        route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#566c80"/></svg>',
        }),
      )
      await request.post(`${backend}/__test/listing-related/${data.source}`, {
        data: {
          suggestions: { delayMs: 800, failuresRemaining: 1, failPage: 1 },
          "publisher-listings": { delayMs: 800 },
        },
      })
      await page.goto(`/listings/${data.source}`)
      const suggestions = page.getByRole("region", {
        name: "You might also like",
      })
      const publisher = page.getByRole("region", {
        name: "More from this publisher",
      })
      await expect(suggestions.getByRole("status")).toBeVisible()
      await expect(suggestions.getByRole("heading", { level: 3 })).toHaveCount(
        6,
      )
      await expect(suggestions.locator(".skeleton-block")).toHaveCount(0)
      await expect(publisher.getByRole("heading", { level: 3 })).toHaveCount(4)
      await expect(publisher.locator(".skeleton-block")).toHaveCount(0)
      await expect(
        suggestions.getByText("Blue linen shirt source", { exact: true }),
      ).toHaveCount(0)
      await expect(
        publisher.getByText("Hidden publisher item", { exact: true }),
      ).toHaveCount(0)
      const suggestionImages = suggestions
        .locator("article img")
        .filter({ visible: true })
      const firstThree = await Promise.all(
        [0, 1, 2].map((index) => suggestionImages.nth(index).boundingBox()),
      )
      expect(Math.abs(firstThree[0]!.y - firstThree[2]!.y)).toBeLessThan(1)
      expect(firstThree[0]!.x).toBeLessThan(firstThree[1]!.x)
      expect(firstThree[1]!.x).toBeLessThan(firstThree[2]!.x)
      const fourth = (await suggestionImages.nth(3).boundingBox())!
      expect(fourth.y).toBeGreaterThan(firstThree[0]!.y + firstThree[0]!.height)
      const publisherRows = publisher.locator("article")
      const rowImage = (await publisherRows
        .first()
        .locator("img")
        .first()
        .boundingBox())!
      const rowTitle = (await publisherRows
        .first()
        .getByRole("heading", { level: 3 })
        .boundingBox())!
      expect(rowTitle.x).toBeGreaterThan(rowImage.x + rowImage.width)
      const secondRow = (await publisherRows.nth(1).boundingBox())!
      expect(secondRow.y).toBeGreaterThan(rowImage.y + rowImage.height)
      const gallery = page.getByRole("button", {
        name: "Open photo 1 of 1",
        exact: true,
      })
      const galleryBox = (await gallery.boundingBox())!
      const suggestionsBox = (await suggestions.boundingBox())!
      expect(suggestionsBox.x).toBeGreaterThanOrEqual(galleryBox.x - 1)
      expect(suggestionsBox.x + suggestionsBox.width).toBeLessThanOrEqual(
        galleryBox.x + galleryBox.width + 1,
      )
      expect(suggestionsBox.y).toBeGreaterThan(galleryBox.y + galleryBox.height)
      if (width === 1280) {
        const publisherBox = (await publisher.boundingBox())!
        const titleBox = (await page
          .getByRole("heading", { level: 1 })
          .boundingBox())!
        expect(publisherBox.x).toBeGreaterThan(
          suggestionsBox.x + suggestionsBox.width,
        )
        expect(publisherBox.y).toBeGreaterThan(titleBox.y)
      }
      await page.screenshot({
        path: testInfo.outputPath("listing-related.png"),
        fullPage: true,
      })
      // Retrying a failed second page must keep existing cards and request the same page.
      await suggestions
        .getByRole("button", { name: "View more", exact: true })
        .click()
      await expect(suggestions.getByRole("alert")).toBeVisible()
      await expect(suggestions.getByRole("heading", { level: 3 })).toHaveCount(
        6,
      )
      await suggestions
        .getByRole("button", { name: "Try again", exact: true })
        .click()
      await expect(suggestions.getByRole("heading", { level: 3 })).toHaveCount(
        9,
      )
      await expect(
        suggestions.getByRole("button", { name: "View more", exact: true }),
      ).toHaveCount(0)
      await publisher
        .getByRole("button", { name: "View more", exact: true })
        .click()
      await expect(publisher.getByRole("heading", { level: 3 })).toHaveCount(5)
      await expect(
        publisher.getByRole("button", { name: "View more", exact: true }),
      ).toHaveCount(0)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    } finally {
      await page.goto("about:blank")
      await data.cleanup()
    }
  })
}

test("publisher block is hidden when there are no other available listings", async ({
  page,
  request,
}) => {
  const data = await fixture(request, 0)
  try {
    await page
      .context()
      .addCookies([
        { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
      ])
    await page.goto(`/listings/${data.source}`)
    await expect(
      page
        .getByRole("region", { name: "You might also like" })
        .getByRole("heading", { level: 3 }),
    ).toHaveCount(6)
    await expect(
      page.getByRole("region", { name: "More from this publisher" }),
    ).toHaveCount(0)
  } finally {
    await page.goto("about:blank")
    await data.cleanup()
  }
})
