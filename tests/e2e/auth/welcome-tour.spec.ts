import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type Page,
  type APIRequestContext,
} from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import ar from "../../../src/i18n/dictionaries/ar"

async function session(
  page: Page,
  request: APIRequestContext,
  accountType = "REGULAR",
  locale = "en",
) {
  const token = `tour-${randomUUID()}`
  await request.post("http://localhost:8081/__test/store-access", {
    data: {
      token,
      accountType,
      tour: { regularCompleted: false, proCompleted: false },
    },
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
      value: accountType,
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
    { name: "vestio_locale", value: locale, domain: "localhost", path: "/" },
  ])
  return token
}

async function saved(request: APIRequestContext, token: string, key: string) {
  await expect
    .poll(async () => {
      const response = await request.get(
        "http://localhost:8081/api/profile/tour",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      )
      return (await response.json())[key]
    })
    .toBe(true)
}

test("regular guide supports Next, Back, durable completion and menu replay", async ({
  page,
  request,
  browser,
}) => {
  const token = await session(page, request)
  await page.goto("/")
  const dialog = page.getByRole("dialog")
  await expect(
    dialog.getByRole("heading", { name: en.welcomeTour.welcome.title }),
  ).toBeVisible()
  await dialog
    .getByRole("button", { name: en.welcomeTour.next, exact: true })
    .click()
  await expect(
    dialog.getByRole("heading", { name: en.welcomeTour.browse.title }),
  ).toBeVisible()
  await dialog
    .getByRole("button", { name: en.welcomeTour.back, exact: true })
    .click()
  await expect(
    dialog.getByRole("heading", { name: en.welcomeTour.welcome.title }),
  ).toBeVisible()
  for (let i = 0; i < 3; i++)
    await dialog
      .getByRole("button", { name: en.welcomeTour.next, exact: true })
      .click()
  await expect(
    dialog.getByRole("heading", { name: en.welcomeTour.messages.title }),
  ).toBeVisible()
  for (const step of ["selectStore", "switchAccount"] as const) {
    await dialog
      .getByRole("button", { name: en.welcomeTour.next, exact: true })
      .click()
    await expect(
      dialog.getByRole("heading", { name: en.welcomeTour[step].title }),
    ).toBeVisible()
    await expect(dialog).toContainText(en.welcomeTour[step].description)
  }
  await dialog
    .getByRole("button", { name: en.welcomeTour.finishRegular })
    .click()
  await expect(dialog).toHaveCount(0)
  await saved(request, token, "regularCompleted")
  await page.reload()
  await expect(page.locator("header:visible")).toBeVisible()
  await expect(dialog).toHaveCount(0)
  await page
    .locator("header:visible")
    .getByRole("button", { name: en.userMenu.account, exact: true })
    .click()
  await page
    .getByRole("button", { name: en.welcomeTour.replay, exact: true })
    .click()
  await expect(
    dialog.getByRole("heading", { name: en.welcomeTour.welcome.title }),
  ).toBeVisible()
  await dialog
    .getByRole("button", { name: en.welcomeTour.skip, exact: true })
    .click()
  // A fresh browser has no localStorage completion marker; the account save still applies.
  const context = await browser.newContext()
  await context.addCookies(await page.context().cookies())
  const other = await context.newPage()
  await other.goto("http://localhost:3100/")
  await expect(other.locator("header:visible")).toBeVisible()
  await other
    .locator("header:visible")
    .getByRole("button", { name: en.userMenu.account, exact: true })
    .click()
  await expect(
    other.getByRole("button", { name: en.welcomeTour.replay, exact: true }),
  ).toBeVisible()
  await expect(other.getByRole("dialog")).toHaveCount(0)
  await context.close()
})

test("Pro guide covers store creation, profile, switching and team", async ({
  page,
  request,
}) => {
  const token = await session(page, request, "PRO")
  await page.goto("/")
  const dialog = page.getByRole("dialog")
  for (const step of [
    "proWelcome",
    "createStore",
    "storeProfile",
    "selectStore",
    "switchAccount",
    "team",
  ] as const) {
    await expect(
      dialog.getByRole("heading", { name: en.welcomeTour[step].title }),
    ).toBeVisible()
    await expect(dialog).toContainText(en.welcomeTour[step].description)
    if (step !== "team")
      await dialog
        .getByRole("button", { name: en.welcomeTour.next, exact: true })
        .click()
  }
  await page.screenshot({ path: "/tmp/vestyy-pro-tour.png" })
  await dialog
    .getByRole("button", { name: en.welcomeTour.finishPro, exact: true })
    .click()
  await expect(page).toHaveURL("/stores")
  await expect(dialog).toHaveCount(0)
  await saved(request, token, "proCompleted")
})

