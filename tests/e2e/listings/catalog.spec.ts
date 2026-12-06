import { expect, test } from "@playwright/test"

test("editing restores category sizes and switching category clears incompatible selections", async ({
  page,
  request,
}) => {
  await page.context().addCookies([
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    {
      name: "vestio_authenticated",
      value: "1",
      domain: "localhost",
      path: "/",
    },
    {
      name: "vestio_token",
      value: "mock-access-token",
      domain: "localhost",
      path: "/",
    },
  ])
  const response = await request.post("http://localhost:8081/api/listings", {
    data: {
      title: "Catalog size check",
      price: 90,
      cityIds: ["1"],
      categoryId: "c11",
      sizeIds: ["s2"],
    },
  })
  const { id } = await response.json()
  try {
    await page.goto(`/listings/${id}/edit`)
    await page.getByRole("button", { name: "Continue", exact: true }).click()
    await expect(
      page.getByRole("combobox", { name: "Subcategory" }),
    ).toHaveValue("c11")
    await expect(
      page.getByRole("button", { name: "M", exact: true }),
    ).toHaveAttribute("aria-pressed", "true")
    await page.getByRole("button", { name: "Shoes", exact: true }).click()
    await expect(
      page.getByRole("button", { name: "M", exact: true }),
    ).toHaveCount(0)
    await expect(
      page.getByRole("button", { name: "40", exact: true }),
    ).toHaveAttribute("aria-pressed", "false")
    await page.getByRole("button", { name: "Women", exact: true }).click()
    await page
      .getByRole("combobox", { name: "Subcategory" })
      .selectOption("c11")
    await expect(
      page.getByRole("button", { name: "M", exact: true }),
    ).toHaveAttribute("aria-pressed", "false")
  } finally {
    await request.delete(`http://localhost:8081/api/listings/${id}`)
  }
})
