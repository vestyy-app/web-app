import { expect, type Locator, type Page } from "@playwright/test"

export async function openFilter(scope: Locator | Page, name: string) {
  const section = scope.locator(`[data-filter="${name}"]`)
  await expect(section.locator("summary")).toBeVisible()
  if ((await section.getAttribute("open")) === null) {
    await section.locator("summary").click()
  }
  await expect(section).toHaveAttribute("open", "")
  return section
}
