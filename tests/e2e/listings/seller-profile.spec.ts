import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"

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
      await expect(price).toContainText("120")
      await expect(price.locator('svg[aria-hidden="true"]')).toHaveCount(1)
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
