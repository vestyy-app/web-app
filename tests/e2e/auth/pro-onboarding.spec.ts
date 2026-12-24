import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import fr from "../../../src/i18n/dictionaries/fr"
import ar from "../../../src/i18n/dictionaries/ar"

test("signed-out users sign in before resuming Pro setup", async ({ page }) => {
  await page.goto("/stores/new")
  await expect(page).toHaveURL("/auth?next=pro")
})

for (const [locale, messages] of Object.entries({ en, fr, ar })) {
  test(`Pro users choose personal or store mode after signup and login (${locale})`, async ({
    page,
  }) => {
    const register = messages.auth.register
    const wizard = messages.proOnboarding
    const email = `pro-${randomUUID()}@example.com`
    const password = "SignupPassword123!"
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    await page.setViewportSize(
      locale === "ar"
        ? { width: 390, height: 844 }
        : { width: 1440, height: 1000 },
    )
    await page.goto("/register")
    await page
      .getByRole("group", { name: register.accountType, exact: true })
      .getByText(register.accountTypes.pro, { exact: true })
      .click()
    await expect(
      page.getByLabel(wizard.fields.shopName, { exact: true }),
    ).toHaveCount(0)
    await page
      .getByLabel(register.fullName, { exact: true })
      .fill("Nora Benali")
    await page.getByLabel(register.email, { exact: true }).fill(email)
    await page.getByLabel(register.password, { exact: true }).fill(password)
    await page
      .getByRole("button", { name: register.submit, exact: true })
      .click()
    await expect(page).toHaveURL(/\/confirm-email\?.*next=pro/)
    await page
      .getByLabel(messages.auth.confirm.pin, { exact: true })
      .fill("012345")
    await page
      .getByRole("button", { name: messages.auth.confirm.submit, exact: true })
      .click()
    await expect(page).toHaveURL("/auth?next=pro")
    await page.getByLabel(register.email, { exact: true }).fill(email)
    await page.getByLabel(register.password, { exact: true }).fill(password)
    await page
      .getByRole("button", { name: messages.auth.login.submit, exact: true })
      .click()
    await expect(page).toHaveURL("/welcome")
    await page.goto("/stores/new")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      wizard.title,
    )
    await expect(
      page.getByText(wizard.draftNotice, { exact: true }),
    ).toBeVisible()

    const next = page.getByRole("button", {
      name: wizard.continue,
      exact: true,
    })
    await next.click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(
      wizard.steps.details,
    )
    await page
      .getByLabel(wizard.fields.shopName, { exact: true })
      .fill("Atelier Nora")
    await page
      .getByLabel(wizard.fields.description, { exact: true })
      .fill("Vintage clothing and carefully selected accessories.")
    await page
      .getByLabel(wizard.fields.phone, { exact: true })
      .fill("+212600000000")
    await next.click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(
      wizard.steps.location,
    )
    await expect(
      page.getByRole("checkbox", { name: wizard.includeLocation, exact: true }),
    ).not.toBeChecked()
    await expect(
      page.getByRole("checkbox", {
        name: wizard.includeOpeningHours,
        exact: true,
      }),
    ).not.toBeChecked()
    await expect(
      page.getByLabel(wizard.fields.city, { exact: true }),
    ).toHaveCount(0)
    await page
      .getByRole("checkbox", { name: wizard.includeLocation, exact: true })
      .check()
    await page
      .getByLabel(wizard.fields.city, { exact: true })
      .fill("Casablanca")
    await page
      .getByLabel(wizard.fields.address, { exact: true })
      .fill("12 Rue du Parc")

    await page
      .getByRole("checkbox", { name: wizard.includeOpeningHours, exact: true })
      .check()
    await next.click()
    await expect(
      page.getByRole("alert").filter({ hasText: wizard.hours.chooseDay }),
    ).toBeVisible()
    await page
      .getByRole("checkbox", { name: wizard.hours.days.monday, exact: true })
      .check()
    const opensLabel = wizard.hours.opensAt.replace(
      "{day}",
      wizard.hours.days.monday,
    )
    const closesLabel = wizard.hours.closesAt.replace(
      "{day}",
      wizard.hours.days.monday,
    )
    await page.getByLabel(opensLabel, { exact: true }).fill("08:30")
    await page.getByLabel(closesLabel, { exact: true }).fill("07:00")
    await next.click()
    await expect(
      page.getByRole("alert").filter({ hasText: wizard.hours.invalidRange }),
    ).toBeVisible()
    await page.getByLabel(closesLabel, { exact: true }).fill("17:30")
    await next.click()
    await page
      .getByLabel(wizard.fields.instagram, { exact: true })
      .fill("https://www.instagram.com/atelier-nora")
    await page
      .getByLabel(wizard.fields.website, { exact: true })
      .fill("not-a-url")
    await next.click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(
      wizard.steps.social,
    )
    await page
      .getByLabel(wizard.fields.website, { exact: true })
      .fill("https://atelier-nora.example.com")
    await next.click()
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(
      wizard.steps.review,
    )
    await expect(page.getByText("Atelier Nora", { exact: true })).toBeVisible()
    await expect(page.getByText("08:30 – 17:30", { exact: true })).toBeVisible()
    await expect(
      page.getByText("12 Rue du Parc", { exact: true }),
    ).toBeVisible()
    await page.reload()
    await expect(
      page.getByLabel(wizard.fields.shopName, { exact: true }),
    ).toHaveValue("Atelier Nora")
    await page
      .getByLabel(wizard.fields.shopName, { exact: true })
      .fill("Atelier Nora Studio")
    await next.click()
    await expect(
      page.getByLabel(wizard.fields.city, { exact: true }),
    ).toHaveValue("Casablanca")
    await page.getByRole("button", { name: wizard.back, exact: true }).click()
    await expect(
      page.getByLabel(wizard.fields.shopName, { exact: true }),
    ).toHaveValue("Atelier Nora Studio")
    await page.getByRole("link", { name: wizard.later, exact: true }).click()
    await expect(page).toHaveURL("/settings")
    await page.getByRole("link", { name: wizard.resume, exact: true }).click()
    await expect(page).toHaveURL("/stores")
    await page
      .getByRole("link", { name: wizard.createStore, exact: true })
      .click()
    await expect(page).toHaveURL("/stores/new")
    await expect(
      page.getByLabel(wizard.fields.shopName, { exact: true }),
    ).toHaveValue("Atelier Nora Studio")
    await next.click()
    await expect(
      page.getByRole("checkbox", { name: wizard.includeLocation, exact: true }),
    ).toBeChecked()
    await expect(
      page.getByRole("checkbox", {
        name: wizard.includeOpeningHours,
        exact: true,
      }),
    ).toBeChecked()
    await expect(page.getByLabel(closesLabel, { exact: true })).toHaveValue(
      "17:30",
    )
    await page
      .getByRole("checkbox", { name: wizard.includeLocation, exact: true })
      .uncheck()
    await page
      .getByRole("checkbox", { name: wizard.includeOpeningHours, exact: true })
      .uncheck()
    await expect(
      page.getByLabel(wizard.fields.city, { exact: true }),
    ).toHaveCount(0)
    await expect(page.getByLabel(opensLabel, { exact: true })).toHaveCount(0)
    await next.click()
    await next.click()
    await expect(
      page.getByText(wizard.locationNotAdded, { exact: true }),
    ).toBeVisible()
    await expect(
      page.getByText(wizard.hours.notAdded, { exact: true }),
    ).toBeVisible()
    await expect(page.getByText("12 Rue du Parc", { exact: true })).toHaveCount(
      0,
    )
    await expect(page.getByText("08:30 – 17:30", { exact: true })).toHaveCount(
      0,
    )
    await page
      .getByRole("button", { name: wizard.createStore, exact: true })
      .click()
    await expect(page).toHaveURL("/welcome")
    let cookies = await page.context().cookies()
    expect(cookies.find((c) => c.name === "vestyy_store_id")?.httpOnly).toBe(
      true,
    )
    const selection = cookies.find((c) => c.name === "vestyy_store_id")?.value
    expect(selection).toBeTruthy()
    const apiStores = await page.request.get(
      "http://localhost:8081/api/pro/stores",
      {
        headers: {
          Authorization: `Bearer ${decodeURIComponent(cookies.find((c) => c.name === "vestio_token")!.value)}`,
        },
      },
    )
    expect(apiStores.ok()).toBe(true)
    const [created] = await apiStores.json()
    expect(created.shopName).toBe("Atelier Nora Studio")
    expect(created.includeLocation).toBe(false)
    expect(created.includeOpeningHours).toBe(false)
    expect(created.openingHours).toEqual({})

    // Open the store menu, then follow its link to store management.
    if (locale === "ar") {
      await page.locator("#header-mobile-toggle").click()
      await expect(page.locator("#header-mobile-menu")).toBeVisible()
    }
    await page
      .getByRole("button", { name: messages.header.switchStore, exact: true })
      .filter({ visible: true })
      .click()
    await page
      .getByRole("region", { name: messages.header.switchStore, exact: true })
      .getByRole("link", { name: messages.proUpgrade.continue, exact: true })
      .click()
    await expect(page).toHaveURL("/stores")
    await expect(page.locator("#header-mobile-menu")).toHaveCount(0)
    await expect
      .poll(async () =>
        (await page.context().cookies()).some(
          (c) => c.name === "vestyy_store_id",
        ),
      )
      .toBe(true)
    await page
      .getByRole("main")
      .getByRole("button", { name: /^Atelier Nora Studio/ })
      .click()
    await expect(page).toHaveURL("/welcome")

    // A fresh login must select the persisted store, even when there is only one.
    await page.context().clearCookies()
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    await page.goto("/auth")
    await page.getByLabel(register.email, { exact: true }).fill(email)
    await page.getByLabel(register.password, { exact: true }).fill(password)
    await page
      .getByRole("button", { name: messages.auth.login.submit, exact: true })
      .click()
    await expect(page).toHaveURL("/welcome")
    await page.goto("/stores")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      wizard.selectTitle,
    )
    await page.goto("/listings/new")
    await expect(page).toHaveURL("/listings/new")
    await page.goto("/stores")
    await page
      .getByRole("main")
      .getByRole("button", { name: /^Atelier Nora Studio/ })
      .click()
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: messages.accountSwitch.confirm,
        exact: true,
      })
      .click()
    await expect(page).toHaveURL("/welcome")
    cookies = await page.context().cookies()
    expect(cookies.find((c) => c.name === "vestyy_store_id")?.value).toBe(
      selection,
    )
  })
}
