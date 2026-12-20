import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import { listingHref } from "../../../src/lib/listing-urls"

for (const { locale, slug, scenario } of [
  { locale: "en", slug: "nora-benali-2", scenario: "en" },
  { locale: "ar", slug: "نورة-بن-علي-2", scenario: "ar" },
  { locale: "en", slug: "𐐨".repeat(100), scenario: "Unicode slug" },
] as const) {
  test(`seller preview opens a public profile with available listings (${scenario})`, async ({
    page,
    request,
  }) => {
    const userId = randomUUID()
    const ids: string[] = []
    const name = "Nora Benali"
    const profilePath = `/users/${encodeURIComponent(slug)}`
    const title = `Seller preview ${userId}`
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    if (locale === "ar") await page.setViewportSize({ width: 390, height: 844 })
    try {
      for (const status of ["AVAILABLE", "PENDING"]) {
        const response = await request.post(
          "http://localhost:8081/api/listings",
          {
            data: {
              title: status === "AVAILABLE" ? title : `Hidden ${userId}`,
              price: 120,
              status,
              cityIds: ["1"],
              categoryId: "c1",
            },
          },
        )
        expect(response.ok()).toBeTruthy()
        const { id } = await response.json()
        ids.push(id)
        expect(
          (
            await request.put(`http://localhost:8081/api/listings/${id}`, {
              data: {
                userId,
                sellerSlug: slug,
                sellerFirstName: "Nora",
                sellerLastName: "Benali",
                sellerCity: "Rabat",
                sellerProfileImageKey: `${userId}/profile/${randomUUID()}.png`,
              },
            })
          ).ok(),
        ).toBeTruthy()
      }
      await page.route("https://**/users/**", (route) =>
        route.fulfill({
          contentType: "image/png",
          body: Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
            "base64",
          ),
        }),
      )
      await page.goto(`/search?query=${encodeURIComponent(title)}`)
      const card = page.locator("article").filter({
        has: page.getByRole("heading", { name: title, exact: true }),
      })
      const price = card.locator("strong")
      await expect(price).toHaveText(`120 ${locale === "ar" ? "د.م." : "DH"}`)
      const seller = card.locator('[data-slot="hover-card-trigger"]')
      await expect(seller).toContainText(name)
      await expect(seller).toHaveAttribute("href", profilePath)
      await seller.hover()
      const preview = page.locator('[data-slot="hover-card-content"]')
      await expect(preview).toBeVisible()
      await expect(preview.getByText(name, { exact: true })).toBeVisible()
      await expect(
        preview.getByText(locale === "en" ? "Rabat" : "الرباط", {
          exact: true,
        }),
      ).toBeVisible()
      await expect(
        preview.getByText(
          locale === "en" ? "Joined March 2024" : /عضو منذ.*٢٠٢٤|عضو منذ.*2024/,
        ),
      ).toBeVisible()
      const avatar = preview.getByRole("img")
      await expect(avatar.locator("img")).toBeVisible()
      expect((await avatar.boundingBox())!.width).toBe(56)
      const profileLink = preview.getByRole("link")
      await expect(profileLink).toHaveAttribute("data-slot", "badge")
      await expect(profileLink).toHaveAttribute("href", profilePath)
      await profileLink.click()
      await expect(page).toHaveURL(profilePath)
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(name)
      await expect(
        page
          .getByRole("heading", { level: 1 })
          .locator("..")
          .getByText(locale === "en" ? "Rabat" : "الرباط", { exact: true }),
      ).toBeVisible()
      const profileHeader = page
        .getByRole("heading", { level: 1 })
        .locator("..")
      await expect(
        profileHeader.getByText(
          locale === "en" ? "Joined March 2024" : /عضو منذ.*٢٠٢٤|عضو منذ.*2024/,
        ),
      ).toBeVisible()
      await expect(
        profileHeader.getByText(
          locale === "en" ? "1 available product" : "منتج واحد متاح",
          { exact: true },
        ),
      ).toBeVisible()
      await expect(page.locator("main article")).toHaveCount(1)
      await expect(
        page.getByRole("heading", { name: title, exact: true }),
      ).toBeVisible()
      await expect(
        page.getByText(`Hidden ${userId}`, { exact: true }),
      ).toHaveCount(0)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)

      await page
        .getByRole("heading", { name: title, exact: true })
        .getByRole("link")
        .click()
      const listingSeller = page
        .getByRole("heading", { level: 1 })
        .locator("..")
        .locator('[data-slot="hover-card-trigger"]')
      await expect(listingSeller).toContainText(name)
      await expect(listingSeller).toHaveAttribute("href", profilePath)
      await listingSeller.click()
      await expect(page).toHaveURL(profilePath)
      await page
        .getByRole("heading", { name: title, exact: true })
        .getByRole("link")
        .click()
      await page.mouse.move(0, 0)
      await listingSeller.focus()
      await expect(preview).toBeVisible()
      await expect(preview.getByText(name, { exact: true })).toBeVisible()
      await expect(
        preview.getByText(locale === "en" ? "Rabat" : "الرباط", {
          exact: true,
        }),
      ).toBeVisible()
      await expect(
        preview.getByText(
          locale === "en" ? "Joined March 2024" : /عضو منذ.*٢٠٢٤|عضو منذ.*2024/,
        ),
      ).toBeVisible()
      await preview.getByRole("link").click()
      await expect(page).toHaveURL(profilePath)
      await page.goto(`/users/${userId}/${encodeURIComponent(slug)}?page=99`)
      await expect(page).toHaveURL(profilePath)
      await page.goto(`/users/${userId}`)
      await expect(page).toHaveURL(profilePath)
      await page.goto(`/users/${userId}/old-name?page=99`)
      await expect(page).toHaveURL(profilePath)

      await request.put(`http://localhost:8081/api/listings/${ids[0]}`, {
        data: { status: "SOLD" },
      })
      await page.reload()
      await expect(
        page.getByRole("main").locator('[data-slot="empty"]'),
      ).toBeVisible()
      await expect(
        page
          .getByRole("heading", { level: 1 })
          .locator("..")
          .getByText(
            locale === "en" ? "0 available products" : "لا توجد منتجات متاحة",
            { exact: true },
          ),
      ).toBeVisible()
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(name)
      await expect(
        page
          .getByRole("heading", { level: 1 })
          .locator("..")
          .getByText(locale === "en" ? "Rabat" : "الرباط", { exact: true }),
      ).toBeVisible()
      await request.put(`http://localhost:8081/api/listings/${ids[0]}`, {
        data: { sellerFirstName: "نورة", sellerLastName: "بن علي" },
      })
      await page.goto(profilePath)
      await expect(page).toHaveURL(profilePath)
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "نورة بن علي",
      )
    } finally {
      for (const id of ids)
        await request.delete(`http://localhost:8081/api/listings/${id}`)
    }
  })
}

