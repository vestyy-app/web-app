import { expect, test } from "@playwright/test"
import { openFilter } from "../../helpers/filter-panel"

for (const locale of ["en", "ar"] as const) {
  test(`price slider supports keyboard, persistence, unlimited prices and mobile dragging (${locale})`, async ({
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
    await page.goto("/search?query=jacket&cityIds=1&minPrice=100&maxPrice=500")
    const panel = page.getByRole("complementary")
    await openFilter(panel, "price")
    const sliders = panel.getByRole("slider")
    const min = sliders.nth(0)
    const max = sliders.nth(1)
    await expect(min).toHaveAttribute("aria-valuenow", "100")
    await expect(max).toHaveAttribute("aria-valuenow", "500")
    await min.focus()
    await min.press(locale === "en" ? "ArrowRight" : "ArrowLeft")
    await max.focus()
    await max.press(locale === "en" ? "ArrowLeft" : "ArrowRight")
    await expect(min).toHaveAttribute("aria-valuenow", "101")
    await expect(max).toHaveAttribute("aria-valuenow", "499")
    await panel.locator('[data-filter-actions] button[type="submit"]').click()
    await expect
      .poll(() => new URL(page.url()).searchParams.get("minPrice"))
      .toBe("101")
    expect(new URL(page.url()).searchParams.get("maxPrice")).toBe("499")
    expect(new URL(page.url()).searchParams.get("cityIds")).toBe("1")
    await page.reload()
    await openFilter(panel, "price")
    await expect(min).toHaveAttribute("aria-valuenow", "101")
    await expect(max).toHaveAttribute("aria-valuenow", "499")
    await min.focus()
    await min.press("End")
    expect(Number(await min.getAttribute("aria-valuenow"))).toBeLessThanOrEqual(
      Number(await max.getAttribute("aria-valuenow")),
    )
    await min.press("Home")
    await max.focus()
    await max.press("End")
    await expect(panel.locator('input[name="maxPrice"]')).toHaveValue("")
    await expect(max).toHaveAttribute(
      "aria-valuetext",
      locale === "en" ? "No limit" : "بدون حد",
    )
    await panel.locator('[data-filter-actions] button[type="submit"]').click()
    await expect
      .poll(() => new URL(page.url()).searchParams.get("maxPrice"))
      .toBe("")
    await openFilter(panel, "price")
    await page.setViewportSize({ width: 390, height: 844 })
    await max.scrollIntoViewIfNeeded()
    const bounds = (await max.boundingBox())!
    await page.mouse.move(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
      bounds.x + bounds.width / 2 + (locale === "en" ? -80 : 80),
      bounds.y + bounds.height / 2,
      { steps: 8 },
    )
    await page.mouse.up()
    expect(Number(await max.getAttribute("aria-valuenow"))).toBeLessThan(5000)
    await expect(panel.locator('input[name="maxPrice"]')).not.toHaveValue("")
    await page.screenshot({ path: `/tmp/vestio-price-slider-${locale}.png` })
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy()
  })
}

test("saved high and fractional prices are preserved and defaults stay unrestricted", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/search?minPrice=125.5&maxPrice=12000")
  await openFilter(page, "price")
  await expect(page.getByRole("slider").nth(0)).toHaveAttribute(
    "aria-valuenow",
    "125.5",
  )
  await expect(page.getByRole("slider").nth(1)).toHaveAttribute(
    "aria-valuenow",
    "12000",
  )
  await expect(page.locator('aside input[name="maxPrice"]')).toHaveValue(
    "12000",
  )
  await page.goto("/search")
  await openFilter(page, "price")
  await expect(page.getByRole("slider")).toHaveCount(2)
  await expect(page.locator('aside input[name="minPrice"]')).toHaveValue("")
  await expect(page.locator('aside input[name="maxPrice"]')).toHaveValue("")
})
