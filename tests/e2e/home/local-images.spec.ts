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

test("local images render on home, login and category pages", async ({
  page,
  request,
}) => {
  for (const path of [
    "/categories/women.png",
    "/categories/men.png",
    "/categories/kids.png",
    "/categories/house.png",
    "/categories/accessories.png",
    "/banner-illustration.png",
    "/sell-your-finds-illustration.png",
    "/chat-illustration.png",
    "/complete-sell-illustration.png",
    "/listing-image-unavailable.png",
  ]) {
    const response = await request.get(path)
    expect(response.ok(), path).toBe(true)
    expect((await response.body()).subarray(0, 8).toString("hex"), path).toBe(
      "89504e470d0a1a0a",
    )
  }

  await page.goto("/welcome")
  await expectLoaded(page.locator("main img").first())

  await page.goto("/auth")
  await expectLoaded(page.locator("[data-auth-hero] img"))

  await page.goto("/categories/femme")
  await expectLoaded(page.locator("main > section img"))
})
