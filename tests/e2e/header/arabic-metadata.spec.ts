import { expect, test } from "@playwright/test"
import ar from "../../../src/i18n/dictionaries/ar"
import en from "../../../src/i18n/dictionaries/en"
import fr from "../../../src/i18n/dictionaries/fr"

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
      .locator('header nav a[href="/categories/women"]')
      .first()
    await expect(category).toHaveText(labels.women)
    await expect(page.locator('footer a[href="/categories/women"]')).toHaveText(
      labels.women,
    )
    const allCities = { ar, en, fr }[(locale as "ar" | "en" | "fr")].header
      .allCities
    await page
      .locator("header")
      .getByRole("button", { name: allCities, exact: true })
      .click()
    await expect(
      page
        .getByText(labels.casablanca, { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible()
    await page
      .locator("header")
      .getByRole("button", { name: allCities, exact: true })
      .first()
      .click()
    await category.click()
    await expect(page).toHaveURL(/\/categories\/women$/)
    await expect(
      page.getByRole("heading", { name: labels.women, exact: true }),
    ).toBeVisible()
    const dresses = page
      .getByRole("link", { name: labels.dresses, exact: true })
      .filter({ visible: true })
      .last()
    await expect(dresses).toHaveAttribute("href", "/categories/women/dresses")
    await dresses.click()
    await expect(
      page.getByRole("heading", { name: labels.dresses, exact: true }),
    ).toBeVisible()

    await page.goto("/listings/00000000-0000-4000-8000-000000000002")
    await expect(page.locator('main a[href="/categories/men"]')).toHaveText(
      labels.men,
    )
    await expect(
      page.getByText(labels.rabat, { exact: true }).first(),
    ).toBeVisible()
    await expect(page.getByText("M", { exact: true }).first()).toBeVisible()
  })
}
