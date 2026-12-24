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
      profileImageKey: `${randomUUID()}/stores/${randomUUID()}/profile/${randomUUID()}.png`,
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
      name: "vestio_display_name",
      value: encodeURIComponent(
        JSON.stringify({ firstName: "Personal", lastName: "User" }),
      ),
      domain: "localhost",
      path: "/",
    },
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
  await page.route("https://**/users/**/stores/**/profile/**", (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j/1sAAAAASUVORK5CYII=",
        "base64",
      ),
    }),
  )
  await page.goto("/welcome")
  const trigger = page
    .locator("header")
    .getByRole("button", { name: en.header.switchStore, exact: true })
  const panel = page.getByRole("region", {
    name: en.header.switchStore,
    exact: true,
  })
  await trigger.click()
  await expect(page).toHaveURL("/welcome")
  await expect(
    panel.getByRole("button", { name: "Personal User" }),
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
  await expect(confirmation).toContainText("Personal User")
  await expect(confirmation).toContainText("Sage Studio")
  await expect(confirmation.getByRole("note")).toContainText(
    "You’ll act as Sage Studio for all marketplace actions",
  )
  await expect(confirmation.getByRole("note")).toContainText(
    "listings, offers and messages, until you switch again.",
  )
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
  const account = page.locator('header [data-tour="account"]:visible')
  await expect(account).toHaveAttribute("aria-label", "Sage Studio")
  await expect(account.locator('[data-slot="avatar-image"]')).toHaveAttribute(
    "src",
    new RegExp(stores[0].profileImageKey),
  )
  await account.click()
  const accountMenu = page.locator(
    `[id="${await account.getAttribute("aria-controls")}"]`,
  )
  await expect(accountMenu).toContainText("Sage Studio")
  await expect(page.locator('header a[href="/favorites"]')).toHaveCount(0)
  await expect(
    accountMenu.getByRole("link", {
      name: en.storeSettings.viewProfile,
      exact: true,
    }),
  ).toHaveAttribute("href", `/stores/${stores[0].slug}`)
  await expect(
    accountMenu.getByRole("link", {
      name: en.storeSettings.title,
      exact: true,
    }),
  ).toHaveAttribute("href", `/stores/${stores[0].slug}/settings`)
  await expect(
    accountMenu.getByRole("button", {
      name: en.userMenu.preferences,
      exact: true,
    }),
  ).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(account).toBeFocused()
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
  await expect(account).toHaveAttribute("aria-label", "Coral Closet")
  await expect(account.locator('[data-slot="avatar-fallback"]')).toHaveText("C")
  await trigger.click()
  await panel.getByRole("button", { name: "Personal User" }).click()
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
  await expect(account).toHaveAttribute("aria-label", en.userMenu.account)
  await expect(account.locator('[data-slot="avatar-fallback"]')).toHaveText(
    "PU",
  )
  await account.click()
  const personalMenu = page.locator(
    `[id="${await account.getAttribute("aria-controls")}"]`,
  )
  await expect(personalMenu).toContainText("Personal User")
  await expect(
    personalMenu.getByRole("link", { name: en.header.favorites, exact: true }),
  ).toBeVisible()
  await expect(
    page.locator('header nav a[href="/favorites"]').first(),
  ).toBeVisible()
  await expect(
    personalMenu.getByRole("link", { name: en.userMenu.profile, exact: true }),
  ).toHaveAttribute("href", "/profile")
  await expect(
    personalMenu.getByRole("button", {
      name: en.userMenu.preferences,
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    personalMenu.getByRole("link", {
      name: en.storeSettings.title,
      exact: true,
    }),
  ).toHaveCount(0)
})

test("store dropdown supports keyboard dismissal and management links", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await session(page, request, true)
  await page.goto("/welcome")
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
    panel.getByRole("button", { name: "Personal User" }),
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
  await page.goto("/welcome")
  await page.locator("#header-mobile-toggle:visible").click()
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
  await Promise.all([
    page.waitForEvent(
      "framenavigated",
      (frame) =>
        frame === page.mainFrame() &&
        new URL(frame.url()).pathname === "/welcome",
    ),
    page
      .getByRole("dialog", { name: en.accountSwitch.title, exact: true })
      .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
      .click(),
  ])
  await expect
    .poll(
      async () =>
        (await page.context().cookies()).find(
          (c) => c.name === "vestyy_store_id",
        )?.value,
    )
    .toBe(stores[0].id)
  await expect(menu).not.toBeVisible()
  await expect(
    page
      .locator("#header-mobile-toggle:visible")
      .getByRole("img", { name: en.storeProfile.profilePicture, exact: true }),
  ).toBeVisible()
  await page.locator("#header-mobile-toggle:visible").click()
  const account = menu.locator('[data-tour="account"]')
  await expect(account).toContainText("Sage Studio")
  await expect(
    menu.getByRole("link", { name: en.storeSettings.viewProfile, exact: true }),
  ).toHaveAttribute("href", `/stores/${stores[0].slug}`)
  await expect(
    menu.getByRole("link", { name: en.storeSettings.title, exact: true }),
  ).toHaveAttribute("href", `/stores/${stores[0].slug}/settings`)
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
  await page.goto("/welcome")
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
  await expect(page).toHaveURL("/welcome")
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

for (const { locale, dictionary, mobile } of [
  { locale: "fr", dictionary: fr, mobile: false },
  { locale: "ar", dictionary: ar, mobile: true },
]) {
  test(`${locale} account menu follows the active store and restores personal mode`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize(
      mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
    )
    const { stores } = await session(page, request)
    await page.context().addCookies([
      { name: "vestio_locale", value: locale, domain: "localhost", path: "/" },
      {
        name: "vestyy_store_id",
        value: stores[1].id,
        domain: "localhost",
        path: "/",
        httpOnly: true,
      },
    ])
    await page.goto("/welcome")
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      locale === "ar" ? "rtl" : "ltr",
    )
    if (mobile) await page.locator("#header-mobile-toggle:visible").click()
    const root = mobile
      ? page.locator("#header-mobile-menu")
      : page.locator("header")
    const account = root.locator('[data-tour="account"]:visible')
    if (mobile) await expect(account).toContainText(stores[1].shopName)
    else await expect(account).toHaveAttribute("aria-label", stores[1].shopName)
    await expect(page.locator('header a[href="/favorites"]')).toHaveCount(0)
    if (!mobile) await account.click()
    await expect(
      root.getByRole("link", {
        name: dictionary.storeSettings.viewProfile,
        exact: true,
      }),
    ).toHaveAttribute("href", `/stores/${stores[1].slug}`)
    await expect(
      root.getByRole("link", {
        name: dictionary.storeSettings.title,
        exact: true,
      }),
    ).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
    if (!mobile) await account.click()
    await root
      .getByRole("button", { name: dictionary.header.switchStore, exact: true })
      .click()
    await root
      .getByRole("button", {
        name: "Personal User",
        exact: true,
      })
      .click()
    const confirmation = page.getByRole("dialog", {
      name: dictionary.accountSwitch.title,
      exact: true,
    })
    await expect(confirmation.getByRole("note")).toContainText("Personal User")
    await expect(confirmation.getByRole("note")).toContainText(
      locale === "ar"
        ? "إلى أن تبدّل الحساب مجدداً"
        : "jusqu’au prochain changement de compte",
    )
    await Promise.all([
      page.waitForEvent(
        "framenavigated",
        (frame) =>
          frame === page.mainFrame() &&
          new URL(frame.url()).pathname === "/welcome",
      ),
      page
        .getByRole("dialog", {
          name: dictionary.accountSwitch.title,
          exact: true,
        })
        .getByRole("button", {
          name: dictionary.accountSwitch.confirm,
          exact: true,
        })
        .click(),
    ])
    await expect(page).toHaveURL("/welcome")
    await expect
      .poll(async () =>
        (await page.context().cookies()).some(
          (cookie) => cookie.name === "vestyy_store_id",
        ),
      )
      .toBe(false)
    if (mobile) {
      await expect(page.locator("#header-mobile-menu")).not.toBeVisible()
      await page.locator("#header-mobile-toggle:visible").click()
    }
    if (mobile) await expect(account).toContainText("Personal User")
    else
      await expect(account).toHaveAttribute(
        "aria-label",
        dictionary.userMenu.account,
      )
    await expect(account.locator('[data-slot="avatar-fallback"]')).toHaveText(
      "PU",
    )
    if (!mobile) await account.click()
    await expect(
      root.getByRole("link", {
        name: dictionary.userMenu.profile,
        exact: true,
      }),
    ).toHaveAttribute("href", "/profile")
    await expect(
      root.getByRole("button", {
        name: dictionary.userMenu.preferences,
        exact: true,
      }),
    ).toBeVisible()
  })
}
