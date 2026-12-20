import { expect, test } from "@playwright/test"
import { openFilter } from "../../helpers/filter-panel"
import { categorySizeGroups } from "../../../src/lib/category-sizes"

test("size groups include descendants, embedded groups and direct category sizes without unrelated sizes", () => {
  const clothes = {
    id: "clothes",
    name: "Clothes",
    sizes: [{ id: "m", name: "M" }],
  }
  const shoes = {
    id: "shoes",
    name: "Shoes",
    sizes: [{ id: "40", name: "40" }],
  }
  const direct = {
    id: "direct",
    name: "Specific",
    sizes: [
      { id: "one", name: "One size", categoryId: "accessories" },
      { id: "other", name: "Other", categoryId: "unrelated" },
    ],
  }
  const parent = {
    id: "root",
    code: "root",
    slug: "root",
    subCategories: [
      { id: "tops", code: "women_tops", slug: "tops", sizeGroupId: "clothes" },
      { id: "shirts", code: "shirts", slug: "shirts", sizeGroupId: "clothes" },
      { id: "footwear", code: "footwear", slug: "footwear", sizeGroup: shoes },
      { id: "accessories", code: "accessories", slug: "accessories" },
    ],
  }
  expect(
    categorySizeGroups(parent, [clothes, direct]).flatMap((group) =>
      group.sizes.map((size) => size.id),
    ),
  ).toEqual(["m", "40", "one"])
  expect(
    categorySizeGroups({ id: "none", code: "none", slug: "none" }, [
      clothes,
      shoes,
    ]),
  ).toEqual([])
  expect(categorySizeGroups(undefined, [clothes, shoes])).toEqual([
    clothes,
    shoes,
  ])
})

test("changing categories updates sizes immediately, preserves valid sizes and clears incompatible ones", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/search?query=jacket&sizeIds=s2&sizeIds=s3")
  const panel = page.locator(
    'aside[aria-label="Filters"], aside[aria-label="الفلاتر"]',
  )
  const category = panel.locator("[data-category-select]").getByRole("combobox")
  const selectCategory = async (name: string) => {
    await openFilter(panel, "category")
    await category.click()
    await panel.getByRole("option", { name, exact: true }).click()
  }
  const size = panel.locator('[data-multiselect="sizeIds"]')
  const input = size.getByRole("combobox")
  const saved = (id: string) =>
    size.locator(`input[name="sizeIds"][value="${id}"]`)
  const option = (id: string) =>
    size.locator(`[role="option"]:has([data-option-value="${id}"])`)
  await expect(saved("s2")).toHaveCount(1)
  await expect(saved("s3")).toHaveCount(1)
  await openFilter(panel, "sizeIds")
  await input.click()
  await expect(option("shoe40")).toHaveCount(1)
  await input.press("Escape")
  await selectCategory("Women")
  await expect(saved("s2")).toHaveCount(1)
  await expect(saved("s3")).toHaveCount(1)
  await openFilter(panel, "sizeIds")
  await input.click()
  await expect(option("shoe40")).toHaveCount(0)
  await input.press("Escape")
  await selectCategory("Men / T-shirts, tops and polo shirts")
  await expect(saved("s2")).toHaveCount(1)
  await selectCategory("Shoes")
  await expect(saved("s2")).toHaveCount(0)
  await openFilter(panel, "sizeIds")
  await input.click()
  await expect(option("shoe40")).toHaveAttribute("aria-selected", "false")
  await input.press("Escape")
  await selectCategory("Men")
  await expect(saved("s2")).toHaveCount(0)
  await selectCategory("Shoes")
  await openFilter(panel, "sizeIds")
  await input.click()
  await option("shoe41").click()
  await input.press("Escape")
  await size
    .locator("..")
    .getByRole("button", { name: "Apply filters", exact: true })
    .click()
  await expect(page).toHaveURL(/\/categories\/shoes\?/)
  await expect(saved("shoe41")).toHaveCount(1)
  expect(new URL(page.url()).searchParams.get("sizeIds")).toBe("shoe41")
  await page.reload()
  await expect(saved("shoe41")).toHaveCount(1)
  await page.goto("/categories/men?sizeIds=shoe41")
  await expect(saved("shoe41")).toHaveCount(0)
  await page.goto("/categories/accessories")
  await openFilter(panel, "sizeIds")
  await expect(size.locator("input[disabled]")).toHaveCount(1)
  await expect(
    size.getByText("No sizes available for this category"),
  ).toBeVisible()
})

for (const locale of ["en", "ar"] as const) {
  test(`category pills show the current path and allow changing or clearing it (${locale})`, async ({
    page,
  }) => {
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    await page.goto("/categories/men/tshirts-tops-polos?cityIds=1&minPrice=50")
    const panel = page.getByRole("complementary")
    const section = panel.locator('[data-filter="category"]')
    const pill = section.locator("summary")
    const categoryName =
      locale === "en"
        ? "Men / T-shirts, tops and polo shirts"
        : "رجال / تي شيرت وتوبات وبولو"
    await expect(pill).toContainText(categoryName)
    await expect(pill).toHaveAttribute("data-active", "true")
    await expect(panel.locator('button[type="submit"]')).toHaveCount(0)
    await openFilter(panel, "category")
    const select = section.getByRole("combobox")
    await expect(section.locator('input[name="category"]')).toHaveValue(
      "men/tshirts-tops-polos",
    )
    await select.click()
    await section
      .getByRole("option", {
        name: locale === "en" ? "Shoes" : "أحذية",
        exact: true,
      })
      .click()
    await expect(pill).toContainText(locale === "en" ? "Shoes" : "أحذية")
    await section
      .getByRole("button", {
        name: locale === "en" ? "Apply filters" : "تطبيق الفلاتر",
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(/\/categories\/shoes\?/)
    expect(new URL(page.url()).searchParams.get("cityIds")).toBe("1")
    expect(new URL(page.url()).searchParams.get("minPrice")).toBe("50")
    await expect(panel.locator('button[type="submit"]')).toHaveCount(0)
    await page.reload()
    await expect(pill).toContainText(locale === "en" ? "Shoes" : "أحذية")
    await openFilter(panel, "category")
    await select.focus()
    await select.press("Backspace")
    await expect(pill).not.toHaveAttribute("data-active", "true")
    await section
      .getByRole("button", {
        name: locale === "en" ? "Apply filters" : "تطبيق الفلاتر",
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(/\/search\?/)
    expect(new URL(page.url()).searchParams.get("cityIds")).toBe("1")
    expect(new URL(page.url()).searchParams.get("minPrice")).toBe("50")
  })
}

for (const locale of ["fr", "en", "ar"] as const) {
  test(`legacy category paths redirect to explicit slugs and retain filters (${locale})`, async ({
    page,
  }) => {
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    await page.goto("/categories/femme/robes?cityIds=1&cityIds=2&minPrice=50")
    await expect(page).toHaveURL(/\/categories\/women\/dresses\?/)
    expect(new URL(page.url()).searchParams.getAll("cityIds")).toEqual([
      "1",
      "2",
    ])
    expect(new URL(page.url()).searchParams.get("minPrice")).toBe("50")
    await expect(
      page.getByRole("heading", {
        name:
          locale === "fr" ? "Robes" : locale === "en" ? "Dresses" : "فساتين",
        exact: true,
      }),
    ).toBeVisible()
  })
}
