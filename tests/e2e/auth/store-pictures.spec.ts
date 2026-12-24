import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"

const api = "http://localhost:8081"
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j/1sAAAAASUVORK5CYII=",
  "base64",
)
const photo = { name: "photo.png", mimeType: "image/png", buffer: png }
const t = en.proOnboarding

test("store Bio, phone and address are optional, and both optional pictures persist and can be replaced", async ({
  page,
  request,
}) => {
  const email = `pictures-${randomUUID()}@example.com`
  const password = "StorePassword123!"
  await request.post(`${api}/api/auth/signup`, {
    data: {
      email,
      password,
      firstName: "Nora",
      lastName: "Store",
      accountType: "PRO",
    },
  })
  await request.post(`${api}/api/auth/confirm-email`, {
    data: { email, pin: "012345" },
  })
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/auth")
  await page.getByLabel(en.auth.register.email, { exact: true }).fill(email)
  await page
    .getByLabel(en.auth.register.password, { exact: true })
    .fill(password)
  await page
    .getByRole("button", { name: en.auth.login.submit, exact: true })
    .click()
  await expect(page).toHaveURL("/welcome")
  await page.goto("/stores/new")
  await page
    .getByLabel(t.fields.shopName, { exact: true })
    .fill("Minimal picture shop")
  await expect(
    page.getByLabel(t.fields.description, { exact: true }),
  ).not.toHaveAttribute("required")
  await expect(
    page.getByLabel(t.fields.phone, { exact: true }),
  ).not.toHaveAttribute("required")
  await page.getByLabel(t.profilePicture, { exact: true }).setInputFiles(photo)
  await page.getByLabel(t.coverPicture, { exact: true }).setInputFiles(photo)
  const next = page.getByRole("button", { name: t.continue, exact: true })
  await next.click()
  await page
    .getByRole("checkbox", { name: t.includeLocation, exact: true })
    .check()
  await page.getByLabel(t.fields.city, { exact: true }).fill("Casablanca")
  await expect(
    page.getByLabel(t.fields.address, { exact: true }),
  ).not.toHaveAttribute("required")
  await next.click()
  await next.click()
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(
    t.steps.review,
  )
  const cookies = await page.context().cookies()
  const headers = {
    Authorization: `Bearer ${decodeURIComponent(cookies.find((c) => c.name === "vestio_token")!.value)}`,
  }
  const stores = async () =>
    (await request.get(`${api}/api/pro/stores`, { headers })).json()
  await request.post(`${api}/__test/store-images`, {
    headers,
    data: { kind: "cover" },
  })
  await page.getByRole("button", { name: t.createStore, exact: true }).click()
  await expect(
    page.getByText(t.pictureUploadError, { exact: true }),
  ).toBeVisible()
  const [partiallyCreated] = await stores()
  expect(partiallyCreated.profileImageKey).toBeTruthy()
  expect(partiallyCreated.coverImageKey).toBeNull()
  await expect(
    page.getByRole("button", { name: t.skipPictures, exact: true }),
  ).toBeVisible()
  await page.getByRole("button", { name: t.retryPictures, exact: true }).click()
  await expect(page).toHaveURL("/welcome")
  expect(await stores()).toHaveLength(1)
  expect((await stores())[0].id).toBe(partiallyCreated.id)
  let [store] = await stores()
  expect(store.description).toBeNull()
  expect(store.phone).toBeNull()
  expect(store.address).toBeNull()
  expect(store.city).toBe("Casablanca")
  expect(store.profileImageKey).toContain(`/stores/${store.id}/profile/`)
  expect(store.coverImageKey).toContain(`/stores/${store.id}/cover/`)
  const previousCover = store.coverImageKey
  await page.route("**/users/**", (route) =>
    route.fulfill({ contentType: "image/png", body: png }),
  )
  await page.goto(`/stores/${store.slug}/settings`)
  const avatar = page.getByRole("img", { name: store.shopName, exact: true })
  await expect(avatar.locator("img")).toHaveAttribute(
    "src",
    new RegExp(`${store.profileImageKey}$`),
  )
  await page.getByRole("tab", { name: t.picturesTitle, exact: true }).click()
  await expect(
    page.getByRole("heading", { name: t.picturesTitle, exact: true }),
  ).toBeVisible()
  await expect(page.locator("main details")).toHaveCount(0)
  await expect(page.getByLabel(t.coverPicture, { exact: true })).toBeVisible()
  await expect(
    page.getByRole("tabpanel").getByLabel(t.profilePicture, { exact: true }),
  ).toBeVisible()
  await page.getByLabel(t.coverPicture, { exact: true }).setInputFiles({
    name: "fake.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("bad"),
  })
  await expect(page.getByText(t.pictureInvalid, { exact: true })).toBeVisible()
  await request.post(`${api}/__test/store-images`, {
    headers,
    data: { kind: "cover" },
  })
  await page.getByLabel(t.coverPicture, { exact: true }).setInputFiles(photo)
  await expect(
    page.getByText(t.pictureUploadError, { exact: true }),
  ).toBeVisible()
  expect((await stores())[0].coverImageKey).toBe(previousCover)
  await page.getByLabel(t.coverPicture, { exact: true }).setInputFiles(photo)
  await expect(page.getByText(t.picturesSaved, { exact: true })).toBeVisible()
  ;[store] = await stores()
  expect(store.coverImageKey).not.toBe(previousCover)
  await expect(page.locator(`img[src$="${store.coverImageKey}"]`)).toHaveCount(
    1,
  )
  const previousProfile = store.profileImageKey
  await page
    .getByRole("tabpanel")
    .getByLabel(t.profilePicture, { exact: true })
    .setInputFiles(photo)
  await expect
    .poll(async () => (await stores())[0].profileImageKey)
    .not.toBe(previousProfile)
  ;[store] = await stores()
  await expect(avatar.locator("img")).toHaveAttribute(
    "src",
    new RegExp(`${store.profileImageKey}$`),
  )
})
