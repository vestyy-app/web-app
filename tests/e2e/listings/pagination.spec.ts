import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test"
import { randomUUID } from "node:crypto"

const backend = "http://localhost:8081"

test.describe.configure({ mode: "serial" })

async function session(page: Page, token = "mock-access-token") {
  await page.context().addCookies([
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    {
      name: "vestio_authenticated",
      value: "1",
      domain: "localhost",
      path: "/",
    },
    { name: "vestio_token", value: token, domain: "localhost", path: "/" },
  ])
}

async function seed(
  request: APIRequestContext,
  count: number,
  status = "AVAILABLE",
) {
  const prefix = `Pagination-${randomUUID()}`
  const items: {
    id: string
    title: string
  }[] = []
  for (let index = 0; index < count; index++) {
    const title = `${prefix}-${String(index).padStart(2, "0")}`
    const response = await request.post(`${backend}/api/listings`, {
      data: {
        title,
        status,
        price: 100,
        cityIds: ["1"],
        categoryId: "c1",
        colors: [index < 7 ? "Blue" : "Red"],
      },
    })
    items.push(await response.json())
  }
  return { prefix, items }
}

async function cleanup(request: APIRequestContext, items: { id: string }[]) {
  for (const { id } of items)
    await request.delete(`${backend}/api/listings/${id}`)
}

