import { expect, test } from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import ar from "../../../src/i18n/dictionaries/ar"
import { setupAuthenticatedSession } from "../../helpers/api-mock"

test.use({ viewport: { width: 1440, height: 900 } })

test("header tooltips support hover, keyboard focus, dismissal and navigation", async ({
  page,
}) => {
  await setupAuthenticatedSession(page)
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/")
  const header = page.locator("header")
  const favorites = header.getByRole("link", {
    name: en.header.favorites,
    exact: true,
  })
  const controls = [
    {
      trigger: header.locator("[data-offers-trigger]"),
      label: en.offers.title,
    },
    { trigger: favorites, label: en.header.favorites },
    { trigger: header.locator("[data-chat-trigger]"), label: en.chats.title },
    {
      trigger: header.locator("[data-notifications-trigger]"),
      label: en.notifications.title,
    },
    {
      trigger: header.getByRole("button", {
        name: en.userMenu.account,
        exact: true,
      }),
      label: en.userMenu.account,
    },
    {
      trigger: header.getByRole("button", {
        name: en.header.switchStore,
        exact: true,
      }),
      label: en.header.switchStore,
    },
    {
      trigger: header.getByRole("button", {
        name: en.common.language,
        exact: true,
      }),
      label: en.common.language,
    },
  ]
  for (const { trigger, label } of controls) {
    await trigger.hover()
    await expect(page.locator('[data-slot="tooltip-content"]')).toBeVisible()
    await expect(page.getByRole("tooltip")).toHaveText(label)
    await expect(trigger).not.toHaveAttribute("title")
    await page.keyboard.press("Escape")
    await expect(page.getByRole("tooltip")).toHaveCount(0)
  }
  await favorites.focus()
  await expect(page.getByRole("tooltip")).toHaveText(en.header.favorites)
  await page.keyboard.press("Escape")
  await favorites.click()
  await expect(page).toHaveURL("/favorites")
})

for (const [locale, messages] of Object.entries({ en, ar })) {
  test(`stores stay labelled and search expands without overlapping navigation (${locale})`, async ({
    page,
  }) => {
    await setupAuthenticatedSession(page)
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    await page.goto("/")
    const header = page.locator("header")
    const stores = header.getByRole("button", {
      name: messages.header.switchStore,
      exact: true,
    })
    await expect(
      stores.getByText(messages.header.switchStore, { exact: true }),
    ).toBeVisible()
    const input = header.getByRole("searchbox", {
      name: messages.header.searchAria,
      exact: true,
    })
    await page.evaluate(() => document.fonts.ready)
    const before = (await input.boundingBox())!
    if (locale === "en")
      await page.screenshot({
        path: "/tmp/vestyy-header-normal.png",
        clip: { x: 0, y: 0, width: 1440, height: 190 },
      })
    await input.focus()
    await expect(
      header.locator("[data-header-search-actions]"),
    ).toHaveAttribute("aria-hidden", "true")
    await expect(
      header.locator("[data-header-search-actions]"),
    ).toHaveAttribute("inert", "")
    await expect
      .poll(async () => (await input.boundingBox())!.width)
      .toBeGreaterThan(before.width + 36)
    const expanded = (await input.boundingBox())!
    const navigation = (await header
      .getByRole("navigation", {
        name: messages.header.mainActionsAria,
        exact: true,
      })
      .boundingBox())!
    if (locale === "ar")
      expect(expanded.x).toBeGreaterThanOrEqual(navigation.x + navigation.width)
    else expect(expanded.x + expanded.width).toBeLessThanOrEqual(navigation.x)
    if (locale === "en")
      await page.screenshot({
        path: "/tmp/vestyy-header-focused.png",
        clip: { x: 0, y: 0, width: 1440, height: 190 },
      })
    await header
      .getByRole("link", { name: messages.header.homeAria, exact: true })
      .focus()
    await expect(
      header.locator("[data-header-search-actions]"),
    ).toHaveAttribute("aria-hidden", "false")
    await expect
      .poll(async () =>
        Math.abs((await input.boundingBox())!.width - before.width),
      )
      .toBeLessThan(2)
  })
}

test("search expansion respects reduced-motion preferences", async ({
  page,
}) => {
  await setupAuthenticatedSession(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/")
  await expect(
    page
      .locator("header")
      .getByRole("button", { name: en.header.switchStore, exact: true }),
  ).toBeVisible()
  const input = page
    .locator("header")
    .getByRole("searchbox", { name: en.header.searchAria, exact: true })
  const before = (await input.boundingBox())!
  await input.focus()
  await expect
    .poll(async () => (await input.boundingBox())!.width)
    .toBeGreaterThan(before.width + 36)
  const transition = await page
    .locator("header [data-header-search-actions]")
    .evaluate((element) => getComputedStyle(element).transitionProperty)
  expect(transition).toBe("none")
})
