import { setupAuthenticatedSession } from "../../helpers/api-mock"
import { test, expect, type Page, type Locator } from "@playwright/test"
import { openFilter } from "../../helpers/filter-panel"

async function limitPrice(page: Page) {
  await openFilter(page, "price")
  const max = page.getByRole("slider", { name: "Max", exact: true })
  await max.scrollIntoViewIfNeeded()
  const thumb = (await max.boundingBox())!
  const track = (await page.locator("[data-price-slider]").boundingBox())!
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2)
  await page.mouse.down()
  await page.mouse.move(
    track.x + track.width * 0.04,
    thumb.y + thumb.height / 2,
    { steps: 8 },
  )
  await page.mouse.up()
}

test("searches from the desktop header and applies filters to the same query", async ({
  page,
}) => {
  await page.goto("/welcome")
  await page
    .locator("header")
    .getByRole("button", { name: "Toutes les villes" })
    .click()
  await page
    .locator("header")
    .getByRole("button", { name: "Casablanca", exact: true })
    .click()
  const search = page.locator("header").getByRole("searchbox")
  await search.fill("cuir vintage")
  const preview = page.locator("header").getByRole("search")
  await expect(
    preview.getByText("Sac en cuir vintage", { exact: true }),
  ).toBeVisible()
  await expect(preview.getByText(/380\s*DH/, { exact: true })).toBeVisible()
  await expect(preview.getByText("Très bon état")).toBeVisible()
  await expect(preview.getByText("Casablanca")).toBeVisible()
  await search.press("Escape")
  await expect(
    preview.getByText("Sac en cuir vintage", { exact: true }),
  ).toHaveCount(0)
  await expect(search).toHaveValue("cuir vintage")
  await search.press("Enter")

  await expect(page).toHaveURL(/\/search\?/)
  expect(new URL(page.url()).searchParams.get("cityIds")).toBe("1")
  await expect(
    page.getByRole("heading", { name: "Sac en cuir vintage" }),
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "Hoodie gris essentiel" }),
  ).toHaveCount(0)
  await expect(page.locator('aside input[name="cityIds"]')).toHaveValue("1")

  await limitPrice(page)
  await page.locator('[data-filter-actions] button[type="submit"]').click()
  await expect(
    page
      .getByRole("main")
      .filter({ visible: true })
      .getByRole("heading", { name: "Aucune annonce trouvée", exact: true }),
  ).toBeVisible()

  await page.getByRole("link", { name: "Réinitialiser les filtres" }).click()
  await expect(
    page.getByRole("heading", { name: "Sac en cuir vintage" }),
  ).toBeVisible()
  await expect(page.locator("header").getByRole("searchbox")).toHaveValue(
    "cuir vintage",
  )
})

test("searches from the mobile header with a selected city", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/search?cityIds=2")
  await page
    .getByRole("button", { name: "Rechercher des articles", exact: true })
    .click()
  await page.locator("header").getByRole("searchbox").fill("hoodie")
  const preview = page.locator("header").getByRole("search")
  await expect(preview.getByText("Hoodie gris essentiel")).toBeVisible()
  await expect(preview.getByText("Taille : M")).toBeVisible()
  await expect(preview.getByText("290 DH")).toBeVisible()
  await preview.getByRole("button", { name: "Voir tous les résultats" }).click()

  await expect(page).toHaveURL(/\/search\?/)
  await expect(
    page.getByRole("heading", { name: "Hoodie gris essentiel" }),
  ).toBeVisible()
  expect(new URL(page.url()).searchParams.get("cityIds")).toBe("2")
})

test("returns to the last valid page when a shared page has no results", async ({
  page,
}) => {
  await page.goto("/search?query=cuir+vintage&page=1")
  await expect(
    page.getByRole("heading", { name: "Sac en cuir vintage" }),
  ).toBeVisible()
  expect(new URL(page.url()).searchParams.get("page")).toBeNull()
})

