import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type Page,
  type APIRequestContext,
} from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"

async function session(page: Page, request: APIRequestContext, pro = false) {
  const token = `switcher-${randomUUID()}`
  const stores = [
    {
      id: randomUUID(),
      ownerId: randomUUID(),
      role: pro ? "OWNER" : "MANAGER",
      shopName: "Sage Studio",
      slug: "sage-studio",
      includeLocation: false,
    },
    {
      id: randomUUID(),
      ownerId: randomUUID(),
      role: "MANAGER",
      shopName: "Coral Closet",
      slug: "coral-closet",
      includeLocation: false,
    },
  ]
  await request.post("http://localhost:8081/__test/store-access", {
    data: { token, accountType: pro ? "PRO" : "REGULAR", stores },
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
      value: pro ? "PRO" : "REGULAR",
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
  return { token, stores }
}

test("regular managers switch between stores and personal mode directly in the header", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  const { stores } = await session(page, request)
  await page.goto("/")
  const trigger = page
    .locator("header")
    .getByRole("button", { name: en.header.switchStore, exact: true })
  const panel = page.getByRole("region", {
    name: en.header.switchStore,
    exact: true,
  })
  await trigger.click()
  await expect(page).toHaveURL("/")
  await expect(
    panel.getByRole("button", { name: en.proOnboarding.personalAccount }),
  ).toHaveAttribute("aria-pressed", "true")
  await expect(
    panel.getByRole("button", { name: /Sage Studio/ }),
  ).toContainText(en.proOnboarding.manager)
  await expect(
    panel.getByRole("button", { name: /Coral Closet/ }),
  ).toContainText(en.proOnboarding.manager)
  await page.screenshot({ path: "/tmp/vestyy-store-switcher.png" })
  await panel.getByRole("button", { name: /Sage Studio/ }).click()
  const confirmation = page.getByRole("dialog", {
    name: en.accountSwitch.title,
    exact: true,
  })
  await expect(confirmation).toContainText(en.proOnboarding.personalAccount)
  await expect(confirmation).toContainText("Sage Studio")
  expect(
    (await page.context().cookies()).some((c) => c.name === "vestyy_store_id"),
  ).toBe(false)
  await confirmation
    .getByRole("button", { name: en.common.cancel, exact: true })
    .click()
  await expect(confirmation).toHaveCount(0)
  expect(
    (await page.context().cookies()).some((c) => c.name === "vestyy_store_id"),
  ).toBe(false)
  await trigger.click()
  await panel.getByRole("button", { name: /Sage Studio/ }).click()
  await page
    .getByRole("dialog", { name: en.accountSwitch.title, exact: true })
    .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
    .click()
  await expect
    .poll(
      async () =>
        (await page.context().cookies()).find(
          (c) => c.name === "vestyy_store_id",
        )?.value,
    )
    .toBe(stores[0].id)
  await expect(trigger).toContainText("Sage Studio")
  await trigger.click()
  await expect(
    panel.getByRole("button", { name: /Sage Studio/ }),
  ).toHaveAttribute("aria-pressed", "true")
  await panel.getByRole("button", { name: /Sage Studio/ }).click()
  await expect(page).toHaveURL(`/stores/${stores[0].slug}`)
  await expect(
    page.getByRole("dialog", { name: en.accountSwitch.title, exact: true }),
  ).toHaveCount(0)
  expect(
    (await page.context().cookies()).find(
      (cookie) => cookie.name === "vestyy_store_id",
    )?.value,
  ).toBe(stores[0].id)
  await trigger.click()
  await panel.getByRole("button", { name: /Coral Closet/ }).click()
  await expect(
    page.getByRole("dialog", { name: en.accountSwitch.title, exact: true }),
  ).toContainText("Sage Studio")
  await expect(
    page.getByRole("dialog", { name: en.accountSwitch.title, exact: true }),
  ).toContainText("Coral Closet")
  await page
    .getByRole("dialog", { name: en.accountSwitch.title, exact: true })
    .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
    .click()
  await expect
    .poll(
      async () =>
        (await page.context().cookies()).find(
          (c) => c.name === "vestyy_store_id",
        )?.value,
    )
    .toBe(stores[1].id)
  await expect(trigger).toContainText("Coral Closet")
  await trigger.click()
  await panel
    .getByRole("button", { name: en.proOnboarding.personalAccount })
    .click()
  await expect(
    page.getByRole("dialog", { name: en.accountSwitch.title, exact: true }),
  ).toContainText("Coral Closet")
  await page
    .getByRole("dialog", { name: en.accountSwitch.title, exact: true })
    .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
    .click()
  await expect
    .poll(async () =>
      (await page.context().cookies()).some(
        (c) => c.name === "vestyy_store_id",
      ),
    )
    .toBe(false)
})

test("store dropdown supports keyboard dismissal and management links", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await session(page, request, true)
  await page.goto("/")
  const trigger = page
    .locator("header")
    .getByRole("button", { name: en.header.switchStore, exact: true })
  await trigger.focus()
  await page.keyboard.press("Enter")
  const panel = page.getByRole("region", {
    name: en.header.switchStore,
    exact: true,
  })
  await expect(
    panel.getByRole("button", { name: en.proOnboarding.personalAccount }),
  ).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await trigger.click()
  await panel.getByRole("link", { name: en.proUpgrade.continue }).click()
  await expect(page).toHaveURL("/stores")
  await trigger.click()
  await panel
    .getByRole("link", { name: en.proOnboarding.createStore, exact: true })
    .click()
  await expect(page).toHaveURL("/stores/new")
})

