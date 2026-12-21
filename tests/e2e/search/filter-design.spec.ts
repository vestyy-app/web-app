import { expect, test } from "@playwright/test"
import fr from "../../../src/i18n/dictionaries/fr"
import en from "../../../src/i18n/dictionaries/en"
import ar from "../../../src/i18n/dictionaries/ar"
import { openFilter } from "../../helpers/filter-panel"
import { setupAuthenticatedSession } from "../../helpers/api-mock"

for (const locale of ["fr", "en", "ar"] as const) {
  test(`horizontal filters sit above results beside a guest login block and show all colors (${locale})`, async ({
    page,
  }) => {
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    await page.goto("/search?query=jacket&cityIds=1&minPrice=50&maxPrice=300")
    const panel = page.getByRole("complementary")
    const city = panel.locator('[data-filter="cityIds"] summary')
    const category = panel.locator('[data-filter="category"] summary')
    await expect(city).toBeVisible()
    await expect(city).toHaveAttribute("data-slot", "button")
    await expect(city).toHaveAttribute("data-variant", "outline")
    await expect(panel.locator('input[name="gender"]')).toHaveCount(0)
    await expect(panel.locator('button[type="submit"]')).toHaveCount(0)
    const sidebar = panel
      .locator("..")
      .locator("..")
      .locator(":scope > [data-browse-sidebar]")
    const loginBlock = sidebar.locator("[data-browse-login]")
    await expect(loginBlock).toBeVisible()
    const giveaway = sidebar.locator("[data-giveaway]")
    await expect(giveaway).toBeVisible()
    const tips = sidebar.locator("[data-selling-tips]")
    await expect(
      tips.getByRole("heading", {
        name:
          locale === "fr"
            ? "Vendez plus vite"
            : locale === "en"
              ? "Sell faster"
              : "بع بشكل أسرع",
      }),
    ).toBeVisible()
    await expect(tips.getByRole("listitem")).toHaveCount(3)
    await expect(giveaway.getByRole("link")).toHaveAttribute("href", "/auth")
    const copy = { fr, en, ar }[locale].home.giveaway
    const learnMore = giveaway.getByRole("button", { name: copy.learnMore })
    await learnMore.click()
    const details = page.getByRole("dialog")
    await expect(details).toBeVisible()
    await expect(details.getByRole("listitem")).toHaveCount(3)
    await expect(
      details.getByRole("link", { name: copy.action, exact: true }),
    ).toHaveAttribute("href", "/auth")
    await page.keyboard.press("Escape")
    await expect(details).toHaveCount(0)
    await expect(learnMore).toBeFocused()
    await expect(loginBlock.locator('a[href="/auth"]')).toBeVisible()
    await expect(
      loginBlock.locator('a[href="/auth?mode=register"]'),
    ).toBeVisible()
    const sidebarBounds = (await sidebar.boundingBox())!
    const panelBounds = (await panel.boundingBox())!
    if (locale !== "ar") {
      expect(sidebarBounds.x + sidebarBounds.width).toBeLessThan(panelBounds.x)
    } else {
      expect(sidebarBounds.x).toBeGreaterThan(panelBounds.x + panelBounds.width)
    }
    const results = panel.locator("..").locator(":scope > div").last()
    const resultsBounds = (await results.boundingBox())!
    expect(Math.abs(panelBounds.width - resultsBounds.width)).toBeLessThan(2)
    expect(resultsBounds.y).toBeGreaterThanOrEqual(
      panelBounds.y + panelBounds.height,
    )
    expect(
      Math.abs(
        (await city.boundingBox())!.y - (await category.boundingBox())!.y,
      ),
    ).toBeLessThan(2)
    await openFilter(panel, "colors")
    const colors = panel
      .locator("fieldset")
      .filter({ has: page.locator('input[name="colors"]') })
    await expect(colors.getByRole("checkbox")).toHaveCount(13)
    await expect(
      colors.locator('input[value="Blue"]').locator(".."),
    ).toBeVisible()
    await expect(colors.locator('button[type="button"]')).toHaveCount(0)
    await colors.locator('input[value="Blue"]').focus()
    await page.keyboard.press("Space")
    const filterApply = colors.locator('button[type="submit"]')
    const applyAll = panel.locator(
      '[data-filter-actions] button[type="submit"]',
    )
    for (const button of [filterApply, applyAll]) {
      await expect(button).toBeVisible()
      await expect(button).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
      expect(
        await button.evaluate((element) => {
          const style = getComputedStyle(element)
          return style.color !== style.backgroundColor
        }),
      ).toBe(true)
    }
    await expect(page).toHaveURL(/maxPrice=300$/)
    await expect(colors.locator('input[value="Blue"]')).toBeChecked()
    await expect(colors.getByRole("checkbox")).toHaveCount(14)
    await expect(
      panel.locator('[data-filter="colors"] summary [data-slot="badge"]'),
    ).toHaveText("1")
    await expect(
      panel.locator('[data-filter-actions] button[type="submit"]'),
    ).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(panel.locator('[data-filter="colors"]')).not.toHaveAttribute(
      "open",
      "",
    )
    await panel.locator('[data-filter-actions] button[type="submit"]').click()
    await expect
      .poll(() => new URL(page.url()).searchParams.get("colors"))
      .toBe("Blue")
    expect(new URL(page.url()).searchParams.get("cityIds")).toBe("1")
    expect(new URL(page.url()).searchParams.get("minPrice")).toBe("50")
    expect(new URL(page.url()).searchParams.get("maxPrice")).toBe("300")
    await expect(panel.locator('button[type="submit"]')).toHaveCount(0)
    await page.reload()
    await expect(colors.locator('input[value="Blue"]')).toBeChecked()
    const colorSection = await openFilter(panel, "colors")
    await page.keyboard.press("Escape")
    await expect(colorSection).not.toHaveAttribute("open", "")
    await expect(colorSection.locator("summary")).toBeFocused()
    await colorSection.locator("summary").press("Enter")
    await expect(colorSection).toHaveAttribute("open", "")
    const priceSection = await openFilter(panel, "price")
    await expect(colorSection).not.toHaveAttribute("open", "")
    await page.getByRole("heading", { level: 1 }).click()
    await expect(priceSection).not.toHaveAttribute("open", "")
    await openFilter(panel, "colors")
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(city).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy()
    await setupAuthenticatedSession(page)
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto("/search")
    await expect(loginBlock).toHaveCount(0)
    await expect(tips).toBeVisible()
    await expect(giveaway).toBeVisible()
    await expect(giveaway.getByRole("link")).toHaveAttribute(
      "href",
      "/listings/new",
    )
    expect((await sidebar.boundingBox())!.width).toBe(288)
    await expect(panel.locator('[data-filter="cityIds"] summary')).toBeVisible()
    await giveaway.getByRole("link").click()
    await expect(page).toHaveURL("/listings/new")
  })
}