test("opens a listing from search as a guest on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/search?query=cuir+vintage")
  await page.getByRole("link", { name: "Sac en cuir vintage" }).click()

  await expect(page).toHaveURL(
    /\/listings\/sac-en-cuir-vintage-00000000-0000-4000-8000-000000000001$/,
  )
  const main = page.getByRole("main")
  const title = main.getByRole("heading", {
    name: "Sac en cuir vintage",
    level: 1,
    exact: true,
  })
  await expect(title).toBeVisible()
  const details = title.locator("..")
  await expect(details.getByText("380 DH", { exact: true })).toBeVisible()
  await expect(
    details.getByText("Magnifique sac en cuir vintage."),
  ).toBeVisible()
  await expect(details.getByText("Très bon état")).toBeVisible()
  await expect(
    details.locator("dl").getByText("Casablanca", { exact: true }),
  ).toBeVisible()
  await expect(
    details.getByRole("link", { name: "Ajouter aux favoris" }),
  ).toHaveAttribute("href", "/auth")
})

test("shows a listing-specific message for missing items", async ({ page }) => {
  await page.goto("/listings/00000000-0000-4000-8000-000000000099")
  await expect(
    page.getByRole("heading", { name: "Annonce introuvable" }),
  ).toBeVisible()
  await page.getByRole("link", { name: "Voir les annonces" }).click()
  await expect(page).toHaveURL(/\/search$/)
})

test("browses a category and returns from a subcategory to its parent", async ({
  page,
}) => {
  await page.goto("/welcome")
  const categoryLink = page.locator('header a[href="/categories/men"]').first()
  await categoryLink.scrollIntoViewIfNeeded()
  await categoryLink.click()

  await expect(page).toHaveURL(/\/categories\/men$/)
  const main = page.getByRole("main")
  const breadcrumb = main.locator('[data-slot="breadcrumb"]')
  await expect(
    breadcrumb.getByRole("link", { name: "Toutes les catégories" }),
  ).toHaveAttribute("href", "/latest")
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText("Homme")
  await expect(breadcrumb).not.toContainText("Résultats de recherche")
  await expect(
    main.getByRole("heading", { name: "Homme", exact: true }),
  ).toBeVisible()
  await expect(
    main.getByRole("heading", { name: "Hoodie gris essentiel" }),
  ).toBeVisible()
  await expect(
    main.getByRole("heading", { name: "Baskets rétro" }),
  ).toBeVisible()
  await expect(
    main.getByRole("heading", { name: "Sac en cuir vintage" }),
  ).toHaveCount(0)

  await main.getByRole("link", { name: "T-shirts, tops et polos" }).click()
  await expect(page).toHaveURL(/\/categories\/men\/tshirts-tops-polos$/)
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
    "T-shirts, tops et polos",
  )
  await expect(
    breadcrumb.getByRole("link", { name: "Homme", exact: true }),
  ).toHaveAttribute("href", "/categories/men")
  await expect(
    main.getByRole("heading", { name: "Baskets rétro" }),
  ).toBeVisible()
  await expect(
    main.getByRole("heading", { name: "Hoodie gris essentiel" }),
  ).toHaveCount(0)

  await limitPrice(page)
  await main.locator('[data-filter-actions] button[type="submit"]').click()
  await expect(page).toHaveURL(/\/categories\/men\/tshirts-tops-polos\?/)
  await expect(
    main.getByRole("heading", { name: "Aucune annonce trouvée", exact: true }),
  ).toBeVisible()

  await main.getByRole("link", { name: "Homme", exact: true }).click()
  await expect(page).toHaveURL(/\/categories\/men$/)
  await expect(
    main.getByRole("heading", { name: "Hoodie gris essentiel" }),
  ).toBeVisible()
})

test("uses explicit category slugs in search URLs and redirects older links", async ({
  page,
}) => {
  await page.goto("/search?query=baskets")
  const main = page.getByRole("main")
  await openFilter(main, "category")
  await main.getByRole("combobox", { name: "Catégories" }).click()
  await main
    .getByRole("option", {
      name: "Homme / T-shirts, tops et polos",
      exact: true,
    })
    .click()
  await main.locator('[data-filter-actions] button[type="submit"]').click()
  await expect(page).toHaveURL(/\/categories\/men\/tshirts-tops-polos\?/)
  expect(new URL(page.url()).searchParams.get("query")).toBe("baskets")
  expect(new URL(page.url()).searchParams.has("categoryId")).toBe(false)
  await expect(
    main.getByRole("heading", { name: "Baskets rétro" }),
  ).toBeVisible()

  await page.goto("/categories/c21?query=baskets")
  await expect(page).toHaveURL(
    /\/categories\/men\/tshirts-tops-polos\?query=baskets$/,
  )
})

