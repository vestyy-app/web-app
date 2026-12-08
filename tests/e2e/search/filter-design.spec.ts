import { expect, test } from "@playwright/test"

for (const locale of ["en", "ar"] as const) {
  test(`city placement and expandable colors persist without the removed gender filter (${locale})`, async ({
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
    await expect(panel.getByRole("combobox").first()).toBeVisible()
    await expect(panel.locator('input[name="gender"]')).toHaveCount(0)
    await expect(panel.locator('button[type="submit"]')).toHaveCount(0)
    const city = panel.getByRole("combobox").nth(0)
    const category = panel.getByRole("combobox").nth(1)
    expect((await city.boundingBox())!.y).toBeLessThan(
      (await category.boundingBox())!.y,
    )
    const colors = panel
      .locator("fieldset")
      .filter({ has: page.locator('input[name="colors"]') })
    await expect(colors.getByRole("checkbox")).toHaveCount(5)
    const toggle = colors.locator('button[type="button"]')
    await expect(toggle).toHaveAttribute("aria-expanded", "false")
    await toggle.click()
    await expect(colors.getByRole("checkbox")).toHaveCount(13)
    await colors.locator('input[value="Blue"]').focus()
    await page.keyboard.press("Space")
    await expect(colors.locator('button[type="submit"]')).toBeVisible()
    await expect(page).toHaveURL(/maxPrice=300$/)
    await toggle.click()
    await expect(colors.locator('input[value="Blue"]')).toBeChecked()
    await expect(colors.getByRole("checkbox")).toHaveCount(7)
    await panel.locator('button[type="submit"]').click()
    await expect
      .poll(() => new URL(page.url()).searchParams.get("colors"))
      .toBe("Blue")
    expect(new URL(page.url()).searchParams.get("cityIds")).toBe("1")
    expect(new URL(page.url()).searchParams.get("minPrice")).toBe("50")
    expect(new URL(page.url()).searchParams.get("maxPrice")).toBe("300")
    await expect(panel.locator('button[type="submit"]')).toHaveCount(0)
    await page.reload()
    await expect(colors.locator('input[value="Blue"]')).toBeChecked()
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(city).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy()
  })
}

for (const locale of ["en", "ar"] as const) {
  test(`price inputs stay in sync with the slider and validate the range (${locale})`, async ({
    page,
  }) => {
    await page
      .context()
      .addCookies([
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
    const minimum = panel.locator('input[name="minPrice"]')
    const maximum = panel.locator('input[name="maxPrice"]')
    const sliders = panel.getByRole("slider")
    await expect(minimum).toHaveValue("50")
    await expect(maximum).toHaveValue("300")
    await minimum.fill("6000")
    await maximum.fill("8500")
    await expect(sliders.nth(0)).toHaveAttribute("aria-valuenow", "6000")
    await expect(sliders.nth(1)).toHaveAttribute("aria-valuenow", "8500")
    await expect(sliders.nth(1)).toHaveAttribute("aria-valuemax", "9000")
    await maximum.fill("5000")
    await panel.locator('button[type="submit"]').click()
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
    await panel.locator('button[type="submit"]').click()
    await expect
      .poll(() => new URL(page.url()).searchParams.get("minPrice"))
      .toBe("6001")
    expect(new URL(page.url()).searchParams.get("maxPrice")).toBeFalsy()
    expect(new URL(page.url()).searchParams.get("query")).toBe("jacket")
    await expect(panel.locator('button[type="submit"]')).toHaveCount(0)
  })
}
