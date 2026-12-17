import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import ar from "../../../src/i18n/dictionaries/ar"

const api = "http://localhost:8081"
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j/1sAAAAASUVORK5CYII=",
  "base64",
)
const photo = { name: "store.png", mimeType: "image/png", buffer: png }
const edit = (field: string) =>
  en.storeProfile.editField.replace("{field}", field)
async function setup(request: APIRequestContext, role = "OWNER") {
  const ownerId = randomUUID()
  const userId = role === "OWNER" ? ownerId : randomUUID()
  const token = `store-profile-${randomUUID()}`
  const store = {
    id: randomUUID(),
    ownerId,
    slug: `sage-${randomUUID()}`,
    shopName: "Sage Studio",
    role,
    description: "Thoughtful pieces, carefully selected.",
    phone: "+212600000000",
    includeLocation: true,
    address: "12 Market Street",
    city: "Rabat",
    postalCode: "10000",
    includeOpeningHours: true,
    openingHours: {
      monday: { enabled: true, opensAt: "09:00", closesAt: "18:00" },
    },
    instagram: "https://instagram.com/sagestudio",
    facebook: null,
    tiktok: null,
    website: "https://example.com",
    createdAt: "2026-01-15T10:00:00Z",
    profileImageKey: null as string | null,
    coverImageKey: null as string | null,
  }
  store.coverImageKey = `${ownerId}/stores/${store.id}/cover/${randomUUID()}.png`
  await request.post(`${api}/__test/store-access`, {
    data: { token, userId, accountType: "PRO", stores: [store] },
  })
  return { store, token, headers: { Authorization: `Bearer ${token}` } }
}
async function locale(page: Page, value = "en") {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value, domain: "localhost", path: "/" },
    ])
}
async function session(page: Page, token: string) {
  await locale(page)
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
  ])
}

test("store profile is public, shows cover and avatar initials, and routes listing sellers to the store", async ({
  page,
  request,
}) => {
  const { store, headers } = await setup(request)
  await locale(page)
  await page.setViewportSize({ width: 1440, height: 1100 })
  await page.route("**/users/**", (route) =>
    route.fulfill({ contentType: "image/png", body: png }),
  )
  for (const status of ["AVAILABLE", "PENDING"]) {
    await request.post(`${api}/api/listings`, {
      headers: { ...headers, "X-Store-Id": store.id },
      data: {
        title: `Store item ${status}`,
        description: "A store item",
        price: 100,
        quantity: 1,
        contactTypes: ["MEETUP"],
        status,
        categoryId: "a8b9fced-0ff9-4a0e-b309-e7c456754e02",
      },
    })
  }
  await page.goto(`/stores/${store.slug}`)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    store.shopName,
  )
  await expect(
    page.getByRole("img", { name: store.shopName, exact: true }),
  ).toHaveText("SS")
  await expect(
    page.getByRole("img", {
      name: en.storeProfile.coverAlt.replace("{name}", store.shopName),
      exact: true,
    }),
  ).toBeVisible()
  const main = page.getByRole("main")
  await expect(main.getByText(store.description, { exact: true })).toBeVisible()
  await expect(main.locator('svg[data-social-icon="instagram"]')).toBeVisible()
  await expect(
    page.locator("main").getByRole("button", { name: /^Edit / }),
  ).toHaveCount(0)
  await expect(
    main.getByRole("link", { name: "Store item AVAILABLE", exact: true }),
  ).toBeVisible()
  await expect(
    main.getByText("Store item PENDING", { exact: true }),
  ).toHaveCount(0)
  await expect(
    page.getByRole("link", {
      name: en.productCard.openSeller.replace("{name}", store.shopName),
      exact: true,
    }),
  ).toHaveAttribute("href", `/stores/${store.slug}`)
  await page.screenshot({
    path: "/tmp/vestyy-public-store-profile.png",
    fullPage: true,
  })
})

for (const role of ["OWNER", "MANAGER"]) {
  test(`store profile editing follows ${role} permissions`, async ({
    page,
    request,
  }) => {
    const { store, token, headers } = await setup(request, role)
    await session(page, token)
    await page.goto(`/stores/${store.slug}`)
    const pencil = page.getByRole("button", {
      name: edit(en.proOnboarding.fields.shopName),
      exact: true,
    })
    if (role === "MANAGER") {
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        store.shopName,
      )
      await expect(
        page.getByText(en.proOnboarding.manager, { exact: true }),
      ).toBeVisible()
      await expect(
        page.locator("main").getByRole("button", { name: /^Edit / }),
      ).toHaveCount(0)
      const denied = await request.put(
        `${api}/api/account/stores/${store.id}`,
        { headers, data: { ...store, shopName: "Forbidden" } },
      )
      expect(denied.status()).toBe(403)
      return
    }
    await expect(pencil).toBeVisible()
    if (role === "OWNER") {
      await page.screenshot({
        path: "/tmp/vestyy-store-profile-owner.png",
        fullPage: true,
      })
    }
    await pencil.click()
    const dialog = page.getByRole("dialog", {
      name: edit(en.proOnboarding.fields.shopName),
      exact: true,
    })
    await dialog
      .getByLabel(en.proOnboarding.fields.shopName, { exact: true })
      .fill("Sage Atelier")
    await dialog
      .getByRole("button", { name: en.storeProfile.save, exact: true })
      .click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Sage Atelier",
    )
    expect(
      (await (await request.get(`${api}/api/stores/${store.slug}`)).json())
        .shopName,
    ).toBe("Sage Atelier")
  })
}

