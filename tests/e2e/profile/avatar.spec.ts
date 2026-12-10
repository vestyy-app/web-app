import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"

test("shadcn profile avatars fall back on errors and recover with a new photo", async ({
  page,
}) => {
  const token = `notification-test-avatar-${randomUUID()}`
  await page.context().addCookies([
    { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ...[
      ["vestio_authenticated", "1"],
      ["vestio_token", token],
      ["vestio_refresh_token", "mock-refresh-token"],
      ["vestio_id_token", "mock-id-token"],
    ].map(([name, value]) => ({ name, value, domain: "localhost", path: "/" })),
  ])
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j/1sAAAAASUVORK5CYII=",
    "base64",
  )
  let imagesAvailable = false
  await page.route("https://**/users/**", (route) =>
    route.fulfill(
      imagesAvailable
        ? { contentType: "image/png", body: png }
        : { status: 404, body: "Missing image" },
    ),
  )
  await page.goto("/settings")
  const avatar = page.locator('#profile-image [data-slot="avatar"]')
  const fallback = avatar.locator('[data-slot="avatar-fallback"]')
  const image = avatar.locator('[data-slot="avatar-image"]')
  await expect(avatar).toHaveAttribute("role", "img")
  await expect(avatar).toHaveAttribute("aria-label", "Profile photo")
  await expect(fallback).toHaveText("TU")
  const upload = page.locator('#profile-image input[type="file"]')
  await upload.setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: png,
  })
  await expect(
    page.getByText("Profile photo updated.", { exact: true }),
  ).toBeVisible()
  await expect(fallback).toHaveText("TU")
  await expect(image).toHaveCount(0)

  imagesAvailable = true
  await upload.setInputFiles({
    name: "replacement.png",
    mimeType: "image/png",
    buffer: png,
  })
  await expect(image).toHaveAttribute("src", /users\/.*\/profile\/.*\.png$/)
  await expect(image).toHaveJSProperty("naturalWidth", 1)
  await expect(fallback).toHaveCount(0)
  await expect(
    page.locator('header [data-slot="avatar-image"]').first(),
  ).toBeVisible()

  await page.goto("/profile")
  const profileAvatar = page.getByRole("img", {
    name: "Test User’s profile photo",
    exact: true,
  })
  await expect(
    profileAvatar.locator('[data-slot="avatar-image"]'),
  ).toBeVisible()
  await expect(profileAvatar).toHaveCSS("width", "128px")
})
