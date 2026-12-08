import { expect, test } from "@playwright/test"
import { randomUUID } from "node:crypto"
import en from "../../../src/i18n/dictionaries/en"
import fr from "../../../src/i18n/dictionaries/fr"
import ar from "../../../src/i18n/dictionaries/ar"

const backend = "http://localhost:8081"

for (const [locale, messages] of Object.entries({ en, fr, ar })) {
  test(`account deletion confirms all data removal and clears the session (${locale})`, async ({
    page,
    request,
  }) => {
    const token = `profile-delete-test-${randomUUID()}`
    const headers = { Authorization: `Bearer ${token}` }
    await request.post(`${backend}/__test/profile-deletion`, {
      headers,
      data: { failNext: true, delayMs: 1000 },
    })
    const state = async () =>
      (
        await request.get(`${backend}/__test/profile-deletion`, { headers })
      ).json()
    await page.context().addCookies([
      { name: "vestio_locale", value: locale, domain: "localhost", path: "/" },
      ...[
        ["vestio_authenticated", "1"],
        ["vestio_token", token],
        ["vestio_refresh_token", "mock-refresh-token"],
        ["vestio_id_token", "mock-id-token"],
      ].map(([name, value]) => ({
        name,
        value,
        domain: "localhost",
        path: "/",
      })),
    ])
    if (locale === "ar") await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/settings")
    const t = messages.settings
    const trigger = page.getByRole("button", {
      name: t.deleteAccount,
      exact: true,
    })
    await trigger.click()
    const modal = page.getByRole("dialog", { name: t.deleteTitle, exact: true })
    await expect(modal).toBeVisible()
    await expect(modal).toHaveAttribute("data-slot", "dialog-content")
    await expect(
      modal.getByRole("button", { name: messages.common.cancel, exact: true }),
    ).toBeFocused()
    await expect(
      modal.getByText(t.deleteWarning, { exact: true }),
    ).toBeVisible()
    await expect(
      modal.getByText(t.deleteProfileData, { exact: true }),
    ).toBeVisible()
    await expect(
      modal.getByText(t.deleteListings, { exact: true }),
    ).toBeVisible()
    await expect(
      modal.getByText(t.deleteActivity, { exact: true }),
    ).toBeVisible()
    await modal
      .getByRole("button", { name: messages.common.cancel, exact: true })
      .click()
    await expect(modal).toHaveCount(0)
    await expect(trigger).toBeFocused()
    expect((await state()).requests).toBe(0)
    await trigger.click()
    await page.keyboard.press("Escape")
    await expect(modal).toHaveCount(0)
    expect((await state()).requests).toBe(0)
    await trigger.click()
    await modal
      .getByRole("button", { name: t.deleteConfirm, exact: true })
      .click()
    await expect(
      modal.getByRole("button", { name: t.deletingAccount, exact: true }),
    ).toBeDisabled()
    await expect(
      modal.getByRole("button", { name: messages.common.cancel, exact: true }),
    ).toBeDisabled()
    await page.keyboard.press("Escape")
    await expect(modal).toBeVisible()
    await expect(modal.getByRole("alert")).toHaveText(t.deleteError)
    await expect(page).toHaveURL(/\/settings$/)
    expect(
      (await page.context().cookies()).some(
        (cookie) => cookie.name === "vestio_token" && cookie.value === token,
      ),
    ).toBe(true)
    expect((await state()).deleted).toBe(false)
    await modal
      .getByRole("button", { name: t.deleteConfirm, exact: true })
      .click()
    await expect(page).toHaveURL(/\/welcome$/)
    expect((await state()).requests).toBe(2)
    expect((await state()).deleted).toBe(true)
    const authNames = [
      "vestio_token",
      "vestio_refresh_token",
      "vestio_id_token",
      "vestio_authenticated",
      "vestio_display_name",
    ]
    expect(
      (await page.context().cookies()).filter((cookie) =>
        authNames.includes(cookie.name),
      ),
    ).toEqual([])
    expect(
      await page.evaluate(() =>
        localStorage.getItem("vestio_was_authenticated"),
      ),
    ).toBeNull()
    await page.goto("/settings")
    await expect(page).toHaveURL(/\/welcome$/)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
  })
}