function selected(url: string, key: string) {
  return new URL(url).searchParams
    .getAll(key)
    .flatMap((value) => value.split(","))
    .sort()
}

for (const locale of ["en", "ar"] as const) {
  test(`multiple dropdown filters survive reload, pagination and clearing (${locale})`, async ({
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
    await page.goto("/search")
    const panel = page.locator(
      'aside[aria-label="Filters"], aside[aria-label="الفلاتر"]',
    )
    const selections = {
      cityIds: ["1", "2"],
      conditions: ["GOOD", "VERY_GOOD"],
      contactTypes: ["DELIVERY", "MEETUP"],
    }
    for (const [name, values] of Object.entries(selections)) {
      for (const value of values) await setMulti(panel, name, value)
    }
    await panel.locator('details[open] button[type="submit"]').click()
    await expect(
      page.getByRole("heading", { name: "Sac en cuir vintage" }),
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Hoodie gris essentiel" }),
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Baskets rétro" }),
    ).toHaveCount(0)
    for (const [name, values] of Object.entries(selections))
      expect(selected(page.url(), name)).toEqual([...values].sort())
    await setMulti(panel, "sizeIds", "s1")
    await setMulti(panel, "sizeIds", "s2")
    await panel.locator('details[open] button[type="submit"]').click()
    await expect(
      page.getByRole("heading", { name: "Hoodie gris essentiel" }),
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Sac en cuir vintage" }),
    ).toHaveCount(0)
    await page.reload()
    for (const [name, values] of Object.entries({
      ...selections,
      sizeIds: ["s1", "s2"],
    })) {
      for (const value of values)
        await expect(
          panel.locator(`input[name="${name}"][value="${value}"]`),
        ).toHaveCount(1)
    }
    const nextPage = new URL(page.url())
    nextPage.searchParams.set("page", "1")
    await page.goto(nextPage.toString())
    await expect(page).not.toHaveURL(/[?&]page=/)
    await expect(
      page.getByRole("heading", { name: "Hoodie gris essentiel" }),
    ).toBeVisible()
    expect(selected(page.url(), "sizeIds")).toEqual(["s1", "s2"])
    for (const [name, values] of Object.entries({
      ...selections,
      sizeIds: ["s1", "s2"],
    })) {
      for (const value of values) await setMulti(panel, name, value, false)
    }
    await panel.locator('details[open] button[type="submit"]').click()
    await expect(
      page.getByRole("heading", { name: "Baskets rétro" }),
    ).toBeVisible()
    for (const name of [...Object.keys(selections), "sizeIds"])
      expect(selected(page.url(), name)).toEqual([])
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy()
  })
}

for (const mobile of [false, true]) {
  test(`header search changes city and preserves other filters (${
    mobile ? "mobile" : "desktop"
  })`, async ({ page }) => {
    if (mobile) await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/search?cityIds=1,2&conditions=GOOD,VERY_GOOD")
    const header = page.locator("header")
    if (mobile) {
      const filters = page.locator("aside")
      await setMulti(filters, "cityIds", "1", false)
      await filters.locator('details[open] button[type="submit"]').click()
      await expect.poll(() => selected(page.url(), "cityIds")).toEqual(["2"])
      await header
        .getByRole("button", { name: "Rechercher des articles", exact: true })
        .click()
    } else {
      await header
        .getByRole("button", { name: "Casablanca", exact: true })
        .click()
      await header.getByRole("button", { name: "Rabat", exact: true }).click()
    }
    const search = page.locator("header").getByRole("searchbox")
    await search.fill("hoodie")
    await expect(
      page
        .locator("header")
        .getByRole("search")
        .getByText("Hoodie gris essentiel"),
    ).toBeVisible()
    await search.press("Enter")
    await expect
      .poll(() => new URL(page.url()).searchParams.get("query"))
      .toBe("hoodie")
    await expect(
      page.getByRole("heading", { name: "Hoodie gris essentiel" }),
    ).toBeVisible()
    expect(selected(page.url(), "cityIds")).toEqual(["2"])
    expect(selected(page.url(), "conditions")).toEqual(["GOOD", "VERY_GOOD"])
    expect(new URL(page.url()).searchParams.has("cityId")).toBe(false)
  })
}

test("category redirects preserve repeated filter selections", async ({
  page,
}) => {
  await page.goto(
    "/search?category=homme&cityIds=1&cityIds=2&sizeIds=s1&sizeIds=s2&conditions=GOOD&conditions=VERY_GOOD&contactTypes=DELIVERY&contactTypes=PARCEL",
  )
  await expect(page).toHaveURL(/\/categories\/men\?/)
  for (const [name, values] of Object.entries({
    cityIds: ["1", "2"],
    sizeIds: ["s1", "s2"],
    conditions: ["GOOD", "VERY_GOOD"],
    contactTypes: ["DELIVERY", "PARCEL"],
  })) {
    expect(selected(page.url(), name)).toEqual([...values].sort())
    for (const value of values)
      await expect(
        page.locator(`aside input[name="${name}"][value="${value}"]`),
      ).toHaveCount(1)
  }
  await expect(
    page.getByRole("heading", { name: "Hoodie gris essentiel" }),
  ).toBeVisible()
})

async function setMulti(
  scope: Locator,
  name: string,
  value: string,
  selected = true,
) {
  await openFilter(scope, name)
  const field = scope
    .locator(`[data-multiselect="${name}"]`)
    .filter({ visible: true })
  const input = field.getByRole("combobox")
  await input.click()
  const option = field.locator(
    `[role="option"]:has([data-option-value="${value}"])`,
  )
  await expect(option).toHaveAttribute(
    "aria-selected",
    selected ? "false" : "true",
  )
  await option.click()
  await expect(option).toHaveAttribute("aria-selected", String(selected))
  await input.press("Escape")
}

test("dropdowns support search, keyboard selection and clearing", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/search")
  await openFilter(page, "cityIds")
  const cities = page.locator('aside [data-multiselect="cityIds"]')
  const input = cities.getByRole("combobox")
  await input.fill("Rabat")
  await expect(cities.getByRole("option")).toHaveCount(1)
  await input.press("ArrowDown")
  await input.press("Enter")
  await expect(cities.locator('input[name="cityIds"]')).toHaveValue("2")
  await input.press("Escape")
  await input.press("Backspace")
  await expect(cities.locator('input[name="cityIds"]')).toHaveCount(0)
  await input.fill("no-city-matches-this")
  await expect(cities.getByText("No matching options")).toBeVisible()
  await input.press("Escape")
  await input.press("Tab")
  await expect(page.locator('aside button[type="submit"]')).toHaveCount(0)
  expect(new URL(page.url()).searchParams.has("cityIds")).toBe(false)
})

