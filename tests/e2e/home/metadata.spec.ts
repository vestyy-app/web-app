import { expect, test } from "@playwright/test"
import { setupAuthenticatedSession } from "../../helpers/api-mock"

test("shares metadata across the header, homepage, footer and client navigation", async ({
  page,
}) => {
  const metadataResponses: string[] = []
  // Count completed category GETs across mounted components and navigation.
  await page.route("**/api/catalog/categories", async (route) => {
    const response = await route.fetch()
    metadataResponses.push(await response.text())
    await route.fulfill({ response })
  })
  await page.goto("/")
  const category = page.locator('header nav a[href^="/categories/"]').first()
  await expect(category).toBeVisible()
  await expect(
    page.locator('footer a[href^="/categories/"]').first(),
  ).toBeVisible()
  await page.waitForLoadState("networkidle")
  const countMetadata = async () => metadataResponses.length
  await expect.poll(countMetadata).toBe(1)
  await category.click()
  await expect(page.locator("aside[aria-label]")).toBeVisible()
  await page.waitForLoadState("networkidle")
  expect(await countMetadata()).toBe(1)
})

test("persists the catalog for three hours and repairs missing or invalid cache tracking", async ({
  page,
  context,
}) => {
  const metadataResponses: string[] = []
  await page.route("**/api/catalog/categories", async (route) => {
    const response = await route.fetch()
    metadataResponses.push(await response.text())
    await route.fulfill({ response })
  })
  const countMetadata = () => metadataResponses.length
  const ready = async () => {
    await expect(
      page.locator('header nav a[href^="/categories/"]').first(),
    ).toBeVisible()
    await page.waitForLoadState("networkidle")
  }
  const readCache = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("vestyy:catalog:categories:v1")!),
    )

  await page.goto("/")
  await ready()
  expect(countMetadata()).toBe(1)
  const initial = await readCache()
  expect(initial.data.length).toBeGreaterThan(0)
  const cookie = (await context.cookies()).find(
    (item) => item.name === "vestyy_catalog_categories_fetched_at",
  )!
  expect(cookie.value).toBe(String(initial.fetchedAt))
  expect(cookie.sameSite).toBe("Lax")
  expect(cookie.expires - initial.fetchedAt / 1000).toBeCloseTo(3 * 60 * 60, -1)

  await page.reload()
  await ready()
  expect(countMetadata()).toBe(1)
  expect((await readCache()).fetchedAt).toBe(initial.fetchedAt)

  await test.step("missing cookie triggers a fetch and recreates tracking", async () => {
    await context.clearCookies({ name: "vestyy_catalog_categories_fetched_at" })
    await page.reload()
    await ready()
    expect(countMetadata()).toBe(2)
    expect(
      (await context.cookies()).find(
        (item) => item.name === "vestyy_catalog_categories_fetched_at",
      )?.value,
    ).toBe(String((await readCache()).fetchedAt))
  })

  await test.step("cookie without data cannot suppress fetching", async () => {
    await page.evaluate(() =>
      localStorage.removeItem("vestyy:catalog:categories:v1"),
    )
    await page.reload()
    await ready()
    expect(countMetadata()).toBe(3)
  })

  await test.step("malformed stored data is replaced", async () => {
    await page.evaluate(() =>
      localStorage.setItem("vestyy:catalog:categories:v1", "{broken"),
    )
    await page.reload()
    await ready()
    expect(countMetadata()).toBe(4)
  })

  await test.step("invalid catalog shape is replaced", async () => {
    await page.evaluate(() => {
      const entry = JSON.parse(
        localStorage.getItem("vestyy:catalog:categories:v1")!,
      )
      entry.data = [{ id: "obsolete-without-code-or-slug" }]
      localStorage.setItem(
        "vestyy:catalog:categories:v1",
        JSON.stringify(entry),
      )
    })
    await page.reload()
    await ready()
    expect(countMetadata()).toBe(5)
  })

  await test.step("expired data and cookie are refreshed together", async () => {
    await page.evaluate(() => {
      const entry = JSON.parse(
        localStorage.getItem("vestyy:catalog:categories:v1")!,
      )
      entry.fetchedAt = Date.now() - 3 * 60 * 60 * 1000 - 1000
      localStorage.setItem(
        "vestyy:catalog:categories:v1",
        JSON.stringify(entry),
      )
      document.cookie = `vestyy_catalog_categories_fetched_at=${entry.fetchedAt}; Path=/; SameSite=Lax`
    })
    await page.reload()
    await ready()
    expect(countMetadata()).toBe(6)
    expect(Date.now() - (await readCache()).fetchedAt).toBeLessThan(60_000)
  })
})

