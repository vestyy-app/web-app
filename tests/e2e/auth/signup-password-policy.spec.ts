import { expect, test } from "@playwright/test"
import { randomUUID } from "node:crypto"
import en from "../../../src/i18n/dictionaries/en"
import fr from "../../../src/i18n/dictionaries/fr"
import ar from "../../../src/i18n/dictionaries/ar"

for (const [locale, messages] of Object.entries({ en, fr, ar })) {
  test(`signup explains password policy and allows correction (${locale})`, async ({
    page,
  }) => {
    const t = messages.auth.register
    const email = `policy-${randomUUID()}@example.com`
    await page
      .context()
      .addCookies([
        {
          name: "vestio_locale",
          value: locale,
          domain: "localhost",
          path: "/",
        },
      ])
    await page.goto("/register")
    await page.getByLabel(t.fullName, { exact: true }).fill("Jane Doe")
    await page.getByLabel(t.email, { exact: true }).fill(email)
    await page.getByLabel(t.password, { exact: true }).fill("NoSymbol12345")
    await page.getByRole("button", { name: t.submit, exact: true }).click()

    await expect(page.locator("#signup-error")).toHaveText(t.passwordPolicy)
    await expect(page).toHaveURL("/register")
    await expect(page.locator('[data-toast-kind="error"]')).toHaveCount(0)
    await expect(
      page.getByText(/Password did not conform with policy/),
    ).toHaveCount(0)
    await expect(page.getByLabel(t.email, { exact: true })).toHaveValue(email)
    await expect(page.getByLabel(t.password, { exact: true })).toHaveValue(
      "NoSymbol12345",
    )

    await page.getByLabel(t.password, { exact: true }).fill("NoSymbol12345!")
    await expect(page.locator("#signup-error")).toHaveCount(0)
    await page.getByRole("button", { name: t.submit, exact: true }).click()
    await expect(page).toHaveURL(/\/confirm-email\?email=/)
  })
}