for (const locale of ["en", "ar"] as const) {
  test(`category dropdown groups parents and selects one category (${locale})`, async ({
    page,
  }) => {
    const labels =
      locale === "ar"
        ? {
            parents: ["نساء", "رجال", "أحذية", "إكسسوارات"],
            women: "نساء",
            shirts: "تي شيرت وتوبات وبولو",
            category: "رجال / تي شيرت وتوبات وبولو",
          }
        : {
            parents: ["Women", "Men", "Shoes", "Accessories"],
            women: "Women",
            shirts: "T-shirts, tops and polo shirts",
            category: "Men / T-shirts, tops and polo shirts",
          }
    await page.context().addCookies([
      {
        name: "vestio_locale",
        value: locale,
        domain: "localhost",
        path: "/",
      },
    ])
    if (locale === "ar") await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/search?query=baskets")
    await openFilter(page, "category")
    const field = page.locator("[data-category-select]")
    const input = field.getByRole("combobox")
    await input.click()
    await expect(field.locator(".category-select__group-heading")).toHaveText(
      labels.parents,
    )
    await expect(field.getByRole("checkbox")).toHaveCount(0)
    await field.getByRole("option", { name: labels.women, exact: true }).click()
    await expect(field.locator('input[name="category"]')).toHaveValue("women")
    await input.fill(labels.category)
    // The English substring "Men" also matches "Women"; the men group is last.
    await expect(field.getByRole("option")).toHaveCount(locale === "en" ? 2 : 1)
    await input.press("End")
    await input.press("Enter")
    await expect(field.locator('input[name="category"]')).toHaveCount(1)
    await expect(field.locator('input[name="category"]')).toHaveValue(
      "men/tshirts-tops-polos",
    )
    await input.press("Backspace")
    await expect(field.locator('input[name="category"]')).toHaveValue("")
    await input.click()
    await field
      .getByRole("option", { name: labels.category, exact: true })
      .click()
    await page
      .locator('aside [data-filter-actions] button[type="submit"]')
      .click()
    await expect(page).toHaveURL(/\/categories\/men\/tshirts-tops-polos\?/)
    await expect(
      page.getByRole("heading", { name: "Baskets rétro" }),
    ).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy()
  })
}

