import { expect, test } from "@playwright/test"
import { randomUUID } from "node:crypto"
import { setupAuthenticatedSession } from "../../helpers/api-mock"

for (const [locale, width] of [
  ["fr", 1440],
  ["fr", 390],
  ["ar", 390],
  ["en", 1024],
] as const) {
  test(`giveaway in ${locale} at ${width}px`, async ({ page, context }) => {
    await context.addCookies([
      { name: "vestio_locale", value: locale, domain: "localhost", path: "/" },
    ])
    await page.setViewportSize({ width, height: width === 1024 ? 700 : 844 })
    await page.emulateMedia({
      reducedMotion: locale === "ar" ? "reduce" : "no-preference",
    })
    await page.goto("/search")
    const card = page.locator("[data-giveaway]:visible").first()
    const trigger = card.getByRole("button")
    await expect(card.getByRole("link")).toHaveAttribute("href", "/auth")
    await expect(card.locator("img")).toHaveCount(3)
    await expect
      .poll(() => card.evaluate((el) => el.scrollWidth <= el.clientWidth))
      .toBe(true)
    const badge = {
      fr: "Tirage mensuel",
      en: "Monthly draw",
      ar: "سحب شهري",
    }[locale]
    await expect(card).toContainText(badge)
    await trigger.click()
    const dialog = page.getByRole("dialog")
    await expect(dialog.getByRole("listitem")).toHaveCount(3)
    await expect(dialog).toContainText(badge)
    const action = dialog.getByRole("link").last()
    await expect(action).toBeInViewport({ ratio: 1 })
    await expect(action).toHaveAttribute("href", "/auth")
    await expect
      .poll(() =>
        dialog
          .locator("img:visible")
          .evaluateAll((images) =>
            images.every(
              (image) => (image as HTMLImageElement).naturalWidth > 0,
            ),
          ),
      )
      .toBe(true)
    await expect(dialog.locator("img:visible")).toHaveCount(
      width < 768 ? 7 : 10,
    )
    if (locale === "fr") {
      await expect(dialog).toContainText("Un seul gagnant est tiré au sort")
      await expect(dialog).toContainText(
        "1 article, c'est 1 chance. 5 articles, ce sont 5 chances.",
      )
      await expect(dialog).toContainText(
        "Si vous gagnez, nous vous contactons par [canal] et vous envoyons 1 000 DH par [mode de paiement].",
      )
    }
    await action.focus()
    await page.keyboard.press("Tab")
    await expect(dialog.getByRole("button").first()).toBeFocused()
    await dialog.locator("footer a").first().click()
    await expect(dialog.locator("section")).toBeFocused()
    await expect(action).toBeInViewport({ ratio: 1 })
    await page.keyboard.press("Escape")
    await expect(trigger).toBeFocused()
    if (width < 768) {
      await trigger.click()
      const box = await dialog.boundingBox()
      if (!box) throw new Error("Missing sheet")
      await page.mouse.move(width / 2, box.y + 15)
      await page.mouse.down()
      await page.mouse.move(width / 2, box.y + 100)
      await page.mouse.up()
      await expect(trigger).toBeFocused()
    }
  })
}
for (const count of [1, 5]) {
  test(`monthly entries: ${count}`, async ({ page, request }) => {
    const token = "notification-test-" + randomUUID()
    // The isolated mock accepts fixture fields on its profile update route.
    const seed = await request.put("http://localhost:8081/api/profile", {
      headers: { Authorization: "Bearer " + token },
      data: { monthlyGiveawayEntries: count },
    })
    expect(seed.ok()).toBe(true)
    await setupAuthenticatedSession(page, token)
    await page.goto("/search")
    const card = page.locator("[data-giveaway]:visible").first()
    const message = `Vous avez ${count} chance${
      count === 1 ? "" : "s"
    } ce mois-ci`
    await expect(card).toContainText(message)
    await card.getByRole("button").click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toContainText(message)
    await expect(
      dialog.getByRole("link", { name: "Publier un autre article" }),
    ).toHaveAttribute("href", "/listings/new")
  })
}
