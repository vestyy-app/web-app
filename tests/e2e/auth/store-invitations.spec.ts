import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type Page,
  type APIRequestContext,
} from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"

const api = "http://localhost:8081"
const password = "InvitationPassword123!"
async function session(page: Page, token: string) {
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
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
}
async function owner(page: Page, request: APIRequestContext) {
  const token = `inviter-${randomUUID()}`
  const id = randomUUID(),
    userId = randomUUID()
  const slug = `inviting-${randomUUID()}`
  await request.post(`${api}/__test/store-access`, {
    data: {
      token,
      userId,
      email: `owner-${randomUUID()}@example.com`,
      accountType: "PRO",
      stores: [
        {
          id,
          ownerId: userId,
          slug,
          shopName: "Inviting Studio",
          role: "OWNER",
          includeLocation: false,
        },
      ],
    },
  })
  await session(page, token)
  return { id, slug, token }
}
async function register(request: APIRequestContext, email: string) {
  expect(
    (
      await request.post(`${api}/api/auth/signup`, {
        data: {
          email,
          password,
          firstName: "Invited",
          lastName: "Person",
          accountType: "REGULAR",
        },
      })
    ).ok(),
  ).toBe(true)
  expect(
    (
      await request.post(`${api}/api/auth/confirm-email`, {
        data: { email, pin: "012345" },
      })
    ).ok(),
  ).toBe(true)
}

test("existing users stay pending with avatars until accepting after login", async ({
  page,
  request,
  browser,
}) => {
  const shop = await owner(page, request)
  const email = `invited-${randomUUID()}@example.com`
  await register(request, email)
  await page.goto(`/stores/${shop.slug}/settings`)
  await page
    .getByRole("tab", { name: en.proOnboarding.team, exact: true })
    .click()
  await page
    .getByLabel(en.proOnboarding.managerEmail, { exact: true })
    .fill(email)
  await page
    .getByRole("button", { name: en.proOnboarding.sendInvitation, exact: true })
    .click()
  await expect(page.getByText(email, { exact: true })).toBeVisible()
  await expect(
    page.getByRole("img", { name: "Invited Person", exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", {
      name: en.proOnboarding.removeManager,
      exact: true,
    }),
  ).toHaveCount(0)
  const team = await request.get(
    `${api}/api/account/stores/${shop.id}/members`,
    { headers: { Authorization: `Bearer ${shop.token}` } },
  )
  expect(await team.json()).toHaveLength(1)
  await page.screenshot({
    path: "/tmp/vestyy-pending-store-invitations.png",
    fullPage: true,
  })
  const context = await browser.newContext()
  const recipient = await context.newPage()
  await recipient
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await recipient.goto("/auth")
  await recipient
    .getByLabel(en.auth.register.email, { exact: true })
    .fill(email)
  await recipient
    .getByLabel(en.auth.register.password, { exact: true })
    .fill(password)
  await recipient
    .getByRole("button", { name: en.auth.login.submit, exact: true })
    .click()
  await expect(recipient).toHaveURL("/welcome")
  const invitation = recipient.getByRole("dialog", {
    name: en.storeInvitations.title,
    exact: true,
  })
  await expect(invitation).toContainText("Inviting Studio")
  await invitation
    .getByRole("button", { name: en.storeInvitations.accept, exact: true })
    .click()
  await expect(invitation).toHaveCount(0)
  expect(
    (await recipient.context().cookies()).some(
      (c) => c.name === "vestyy_store_id",
    ),
  ).toBe(false)
  await recipient.goto("/stores")
  await expect(
    recipient.getByRole("button", { name: /^Inviting Studio/ }),
  ).toBeVisible()
  await page.reload()
  await page
    .getByRole("tab", { name: en.proOnboarding.team, exact: true })
    .click()
  await expect(page.getByText(email, { exact: true })).toHaveCount(0)
  await expect(
    page.getByRole("button", {
      name: en.proOnboarding.removeManager,
      exact: true,
    }),
  ).toBeVisible()
  await context.close()
})

test("an email without an account can sign up later and decline its invitation", async ({
  page,
  request,
}) => {
  const shop = await owner(page, request)
  const email = `future-${randomUUID()}@example.com`
  const invitation = await request.post(
    `${api}/api/account/stores/${shop.id}/invitations`,
    {
      headers: { Authorization: `Bearer ${shop.token}` },
      data: { email, type: "MANAGER" },
    },
  )
  expect(invitation.ok()).toBe(true)
  expect((await invitation.json()).userId).toBeNull()
  await register(request, email)
  const login = await request.post(`${api}/api/auth/login`, {
    data: { email, password },
  })
  const { accessToken } = await login.json()
  await page.context().clearCookies()
  await session(page, accessToken)
  await page.goto("/stores/invitations")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByText("Inviting Studio", { exact: true })).toBeVisible()
  await page
    .getByRole("button", { name: en.storeInvitations.decline, exact: true })
    .click()
  await expect(
    page.getByText(en.storeInvitations.empty, { exact: true }),
  ).toBeVisible()
  const stores = await request.get(`${api}/api/account/stores`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  expect(await stores.json()).toHaveLength(0)
})

test("users already browsing discover new invitations on focus and can review a dismissed prompt", async ({
  page,
  request,
}) => {
  const ownerContext = await page.context().browser()!.newContext()
  const ownerPage = await ownerContext.newPage()
  const shop = await owner(ownerPage, request)
  const email = `live-${randomUUID()}@example.com`
  const token = `recipient-${randomUUID()}`
  await request.post(`${api}/__test/store-access`, {
    data: { token, email, firstName: "Live", stores: [] },
  })
  await session(page, token)
  await page.goto("/welcome")
  await expect(
    page.getByRole("dialog", { name: en.storeInvitations.title, exact: true }),
  ).toHaveCount(0)
  expect(
    (
      await request.post(`${api}/api/account/stores/${shop.id}/invitations`, {
        headers: { Authorization: `Bearer ${shop.token}` },
        data: { email, type: "MANAGER" },
      })
    ).ok(),
  ).toBe(true)
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  const prompt = page.getByRole("dialog", {
    name: en.storeInvitations.title,
    exact: true,
  })
  await expect(prompt).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(prompt).toHaveCount(0)
  await page.goto("/stores/invitations")
  await expect(
    page.getByRole("button", { name: en.storeInvitations.accept, exact: true }),
  ).toBeVisible()
  await ownerContext.close()
})
