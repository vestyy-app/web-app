import { expect, test, type Locator } from "@playwright/test"

async function expectLoaded(image: Locator) {
  await expect(image).toBeVisible()
  await expect
    .poll(() =>
      image.evaluate(
        (element: HTMLImageElement) =>
          element.complete && element.naturalWidth > 0,
      ),
    )
    .toBe(true)
}

test("local images render on home and category pages", async ({
  page,
  request,
}) => {
  for (const path of [
    "/categories/women.webp",
    "/categories/men.webp",
    "/categories/kids.webp",
    "/categories/house.webp",
    "/categories/accessories.webp",
    "/banner-illustration.webp",
    "/sell-your-finds-illustration.webp",
    "/chat-illustration.webp",
    "/complete-sell-illustration.webp",
    "/listing-image-unavailable.webp",
    "/illustrations/auth-signup-morocco-v2.webp",
    "/illustrations/pro-benefits/personal.webp",
    "/illustrations/pro-benefits/stores.webp",
    "/illustrations/pro-benefits/team.webp",
  ]) {
    const response = await request.get(path)
    expect(response.ok(), path).toBe(true)
    const bytes = await response.body()
    if (path.endsWith(".webp")) {
      expect(bytes.subarray(0, 4).toString(), path).toBe("RIFF")
      expect(bytes.subarray(8, 12).toString(), path).toBe("WEBP")
    } else {
      expect(bytes.subarray(0, 8).toString("hex"), path).toBe(
        "89504e470d0a1a0a",
      )
    }
  }

  await page.goto("/welcome")
  await expectLoaded(page.getByRole("main").locator("img:visible").first())

  await page.goto("/categories/femme")
  await expect(page).toHaveURL("/categories/women")
  await expectLoaded(page.getByRole("main").locator(":scope > section > img"))
})
