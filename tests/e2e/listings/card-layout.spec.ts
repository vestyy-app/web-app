import { expect, test } from "@playwright/test"

for (const locale of ["en", "ar"] as const) {
  test(`cards keep details compact and seller rows aligned with short titles and extra sizes (${locale})`, async ({
    page,
    request,
  }) => {
    const ids: string[] = []
    const fixtures = [
      {
        title: "Cardfit tee",
        colors: ["Blue", " blue ", "BLUE", "", "Ｂｌｕｅ"],
        sizes: ["M", "L", "XL"],
      },
      {
        title:
          "Cardfit long title that wraps onto two lines and stays aligned with the shorter title",
        colors: ["Blue"],
        sizes: ["M"],
      },
      { title: "Cardfit coat", colors: [], sizes: [] },
      { title: "Cardfit scarf", colors: [], sizes: [] },
      {
        title: "Cardfit shoes",
        colors: ["White"],
        sizes: [
          "A very long size name that must fit on the same line",
          "Second size",
          "Third size",
        ],
      },
    ].map((fixture) => ({
      ...fixture,
      title: fixture.title.replace("Cardfit", `Cardfit${locale}`),
    }))
    try {
      for (const fixture of fixtures) {
        const response = await request.post(
          "http://localhost:8081/api/listings",
          {
            data: {
              title: fixture.title,
              colors: fixture.colors,
              price: 100,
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
              data: { sizeNames: fixture.sizes },
            })
          ).ok(),
        ).toBeTruthy()
      }
      await page.context().addCookies([
        {
          name: "vestio_locale",
          value: locale,
          domain: "localhost",
          path: "/",
        },
      ])
      await page.goto(`/search?query=Cardfit${locale}`)
      const cards = page.getByRole("main").locator("article")
      await expect(cards).toHaveCount(5)
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 900 })
        const short = cards.filter({
          has: page.getByRole("heading", {
            name: fixtures[0].title,
            exact: true,
          }),
        })
        const long = cards.filter({
          has: page.getByRole("heading", {
            name: fixtures[1].title,
            exact: true,
          }),
        })
        expect((await short.locator("h3").boundingBox())!.height).toBe(
          (await long.locator("h3").boundingBox())!.height,
        )
        await expect(long.locator("h3")).toHaveAttribute(
          "title",
          fixtures[1].title,
        )
        expect(
          await long
            .locator("h3")
            .evaluate((heading) => heading.scrollWidth > heading.clientWidth),
        ).toBe(true)
        const extra = short.getByText("+2", { exact: true })
        await expect(
          short.locator('span[style*="background-color"]'),
        ).toHaveCount(1)
        const swatch = short.locator('[data-slot="tooltip-trigger"]')
        await swatch.hover()
        await expect(page.getByRole("tooltip")).toHaveText(
          locale === "ar" ? "أزرق" : "Blue",
        )
        await page.mouse.move(0, 0)
        await swatch.focus()
        await expect(page.getByRole("tooltip")).toHaveText(
          locale === "ar" ? "أزرق" : "Blue",
        )
        await swatch.blur()
        await expect(extra).toBeVisible()
        await expect(extra).toHaveAttribute("title", "L, XL")
        const row = extra.locator("..")
        const badges = await row.locator('[data-slot="badge"]').all()
        const centers = await Promise.all(
          badges.map(async (badge) => {
            const box = (await badge.boundingBox())!
            return box.y + box.height / 2
          }),
        )
        expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(1)
        const layout = await cards.evaluateAll((nodes) =>
          nodes.map((node) => {
            const card = node.getBoundingClientRect()
            const price = node.querySelector("strong")!
            const previousDetail = price.previousElementSibling!
            const seller = node.querySelector(
              '[data-slot="hover-card-trigger"]',
            )!
            return {
              height: card.height,
              detailGap:
                price.getBoundingClientRect().top -
                previousDetail.getBoundingClientRect().bottom,
              footerGap:
                seller.parentElement!.getBoundingClientRect().top -
                price.getBoundingClientRect().bottom,
              seller:
                node
                  .querySelector('[data-slot="hover-card-trigger"]')!
                  .getBoundingClientRect().bottom - card.top,
            }
          }),
        )
        for (const key of ["height", "seller"] as const) {
          const values = layout.map((item) => item[key])
          expect(Math.max(...values) - Math.min(...values)).toBeLessThan(1)
        }
        for (const card of layout) {
          expect(Math.abs(card.detailGap - 12)).toBeLessThan(1)
          expect(card.footerGap).toBeGreaterThanOrEqual(16)
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true)
      }
    } finally {
      for (const id of ids)
        await request.delete(`http://localhost:8081/api/listings/${id}`)
    }
  })
}
