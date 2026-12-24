import { acceptStoreInvitation } from "../../helpers/store-invitations"
import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import en from "../../../src/i18n/dictionaries/en"

const api = "http://localhost:8081"

test("regular managers switch identities and access team management", async ({
  page,
  request,
}) => {
  const token = `manager-${randomUUID()}`
  const storeId = randomUUID()
  await request.post(`${api}/__test/store-access`, {
    data: {
      token,
      stores: [
        {
          id: storeId,
          ownerId: randomUUID(),
          role: "MANAGER",
          shopName: "Managed store",
          slug: "managed-store",
          createdAt: "2026-01-15T10:30:00Z",
          includeLocation: false,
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
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
  await page.goto("/stores")
  await expect(
    page.getByRole("button", { name: /Managed store/ }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: /Managed store/ }),
  ).toContainText(en.proOnboarding.manager)
  await expect(
    page.getByRole("link", { name: en.proOnboarding.createStore, exact: true }),
  ).toHaveCount(0)
  await expect(page.locator("main form")).toHaveCount(0)
  await expect(page.locator('main a[href$="/settings"]')).toHaveCount(1)
  const card = page.getByRole("button", { name: /Managed store/ })
  await expect(card).toContainText("Created Jan 15, 2026")
  await card.click()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
    .click()
  await expect(page).toHaveURL("/welcome")
  expect(
    (await page.context().cookies()).find((c) => c.name === "vestyy_store_id")
      ?.value,
  ).toBe(storeId)
  const listingResponse = await request.post(`${api}/api/listings`, {
    headers: { Authorization: `Bearer ${token}`, "X-Store-Id": storeId },
    data: {
      title: "Managed store item",
      description: "A team listing",
      price: 100,
      quantity: 1,
      contactTypes: ["MEETUP"],
      categoryId: "a8b9fced-0ff9-4a0e-b309-e7c456754e02",
    },
  })
  const listing = await listingResponse.json()
  await page.goto(`/listings/${listing.id}`)
  await page
    .getByRole("button", { name: en.listingDetail.manage, exact: true })
    .click()
  await page
    .getByRole("link", { name: en.listingDetail.edit, exact: true })
    .click()
  await expect(page).toHaveURL(new RegExp(`${listing.id}/edit$`))
  await expect(
    page.getByText(en.listingDetail.editUnavailable, { exact: true }),
  ).toHaveCount(0)
  await expect(
    page.getByRole("textbox", { name: /Listing title/ }),
  ).toHaveValue("Managed store item")
  await page.goto("/stores")
  await page
    .getByRole("button", {
      name: en.proOnboarding.personalAccount,
      exact: true,
    })
    .click()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
    .click()
  await expect(page).toHaveURL("/welcome")
  expect(
    (await page.context().cookies()).some((c) => c.name === "vestyy_store_id"),
  ).toBe(false)
})

test("owners add and remove regular users from the store team", async ({
  page,
  request,
}) => {
  const token = `owner-${randomUUID()}`
  const ownerId = randomUUID()
  const email = `team-${randomUUID()}@example.com`
  await request.post(`${api}/api/auth/signup`, {
    data: {
      email,
      password: "TeamPassword123!",
      firstName: "Regular",
      lastName: "Manager",
      accountType: "REGULAR",
    },
  })
  await request.post(`${api}/__test/store-access`, {
    data: {
      token,
      userId: ownerId,
      accountType: "PRO",
      stores: [
        {
          id: randomUUID(),
          ownerId,
          role: "OWNER",
          shopName: "Owned store",
          slug: "owned-store",
          includeLocation: false,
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
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
  await page.goto("/stores/owned-store/settings")
  await page
    .getByRole("tab", { name: en.proOnboarding.team, exact: true })
    .click()
  await page
    .getByRole("textbox", { name: en.proOnboarding.managerEmail, exact: true })
    .fill(email)
  await page
    .getByRole("button", { name: en.proOnboarding.sendInvitation, exact: true })
    .click()
  await expect(page.getByText(email, { exact: true })).toBeVisible()
  await acceptStoreInvitation(request, email)
  await page.reload()
  await page
    .getByRole("tab", { name: en.proOnboarding.team, exact: true })
    .click()
  await expect(
    page.getByRole("button", {
      name: en.proOnboarding.removeManager,
      exact: true,
    }),
  ).toBeVisible()
  await page
    .getByRole("button", { name: en.proOnboarding.removeManager, exact: true })
    .click()
  await page
    .getByRole("dialog", {
      name: en.proOnboarding.removeMemberTitle,
      exact: true,
    })
    .getByRole("button", { name: en.proOnboarding.removeManager, exact: true })
    .click()
  await expect(
    page.getByRole("button", {
      name: en.proOnboarding.removeManager,
      exact: true,
    }),
  ).toHaveCount(0)
})

test("managers see listing controls for all store listings", async ({
  page,
  request,
}) => {
  const token = `editor-${randomUUID()}`
  const storeId = randomUUID()
  await request.post(`${api}/__test/store-access`, {
    data: {
      token,
      stores: [
        {
          id: storeId,
          ownerId: randomUUID(),
          role: "MANAGER",
          shopName: "Edited store",
          slug: "edited-store",
          includeLocation: false,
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
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    {
      name: "vestyy_store_id",
      value: storeId,
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
  ])
  const data = {
    title: "Editor item",
    description: "An item",
    price: 100,
    quantity: 1,
    contactTypes: ["MEETUP"],
    categoryId: "a8b9fced-0ff9-4a0e-b309-e7c456754e02",
  }
  const own = await (
    await request.post(`${api}/api/listings`, {
      headers: { Authorization: `Bearer ${token}`, "X-Store-Id": storeId },
      data,
    })
  ).json()
  const other = await (
    await request.post(`${api}/api/listings`, {
      headers: { "X-Store-Id": storeId },
      data,
    })
  ).json()
  await page.goto(`/listings/${own.id}`)
  await expect(
    page.getByRole("button", { name: en.listingDetail.manage, exact: true }),
  ).toBeVisible()
  await page.goto(`/listings/${other.id}/edit`)
  await expect(
    page.getByText(en.listingDetail.editUnavailable, { exact: true }),
  ).toHaveCount(0)
  await page.goto(`/listings/${own.id}`)
  await page
    .getByRole("button", { name: en.listingDetail.manage, exact: true })
    .click()
  await page
    .getByRole("button", { name: en.listingDetail.delete, exact: true })
    .click()
  const confirmation = page.getByRole("dialog", {
    name: en.listingDetail.deleteTitle,
    exact: true,
  })
  await expect(confirmation).toContainText(own.title)
  await confirmation
    .getByRole("button", { name: en.common.cancel, exact: true })
    .click()
  expect((await request.get(`${api}/api/listings/${own.id}`)).ok()).toBe(true)
  await page
    .getByRole("button", { name: en.listingDetail.manage, exact: true })
    .click()
  await page
    .getByRole("button", { name: en.listingDetail.delete, exact: true })
    .click()
  await confirmation
    .getByRole("button", { name: en.listingDetail.delete, exact: true })
    .click()
  await expect(page).toHaveURL("/profile")
  expect((await request.get(`${api}/api/listings/${own.id}`)).status()).toBe(
    404,
  )
  await page.goto("/stores")
  await expect(
    page.getByRole("main").getByRole("button", { name: /Edited store/ }),
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: en.proOnboarding.team }),
  ).toHaveCount(0)
})

test("Pro owners can create and switch between multiple stores", async ({
  page,
  request,
}) => {
  const token = `multiple-stores-${randomUUID()}`
  const ownerId = "fcfdf5e8-0021-70a7-d5fe-251ee3b4619f"
  const firstStoreId = randomUUID()
  await request.post(`${api}/__test/store-access`, {
    data: {
      token,
      userId: ownerId,
      accountType: "PRO",
      stores: [
        {
          id: firstStoreId,
          ownerId,
          role: "OWNER",
          shopName: "First owned store",
          slug: "first-owned-store",
          includeLocation: false,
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
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
  await page.goto("/stores")
  await page
    .getByRole("link", { name: en.proOnboarding.createStore, exact: true })
    .click()
  await expect(page).toHaveURL("/stores/new")
  await page
    .getByLabel(en.proOnboarding.fields.shopName, { exact: true })
    .fill("Second owned store")
  const next = page.getByRole("button", {
    name: en.proOnboarding.continue,
    exact: true,
  })
  await next.click()
  await next.click()
  await next.click()
  await page
    .getByRole("button", { name: en.proOnboarding.createStore, exact: true })
    .click()
  await expect(page).toHaveURL("/welcome")
  const selected = (await page.context().cookies()).find(
    (cookie) => cookie.name === "vestyy_store_id",
  )?.value
  expect(selected).toBeTruthy()
  expect(selected).not.toBe(firstStoreId)
  const stores = await (
    await request.get(`${api}/api/account/stores`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json()
  expect(stores).toHaveLength(2)
  expect(
    stores.map((store: { shopName: string }) => store.shopName).sort(),
  ).toEqual(["First owned store", "Second owned store"])
  await page.goto("/stores")
  await expect(
    page.getByRole("main").getByRole("button", { name: /^First owned store/ }),
  ).toBeVisible()
  await expect(
    page.getByRole("main").getByRole("button", { name: /^Second owned store/ }),
  ).toBeVisible()
  await page
    .getByRole("main")
    .getByRole("button", { name: /^First owned store/ })
    .click()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: en.accountSwitch.confirm, exact: true })
    .click()
  await expect(page).toHaveURL("/welcome")
  expect(
    (await page.context().cookies()).find(
      (cookie) => cookie.name === "vestyy_store_id",
    )?.value,
  ).toBe(firstStoreId)
})

test("store team members with identity-provider UUID variants can be listed and removed", async ({
  page,
  request,
}) => {
  const token = `cognito-member-${randomUUID()}`
  const ownerId = randomUUID()
  const storeId = randomUUID()
  const memberId = "fcfdf5e8-0021-70a7-d5fe-251ee3b461a0"
  await request.post(`${api}/__test/store-access`, {
    data: {
      token,
      userId: ownerId,
      accountType: "PRO",
      stores: [
        {
          id: storeId,
          ownerId,
          role: "OWNER",
          shopName: "Identity variant store",
          slug: "identity-variant-store",
          includeLocation: false,
          members: [
            {
              userId: ownerId,
              name: "Owner",
              email: "owner@example.com",
              role: "OWNER",
            },
            {
              userId: memberId,
              name: "Variant member",
              email: "manager-variant@example.com",
              role: "MANAGER",
            },
          ],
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
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
  await page.goto("/stores/identity-variant-store/settings")
  await page
    .getByRole("tab", { name: en.proOnboarding.team, exact: true })
    .click()
  await expect(page.getByText("Variant member", { exact: false })).toBeVisible()
  await page
    .getByRole("button", { name: en.proOnboarding.removeManager, exact: true })
    .click()
  await page
    .getByRole("dialog", {
      name: en.proOnboarding.removeMemberTitle,
      exact: true,
    })
    .getByRole("button", { name: en.proOnboarding.removeManager, exact: true })
    .click()
  await expect(page.getByText("Variant member", { exact: false })).toHaveCount(
    0,
  )
  const members = await request.get(
    `${api}/api/account/stores/${storeId}/members`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  expect(
    (await members.json()).some(
      (member: { userId: string }) => member.userId === memberId,
    ),
  ).toBe(false)
})

test("store cards stack settings and owner deletion behind confirmation", async ({
  page,
  request,
}) => {
  const token = `delete-store-${randomUUID()}`
  const ownerId = randomUUID()
  const stores = ["OWNER", "MANAGER"].map((role) => ({
    id: randomUUID(),
    ownerId,
    role,
    shopName: `${role} shop`,
    slug: `${role.toLowerCase()}-shop`,
    includeLocation: false,
  }))
  await request.post(`${api}/__test/store-access`, {
    data: { token, userId: ownerId, accountType: "PRO", stores },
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
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    {
      name: "vestyy_store_id",
      value: stores[0].id,
      domain: "localhost",
      path: "/",
      httpOnly: true,
    },
  ])
  await page.goto("/stores")
  const card = page
    .locator("main li")
    .filter({ has: page.getByRole("button", { name: /^OWNER shop/ }) })
  const settings = card.getByRole("link", {
    name: en.storeSettings.openFor.replace("{name}", "OWNER shop"),
  })
  const remove = card.getByRole("button", {
    name: "Delete OWNER shop",
    exact: true,
  })
  await expect(settings).toHaveAttribute("href", "/stores/owner-shop/settings")
  await page.screenshot({
    path: "/tmp/vestyy-store-card-actions.png",
    fullPage: true,
  })
  const selectBounds = (await card
    .locator("[data-store-select-action]")
    .boundingBox())!
  const settingsBounds = (await settings.boundingBox())!
  const deleteBounds = (await remove.boundingBox())!
  expect(settingsBounds.x).toBeCloseTo(selectBounds.x, 0)
  expect(deleteBounds.x).toBeCloseTo(selectBounds.x, 0)
  expect(settingsBounds.y).toBeGreaterThanOrEqual(
    selectBounds.y + selectBounds.height,
  )
  expect(deleteBounds.y).toBeGreaterThanOrEqual(
    settingsBounds.y + settingsBounds.height,
  )
  await expect(page.locator('main a[href$="/settings"]')).toHaveCount(2)
  await expect(
    page.getByRole("button", { name: "Delete MANAGER shop", exact: true }),
  ).toHaveCount(0)
  await remove.click()
  const confirmation = page.getByRole("dialog", {
    name: "Delete OWNER shop?",
    exact: true,
  })
  await expect(confirmation).toBeVisible()
  const getStores = async () =>
    (
      await request.get(`${api}/api/account/stores`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).json()
  expect(await getStores()).toHaveLength(2)
  await confirmation
    .getByRole("button", { name: en.common.cancel, exact: true })
    .click()
  await expect(confirmation).toHaveCount(0)
  await expect(card).toBeVisible()
  expect(await getStores()).toHaveLength(2)
  await remove.click()
  await confirmation
    .getByRole("button", { name: en.proOnboarding.deleteConfirm, exact: true })
    .click()
  await expect(page.getByRole("button", { name: /^OWNER shop/ })).toHaveCount(0)
  await expect(page.getByRole("button", { name: /MANAGER shop/ })).toBeVisible()
  expect(await getStores()).toHaveLength(1)
  expect(
    (await page.context().cookies()).some(
      (cookie) => cookie.name === "vestyy_store_id",
    ),
  ).toBe(false)
})

test("a buyer can submit a new offer after refusal while only one offer remains active", async ({
  page,
  request,
}) => {
  const token = `notification-test-offer-history-${randomUUID()}`
  const headers = { Authorization: `Bearer ${token}` }
  const listing = await (
    await request.post(`${api}/api/listings`, {
      data: {
        title: `Offer history ${randomUUID()}`,
        price: 100,
        contactTypes: ["MEETUP"],
        categoryId: "a8b9fced-0ff9-4a0e-b309-e7c456754e02",
      },
    })
  ).json()
  await request.put(`${api}/api/listings/${listing.id}`, {
    data: { userId: randomUUID() },
  })
  await page.context().addCookies([
    { name: "vestio_token", value: token, domain: "localhost", path: "/" },
    {
      name: "vestio_authenticated",
      value: "1",
      domain: "localhost",
      path: "/",
    },
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
  ])
  const details = {
    price: 90,
    deliveryTypes: ["MEETUP"],
    message: "Interested",
  }
  const submit = async () => {
    await page
      .getByRole("button", { name: en.listingDetail.sendOffer, exact: true })
      .click()
    const dialog = page.getByRole("dialog", {
      name: en.listingDetail.sendOffer,
      exact: true,
    })
    await dialog
      .getByLabel(
        en.listingDetail.offerAmount.replace("{currency}", en.common.currency),
        { exact: true },
      )
      .fill("90")
    await dialog.getByRole("checkbox").first().check()
    await dialog
      .getByRole("button", { name: en.listingDetail.offerSubmit, exact: true })
      .click()
    await expect(dialog).toHaveCount(0)
    await expect(
      page.getByRole("button", {
        name: en.listingDetail.offerSent,
        exact: true,
      }),
    ).toHaveAttribute("aria-disabled", "true")
  }
  try {
    await page.goto(`/listings/${listing.id}`)
    await submit()
    expect(
      (
        await request.post(`${api}/api/listings/${listing.id}/offers`, {
          headers,
          data: details,
        })
      ).status(),
    ).toBe(409)
    const state = await (
      await request.get(`${api}/__test/offers`, { headers })
    ).json()
    state.items[0].offer.status = "REFUSED"
    await request.post(`${api}/__test/offers`, {
      headers,
      data: { items: state.items },
    })
    await page.reload()
    await submit()
    const history = await (
      await request.get(`${api}/__test/offers`, { headers })
    ).json()
    expect(
      history.items.map(
        (item: { offer: { status: string } }) => item.offer.status,
      ),
    ).toEqual(["REFUSED", "PENDING"])
    expect(history.items[0].offer.id).not.toBe(history.items[1].offer.id)
    expect(
      (
        await request.post(`${api}/api/listings/${listing.id}/offers`, {
          headers,
          data: details,
        })
      ).status(),
    ).toBe(409)
  } finally {
    await request.delete(`${api}/api/listings/${listing.id}`)
  }
})