test("search pages preserve filters, stop at the last page, and recover stale URLs", async ({
  page,
  request,
}) => {
  const { prefix, items } = await seed(request, 41)
  try {
    await session(page)
    await page.goto(`/search?query=${prefix}&cityIds=1`)
    const pagination = page.getByRole("navigation", {
      name: "Pagination",
      exact: true,
    })
    await expect(
      page.getByRole("img", { name: items[0].title, exact: true }),
    ).toBeVisible()
    const more = page.getByRole("button", { name: "Load more", exact: true })
    await expect(page.locator("article h3")).toHaveCount(40)
    await more.click()
    await expect(page.locator("article h3")).toHaveCount(41)
    await expect(more).toHaveCount(0)
    await pagination
      .getByRole("link", { name: "Next page", exact: true })
      .click()
    await expect(page).toHaveURL(new RegExp(`query=${prefix}&cityIds=1&page=1`))
    await expect(
      page.getByRole("img", { name: items[40].title, exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole("img", { name: items[0].title, exact: true }),
    ).toHaveCount(0)
    await expect(
      pagination.getByRole("button", { name: "Next page", exact: true }),
    ).toBeDisabled()
    await pagination
      .getByRole("link", { name: "Previous page", exact: true })
      .click()
    await expect(page).not.toHaveURL(/page=/)
    await page.goto(`/search?query=${prefix}&cityIds=1&colors=Blue`)
    await expect(
      page.getByRole("img", { name: items[0].title, exact: true }),
    ).toBeVisible()
    await expect(pagination).toHaveCount(0)
    await page.goto(`/search?query=${prefix}&page=99`)
    await expect(page).toHaveURL(new RegExp(`query=${prefix}&page=1$`))
    await expect(
      page.getByRole("img", { name: items[40].title, exact: true }),
    ).toBeVisible()
  } finally {
    await cleanup(request, items)
  }
})

test("favorites return to the preceding page when its last saved item is removed", async ({
  page,
  request,
}) => {
  const { items } = await seed(request, 21)
  const token = `notification-test-favorites-${randomUUID()}`
  try {
    for (const { id } of items)
      await request.post(`${backend}/api/listings/${id}/favorite`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    await session(page, token)
    await page.goto("/favorites")
    const pagination = page.getByRole("navigation", {
      name: "Pagination",
      exact: true,
    })
    await pagination
      .getByRole("button", { name: "Next page", exact: true })
      .click()
    await expect(
      page.getByRole("img", { name: items[0].title, exact: true }),
    ).toBeVisible()
    await page.getByRole("button", { name: /remove.*favorites/i }).click()
    await expect(
      page.getByRole("img", { name: items[0].title, exact: true }),
    ).toHaveCount(0)
    await expect(
      page.getByRole("img", { name: items[20].title, exact: true }),
    ).toBeVisible()
    await expect(pagination).toHaveCount(0)
  } finally {
    await cleanup(request, items)
  }
})

test("signed-in home and profile expose all pages and profile filters by owner", async ({
  page,
  request,
}) => {
  const { items } = await seed(request, 45)
  const other = await request.post(`${backend}/api/listings`, {
    data: {
      title: "Other seller pagination",
      price: 10,
      cityIds: ["1"],
      categoryId: "c1",
    },
  })
  const stranger = await other.json()
  await request.put(`${backend}/api/listings/${stranger.id}`, {
    data: { userId: "other-user" },
  })
  try {
    await session(page)
    await page.goto("/welcome")
    // Wait for the hydration-dependent masonry grid before clicking navigation.
    await expect(
      page.locator("main #shop [data-masonry-gallery] > div"),
    ).toHaveCount(4)
    const pagination = page.getByRole("navigation", {
      name: "Pagination",
      exact: true,
    })
    await pagination
      .getByRole("link", { name: "Next page", exact: true })
      .click()
    await expect(page).toHaveURL("/latest?page=1")
    await expect(
      page.getByRole("img", { name: items[44].title, exact: true }),
    ).toBeVisible()
    await page.goto("/profile")
    await pagination
      .getByRole("button", { name: /^Page \d+$/ })
      .last()
      .click()
    await expect(
      page.getByRole("img", { name: items[44].title, exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole("img", { name: stranger.title, exact: true }),
    ).toHaveCount(0)
  } finally {
    await cleanup(request, [...items, stranger])
  }
})

test("pending listing pages and offer drawer pages are reachable on mobile", async ({
  page,
  request,
}) => {
  const { items } = await seed(request, 21, "PENDING")
  const token = `notification-test-${randomUUID()}`
  const offers = Array.from({ length: 21 }, (_, index) => ({
    offer: {
      id: randomUUID(),
      listingId: randomUUID(),
      price: 100,
      deliveryTypes: ["MEETUP"],
      message: "",
      status: "ACCEPTED",
      createdAt: "2026-01-01T00:00:00Z",
    },
    listingTitle: `Paged offer ${index}`,
    listingStatus: "AVAILABLE",
    direction: "received",
  }))
  await request.post(`${backend}/__test/offers`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { items: offers },
  })
  try {
    await session(page, token)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/listings/pending")
    const pagination = page.getByRole("navigation", {
      name: "Pagination",
      exact: true,
    })
    await pagination
      .getByRole("button", { name: "Next page", exact: true })
      .click()
    await expect(
      page.getByRole("img", { name: items[20].title, exact: true }),
    ).toBeVisible()
    // The header's offer entry opens the same paginated inbox on mobile.
    await page.getByRole("button", { name: "Open menu", exact: true }).click()
    await page
      .locator("[data-offers-trigger]")
      .filter({ visible: true })
      .first()
      .click()
    const dialog = page.getByRole("dialog")
    await dialog.getByRole("button", { name: "Next page", exact: true }).click()
    await expect(
      dialog.getByRole("link", { name: "Paged offer 20", exact: true }),
    ).toBeVisible()
    await expect(
      dialog.getByRole("link", { name: "Paged offer 0", exact: true }),
    ).toHaveCount(0)
  } finally {
    await cleanup(request, items)
  }
})

test("standard cards stay uniform and welcome photos vary on narrow screens", async ({
  page,
  request,
}) => {
  const { prefix, items } = await seed(request, 7)
  try {
    for (const path of ["/welcome", `/search?query=${prefix}`]) {
      await page.goto(path)
      const cards =
        path === "/welcome"
          ? page.locator("main #shop article")
          : page.locator("main article")
      await expect(cards.nth(4)).toBeVisible()
      for (const width of [390, 768, 1280, 1536]) {
        await page.setViewportSize({ width, height: 844 })
        await expect(async () => {
          const boxes = await cards.evaluateAll((nodes) =>
            nodes.map((node) => node.getBoundingClientRect().toJSON()),
          )
          const heights = new Set(boxes.map((box) => Math.round(box.height)))
            .size
          if (path === "/welcome") {
            expect(heights).toBeGreaterThan(1)
            const bottoms = await page
              .locator("main #shop [data-masonry-gallery]:visible > div")
              .evaluateAll((columns) =>
                columns.map(
                  (column) =>
                    column.lastElementChild!.getBoundingClientRect().bottom,
                ),
              )
            expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThan(2)
          } else expect(heights).toBe(1)
          expect(
            new Set(boxes.map((box) => Math.round(box.left))).size,
          ).toBeGreaterThanOrEqual(width >= 1280 ? 3 : 2)
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width)
        }).toPass({ timeout: 5_000 })
      }
    }
    const cards = page.locator("main article")
    await cards.first().locator("h3 a").click()
    await expect(page).toHaveURL(/\/listings\//)
  } finally {
    await cleanup(request, items)
  }
})

test("welcome pagination opens the matching latest-listings page", async ({
  page,
  request,
}) => {
  const { items } = await seed(request, 41)
  try {
    await page
      .context()
      .addCookies([
        { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
      ])
    await page.goto("/welcome")
    await expect(page.locator("main #shop article")).toHaveCount(40)
    // The server renders two masonry columns; wait for the desktop layout to
    // hydrate before clicking navigation below a grid that moves on hydration.
    await expect(
      page.locator("main #shop [data-masonry-gallery] > div"),
    ).toHaveCount(4)
    await expect(
      page.getByRole("button", { name: "Load more", exact: true }),
    ).toHaveCount(0)
    const pagination = page.getByRole("navigation", {
      name: "Pagination",
      exact: true,
    })
    const secondPage = pagination.getByRole("link", {
      name: "Page 2",
      exact: true,
    })
    await expect(secondPage).toHaveAttribute("href", "/latest?page=1")
    await expect(
      pagination.getByRole("link", { name: "Page 1", exact: true }),
    ).toHaveAttribute("href", "/latest")
    await secondPage.click()
    await expect(page).toHaveURL("/latest?page=1")
    await expect(
      page.getByRole("heading", { level: 1, name: "Latest listings" }),
    ).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL("/welcome")
    await pagination
      .getByRole("link", { name: "Next page", exact: true })
      .click()
    await expect(page).toHaveURL("/latest?page=1")
  } finally {
    await cleanup(request, items)
  }
})

test("listing responses supply saved status beyond 100 loaded listings without extra reads", async ({
  page,
  request,
}) => {
  const { prefix, items } = await seed(request, 120)
  for (const item of items)
    await request.put(`${backend}/api/listings/${item.id}`, {
      data: { userId: "pagination-other-seller" },
    })
  const token = `notification-test-favorites-${randomUUID()}`
  const headers = { Authorization: `Bearer ${token}` }
  const reads = async (): Promise<{
    path: string
    listingIds: string[]
    storeId: string | null
  }[]> =>
    (
      await (
        await request.get(`${backend}/__test/favorites`, { headers })
      ).json()
    ).calls
  try {
    for (const item of [items[0], items[119]])
      expect(
        (
          await request.post(`${backend}/api/listings/${item.id}/favorite`, {
            headers,
          })
        ).ok(),
      ).toBeTruthy()
    await session(page, token)
    await page.goto(`/search?query=${prefix}`)
    const card = (item: { title: string }) => page.locator("article").filter({
        has: page.getByRole("heading", { name: item.title, exact: true }),
      })
    await expect(
      card(items[0]).getByRole("button", { name: /remove.*favorites/i }),
    ).toBeEnabled()
    const more = page.getByRole("button", { name: "Load more", exact: true })
    await more.click()
    await expect(page.locator("article h3")).toHaveCount(80)
    await more.click()
    await expect(page.locator("article h3")).toHaveCount(120)
    await expect(
      card(items[119]).getByRole("button", { name: /remove.*favorites/i }),
    ).toBeEnabled()
    expect(await reads()).toEqual([])
    const beforeToggle = (await reads()).length
    await card(items[118])
      .getByRole("button", { name: /(?:add|save).*favorites/i })
      .click()
    await expect(
      card(items[118]).getByRole("button", { name: /remove.*favorites/i }),
    ).toBeEnabled()
    await card(items[119])
      .getByRole("button", { name: /remove.*favorites/i })
      .click()
    await expect(
      card(items[119]).getByRole("button", {
        name: /(?:add|save).*favorites/i,
      }),
    ).toBeEnabled()
    expect((await reads()).length).toBe(beforeToggle)
    await page.goto(`/listings/${items[118].id}`)
    await expect(
      page.getByRole("button", { name: "Remove from favorites", exact: true }),
    ).toHaveAttribute("aria-pressed", "true")
    expect((await reads()).length).toBe(beforeToggle)
    await page.context().clearCookies()
    await session(page, `notification-test-other-${randomUUID()}`)
    await page.goto(`/search?query=${prefix}`)
    await expect(
      card(items[0]).getByRole("button", { name: /(?:add|save).*favorites/i }),
    ).toHaveAttribute("aria-pressed", "false")
    await page.context().clearCookies()
    await page
      .context()
      .addCookies([
        { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
      ])
    await page.goto(`/search?query=${prefix}`)
    await expect(
      card(items[0]).getByRole("button", { name: /(?:add|save).*favorites/i }),
    ).toBeVisible()
    await session(page, token)
    await page.goto("/favorites")
    await expect(
      page.getByRole("heading", { name: items[118].title, exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: items[119].title, exact: true }),
    ).toHaveCount(0)
    expect(
      (await reads()).some((call) => call.path === "/api/listings/favorites"),
    ).toBe(true)
  } finally {
    await page.goto("about:blank")
    await cleanup(request, items)
  }
})
