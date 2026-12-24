import { test, expect } from "@playwright/test"
import { setupAuthenticatedSession } from "../../helpers/api-mock"
import fr from "../../../src/i18n/dictionaries/fr"
import en from "../../../src/i18n/dictionaries/en"
import ar from "../../../src/i18n/dictionaries/ar"

for (const [locale, dictionary] of Object.entries({ fr, en, ar })) {
  for (const width of [1280, 390]) {
    test(`preferences cover the header and mobile menu: ${locale}, ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.context().addCookies([
        {
          name: "vestio_locale",
          value: locale,
          domain: "localhost",
          path: "/",
        },
      ])
      await setupAuthenticatedSession(page)
      await page.goto("/welcome")
      if (width < 1024) await page.locator("#header-mobile-toggle").click()
      if (width >= 1024)
        await page
          .getByRole("button", {
            name: dictionary.userMenu.account,
            exact: true,
          })
          .click()
      await page
        .getByRole("button", {
          name: dictionary.userMenu.preferences,
          exact: true,
        })
        .click()

      const modal = page.getByRole("dialog", {
        name: dictionary.preferences.title,
        exact: true,
      })
      await expect(modal).toBeVisible()
      // Hit-test the header area: neither the page header nor mobile navigation
      // may paint over the active modal/backdrop.
      await expect
        .poll(() =>
          page.evaluate(() => {
            const target = document.elementFromPoint(window.innerWidth / 2, 40)
            return !!target?.closest(
              '[data-slot="dialog-overlay"], [data-slot="dialog-content"]',
            )
          }),
        )
        .toBe(true)
      await modal
        .getByRole("button", { name: dictionary.common.close, exact: true })
        .focus()
      await page.keyboard.press("Tab")
      await expect
        .poll(() => modal.evaluate((el) => el.contains(document.activeElement)))
        .toBe(true)
      await page.keyboard.press("Escape")
      await expect(modal).toHaveCount(0)
      if (width < 1024) {
        await expect(page.locator("#header-mobile-menu")).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(page.locator("#header-mobile-menu")).toHaveCount(0)
      }
    })
  }
}
