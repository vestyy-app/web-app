import { expect, test } from "@playwright/test"

for (const locale of ["en", "ar"] as const) {
  test(`city placement and expandable colors persist without the removed gender filter (${locale})`, async ({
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
    await page.goto("/search?query=jacket&cityIds=1&minPrice=50&maxPrice=300")
    const panel = page.getByRole("complementary")
    await expect(panel.getByRole("combobox").first()).toBeVisible()
    await expect(panel.locator('input[name="gender"]')).toHaveCount(0)
    const city = panel.getByRole("combobox").nth(0)
    const category = panel.getByRole("combobox").nth(1)
    expect((await city.boundingBox())!.y).toBeLessThan(
      (await category.boundingBox())!.y,
    )
    const colors = panel
      .locator("fieldset")
      .filter({ has: page.locator('input[name="colors"]') })
    await expect(colors.getByRole("checkbox")).toHaveCount(5)
    const toggle = colors.getByRole("button")
    await expect(toggle).toHaveAttribute("aria-expanded", "false")
    await toggle.click()
    await expect(colors.getByRole("checkbox")).toHaveCount(13)
    await colors.locator('input[value="Blue"]').focus()
    await page.keyboard.press("Space")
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
