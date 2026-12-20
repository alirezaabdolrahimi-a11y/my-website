const { test, expect } = require('@playwright/test');

test('unified rebuild preview renders instead of failing on missing firstBlock', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/rebuild/?page=/');
  await expect(page.locator('#app .hero')).toBeVisible();
  await expect(page.locator('#app .not-found')).toHaveCount(0);
  await expect(page.getByText(/firstBlock is not defined/i)).toHaveCount(0);
  expect(pageErrors).not.toContain('firstBlock is not defined');
});