test("mobile store selection expands within the navigation drawer", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { stores } = await session(page, request)
  await page.goto("/")
  await page.locator("#header-mobile-toggle").click()
  const menu = page.locator("#header-mobile-menu")
  await menu
    .getByRole("button", { name: en.header.switchStore, exact: true })
    .click()
  const panel = menu.getByRole("region", {
    name: en.header.switchStore,
    exact: true,
  })
  await expect(panel.getByRole("button", { name: /Sage Studio/ })).toBeVisible()
  await panel.getByRole("button", { name: /Sage Studio/ }).click()
  await page
    .getByRole("dialog", { name: en.accountSwitch.title, exact: true })
    .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
    .click()
  await expect
    .poll(
      async () =>
        (await page.context().cookies()).find(
          (c) => c.name === "vestyy_store_id",
        )?.value,
    )
    .toBe(stores[0].id)
  await expect(menu).not.toBeVisible()
  await page.locator("#header-mobile-toggle").click()
  await menu
    .getByRole("button", { name: en.header.switchStore, exact: true })
    .click()
  await panel.getByRole("button", { name: /Sage Studio/ }).click()
  await expect(page).toHaveURL(`/stores/${stores[0].slug}`)
  await expect(menu).not.toBeVisible()
  await expect(
    page.getByRole("dialog", { name: en.accountSwitch.title, exact: true }),
  ).toHaveCount(0)
  expect(
    (await page.context().cookies()).find(
      (cookie) => cookie.name === "vestyy_store_id",
    )?.value,
  ).toBe(stores[0].id)
})

test("revoked store access keeps the current identity and shows an error", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  const { token } = await session(page, request)
  await page.goto("/")
  await page
    .locator("header")
    .getByRole("button", { name: en.header.switchStore, exact: true })
    .click()
  const panel = page.getByRole("region", {
    name: en.header.switchStore,
    exact: true,
  })
  await expect(panel.getByRole("button", { name: /Sage Studio/ })).toBeVisible()
  await request.post("http://localhost:8081/__test/store-access", {
    data: { token, stores: [] },
  })
  await panel.getByRole("button", { name: /Sage Studio/ }).click()
  await page
    .getByRole("dialog", { name: en.accountSwitch.title, exact: true })
    .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
    .click()
  await expect(
    page
      .getByRole("dialog", { name: en.accountSwitch.title, exact: true })
      .getByRole("alert"),
  ).toHaveText(en.accountSwitch.error)
  expect(
    (await page.context().cookies()).some((c) => c.name === "vestyy_store_id"),
  ).toBe(false)
  await expect(page).toHaveURL("/")
})

test("the footer stays at the bottom while store setup loads", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 1100 })
  await session(page, request)
  let release: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/stores", async (route) => {
    if (route.request().method() === "POST") {
      await pending
    }
    await route.continue()
  })
  try {
    await page.goto("/stores", { waitUntil: "domcontentloaded" })
    await expect(
      page.locator("main").getByRole("status", { name: en.common.loading }),
    ).toBeVisible()
    const footer = await page.getByRole("contentinfo").boundingBox()
    expect(footer).not.toBeNull()
    expect(Math.abs(footer!.y + footer!.height - 1100)).toBeLessThan(2)
  } finally {
    release()
  }
  await expect(
    page.getByRole("heading", { name: en.proOnboarding.selectTitle }),
  ).toBeVisible()
})