test("upgrading offers a separate Pro guide and accounts remain independent", async ({
  page,
  request,
}) => {
  const token = await session(page, request)
  await page.goto("/")
  await page
    .getByRole("dialog")
    .getByRole("button", { name: en.welcomeTour.skip, exact: true })
    .click()
  await saved(request, token, "regularCompleted")
  await request.post("http://localhost:8081/api/profile/upgrade-to-pro", {
    headers: { Authorization: `Bearer ${token}` },
  })
  await page.reload()
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: en.welcomeTour.proWelcome.title }),
  ).toBeVisible()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: en.common.close, exact: true })
    .click()
  await saved(request, token, "proCompleted")
  await session(page, request)
  await page.reload()
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: en.welcomeTour.welcome.title }),
  ).toBeVisible()
})

test("Arabic mobile guide fits the screen and remains dismissible without storage", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Storage disabled")
    }
  })
  const token = await session(page, request, "PRO", "ar")
  await page.goto("/")
  const dialog = page.locator("[data-onboarding-tour] [role=dialog]")
  await expect(
    dialog.getByRole("heading", { name: ar.welcomeTour.proWelcome.title }),
  ).toBeVisible()
  await dialog
    .getByRole("button", { name: ar.welcomeTour.next, exact: true })
    .click()
  await dialog
    .getByRole("button", { name: ar.welcomeTour.back, exact: true })
    .click()
  for (const step of [
    "createStore",
    "storeProfile",
    "selectStore",
    "switchAccount",
  ] as const) {
    await dialog
      .getByRole("button", { name: ar.welcomeTour.next, exact: true })
      .click()
    await expect(
      dialog.getByRole("heading", { name: ar.welcomeTour[step].title }),
    ).toBeVisible()
    await expect(dialog).toContainText(ar.welcomeTour[step].description)
    const box = await dialog.boundingBox()
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual(844)
  }
  await page.screenshot({ path: "/tmp/vestyy-tour-mobile-ar.png" })
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  await dialog
    .getByRole("button", { name: ar.welcomeTour.skip, exact: true })
    .click()
  await expect(dialog).toHaveCount(0)
  await saved(request, token, "proCompleted")
})

test("signed-out visitors do not see an account guide", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("header:visible")).toBeVisible()
  await expect(page.locator("[data-onboarding-tour]")).toHaveCount(0)
})

test("a pending store invitation takes priority over the welcome guide", async ({
  page,
  request,
}) => {
  const ownerToken = `tour-owner-${randomUUID()}`
  const userId = randomUUID()
  const storeId = randomUUID()
  const email = `tour-invited-${randomUUID()}@example.com`
  await request.post("http://localhost:8081/__test/store-access", {
    data: {
      token: ownerToken,
      userId,
      accountType: "PRO",
      stores: [
        {
          id: storeId,
          ownerId: userId,
          slug: `tour-${storeId}`,
          shopName: "Tour Studio",
          role: "OWNER",
        },
      ],
    },
  })
  const token = await session(page, request)
  // Preserve the recipient's identity and fresh guide while supplying an invitation email.
  const recipient = await request.get("http://localhost:8081/api/profile", {
    headers: { Authorization: `Bearer ${token}` },
  })
  const user = await recipient.json()
  await request.post("http://localhost:8081/__test/store-access", {
    data: {
      token,
      userId: user.id,
      email,
      tour: { regularCompleted: false, proCompleted: false },
    },
  })
  const invite = await request.post(
    `http://localhost:8081/api/account/stores/${storeId}/invitations`,
    {
      headers: { Authorization: `Bearer ${ownerToken}` },
      data: { email, type: "MANAGER" },
    },
  )
  expect(invite.ok()).toBe(true)
  await page.goto("/")
  const invitation = page.getByRole("dialog", {
    name: en.storeInvitations.title,
    exact: true,
  })
  await expect(invitation).toBeVisible()
  await expect(page.locator("[data-onboarding-tour]")).toHaveCount(0)
  await invitation
    .getByRole("button", { name: en.storeInvitations.decline, exact: true })
    .click()
  await expect(invitation).toHaveCount(0)
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: en.welcomeTour.welcome.title }),
  ).toBeVisible()
})

