const { test, expect } = require('@playwright/test');

const localeRoutes = [
  { name: 'English', path: '/' },
  { name: 'Persian', path: '/?lang=fa' },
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

test('Persian homepage loads its translation runtime and translates dynamically added text', async ({ page }) => {
  await page.goto('/?lang=fa');
  await expect(page.locator('html')).toHaveAttribute('data-fa-translation-runtime-loaded', 'true');

  const probe = page.locator('#fa-dynamic-translation-probe');
  await page.evaluate(() => {
    const element = document.createElement('span');
    element.id = 'fa-dynamic-translation-probe';
    element.textContent = 'Home';
    document.body.appendChild(element);
  });

  await expect(probe).toHaveText('خانه');
});

test('saved Persian homepage preference activates the Persian translation runtime', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('niaznet-language', 'fa');
  });

  await page.goto('/');
  await expect(page).toHaveURL(url => url.searchParams.get('lang') === 'fa');
  await expect(page.locator('html')).toHaveAttribute('data-fa-translation-runtime-loaded', 'true');
});
