import { acceptStoreInvitation } from "../../helpers/store-invitations"
import { randomUUID } from "node:crypto"
import {
  expect,
  test,
  type Page,
  type APIRequestContext,
} from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"
import ar from "../../../src/i18n/dictionaries/ar"

async function setup(
  page: Page,
  request: APIRequestContext,
  role = "MANAGER",
  locale = "en",
) {
  const token = `settings-${randomUUID()}`
  const store = {
    id: randomUUID(),
    ownerId: "fcfdf5e8-0021-70a7-d5fe-251ee3b4619f",
    slug: `sage-${randomUUID()}`,
    shopName: "Sage Studio",
    role,
    description: "Original description",
    phone: "+212600000000",
    includeLocation: true,
    city: "Rabat",
    address: "Original street",
    postalCode: "10000",
    includeOpeningHours: true,
    openingHours: {
      monday: { enabled: true, opensAt: "09:00", closesAt: "18:00" },
    },
    instagram: "https://instagram.com/sagestudio",
    facebook: null,
    tiktok: null,
    website: "https://example.com",
    profileImageKey: null,
    coverImageKey: null,
  }
  const activeStoreId = randomUUID()
  await request.post("http://localhost:8081/__test/store-access", {
    data: {
      token,
      accountType: "REGULAR",
      stores: [
        store,
        {
          ...store,
          id: activeStoreId,
          slug: "other-store",
          shopName: "Other store",
          role: "MANAGER",
        },
      ],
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
      name: "vestyy_store_id",
      value: activeStoreId,
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
    { name: "vestio_locale", value: locale, domain: "localhost", path: "/" },
  ])
  return { token, store, activeStoreId }
}

test("store owners can save settings without switching identity", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  const { token, store, activeStoreId } = await setup(page, request, "OWNER")
  await page.goto("/")
  await page
    .locator("header")
    .getByRole("button", { name: en.header.switchStore, exact: true })
    .click()
  const settingsLink = page.getByRole("link", {
    name: en.storeSettings.openFor.replace("{name}", "Sage Studio"),
    exact: true,
  })
  await expect(settingsLink.locator("svg.lucide-settings")).toBeVisible()
  await settingsLink.hover()
  await expect(page.getByRole("tooltip")).toHaveText(
    en.storeSettings.openFor.replace("{name}", "Sage Studio"),
  )
  await expect(page.locator('[data-slot="tooltip-content"]')).toHaveAttribute(
    "data-side",
    "right",
  )
  await settingsLink.click()
  await expect(page).toHaveURL(`/stores/${store.slug}/settings`)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    en.storeSettings.title,
  )
  await expect(page.locator("main details")).toHaveCount(0)
  await expect(
    page.getByRole("img", { name: "Sage Studio", exact: true }),
  ).toHaveText("SS")
  const generalTab = page.getByRole("tab", {
    name: en.storeSettings.general,
    exact: true,
  })
  const picturesTab = page.getByRole("tab", {
    name: en.proOnboarding.picturesTitle,
    exact: true,
  })
  await expect(generalTab).toHaveAttribute("aria-selected", "true")
  await expect(page.getByRole("tabpanel")).toHaveCount(1)
  await expect(
    page.getByLabel(en.proOnboarding.coverPicture, { exact: true }),
  ).not.toBeVisible()
  await page
    .getByLabel(en.proOnboarding.fields.shopName, { exact: true })
    .fill("Draft name")
  const before = await page.evaluate(() => window.scrollY)
  await picturesTab.click()
  await expect(picturesTab).toHaveAttribute("aria-selected", "true")
  await expect(
    page.getByLabel(en.proOnboarding.coverPicture, { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByLabel(en.proOnboarding.fields.shopName, { exact: true }),
  ).not.toBeVisible()
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
  expect(new URL(page.url()).hash).toBe("")
  await picturesTab.press("Home")
  await expect(generalTab).toBeFocused()
  await expect(generalTab).toHaveAttribute("aria-selected", "true")
  await expect(
    page.getByLabel(en.proOnboarding.fields.shopName, { exact: true }),
  ).toHaveValue("Draft name")
  await page
    .getByLabel(en.proOnboarding.fields.shopName, { exact: true })
    .fill("Sage Studio")
  await expect(
    page.getByLabel(en.proOnboarding.fields.shopName, { exact: true }),
  ).toHaveValue("Sage Studio")
  await expect(
    page.getByLabel(en.proOnboarding.fields.instagram, { exact: true }),
  ).toHaveValue(store.instagram)
  await page.screenshot({
    path: "/tmp/vestyy-store-settings-desktop.png",
    fullPage: true,
  })
  await page
    .getByLabel(en.proOnboarding.fields.shopName, { exact: true })
    .fill("Sage Atelier")
  await page
    .getByLabel(en.proOnboarding.fields.description, { exact: true })
    .fill("Updated shop description")
  await page
    .getByLabel(en.proOnboarding.fields.address, { exact: true })
    .fill("New street")
  const monday = en.proOnboarding.hours.days.monday
  await page
    .getByLabel(en.proOnboarding.hours.opensAt.replace("{day}", monday), {
      exact: true,
    })
    .fill("10:00")
  await page
    .getByLabel(en.proOnboarding.hours.closesAt.replace("{day}", monday), {
      exact: true,
    })
    .fill("19:00")
  await page
    .getByRole("button", { name: en.storeSettings.save, exact: true })
    .click()
  await expect(
    page.getByText(en.storeSettings.saved, { exact: true }),
  ).toBeVisible()
  const response = await request.get(
    `http://localhost:8081/api/account/stores/${store.id}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  const updated = await response.json()
  expect(updated.shopName).toBe("Sage Atelier")
  expect(updated.address).toBe("New street")
  expect(updated.description).toBe("Updated shop description")
  expect(updated.instagram).toBe(store.instagram)
  expect(updated.openingHours.monday).toEqual({
    enabled: true,
    opensAt: "10:00",
    closesAt: "19:00",
  })
  expect(updated.slug).toBe(store.slug)
  expect(
    (await page.context().cookies()).find(
      (cookie) => cookie.name === "vestyy_store_id",
    )?.value,
  ).toBe(activeStoreId)
  await page.reload()
  await expect(
    page.getByLabel(en.proOnboarding.fields.shopName, { exact: true }),
  ).toHaveValue("Sage Atelier")
})

test("members can be added and removed from the store settings page", async ({
  page,
  request,
}) => {
  const { store } = await setup(page, request)
  const email = `settings-member-${randomUUID()}@example.com`
  await request.post("http://localhost:8081/api/auth/signup", {
    data: {
      email,
      password: "TeamPassword123!",
      firstName: "Team",
      lastName: "Editor",
      accountType: "REGULAR",
    },
  })
  await page.goto(`/stores/${store.slug}/settings`)
  await page
    .getByRole("tab", { name: en.proOnboarding.team, exact: true })
    .click()
  await page
    .getByLabel(en.proOnboarding.managerEmail, { exact: true })
    .fill(email)
  await expect(
    page.getByRole("combobox", { name: en.proOnboarding.permissionType }),
  ).toHaveCount(0)
  await page
    .getByRole("button", { name: en.proOnboarding.sendInvitation, exact: true })
    .click()
  await expect(page.getByText(email, { exact: true })).toBeVisible()
  await acceptStoreInvitation(request, email)
  await page.reload()
  await page
    .getByRole("tab", { name: en.proOnboarding.team, exact: true })
    .click()
  const remove = page.getByRole("button", {
    name: en.proOnboarding.removeManager,
    exact: true,
  })
  await expect(remove).toBeVisible()
  await remove.click()
  const confirmation = page.getByRole("dialog", {
    name: en.proOnboarding.removeMemberTitle,
    exact: true,
  })
  await expect(confirmation).toContainText("will lose access")
  await confirmation
    .getByRole("button", { name: en.common.cancel, exact: true })
    .click()
  await expect(remove).toBeVisible()
  await remove.click()
  await confirmation
    .getByRole("button", { name: en.proOnboarding.removeManager, exact: true })
    .click()
  await expect(remove).toHaveCount(0)
})

test("managers can view details and manage the team but cannot change store settings or pictures", async ({
  page,
  request,
}) => {
  const { store, token } = await setup(page, request, "MANAGER")
  await page.goto(`/stores/${store.slug}/settings`)
  await expect(
    page.getByLabel(en.proOnboarding.fields.shopName, { exact: true }),
  ).toBeDisabled()
  await expect(
    page.getByRole("button", { name: en.storeSettings.save, exact: true }),
  ).toHaveCount(0)
  const headers = { Authorization: `Bearer ${token}` }
  const denied = await request.put(
    `http://localhost:8081/api/account/stores/${store.id}`,
    { headers, data: { ...store, shopName: "Forbidden" } },
  )
  expect(denied.status()).toBe(403)
  await page
    .getByRole("tab", { name: en.proOnboarding.picturesTitle, exact: true })
    .click()
  await expect(
    page.getByLabel(en.proOnboarding.coverPicture, { exact: true }),
  ).toBeDisabled()
  await expect(
    page.getByLabel(en.proOnboarding.profilePicture, { exact: true }),
  ).toBeDisabled()
  const imageDenied = await request.post(
    `http://localhost:8081/api/account/stores/${store.id}/images/cover`,
    {
      headers,
      multipart: {
        image: {
          name: "image.png",
          mimeType: "image/png",
          buffer: Buffer.from("test"),
        },
      },
    },
  )
  expect(imageDenied.status()).toBe(403)
  await page
    .getByRole("tab", { name: en.proOnboarding.team, exact: true })
    .click()
  await expect(
    page.getByLabel(en.proOnboarding.managerEmail, { exact: true }),
  ).toBeEnabled()
})

test("store settings support Arabic on mobile and handle an unknown slug", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { store } = await setup(page, request, "OWNER", "ar")
  await page.goto(`/stores/${store.slug}/settings`)
  await expect(
    page.getByRole("button", { name: ar.storeSettings.save, exact: true }),
  ).toBeVisible()
  await page.screenshot({
    path: "/tmp/vestyy-store-settings-mobile.png",
    fullPage: true,
  })
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  await page.goto("/stores/not-accessible/settings")
  await expect(page.locator("main").getByRole("alert")).toContainText(
    ar.storeSettings.missing,
  )
})
