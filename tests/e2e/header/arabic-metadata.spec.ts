import { expect, test } from "@playwright/test"

test("Arabic translates metadata while keeping category URLs and sizes", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "ar", domain: "localhost", path: "/" },
    ])
  await page.goto("/")
  const category = page
    .locator('header nav a[href="/categories/femme"]')
    .first()
  await expect(category).toHaveText("نساء")
  await expect(page.locator('footer a[href="/categories/femme"]')).toHaveText(
    "نساء",
  )
  await expect(
    page.getByText("الدار البيضاء", { exact: true }).first(),
  ).toBeVisible()
  await category.click()
  await expect(page).toHaveURL(/\/categories\/femme$/)
  await expect(
    page.getByRole("heading", { name: "نساء", exact: true }),
  ).toBeVisible()
  const dresses = page
    .getByRole("link", { name: "فساتين", exact: true })
    .filter({ visible: true })
    .last()
  await expect(dresses).toHaveAttribute("href", "/categories/femme/robes")
  await dresses.click()
  await expect(
    page.getByRole("heading", { name: "فساتين", exact: true }),
  ).toBeVisible()

  await page.goto("/listings/00000000-0000-4000-8000-000000000002")
  await expect(page.locator('main a[href="/categories/homme"]')).toHaveText(
    "رجال",
  )
  await expect(page.getByText("الرباط", { exact: true }).first()).toBeVisible()
  await expect(page.getByText("M", { exact: true }).first()).toBeVisible()
})