test("individual edits preserve fresh unrelated values and support location and opening hours", async ({
  page,
  request,
}) => {
  const { store, token, headers } = await setup(request)
  await session(page, token)
  await page.goto(`/stores/${store.slug}`)
  await page
    .getByRole("button", {
      name: edit(en.proOnboarding.fields.description),
      exact: true,
    })
    .click()
  let dialog = page.getByRole("dialog")
  await dialog
    .getByLabel(en.proOnboarding.fields.description, { exact: true })
    .fill("A new store biography")
  await request.put(`${api}/api/account/stores/${store.id}`, {
    headers,
    data: { ...store, phone: "+212611111111" },
  })
  await dialog
    .getByRole("button", { name: en.storeProfile.save, exact: true })
    .click()
  await expect(dialog).toHaveCount(0)
  await expect(
    page.getByText("A new store biography", { exact: true }),
  ).toBeVisible()
  await expect(page.getByText("+212611111111", { exact: true })).toBeVisible()
  await page
    .getByRole("button", { name: edit(en.storeProfile.location), exact: true })
    .click()
  dialog = page.getByRole("dialog")
  await dialog
    .getByLabel(en.proOnboarding.fields.city, { exact: true })
    .fill("Tangier")
  await dialog
    .getByRole("button", { name: en.storeProfile.save, exact: true })
    .click()
  await expect(dialog).toHaveCount(0)
  await expect(
    page.getByText("12 Market Street, Tangier, 10000", { exact: true }),
  ).toBeVisible()
  await page
    .getByRole("button", { name: edit(en.storeProfile.hours), exact: true })
    .click()
  dialog = page.getByRole("dialog")
  await dialog
    .getByLabel(
      en.proOnboarding.hours.opensAt.replace(
        "{day}",
        en.proOnboarding.hours.days.monday,
      ),
      { exact: true },
    )
    .fill("10:00")
  await dialog
    .getByRole("button", { name: en.storeProfile.save, exact: true })
    .click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText("10:00 – 18:00", { exact: true })).toBeVisible()
})

test("avatar and cover pencils upload their own images and update the profile", async ({
  page,
  request,
}) => {
  const { store, token } = await setup(request)
  await session(page, token)
  await page.route("**/users/**", (route) =>
    route.fulfill({ contentType: "image/png", body: png }),
  )
  await page.goto(`/stores/${store.slug}`)
  await page
    .getByRole("button", {
      name: edit(en.storeProfile.profilePicture),
      exact: true,
    })
    .click()
  let dialog = page.getByRole("dialog")
  await dialog
    .getByLabel(en.proOnboarding.profilePicture, { exact: true })
    .setInputFiles(photo)
  await dialog
    .getByRole("button", { name: en.storeProfile.save, exact: true })
    .click()
  await expect(dialog).toHaveCount(0)
  await expect(
    page.getByRole("img", { name: store.shopName, exact: true }).locator("img"),
  ).toBeVisible()
  await page
    .getByRole("button", {
      name: edit(en.storeProfile.coverPicture),
      exact: true,
    })
    .click()
  dialog = page.getByRole("dialog")
  await dialog
    .getByLabel(en.proOnboarding.coverPicture, { exact: true })
    .setInputFiles(photo)
  await dialog
    .getByRole("button", { name: en.storeProfile.save, exact: true })
    .click()
  await expect(dialog).toHaveCount(0)
  const updated = await (
    await request.get(`${api}/api/stores/${store.slug}`)
  ).json()
  expect(updated.coverImageKey).not.toBe(store.coverImageKey)
  await expect(
    page.getByRole("img", {
      name: en.storeProfile.coverAlt.replace("{name}", store.shopName),
      exact: true,
    }),
  ).toHaveAttribute("src", new RegExp(`${updated.coverImageKey}$`))
})

test("signed in outsiders cannot edit and management routes stay private", async ({
  page,
  request,
}) => {
  const { store } = await setup(request)
  const outsider = `outsider-${randomUUID()}`
  await request.post(`${api}/__test/store-access`, {
    data: { token: outsider, stores: [] },
  })
  await session(page, outsider)
  await page.goto(`/stores/${store.slug}`)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    store.shopName,
  )
  await expect(
    page.locator("main").getByRole("button", { name: /^Edit / }),
  ).toHaveCount(0)
  await page.context().clearCookies()
  await locale(page)
  for (const path of [
    "/stores",
    "/stores/new",
    "/stores/invitations",
    `/stores/${store.slug}/settings`,
  ]) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/auth(?:\?|$)/)
  }
})

test("public store profile fits Arabic mobile and unknown stores return not found", async ({
  page,
  request,
}) => {
  const { store } = await setup(request)
  await locale(page, "ar")
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`/stores/${store.slug}`)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    store.shopName,
  )
  await expect(
    page.getByRole("heading", { name: ar.storeProfile.about, exact: true }),
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await page.screenshot({
    path: "/tmp/vestyy-public-store-profile-mobile.png",
    fullPage: true,
  })
  await page.goto("/stores/store-does-not-exist")
  await expect(
    page.getByRole("heading", { name: "404", exact: true }),
  ).toBeVisible()
  await expect(
    page.locator('meta[name="robots"][content="noindex"]').first(),
  ).toHaveAttribute("content", "noindex")
})
