import { expect, test } from "@playwright/test"
import { randomUUID } from "node:crypto"
import en from "../../../src/i18n/dictionaries/en"
import fr from "../../../src/i18n/dictionaries/fr"
import ar from "../../../src/i18n/dictionaries/ar"

for (const [locale, messages] of Object.entries({ en, fr, ar })) {
  test(`signup explains password policy and allows correction (${locale})`, async ({
    page,
    request,
  }) => {
    const t = messages.auth.register
    const email = `policy-${randomUUID()}@example.com`
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    if (locale === "ar") await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/register")
    await page.getByLabel(t.fullName, { exact: true }).fill("Jane Doe")
    await page.getByLabel(t.email, { exact: true }).fill(email)
    const cityId = "a8b9fced-0ff9-4a0e-b309-e7c456754e01"
    await page
      .getByRole("combobox", { name: messages.settings.city, exact: true })
      .click()
    await page.locator(`[data-option-value="${cityId}"]`).click()
    const gender = locale === "fr" ? "MALE" : "FEMALE"
    const genderLabel = t.genders[gender === "FEMALE" ? "female" : "male"]
    const genderGroup = page.getByRole("group", { name: t.gender, exact: true })
    await expect(genderGroup.getByRole("radio")).toHaveCount(2)
    await expect(genderGroup.locator("input:checked")).toHaveCount(0)
    await page
      .getByRole("group", { name: t.gender, exact: true })
      .getByText(genderLabel, { exact: true })
      .click()
    await expect(
      page.getByRole("radio", { name: genderLabel, exact: true }),
    ).toBeChecked()
    await expect(
      page
        .getByRole("radio", { name: genderLabel, exact: true })
        .locator("..")
        .locator("svg"),
    ).toHaveCount(1)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    if (locale === "en" || locale === "ar")
      await page
        .locator("[data-auth-card]")
        .screenshot({ path: `/tmp/vestyy-signup-gender-${locale}.png` })
    await page.getByLabel(t.password, { exact: true }).fill("NoSymbol12345")
    await page.getByRole("button", { name: t.submit, exact: true }).click()

    await expect(page.locator("#signup-error")).toHaveText(t.passwordPolicy)
    await expect(page).toHaveURL("/auth?mode=register")
    await expect(page.locator('[data-toast-kind="error"]')).toHaveCount(0)
    await expect(
      page.getByText(/Password did not conform with policy/),
    ).toHaveCount(0)
    await expect(page.getByLabel(t.email, { exact: true })).toHaveValue(email)
    await expect(page.getByLabel(t.password, { exact: true })).toHaveValue(
      "NoSymbol12345",
    )

    await expect(page.locator('input[name="cityId"]')).toHaveValue(cityId)
    await page.getByLabel(t.password, { exact: true }).fill("NoSymbol12345!")
    await expect(page.locator("#signup-error")).toHaveCount(0)
    await page.getByRole("button", { name: t.submit, exact: true }).click()
    await expect(page).toHaveURL(/\/confirm-email\?email=/)
    const saved = await request.get(
      `http://localhost:8081/__test/signup-city?email=${encodeURIComponent(email)}`,
    )
    expect(await saved.json()).toEqual({ cityId, gender })
  })
}