for (const locale of ["en", "ar"] as const) {
  test(`multiple color swatches match any selection and can be cleared (${locale})`, async ({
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
    await page.goto("/search?colors=%20bRoWn%20&colors=gRaY")
    const panel = page.locator(
      'aside[aria-label="Filters"], aside[aria-label="الفلاتر"]',
    )
    await openFilter(panel, "colors")
    const colors = panel
      .locator("fieldset")
      .filter({ has: page.locator('input[name="colors"]') })
    const color = (value: string) => colors.locator(`input[value="${value}"]`)
    await expect(color("Brown")).toBeChecked()
    await expect(color("Gray")).toBeChecked()
    await expect(
      page.getByRole("heading", { name: "Sac en cuir vintage" }),
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Hoodie gris essentiel" }),
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Baskets rétro" }),
    ).toHaveCount(0)
    await color("Blue").locator("..").click()
    await expect(color("Blue")).toBeVisible()
    await expect(color("Blue")).toBeChecked()
    await panel.locator('details[open] button[type="submit"]').click()
    await expect
      .poll(() => selected(page.url(), "colors"))
      .toEqual(["Blue", "Brown", "Gray"])
    await expect(
      page.getByRole("heading", { name: "Hoodie gris essentiel" }),
    ).toHaveCount(1)
    await page.reload()
    await expect(color("Brown")).toBeChecked()
    await expect(color("Gray")).toBeChecked()
    await expect(color("Blue")).toBeChecked()
    const nextPage = new URL(page.url())
    nextPage.searchParams.set("page", "1")
    await page.goto(nextPage.toString())
    await expect(page).not.toHaveURL(/[?&]page=/)
    await expect(
      page.getByRole("heading", { name: "Hoodie gris essentiel" }),
    ).toBeVisible()
    expect(selected(page.url(), "colors")).toEqual(["Blue", "Brown", "Gray"])
    await openFilter(panel, "colors")
    await color("").locator("..").click()
    await panel.locator('details[open] button[type="submit"]').click()
    await expect(
      page.getByRole("heading", { name: "Baskets rétro" }),
    ).toBeVisible()
    expect(new URL(page.url()).searchParams.has("colors")).toBe(false)
    expect(new URL(page.url()).searchParams.has("color")).toBe(false)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy()
  })
}

test("empty search keeps the standard listing empty state", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "vestio_locale", value: "en", domain: "localhost", path: "/" },
    ])
  await page.goto("/search?query=unmatched-gallery-item-827361")
  await expect(
    page.getByRole("heading", { name: "No listings found", exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Add a product", exact: true }),
  ).toBeVisible()
})

test("only welcome uses photo overlays for listing cards", async ({ page }) => {
  await page.goto("/welcome")
  const welcomeCard = page.locator("main article").first()
  await expect(welcomeCard).toBeVisible()
  await expect(welcomeCard.locator("h3").locator("..")).toHaveCSS(
    "position",
    "absolute",
  )
  for (const path of ["/search", "/latest", "/categories/men"]) {
    await page.goto(path)
    const card = page.locator("main article").first()
    await expect(card).toBeVisible()
    await expect(card.locator("h3").locator("..")).toHaveCSS(
      "position",
      "static",
    )
    await expect(card.locator("h3").locator("..")).toHaveCSS(
      "flex-direction",
      "column",
    )
  }
  await setupAuthenticatedSession(page)
  await page.goto("/welcome")
  const homeCard = page.locator("main article").first()
  await expect(homeCard).toBeVisible()
  await expect(homeCard.locator("h3").locator("..")).toHaveCSS(
    "position",
    "absolute",
  )
})
