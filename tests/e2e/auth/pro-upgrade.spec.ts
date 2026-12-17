import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type Page,
  type APIRequestContext,
} from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import fr from "../../../src/i18n/dictionaries/fr"
import ar from "../../../src/i18n/dictionaries/ar"

async function session(
  page: Page,
  request: APIRequestContext,
  options: {
    locale?: string
    accountType?: "REGULAR" | "PRO"
    upgradeFailNext?: boolean
  } = {},
) {
  const token = `upgrade-${randomUUID()}`
  await request.post("http://localhost:8081/__test/store-access", {
    data: { token, ...options },
  })
  await page.context().addCookies([
    {
      name: "vestio_token",
      value: token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
    {
      name: "vestio_authenticated",
      value: "1",
      domain: "localhost",
      path: "/",
    },
    {
      name: "vestyy_account_type",
      value: options.accountType ?? "REGULAR",
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
    {
      name: "vestio_locale",
      value: options.locale ?? "en",
      domain: "localhost",
      path: "/",
    },
  ])
  return token
}

for (const [locale, messages] of Object.entries({ en, fr, ar })) {
  test(`avatar menu upgrades a regular account without creating a store (${locale})`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const token = await session(page, request, { locale })
    await page.goto("/favorites?sort=recent#saved")
    await page
      .locator("header")
      .getByRole("button", { name: messages.userMenu.account, exact: true })
      .click()
    await page
      .getByRole("link", { name: messages.userMenu.upgradeToPro, exact: true })
      .click()
    await expect(page).toHaveURL(
      `/pro/upgrade?${new URLSearchParams({ returnTo: "/favorites?sort=recent#saved" })}`,
    )
    await page
      .getByRole("button", { name: messages.proUpgrade.action, exact: true })
      .click()
    await expect(
      page.getByRole("heading", { name: messages.proUpgrade.successTitle }),
    ).toBeVisible()
    await expect(page).toHaveURL("/favorites?sort=recent#saved")
    await page.goto("/stores")
    await expect(
      page.getByRole("link", {
        name: messages.proOnboarding.createStore,
        exact: true,
      }),
    ).toBeVisible()
    await expect(
      page.getByRole("button", {
        name: new RegExp(messages.proOnboarding.personalAccount),
      }),
    ).toBeVisible()
    const profile = await request.get("http://localhost:8081/api/profile", {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect((await profile.json()).accountType).toBe("PRO")
    const stores = await request.get(
      "http://localhost:8081/api/account/stores",
      { headers: { Authorization: `Bearer ${token}` } },
    )
    expect(await stores.json()).toEqual([])
    expect(
      (await page.context().cookies()).find(
        (c) => c.name === "vestyy_store_id",
      ),
    ).toBeUndefined()
    await page
      .locator("header")
      .getByRole("button", { name: messages.userMenu.account, exact: true })
      .click()
    await expect(
      page.getByRole("link", {
        name: messages.userMenu.upgradeToPro,
        exact: true,
      }),
    ).toHaveCount(0)
    await page.goto("/pro/upgrade")
    await expect(
      page.getByText(messages.proUpgrade.alreadyPro, { exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole("button", {
        name: messages.proUpgrade.action,
        exact: true,
      }),
    ).toHaveCount(0)
  })
}

test("mobile avatar menu exposes upgrade and a failed upgrade can be retried", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await session(page, request, { upgradeFailNext: true })
  await page.goto("/")
  await page.locator("#header-mobile-toggle").click()
  const menu = page.locator("#header-mobile-menu")
  await menu
    .getByRole("button", { name: en.userMenu.account, exact: true })
    .click()
  await menu
    .getByRole("link", { name: en.userMenu.upgradeToPro, exact: true })
    .click()
  await expect(page).toHaveURL("/pro/upgrade?returnTo=%2F")
  await page
    .getByRole("button", { name: en.proUpgrade.action, exact: true })
    .click()
  await expect(
    page.getByRole("alert").filter({ hasText: en.proUpgrade.error }),
  ).toBeVisible()
  await expect(page).toHaveURL("/pro/upgrade?returnTo=%2F")
  await page
    .getByRole("button", { name: en.proUpgrade.action, exact: true })
    .click()
  await expect(
    page.getByRole("heading", { name: en.proUpgrade.successTitle }),
  ).toBeVisible()
  await expect(page).toHaveURL("/")
  await page.goto("/stores")
  await expect(
    page.getByRole("link", { name: en.proOnboarding.createStore, exact: true }),
  ).toBeVisible()
})

test("signed-out visitors must authenticate before upgrading", async ({
  page,
}) => {
  await page.goto("/pro/upgrade")
  await expect(page).toHaveURL(/\/auth/)
})

test("store creation resumes after a required upgrade", async ({
  page,
  request,
}) => {
  await session(page, request)
  await page.goto("/stores/new?source=create")
  await expect(page).toHaveURL(
    `/pro/upgrade?${new URLSearchParams({ returnTo: "/stores/new?source=create" })}`,
  )
  await page
    .getByRole("button", { name: en.proUpgrade.action, exact: true })
    .click()
  await expect(
    page.getByRole("heading", { name: en.proUpgrade.successTitle }),
  ).toBeVisible()
  await expect(page).toHaveURL("/stores/new?source=create")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    en.proOnboarding.title,
  )
})

test("unsafe upgrade return destinations fall back to the home page", async ({
  page,
  request,
}) => {
  await session(page, request)
  await page.goto(
    "/pro/upgrade?returnTo=" + encodeURIComponent("//example.com/"),
  )
  await page
    .getByRole("button", { name: en.proUpgrade.action, exact: true })
    .click()
  await expect(
    page.getByRole("heading", { name: en.proUpgrade.successTitle }),
  ).toBeVisible()
  await expect(page).toHaveURL("/")
})
