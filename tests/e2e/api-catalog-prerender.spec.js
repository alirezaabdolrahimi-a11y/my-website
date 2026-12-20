const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const siteRoot = path.resolve(__dirname, '../..');
const catalogue = JSON.parse(fs.readFileSync(path.join(siteRoot, 'api-catalog.json'), 'utf8'));

test('the prerendered API pages hydrate the existing interactive catalogue in EN, FA and TR', async ({ page }) => {
  for (const route of ['/api-supply.html', '/fa/api-supply.html', '/tr/api-supply.html']) {
    await page.goto(route);
    const section = page.locator('#api-catalogue');
    await expect(section).toBeVisible();
    await expect(section.locator('input[type="search"]')).toBeVisible();
    await expect(section.locator('select').nth(0)).toBeVisible();
    await expect(section.locator('select').nth(1)).toBeVisible();
    await expect(section.locator('.api-count')).toContainText(String(catalogue.length));
    await expect(section.locator('.api-table tbody tr')).toHaveCount(catalogue.length);
    await expect(section.locator('.empty-state')).toBeHidden();
  }
});

test('the hydrated API catalogue searches, filters categories and shows the empty state', async ({ page }) => {
  await page.goto('/api-supply.html');
  const section = page.locator('#api-catalogue');
  const search = section.getByRole('searchbox');
  const category = section.locator('select').nth(0);
  const first = catalogue[0];
  const categoryCount = catalogue.filter(item => item.category === first.category).length;

  await search.fill(first.name);
  await expect(section.locator('.api-table tbody tr')).toHaveCount(1);
  await expect(section.locator('.api-table tbody')).toContainText(first.name);
  await expect(section.locator('.api-count')).toContainText('1 / ' + catalogue.length);

  await search.clear();
  await category.selectOption(first.category);
  await expect(section.locator('.api-table tbody tr')).toHaveCount(categoryCount);
  await expect(section.locator('.api-count')).toContainText(categoryCount + ' / ' + catalogue.length);

  await search.fill('niaznet-no-such-material-2026');
  await expect(section.locator('.api-table tbody tr')).toHaveCount(0);
  await expect(section.locator('.empty-state')).toBeVisible();
  await expect(section.locator('.api-count')).toContainText('0 / ' + catalogue.length);
});

test('the hydrated API catalogue supports the four approved sort orders', async ({ page }) => {
  await page.goto('/api-supply.html');
  const section = page.locator('#api-catalogue');
  const sort = section.locator('select').nth(1);
  const rows = section.locator('.api-table tbody tr');
  const rowValues = () => rows.evaluateAll(items => items.map(row => ({
    name: row.cells[0].textContent.trim().toLowerCase(),
    category: row.cells[1].textContent.trim()
  })));

  await sort.selectOption('name-asc');
  const ascending = (await rowValues()).map(row => row.name);
  expect(ascending).toEqual([...ascending].sort((a, b) => a.localeCompare(b)));

  await sort.selectOption('name-desc');
  const descending = (await rowValues()).map(row => row.name);
  expect(descending).toEqual([...descending].sort((a, b) => b.localeCompare(a)));

  await sort.selectOption('category');
  const byCategory = await rowValues();
  expect(byCategory.map(row => row.category)).toEqual(
    [...byCategory.map(row => row.category)].sort((a, b) => a.localeCompare(b))
  );

  await sort.selectOption('original');
  expect((await rowValues()).map(row => row.name)).toEqual(catalogue.map(item => item.name.toLowerCase()));
});