async function spotlight(page: Page, target: string) {
  await expect
    .poll(async () => {
      const control = await page
        .locator(
          target === "select-store"
            ? '[data-tour="select-store"][aria-pressed="false"]:visible'
            : `[data-tour="${target}"]:visible`,
        )
        .first()
        .boundingBox()
      const highlight = await page
        .locator("[data-tour-highlight]")
        .boundingBox()
      if (!control || !highlight) return false
      return (
        Math.abs(highlight.x - Math.max(6, control.x - 5)) < 3 &&
        Math.abs(highlight.width - control.width - 10) < 3
      )
    })
    .toBe(true)
}

for (const mobile of [false, true]) {
  test(`Pro tour points to actual store actions and traps keyboard focus (${
    mobile ? "mobile" : "desktop"
  })`, async ({ page, request }) => {
    await page.setViewportSize({
      width: mobile ? 390 : 1440,
      height: mobile ? 844 : 1000,
    })
    const token = await session(page, request, "PRO")
    const id = randomUUID(),
      userId = randomUUID()
    await request.post("http://localhost:8081/__test/store-access", {
      data: {
        token,
        userId,
        accountType: "PRO",
        stores: [
          {
            id,
            ownerId: userId,
            slug: `guided-${id}`,
            shopName: "Guided Studio",
            includeLocation: false,
            role: "OWNER",
          },
          {
            id: randomUUID(),
            ownerId: userId,
            slug: `second-${id}`,
            shopName: "Second Studio",
            includeLocation: false,
            role: "OWNER",
          },
        ],
        tour: { regularCompleted: false, proCompleted: false },
      },
    })
    await page.context().addCookies([
      {
        name: "vestyy_store_id",
        value: id,
        domain: "localhost",
        path: "/",
        httpOnly: true,
      },
    ])
    await page.goto("/")
    const dialog = page.locator("[data-onboarding-tour] [role=dialog]")
    for (const target of [
      "stores",
      "create-store",
      "store-profile",
      "select-store",
      "personal-account",
      "store-team",
    ]) {
      await expect(dialog).toBeVisible()
      await spotlight(page, target)
      const box = await dialog.boundingBox()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(mobile ? 390 : 1440)
      expect(box!.y).toBeGreaterThanOrEqual(0)
      expect(box!.y + box!.height).toBeLessThanOrEqual(mobile ? 844 : 1000)
      if (target !== "store-team")
        await dialog
          .getByRole("button", { name: en.welcomeTour.next, exact: true })
          .click()
    }
    expect(
      (await page.context().cookies()).find(
        (cookie) => cookie.name === "vestyy_store_id",
      )?.value,
    ).toBe(id)
    const last = dialog.getByRole("button", {
      name: en.welcomeTour.finishPro,
      exact: true,
    })
    await last.focus()
    await page.keyboard.press("Tab")
    await expect(
      dialog.getByRole("button", { name: en.common.close, exact: true }),
    ).toBeFocused()
    await page.screenshot({
      path: `/tmp/vestyy-guided-tour-${mobile ? "mobile" : "desktop"}.png`,
    })
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-onboarding-tour]")).toHaveCount(0)
    if (mobile) {
      await expect(page.locator("#header-mobile-menu")).toHaveCount(0)
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden")
    } else
      await expect(
        page.locator('[data-tour="stores"]:visible').first(),
      ).toHaveAttribute("aria-expanded", "false")
  })
}

test("regular mobile tour includes store selection and returning to the personal account", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await session(page, request)
  await page.goto("/")
  const dialog = page.locator("[data-onboarding-tour] [role=dialog]")
  for (const target of [
    "account",
    "browse",
    "sell",
    "messages",
    "stores",
    "personal-account",
  ]) {
    await expect(dialog).toBeVisible()
    await spotlight(page, target)
    if (target !== "personal-account")
      await dialog
        .getByRole("button", { name: en.welcomeTour.next, exact: true })
        .click()
  }
  await dialog
    .getByRole("button", { name: en.welcomeTour.finishRegular, exact: true })
    .click()
  await expect(page.locator("[data-onboarding-tour]")).toHaveCount(0)
  await expect(page.locator("#header-mobile-menu")).toHaveCount(0)
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden")
})
