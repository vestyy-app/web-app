import { expect, test } from "@playwright/test"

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
