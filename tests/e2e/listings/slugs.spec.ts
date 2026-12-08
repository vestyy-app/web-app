import { expect, test, type Page } from "@playwright/test"

async function expectListingBreadcrumb(page: Page, title: string) {
  const main = page.getByRole("main")
  const breadcrumb = main.locator(":scope > nav")
  const current = breadcrumb.locator('[aria-current="page"]')
  await expect(current).toHaveText(title)
  await expect(current).toBeVisible()
  const items = await breadcrumb.getByRole("listitem").all()
  const centers = await Promise.all(
    items.map(async (item) => {
      const bounds = (await item.boundingBox())!
      return bounds.y + bounds.height / 2
    }),
  )
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(1)
  await expect(main.locator('article [aria-current="page"]')).toHaveCount(0)
  const back = (await main.locator('a[href="/search"]').first().boundingBox())!
  const trail = (await breadcrumb.boundingBox())!
  const card = (await main.locator("article").first().boundingBox())!
  expect(trail.y).toBeGreaterThanOrEqual(back.y + back.height)
  expect(trail.y + trail.height).toBeLessThanOrEqual(card.y)
}

test("listing names appear in URLs and old links follow title changes", async ({
  page,
  request,
}) => {
  const created = await request.post("http://localhost:8081/api/listings", {
    data: {
      title: "Veste été / lin",
      description: "Slug navigation fixture",
      price: 90,
      cityIds: ["1"],
      categoryId: "c1",
    },
  })
  expect(created.ok()).toBeTruthy()
  const { id } = await created.json()
  const originalUrl = `/listings/veste-ete-lin-${id}`
  try {
    await page.goto(`/listings/${id}`)
    await expect(page).toHaveURL(originalUrl)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Veste été / lin",
    )
    await expectListingBreadcrumb(page, "Veste été / lin")
    await page.goto(`/listings/outdated-name-${id}`)
    await expect(page).toHaveURL(originalUrl)

    await page.goto("/welcome")
    const header = page.locator("header")
    await header
      .getByRole("searchbox")
      .filter({ visible: true })
      .fill("Veste été / lin")
    const row = header.getByRole("link").filter({ hasText: "Veste été / lin" })
    await expect(row).toHaveAttribute("href", originalUrl)
    await row.click()
    await expect(page).toHaveURL(originalUrl)

    const updated = await request.put(
      `http://localhost:8081/api/listings/${id}`,
      { data: { title: "قفطان أزرق" } },
    )
    expect(updated.ok()).toBeTruthy()
    await page.goto(originalUrl)
    await expect(page).toHaveURL(
      `/listings/${encodeURIComponent("قفطان-ازرق")}-${id}`,
    )
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "قفطان أزرق",
    )
    await page.setViewportSize({ width: 390, height: 844 })
    await expectListingBreadcrumb(page, "قفطان أزرق")
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
  } finally {
    await request.delete(`http://localhost:8081/api/listings/${id}`)
  }
})

test("malformed listing identifiers return a not-found page", async ({
  page,
}) => {
  await page.goto("/listings/veste-invalide")
  await expect(
    page.getByRole("heading", { name: "Annonce introuvable" }),
  ).toBeVisible()
})