for (const scenario of [
  {
    locale: "en",
    includeLocation: true,
    address: "12 Riad Market Street",
    postalCode: "10000",
  },
  {
    locale: "ar",
    includeLocation: true,
    address: "12 Riad Market Street",
    postalCode: "10000",
  },
  { locale: "en", includeLocation: true, address: null, postalCode: null },
  {
    locale: "en",
    includeLocation: false,
    address: "12 Riad Market Street",
    postalCode: "10000",
  },
]) {
  test(`store seller hover shows only its published city and address (${scenario.locale}, ${
    scenario.includeLocation
      ? scenario.address
        ? "full"
        : "city only"
      : "hidden"
  })`, async ({ page, request }) => {
    const ownerId = randomUUID(),
      storeId = randomUUID(),
      token = `hover-${randomUUID()}`
    const store = {
      id: storeId,
      ownerId,
      role: "OWNER",
      slug: `riad-${randomUUID()}`,
      shopName: "Riad Boutique",
      includeLocation: scenario.includeLocation,
      city: "Rabat",
      address: scenario.address,
      postalCode: scenario.postalCode,
      createdAt: "2026-01-15T10:00:00Z",
    }
    await request.post("http://localhost:8081/__test/store-access", {
      data: { token, userId: ownerId, stores: [store] },
    })
    const title = `Store location ${randomUUID()}`
    const created = await request.post("http://localhost:8081/api/listings", {
      headers: { Authorization: `Bearer ${token}`, "X-Store-Id": storeId },
      data: {
        title,
        price: 120,
        status: "AVAILABLE",
        cityIds: ["1"],
        categoryId: "c1",
      },
    })
    expect(created.ok()).toBe(true)
    const { id } = await created.json()
    await request.put(`http://localhost:8081/api/listings/${id}`, {
      data: {
        sellerSlug: store.slug,
        sellerName: store.shopName,
        sellerFirstName: "Personal",
        sellerLastName: "Owner",
        sellerCity: "Casablanca",
        sellerLocation: "Old public address",
        sellerJoinedDate: "2024-03-01T00:00:00Z",
      },
    })
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: scenario.locale,
        domain: "localhost",
        path: "/",
      },
    ])
    if (scenario.locale === "ar")
      await page.setViewportSize({ width: 390, height: 844 })
    try {
      for (const location of ["card", "detail"]) {
        await page.goto(
          location === "card"
            ? `/search?query=${encodeURIComponent(title)}`
            : listingHref(id, title),
        )
        const trigger =
          location === "card"
            ? page
                .locator("article")
                .filter({
                  has: page.getByRole("heading", { name: title, exact: true }),
                })
                .locator('[data-slot="hover-card-trigger"]')
            : page
                .getByRole("heading", { level: 1 })
                .locator("..")
                .locator('[data-slot="hover-card-trigger"]')
        if (location === "detail") {
          await page.mouse.move(0, 0)
          await trigger.focus()
        } else await trigger.hover()
        const preview = page.locator('[data-slot="hover-card-content"]')
        await expect(preview).toBeVisible()
        // The store creation year confirms its public metadata has loaded.
        await expect(preview).toContainText(/2026|٢٠٢٦/)
        await expect(preview.getByRole("link")).toHaveAttribute(
          "href",
          `/stores/${store.slug}`,
        )
        if (scenario.includeLocation) {
          await expect(
            preview.getByText(scenario.locale === "ar" ? "الرباط" : "Rabat", {
              exact: true,
            }),
          ).toBeVisible()
          if (scenario.address)
            await expect(
              preview.getByText(`${scenario.address}, ${scenario.postalCode}`, {
                exact: true,
              }),
            ).toBeVisible()
        } else {
          await expect(preview.getByText("Rabat", { exact: true })).toHaveCount(
            0,
          )
          await expect(preview.getByText(/Riad Market Street/)).toHaveCount(0)
        }
        await expect(
          preview.getByText("Old public address", { exact: true }),
        ).toHaveCount(0)
        await expect(
          preview.getByText("Casablanca", { exact: true }),
        ).toHaveCount(0)
        if (
          scenario.locale === "en" &&
          scenario.address &&
          scenario.includeLocation &&
          location === "card"
        )
          await page.screenshot({ path: "/tmp/vestyy-store-seller-hover.png" })
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true)
      }
    } finally {
      await request.delete(`http://localhost:8081/api/listings/${id}`)
    }
  })
}
