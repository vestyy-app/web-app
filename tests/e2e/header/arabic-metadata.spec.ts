import { expect, test } from "@playwright/test"

for (const [locale, labels] of Object.entries({
  ar: {
    women: "نساء",
    dresses: "فساتين",
    men: "رجال",
    casablanca: "الدار البيضاء",
    rabat: "الرباط",
  },
  en: {
    women: "Women",
    dresses: "Dresses",
    men: "Men",
    casablanca: "Casablanca",
    rabat: "Rabat",
  },
  fr: {
    women: "Femme",
    dresses: "Robes",
    men: "Homme",
    casablanca: "Casablanca",
    rabat: "Rabat",
  },
})) {
  test(`${locale} translates metadata while keeping category URLs and sizes`, async ({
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
    await page.goto("/")
    const category = page
      .locator('header nav a[href="/categories/femme"]')
      .first()
    await expect(category).toHaveText(labels.women)
    await expect(page.locator('footer a[href="/categories/femme"]')).toHaveText(
      labels.women,
    )
    await expect(
      page
        .getByText(labels.casablanca, { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible()
    await category.click()
    await expect(page).toHaveURL(/\/categories\/femme$/)
    await expect(
      page.getByRole("heading", { name: labels.women, exact: true }),
    ).toBeVisible()
    const dresses = page
      .getByRole("link", { name: labels.dresses, exact: true })
      .filter({ visible: true })
      .last()
    await expect(dresses).toHaveAttribute("href", "/categories/femme/robes")
    await dresses.click()
    await expect(
      page.getByRole("heading", { name: labels.dresses, exact: true }),
    ).toBeVisible()

    await page.goto("/listings/00000000-0000-4000-8000-000000000002")
    await expect(page.locator('main a[href="/categories/homme"]')).toHaveText(
      labels.men,
    )
    await expect(
      page.getByText(labels.rabat, { exact: true }).first(),
    ).toBeVisible()
    await expect(page.getByText("M", { exact: true }).first()).toBeVisible()
  })
}
