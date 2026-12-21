import { expect, test } from "@playwright/test"
import categories from "../../../src/i18n/categories.json" with { type: "json" }

for (const locale of ["en", "fr", "ar"] as const) {
  for (const mobile of [false, true]) {
    test(`subcategory icons preserve localized link names (${locale}, ${
      mobile ? "mobile" : "desktop"
    })`, async ({ page, context }) => {
      await context.addCookies([
        {
          name: "vestio_locale",
          value: locale,
          domain: "localhost",
          path: "/",
        },
      ])
      await page.setViewportSize({ width: mobile ? 390 : 1280, height: 844 })
      await page.goto("/")
      if (mobile) {
        await page.locator("#header-mobile-toggle:visible").click()
        await page
          .locator("#header-mobile-menu summary")
          .filter({ hasText: categories.women[locale] })
          .click()
      } else {
        await page
          .locator('header a[href="/categories/women"]:visible')
          .first()
          .hover()
      }
      const link = page
        .locator('a[href="/categories/women/dresses"]:visible')
        .first()
      await expect(link).toHaveAccessibleName(categories.women_dresses[locale])
      await expect(link.locator('span > svg[aria-hidden="true"]')).toBeVisible()
    })
  }
}