for (const locale of ["en", "ar"] as const) {
  test(`price inputs stay in sync with the slider and validate the range (${locale})`, async ({
    page,
  }) => {
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    if (locale === "ar") await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/search?query=jacket&minPrice=50&maxPrice=300")
    const panel = page.getByRole("complementary")
    await openFilter(panel, "price")
    const minimum = panel.locator('input[name="minPrice"]')
    const maximum = panel.locator('input[name="maxPrice"]')
    const sliders = panel.getByRole("slider")
    const pricePill = panel.locator('[data-filter="price"] summary')
    const number = (value: number) =>
      new Intl.NumberFormat(locale).format(value)
    await expect(pricePill).toContainText(`${number(50)}–${number(300)}`)
    await expect(minimum).toHaveValue("50")
    await expect(maximum).toHaveValue("300")
    await minimum.fill("6000")
    await maximum.fill("8500")
    const priceApply = panel.locator(
      '[data-filter="price"] button[type="submit"]',
    )
    await expect(priceApply).toBeVisible()
    await expect(priceApply).not.toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    )
    await expect(pricePill).toContainText(`${number(6000)}–${number(8500)}`)
    await expect(sliders.nth(0)).toHaveAttribute("aria-valuenow", "6000")
    await expect(sliders.nth(1)).toHaveAttribute("aria-valuenow", "8500")
    await expect(sliders.nth(1)).toHaveAttribute("aria-valuemax", "9000")
    await maximum.fill("5000")
    await panel.locator('[data-filter-actions] button[type="submit"]').click()
    expect(new URL(page.url()).searchParams.get("maxPrice")).toBe("300")
    expect(
      await maximum.evaluate(
        (input: HTMLInputElement) => input.validity.rangeUnderflow,
      ),
    ).toBe(true)
    await maximum.fill("")
    await expect(sliders.nth(1)).toHaveAttribute("aria-valuenow", "9000")
    await sliders.nth(0).focus()
    await page.keyboard.press("ArrowUp")
    await expect(minimum).toHaveValue("6001")
    await expect(pricePill).toContainText(`${number(6001)}+`)
    await panel.locator('[data-filter-actions] button[type="submit"]').click()
    await expect
      .poll(() => new URL(page.url()).searchParams.get("minPrice"))
      .toBe("6001")
    expect(new URL(page.url()).searchParams.get("maxPrice")).toBeFalsy()
    expect(new URL(page.url()).searchParams.get("query")).toBe("jacket")
    await expect(panel.locator('button[type="submit"]')).toHaveCount(0)
    await expect(pricePill).toContainText(`${number(6001)}+`)
    await openFilter(panel, "price")
    await minimum.fill("")
    await expect(pricePill).toHaveText(
      locale === "en" ? "Price (DH)" : "السعر (د.م.)",
    )
  })
}