test("refreshes the catalog after three hours in an open tab", async ({
  page,
}) => {
  await page.clock.install()
  await page.goto("/")
  await expect(
    page.locator('header nav a[href^="/categories/"]').first(),
  ).toBeVisible()
  const fetchedAt = await page.evaluate(() => {
    const entry = JSON.parse(
      localStorage.getItem("vestyy:catalog:categories:v1")!,
    )
    entry.data[0].code = "men"
    localStorage.setItem("vestyy:catalog:categories:v1", JSON.stringify(entry))
    return entry.fetchedAt
  })
  await page.reload()
  const category = page
    .locator('header nav a[href="/categories/women"]')
    .first()
  await expect(category).toHaveText("Homme")
  await page.clock.fastForward(3 * 60 * 60 * 1000 + 1000)
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem("vestyy:catalog:categories:v1")!)
            .fetchedAt,
      ),
    )
    .toBeGreaterThan(fetchedAt)
  await expect(category).toHaveText("Femme")
})

test("renders warm catalog queries without mounting header category skeletons", async ({
  page,
}) => {
  await setupAuthenticatedSession(page)
  await page.goto("/")
  await expect(
    page.locator('header nav a[href^="/categories/"]').first(),
  ).toBeVisible()
  await page.waitForLoadState("networkidle")

  // Record even short-lived category placeholders on client navigation.
  // Account loading has its own skeleton and is independent of this cache.
  await page.evaluate(() => {
    const flashes: string[] = []
    Object.assign(window, { catalogSkeletonFlashes: flashes })
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue
          const scope =
            node.closest("header") ??
            (record.target instanceof Element
              ? record.target.closest("header")
              : null)
          if (
            scope &&
            (node.matches("[data-header-categories-loading]") ||
              node.querySelector("[data-header-categories-loading]"))
          ) {
            flashes.push(scope.tagName)
          }
          for (const section of node.querySelectorAll("header")) {
            if (section.querySelector("[data-header-categories-loading]"))
              flashes.push(section.tagName)
          }
        }
      }
    }).observe(document, { childList: true, subtree: true })
  })
  await page.locator('header nav a[href^="/categories/"]').first().click()
  await expect(
    page.locator('header nav a[href^="/categories/"]').first(),
  ).toBeVisible()
  await page.waitForLoadState("networkidle")
  expect(
    await page.evaluate(
      () =>
        (window as typeof window & { catalogSkeletonFlashes: string[] })
          .catalogSkeletonFlashes,
    ),
  ).toEqual([])
})

test("category navigation and filters render while cities and sizes are pending", async ({
  page,
}) => {
  const pending = new Set<string>()
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/api/catalog/*", async (route) => {
    const resource = new URL(route.request().url()).pathname.split("/").at(-1)!
    if (resource === "cities" || resource === "sizes") {
      pending.add(resource)
      await gate
    }
    await route.continue()
  })
  try {
    await page.goto("/search")
    await expect.poll(() => [...pending].sort()).toEqual(["cities", "sizes"])
    await expect(
      page.locator('header nav a[href="/categories/women"]').first(),
    ).toBeVisible()
    await expect(page.locator('details[data-filter="category"]')).toBeVisible()
  } finally {
    release()
  }
  await page.waitForLoadState("networkidle")
})

test("accepts null nested subCategories from older backends", async ({
  page,
}) => {
  await page.route("**/api/catalog/categories", async (route) => {
    const response = await route.fetch()
    const result = await response.json()
    for (const root of result.data ?? []) {
      for (const child of root.subCategories ?? []) {
        child.subCategories = null
      }
    }
    await route.fulfill({ response, json: result })
  })
  await page.goto("/")
  await expect(
    page.locator('header nav a[href="/categories/women"]').first(),
  ).toBeVisible()
  await page.locator('header nav a[href="/categories/women"]').first().click()
  await expect(
    page.locator('main nav a[href="/categories/women/dresses"]'),
  ).toBeVisible()
})
