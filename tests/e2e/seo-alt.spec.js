const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test('all pre-rendered images include an alt attribute', async ({ page }) => {
  const siteRoot = path.resolve(__dirname, '../..');
  const records = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
    .trim().split(/\r?\n/).map(line => JSON.parse(line)).filter(record => !record.redirectTo);
  const missing = [];

  for (const record of records) {
    const relativePath = record.path === '/'
      ? 'index.html'
      : record.path.endsWith('/')
        ? record.path.slice(1) + 'index.html'
        : record.path.slice(1);
    const html = fs.readFileSync(path.join(siteRoot, relativePath), 'utf8');
    const imagesWithoutAlt = await page.evaluate(source => {
      const doc = new DOMParser().parseFromString(source, 'text/html');
      if (doc.documentElement.getAttribute('data-prerendered') !== 'true') return [];
      return [...doc.querySelectorAll('img:not([alt])')]
        .map(image => image.getAttribute('src') || '(missing src)');
    }, html);
    if (imagesWithoutAlt.length) missing.push({ path: record.path, images: imagesWithoutAlt });
  }

  expect(missing).toEqual([]);
});

test('all final-DOM images have alt text or are explicitly hidden as decorative after JavaScript runs', async ({ page }) => {
  test.setTimeout(240_000);
  const siteRoot = path.resolve(__dirname, '../..');
  const records = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
    .trim().split(/\r?\n/).map(line => JSON.parse(line)).filter(record => !record.redirectTo);
  expect(records.some(record => record.path === '/')).toBe(true);
  const issues = [];

  for (const record of records) {
    await page.goto(record.path, { waitUntil: 'domcontentloaded' });
    // The shared renderer replaces the pre-rendered shell after its data fetches complete.
    await page.locator('#app .whatsapp svg').waitFor({ state: 'attached', timeout: 15_000 });
    const pageIssues = await page.locator('#app img').evaluateAll(images => images
      .filter(image => !image.hasAttribute('alt') ||
        (!image.getAttribute('alt').trim() && image.getAttribute('aria-hidden') !== 'true'))
      .map(image => ({
        src: image.getAttribute('src') || image.currentSrc || '(missing src)',
        alt: image.getAttribute('alt'),
        ariaHidden: image.getAttribute('aria-hidden')
      })));
    if (pageIssues.length) issues.push({ path: record.path, images: pageIssues });
  }

  expect(issues).toEqual([]);
});
