import { expect, test } from "@playwright/test"
import { setupAuthenticatedSession } from "../../helpers/api-mock"

for (const authenticated of [false, true]) {
  test(`initial ${
    authenticated ? "home" : "welcome"
  } listings are real server-rendered HTML`, async ({ page }) => {
    if (authenticated) await setupAuthenticatedSession(page)
    const response = await page.request.get(authenticated ? "/" : "/welcome")
    expect(response.ok()).toBe(true)
    const html = await response.text()
    if (!authenticated) {
      const categoryLinks = await page.evaluate((source) => {
        const document = new DOMParser().parseFromString(source, "text/html")
        return document.querySelectorAll('a[href^="/categories/"]').length
      }, html)
      expect(categoryLinks).toBeGreaterThan(0)
    }
    const listings = await page.evaluate((source) => {
      const document = new DOMParser().parseFromString(source, "text/html")
      return [...document.querySelectorAll("article")].map((article) => ({
        title: article.querySelector("h3")?.textContent,
        href: article
          .querySelector('a[href^="/listings/"]')
          ?.getAttribute("href"),
      }))
    }, html)
    expect(listings.length).toBeGreaterThan(0)
    expect(listings.every((listing) => listing.title && listing.href)).toBe(
      true,
    )
  })
}

test("welcome hydrates its initial listings without a browser Server Action", async ({
  page,
}) => {
  const actions: string[] = []
  page.on("request", (request) => {
    if (request.headers()["next-action"]) actions.push(request.url())
  })
  await page.goto("/welcome")
  await expect(page.locator("main #shop article").first()).toBeVisible()
  await page.waitForLoadState("networkidle")
  expect(actions).toEqual([])
})

test("session refresh leaves public listings, search and categories visible", async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: "vestio_authenticated",
      value: "1",
      domain: "localhost",
      path: "/",
    },
    {
      name: "vestio_refresh_token",
      value: "mock-refresh-token",
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
  ])
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let refreshing = false
  const privateReads: string[] = []
  page.on("request", (request) => {
    if (request.headers()["next-action"]) privateReads.push(request.url())
  })
  await page.route("**/api/auth/session", async (route) => {
    refreshing = true
    await gate
    await route.continue()
  })
  try {
    await page.goto("/welcome")
    await expect.poll(() => refreshing).toBe(true)
    await expect(page.locator("main #shop article").first()).toBeVisible()
    await expect(
      page.locator("header:visible input[type=search]"),
    ).toBeVisible()
    await expect(
      page.locator('header nav a[href="/categories/women"]').first(),
    ).toBeVisible()
    await expect(
      page.locator("header [data-header-user-loading]:visible"),
    ).toBeVisible()
    expect(privateReads).toEqual([])
  } finally {
    release()
  }
  await expect(
    page.locator("header [data-header-user-loading]:visible"),
  ).toHaveCount(0)
  await expect
    .poll(
      async () =>
        (await context.cookies()).find(
          (cookie) => cookie.name === "vestio_token",
        )?.value,
    )
    .toBe("refreshed-access-token")
  await expect(page.locator("main #shop article").first()).toBeVisible()
})

