const { test, expect } = require('@playwright/test');

const localeRoutes = [
  { name: 'English', path: '/' },
  { name: 'Persian', path: '/fa/' },
  { name: 'Turkish', path: '/tr/' }
];

for (const locale of localeRoutes) {
  test(`${locale.name} homepage responds and renders`, async ({ page }) => {
    const response = await page.goto(locale.path);
    expect(response, `No HTTP response for ${locale.path}`).not.toBeNull();
    expect(response.status(), `${locale.path} returned an unsuccessful status`).toBeLessThan(400);
    await expect(page.locator('body')).toBeVisible();
    await expect(page).toHaveTitle(/\S+/);
  });
}

test('homepage has no uncaught JavaScript errors during initial load', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(pageErrors).toEqual([]);
});

test('English homepage does not activate the Persian translation runtime', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-fa-translation-runtime-loaded', 'true');
});

test('Persian homepage is rendered by the unified locale runtime', async ({ page }) => {
  await page.goto('/fa/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('main h1')).toHaveText('شریک توسعه کسب‌وکار جهانی شما');
  await expect(page.locator('.language-select')).toHaveValue('fa');
});
