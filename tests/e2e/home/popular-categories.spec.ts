import { expect, test } from "@playwright/test"
import categories from "../../../src/i18n/categories.json" with { type: "json" }

for (const locale of ["fr", "ar", "en"] as const) {
  test(`Welcome shows ranked category links in ${locale}`, async ({
    page,
    context,
  }) => {
    await context.addCookies([
      { name: "vestio_locale", value: locale, domain: "localhost", path: "/" },
    ])
    await page.setViewportSize({
      width: locale === "en" ? 1440 : 390,
      height: 844,
    })
    await page.goto("/welcome")
    const section = page
      .locator("main section")
      .filter({ has: page.locator("ol") })
      .first()
    const links = section.getByRole("link")
    await expect(links).toHaveCount(6)
    for (const [i, code] of ([
      "women",
      "men",
      "accessories",
    ] as const).entries()) {
      await expect(links.nth(i)).toHaveAccessibleName(categories[code][locale])
      await expect(links.nth(i)).toHaveAttribute("href", "/categories/" + code)
    }
    await expect(links.nth(4)).toHaveAttribute(
      "href",
      "/categories/accessories/travel",
    )
    const next = section.getByRole("button").last()
    await expect(next).toBeEnabled()
    await next.click()
    await expect(section.getByRole("button").first()).toBeEnabled()
    await section.getByRole("button").first().click()
    await expect(links.first()).toBeInViewport({ ratio: 0.95 })
    await links.first().click()
    await expect(page).toHaveURL(/\/categories\/women$/)
  })
}
