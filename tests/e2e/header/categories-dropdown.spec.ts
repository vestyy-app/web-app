import { test, expect } from '@playwright/test';
import { HeaderComponent } from '../../pages/HeaderComponent';


test.describe('Header Categories Dropdown', () => {
  let header: HeaderComponent;

  test.beforeEach(async ({ page }) => {
    header = new HeaderComponent(page);
    await page.goto('/');
  });

  test('should link "All Categories" to home page', async ({ page }) => {
    const allCategories = header.allCategoriesLink;
    await expect(allCategories).toBeVisible();
    await expect(allCategories).toHaveAttribute('href', '/');
  });

  test('should show subcategories on hover', async ({ page }) => {
    const category = header.categoriesButton;
    if (await category.isVisible()) {
      await category.hover();
      
      const dropdown = category.locator('div.invisible').first();
      // It becomes visible on hover via group-hover:visible
      await expect(dropdown).toBeVisible();
      
      const subcategories = dropdown.locator('a');
      const count = await subcategories.count();
      expect(count).toBeGreaterThan(0);
    }
  });
});
