import { expect, test } from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import fr from "../../../src/i18n/dictionaries/fr"
import ar from "../../../src/i18n/dictionaries/ar"

for (const [locale, messages] of Object.entries({ en, fr, ar })) {
  for (const mode of ["login", "register"] as const) {
    test(`auth card has connected hero and form panels (${mode}, ${locale})`, async ({
      page,
    }) => {
      const mobile = locale === "ar"
      await page.setViewportSize(
        mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
      )
      await page.context().addCookies([
        {
          name: "vestio_locale",
          value: locale,
          domain: "localhost",
          path: "/",
        },
      ])
      await page.goto(`/${mode}`)
      const card = page.locator("[data-auth-card]")
      await expect(page.getByRole("banner")).toHaveCount(0)
      await expect(page.getByRole("contentinfo")).toHaveCount(0)
      await expect(
        card.getByRole("link", {
          name: messages.auth.card.returnHome,
          exact: true,
        }),
      ).toHaveAttribute("href", "/")
      await expect(card.getByRole("heading", { level: 1 })).toHaveText(
        mode === "login"
          ? messages.auth.login.title
          : `${messages.auth.card.registerTitle} ${messages.auth.card.registerAccent}`,
      )
      await expect(
        card.getByLabel(messages.auth.register.email, { exact: true }),
      ).toBeVisible()
      await expect(
        card.getByLabel(messages.auth.register.password, { exact: true }),
      ).toBeVisible()
      await expect(card.locator("form")).toHaveCount(1)
      const illustration = card.locator("[data-auth-illustration]")
      await expect(illustration).toBeVisible()
      await expect
        .poll(() =>
          illustration.evaluate(
            (image: HTMLImageElement) => image.naturalWidth,
          ),
        )
        .toBeGreaterThan(0)
      const hero = (await card.locator("[data-auth-hero]").boundingBox())!
      const form = (await card.locator("[data-auth-form]").boundingBox())!
      if (mobile) {
        expect(hero.y + hero.height).toBeLessThanOrEqual(form.y + 1)
      } else {
        const viewport = page.viewportSize()!
        expect(hero.x).toBe(0)
        expect(hero.y).toBe(0)
        expect(Math.abs(hero.width - viewport.width * 0.7)).toBeLessThan(1)
        expect(Math.abs(form.width - viewport.width * 0.3)).toBeLessThan(1)
        expect(Math.abs(hero.height - viewport.height)).toBeLessThan(1)
        expect(hero.x + hero.width).toBeLessThanOrEqual(form.x + 1)
        expect(Math.abs(hero.height - form.height)).toBeLessThan(1)
      }
      await expect(card.locator("[data-auth-form]")).toHaveCSS(
        "background-color",
        "rgb(255, 255, 255)",
      )
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      if (locale === "en" || mobile) {
        await card.screenshot({
          path: `/tmp/vestyy-auth-${mode}-${
            mobile ? "mobile-ar" : "desktop"
          }.png`,
        })
      }
      const destination = mode === "login" ? "register" : "login"
      await card
        .locator("[data-auth-navigation]")
        .getByRole("tab", {
          name: messages.auth.card[`${destination}Tab`],
          exact: true,
        })
        .click()
      await expect(page).toHaveURL(
        destination === "register" ? "/auth?mode=register" : "/auth",
      )
      await expect(card.getByRole("heading", { level: 1 })).toHaveText(
        destination === "login"
          ? messages.auth.login.title
          : `${messages.auth.card.registerTitle} ${messages.auth.card.registerAccent}`,
      )
    })
  }
}

test("short desktop screens keep the illustration fixed while the Arabic signup form scrolls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 700 })
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "ar", domain: "localhost", path: "/" },
    ])
  await page.goto("/register")
  await expect(page).toHaveURL("/auth?mode=register")
  const card = page.locator("[data-auth-card]:visible")
  await expect(card).toHaveCount(1)
  const hero = card.locator("[data-auth-hero]")
  const panel = card.locator("[data-auth-form]")
  const before = (await hero.boundingBox())!
  const form = (await panel.boundingBox())!
  expect(before.x).toBe(0)
  expect(Math.abs(before.width - 716.8)).toBeLessThan(1)
  expect(Math.abs(form.width - 307.2)).toBeLessThan(1)
  await expect(panel).toHaveAttribute("dir", "rtl")
  const submit = panel.getByRole("button", {
    name: ar.auth.register.submit,
    exact: true,
  })
  await submit.scrollIntoViewIfNeeded()
  await expect(submit).toBeInViewport()
  expect(await panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(
    0,
  )
  expect((await hero.boundingBox())!.y).toBe(before.y)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight,
    ),
  ).toBe(true)
  await page.screenshot({ path: "/tmp/vestyy-auth-register-desktop-ar.png" })
})

