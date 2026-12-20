const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const siteRoot = path.resolve(__dirname, '../..');
const catalogue = JSON.parse(fs.readFileSync(path.join(siteRoot, 'api-catalog.json'), 'utf8'));

test('the generated API catalogue preserves the complete interactive catalogue in all supported locales', async ({ page }) => {
  for (const route of ['/api-supply.html', '/fa/api-supply.html', '/tr/api-supply.html', '/es/api-supply.html', '/fr/api-supply.html']) {
    await page.goto(route);
    const root = page.locator('#niazApiCatalog');
    await expect(root).toBeVisible();
    await expect(root.locator('#niazApiSearch')).toBeVisible();
    await expect(root.locator('#niazApiCategory')).toBeVisible();
    await expect(root.locator('#niazApiSort')).toBeVisible();
    await expect(root.locator('#niazApiCount')).toContainText(String(catalogue.length));
    await expect(root.locator('#niazApiResults tr')).toHaveCount(catalogue.length);
    await expect(root.locator('#niazApiEmpty')).toBeHidden();
  }
});

test('the generated API catalogue searches, filters categories and shows the empty state', async ({ page }) => {
  await page.goto('/api-supply.html');
  const root = page.locator('#niazApiCatalog');
  const first = catalogue[0];
  const categoryCount = catalogue.filter(item => item.category === first.category).length;

  await root.locator('#niazApiSearch').fill(first.name);
  await expect(root.locator('#niazApiResults tr:visible')).toHaveCount(1);
  await expect(root.locator('#niazApiResults')).toContainText(first.name);

  await root.locator('#niazApiSearch').clear();
  await root.locator('#niazApiCategory').selectOption(first.category);
  await expect(root.locator('#niazApiResults tr:visible')).toHaveCount(categoryCount);

  await root.locator('#niazApiSearch').fill('niaznet-no-such-material-2026');
  await expect(root.locator('#niazApiResults tr:visible')).toHaveCount(0);
  await expect(root.locator('#niazApiEmpty')).toBeVisible();
});

test('the generated API catalogue supports the four approved sort orders', async ({ page }) => {
  await page.goto('/api-supply.html');
  const root = page.locator('#niazApiCatalog');
  const rows = root.locator('#niazApiResults tr');
  const names = () => rows.evaluateAll(items => items.filter(row => !row.hidden).map(row => row.dataset.name));

  await root.locator('#niazApiSort').selectOption('name-asc');
  const ascending = await names();
  expect(ascending).toEqual([...ascending].sort((a, b) => a.localeCompare(b)));

  await root.locator('#niazApiSort').selectOption('name-desc');
  const descending = await names();
  expect(descending).toEqual([...descending].sort((a, b) => b.localeCompare(a)));

  await root.locator('#niazApiSort').selectOption('category');
  const byCategory = await rows.evaluateAll(items => items.filter(row => !row.hidden).map(row => row.dataset.category));
  expect(byCategory).toEqual([...byCategory].sort((a, b) => a.localeCompare(b)));

  await root.locator('#niazApiSort').selectOption('original');
  expect(await names()).toEqual(catalogue.map(item => item.name.toLowerCase()));
});
