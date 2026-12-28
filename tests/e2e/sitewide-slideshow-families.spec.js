const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'images/slideshow-manifest.json'), 'utf8'));

const slideshowFamilies = [
  { route: '/', group: 'home' },
  { route: '/about.html', group: 'about' },
  { route: '/brand-registration.html', group: 'brand' },
  { route: '/sports-nutrition.html', group: 'sport' },
  { route: '/api-supply.html', group: 'api' },
  { route: '/infant-formula.html', group: 'infant' },
  { route: '/cbd-products.html', group: 'cbd' },
  { route: '/cosmoderma.html', group: 'cosmo' },
  { route: '/pet-food.html', group: 'pet' },
  { route: '/import-export.html', group: 'all' }
];

const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'mobile', width: 390, height: 844 }
];

for (const viewport of viewports) {
  test('every slideshow family renders and every slide can be opened at ' + viewport.name, async ({ page }) => {
    test.setTimeout(600_000);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ reducedMotion: 'reduce' });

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

    for (const family of slideshowFamilies) {
      const response = await page.goto(family.route, { waitUntil: 'domcontentloaded' });
      expect(response, family.route + ' returned no response at ' + viewport.name).not.toBeNull();
      expect(response.status(), family.route + ' returned an unsuccessful response at ' + viewport.name)
        .toBeLessThan(400);

      const showcase = page.locator('.hero-showcase');
      await expect(showcase, family.route + ' did not render the ' + family.group + ' slideshow')
        .toHaveCount(1);

      const expectedSources = manifest[family.group].filter(src => {
        const filename = src.split('/').pop();
        return !filename.startsWith('FA') && !filename.includes('FA_');
      });
      const slides = showcase.locator('.slide');
      const dots = showcase.locator('.showcase-dot');
      await expect(slides).toHaveCount(expectedSources.length);
      await expect(dots).toHaveCount(expectedSources.length);
      await expect(showcase.locator('button[aria-label*="previous"], button[aria-label*="next"]')).toHaveCount(0);

      for (let index = 0; index < expectedSources.length; index += 1) {
        await dots.nth(index).click();
        await expect(dots.nth(index)).toHaveAttribute('aria-current', 'true');
        await expect(slides.nth(index)).toHaveClass(/is-active/);
        await expect(slides.nth(index)).toHaveAttribute('aria-hidden', 'false');

        const image = slides.nth(index).locator('img');
        await expect.poll(
          () => image.evaluate(node => node.complete && node.naturalWidth > 0),
          { timeout: 10_000, message: family.group + ' slide ' + (index + 1) + ' did not load at ' + viewport.name }
        ).toBe(true);
        await expect(slides.nth(index)).not.toHaveClass(/image-missing/);
      }
    }

    expect(pageErrors, 'Uncaught browser errors at ' + viewport.name).toEqual([]);
    expect(failedLocalRequests, 'Failed local requests at ' + viewport.name).toEqual([]);
    expect(unsuccessfulLocalResponses, 'Unsuccessful local responses at ' + viewport.name).toEqual([]);
  });
}