for (const width of [1440, 390]) {
  test(`header account loading stays separate from categories and content at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await setupAuthenticatedSession(page)
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    let reads = 0
    await page.route("**/api/account/identity", async (route) => {
      reads++
      await gate
      await route.continue()
    })
    try {
      await page.goto("/")
      await expect(page.locator("main article").first()).toBeVisible()
      await expect(
        page.locator("header [data-header-user-loading]:visible").first(),
      ).toBeVisible()
      await expect(
        page.locator('header nav a[href="/categories/women"]').first(),
      ).toBeVisible()
      await expect(
        page.locator("header [data-header-categories-loading]:visible"),
      ).toHaveCount(0)
      expect(reads).toBe(1)
      if (width < 1024) {
        await page.locator("#header-mobile-toggle:visible").click()
        await expect(
          page
            .getByRole("dialog")
            .locator("[data-header-user-loading]")
            .first(),
        ).toBeVisible()
      }
    } finally {
      release()
    }
    await expect(
      page.locator("header [data-header-user-loading]:visible"),
    ).toHaveCount(0)
    expect(reads).toBe(1)
  })
}

test("category loading leaves guest actions, search and listings usable", async ({
  page,
}) => {
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/api/catalog/categories", async (route) => {
    await gate
    await route.continue()
  })
  try {
    await page.goto("/welcome")
    await expect(
      page.locator("header [data-header-categories-loading]:visible"),
    ).toBeVisible()
    await expect(page.locator('header a[href="/auth"]').first()).toBeVisible()
    await expect(
      page.locator("header [data-header-user-loading]:visible"),
    ).toHaveCount(0)
    await expect(page.locator("main #shop article").first()).toBeVisible()
    await expect(
      page.locator("header:visible input[type=search]"),
    ).toBeVisible()
  } finally {
    release()
  }
  await expect(
    page.locator("header [data-header-categories-loading]:visible"),
  ).toHaveCount(0)
})

test("a rejected session refresh keeps public content and restores guest actions", async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: "vestio_authenticated",
      value: "1",
      domain: "localhost",
      path: "/",
    },
    {
      name: "vestio_refresh_token",
      value: "expired-refresh",
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
  ])
  await page.route("**/api/auth/session", async (route) => {
    await context.clearCookies({ name: "vestio_authenticated" })
    await context.clearCookies({ name: "vestio_refresh_token" })
    await route.fulfill({ status: 401 })
  })
  await page.goto("/welcome")
  await expect(page.locator("main #shop article").first()).toBeVisible()
  await expect(
    page.locator('header:visible a[href="/auth"]').first(),
  ).toBeVisible()
  await expect(
    page.locator("header [data-header-user-loading]:visible"),
  ).toHaveCount(0)
  await expect(page).toHaveURL(/\/welcome$/)
})

test("account identity errors retry in the header without hiding listings", async ({
  page,
}) => {
  await setupAuthenticatedSession(page)
  let reads = 0
  await page.route("**/api/account/identity", async (route) => {
    if (++reads === 1)
      await route.fulfill({
        json: {
          success: false,
          error: {
            timestamp: new Date().toISOString(),
            status: 503,
            error: "ERR_UNAVAILABLE",
            message: "Retry",
            path: "/api/profile",
            validationErrors: [],
          },
        },
      })
    else await route.continue()
  })
  await page.goto("/")
  await expect(page.locator("main article").first()).toBeVisible()
  await page
    .locator("header:visible")
    .getByRole("button", { name: "Réessayer", exact: true })
    .click()
  await expect(
    page
      .locator("header:visible")
      .getByRole("button", { name: "Mon compte", exact: true }),
  ).toBeVisible()
  expect(reads).toBe(2)
})

test("an old account identity response cannot replace the current session", async ({
  page,
}) => {
  await setupAuthenticatedSession(page)
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let reads = 0
  const identity = (firstName: string) => ({
    success: true,
    data: {
      header: {
        accountType: "REGULAR",
        storeName: null,
        storeId: null,
        storeRole: null,
        activeStore: null,
        displayName: { firstName, lastName: "Account" },
      },
      telemetry: {},
    },
  })
  await page.route("**/api/account/identity", async (route) => {
    const current = ++reads
    if (current === 1) await gate
    await route.fulfill({
      json: identity(current === 1 ? "Previous" : "Current"),
    })
  })
  try {
    await page.goto("/")
    await expect.poll(() => reads).toBe(1)
    await page.evaluate(() =>
      window.dispatchEvent(new Event("vestio:auth-changed")),
    )
    await expect.poll(() => reads).toBe(2)
    const account = page
      .locator("header:visible")
      .getByRole("button", { name: "Mon compte", exact: true })
    await account.click()
    await expect(page.locator("header:visible")).toContainText(
      "Current Account",
    )
    release()
    await page.waitForLoadState("networkidle")
    await expect(page.locator("header:visible")).toContainText(
      "Current Account",
    )
    await expect(page.locator("header:visible")).not.toContainText(
      "Previous Account",
    )
  } finally {
    release()
  }
})

test("an unauthorized account read restores guest controls without hiding public listings", async ({
  page,
  context,
}) => {
  await setupAuthenticatedSession(page)
  await page.route("**/api/account/identity", async (route) => {
    await context.clearCookies()
    await route.fulfill({
      json: {
        success: false,
        error: {
          timestamp: new Date().toISOString(),
          status: 401,
          error: "ERR_UNAUTHORIZED",
          message: "Expired session",
          path: "/api/profile",
          validationErrors: [],
        },
      },
    })
  })
  await page.goto("/welcome")
  await expect(page.locator("main #shop article").first()).toBeVisible()
  await expect(
    page.locator('header:visible a[href="/auth"]').first(),
  ).toBeVisible()
  await expect(
    page.locator("header [data-header-user-loading]:visible"),
  ).toHaveCount(0)
})
