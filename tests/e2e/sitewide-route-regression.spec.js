const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const inventory = fs.readFileSync(
  path.resolve(__dirname, '../../data/live-page-inventory.jsonl'),
  'utf8'
).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));

const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'mobile', width: 390, height: 844 }
];

for (const viewport of viewports) {
  test('all inventoried published routes render without responsive overflow at ' + viewport.name, async ({ page }) => {
    test.setTimeout(600_000);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    const pageErrors = [];
    const failedLocalRequests = [];
    const unsuccessfulLocalResponses = [];

    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('requestfailed', request => {
      if (new URL(request.url()).origin === 'http://127.0.0.1:4173') {
        failedLocalRequests.push({ url: request.url(), error: request.failure()?.errorText || 'unknown' });
      }
    });
    page.on('response', response => {
      if (new URL(response.url()).origin === 'http://127.0.0.1:4173' && response.status() >= 400) {
        unsuccessfulLocalResponses.push({ url: response.url(), status: response.status() });
      }
    });

    for (const route of inventory) {
      const response = await page.goto(route.path, { waitUntil: 'domcontentloaded' });
      expect(response, route.path + ' returned no response at ' + viewport.name).not.toBeNull();
      expect(response.status(), route.path + ' returned an unsuccessful response at ' + viewport.name)
        .toBeLessThan(400);

      await expect(page.locator('html')).toHaveAttribute('lang', route.lang);
      await expect(page.locator('body')).toBeVisible();
      await expect(page.locator('h1').first(), route.path + ' has no visible primary heading').toBeVisible();
      await expect(page.locator('main.not-found'), route.path + ' rendered the not-found state').toHaveCount(0);

      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth
      }));
      expect(dimensions.document, route.path + ' overflows the document at ' + viewport.name)
        .toBeLessThanOrEqual(viewport.width + 1);
      expect(dimensions.body, route.path + ' overflows the body at ' + viewport.name)
        .toBeLessThanOrEqual(viewport.width + 1);
    }

    expect(pageErrors, 'Uncaught browser errors at ' + viewport.name).toEqual([]);
    expect(failedLocalRequests, 'Failed local requests at ' + viewport.name).toEqual([]);
    expect(unsuccessfulLocalResponses, 'Unsuccessful local responses at ' + viewport.name).toEqual([]);
  });
}