test("revamped sign in preserves errors and accepts corrected credentials", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/login")
  await page.getByLabel("Email", { exact: true }).fill("test@example.com")
  await page.getByLabel("Password", { exact: true }).fill("WrongPassword123!")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page.locator("#login-error")).toHaveText(
    en.auth.login.invalidCredentials,
  )
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "test@example.com",
  )
  await page.getByLabel("Password", { exact: true }).fill("Password123!")
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL("/")
  expect(
    (await page.context().cookies()).some(
      (cookie) =>
        cookie.name === "vestio_authenticated" && cookie.value === "1",
    ),
  ).toBe(true)
})

test("switches forms in place, preserves drafts, and supports browser history", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/auth?mode=register")
  const card = page.locator("[data-auth-card]")
  const authRequests: string[] = []
  page.on("request", (request) => {
    if (
      request.method() === "GET" &&
      new URL(request.url()).pathname === "/auth" &&
      !new URL(request.url()).searchParams.has("_rsc")
    )
      authRequests.push(request.url())
  })
  await page.getByLabel("Full name", { exact: true }).fill("Nora Benali")
  await page.getByLabel("Email", { exact: true }).fill("nora@example.com")
  await page.getByLabel("Password", { exact: true }).fill("SignupPassword123!")
  await page
    .getByRole("combobox", { name: "City", exact: true })
    .fill("Tangier")
  await page.getByRole("option", { name: "Tangier", exact: true }).click()
  await card.getByRole("tab", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL("/auth")
  await expect(page.getByLabel("Full name", { exact: true })).toHaveCount(0)
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "nora@example.com",
  )
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue("")
  await page.getByLabel("Password", { exact: true }).fill("LoginPassword123!")
  await card
    .getByRole("button", { name: en.auth.login.join, exact: true })
    .click()
  await expect(page).toHaveURL("/auth?mode=register")
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(
    "Nora Benali",
  )
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue(
    "SignupPassword123!",
  )
  await expect(page.locator('input[name="cityId"]')).toHaveValue(
    "a8b9fced-0ff9-4a0e-b309-e7c456754e01",
  )
  await page.goBack()
  await expect(
    card.getByRole("tab", { name: "Sign in", exact: true }),
  ).toHaveAttribute("aria-selected", "true")
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue(
    "LoginPassword123!",
  )
  await page.goForward()
  await expect(
    card.getByRole("tab", { name: "Join Vestyy", exact: true }),
  ).toHaveAttribute("aria-selected", "true")
  expect(authRequests).toEqual([])
  await card
    .getByRole("tab", { name: "Join Vestyy", exact: true })
    .press("Home")
  await expect(
    card.getByRole("tab", { name: "Sign in", exact: true }),
  ).toBeFocused()
  await expect(page).toHaveURL("/auth")
  await page.reload()
  await expect(card.getByRole("heading", { level: 1 })).toHaveText(
    en.auth.login.title,
  )
})

test("realtime authentication uses the unchanged Cognito access token", async ({
  page,
}) => {
  await page.context().addCookies([
    {
      name: "vestio_token",
      value: "cognito-access-token",
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
    {
      name: "vestio_id_token",
      value: "cognito-id-token",
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
  ])
  const response = await page.request.post("/api/auth/realtime")
  expect(response.status()).toBe(200)
  expect(response.headers()["cache-control"]).toBe("no-store")
  expect(await response.json()).toEqual({ accessToken: "cognito-access-token" })
})

test("refresh preserves store context after the access token cookie expires", async ({
  page,
}) => {
  const storeId = "d1668ba4-982c-4cc7-85c0-e5b0d25bb4bb"
  await page.context().addCookies(
    [
      { name: "vestio_refresh_token", value: "mock-refresh-token" },
      { name: "vestyy_store_id", value: storeId },
    ].map((cookie) => ({
      ...cookie,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      expires: Math.floor(Date.now() / 1000) + 604800,
    })),
  )
  const response = await page.request.post("/api/auth/session")
  expect(response.status()).toBe(204)
  const cookies = await page.context().cookies()
  const access = cookies.find((cookie) => cookie.name === "vestio_token")!
  const store = cookies.find((cookie) => cookie.name === "vestyy_store_id")!
  expect(access.value).toBe("refreshed-access-token")
  expect(store.value).toBe(storeId)
  expect(store.httpOnly).toBe(true)
  expect(store.expires).toBeGreaterThan(access.expires + 86400)
})
