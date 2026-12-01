import { test, expect } from '@playwright/test';

test.describe('Welcome Page', () => {
  test('should load welcome page for unauthenticated users', async ({ page }) => {
    await page.goto('/welcome');
    await expect(page).toHaveURL(/\/welcome/);
    await expect(page.locator('body')).toBeVisible();
  });

  test('should be publicly accessible', async ({ page }) => {
    const response = await page.goto('/welcome');
    expect(response?.status()).toBeLessThan(400);
  });

  test('groups listings under four parent categories, including their subcategories', async ({ page }) => {
    await page.goto('/welcome');
    const shop = page.locator('main #shop');
    const sections = shop.locator(':scope > section');
    await expect(sections).toHaveCount(4);
    for (const [index, name] of ['Femme', 'Homme', 'Shoes', 'Accessories'].entries()) {
      const section = sections.nth(index);
      await expect(section.getByRole('heading', { name, exact: true })).toBeVisible();
      await expect(section.locator(`a[href="/categories/${name.toLowerCase()}"]`)).toBeVisible();
    }
    await expect(sections.nth(0).getByText('Sac en cuir vintage', { exact: true })).toBeVisible();
    await expect(sections.nth(0).getByText('Hoodie gris essentiel', { exact: true })).toHaveCount(0);
    await expect(sections.nth(1).getByText('Hoodie gris essentiel', { exact: true })).toBeVisible();
    await expect(sections.nth(1).getByText('Baskets rétro', { exact: true })).toBeVisible();
    await expect(sections.nth(2).locator('a[href^="/listings/"]')).toHaveCount(0);
    await sections.nth(1).locator('a[href="/categories/homme"]').click();
    await expect(page).toHaveURL(/\/categories\/homme$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Homme' })).toBeVisible();
  });
});
