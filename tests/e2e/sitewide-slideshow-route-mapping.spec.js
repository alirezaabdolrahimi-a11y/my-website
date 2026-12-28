const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const inventory = fs.readFileSync(
  path.join(root, 'data/live-page-inventory.jsonl'),
  'utf8'
).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'images/slideshow-manifest.json'), 'utf8'));

const groupBySlug = {
  about: 'about',
  'brand-registration': 'brand',
  'product-registration': 'brand',
  'sports-nutrition': 'sport',
  'api-supply': 'api',
  'infant-formula': 'infant',
  'cbd-products': 'cbd',
  cosmoderma: 'cosmo',
  'pet-food': 'pet',
  'international-markets': 'all',
  'import-export': 'all',
  'business-development': 'all',
  'international-business-development': 'all',
  'cote-divoire-market': 'all',
  'kenya-market': 'all',
  'south-africa-market': 'all',
  'contract-manufacturing': 'all',
  'fcm-cmo-fa-1': 'all',
  'fcm-cmo-fa-2': 'all',
  'fcm-cmo-fa-3': 'all',
  'market-entry': 'all',
  'chamber-of-commerce': 'all',
  'exclusive-agency': 'brand',
  'licensing-partnerships': 'brand',
  'medical-devices': 'all',
  nutraceuticals: 'all',
  'pharmaceutical-products': 'api',
  'private-label': 'brand',
  'regulatory-affairs': 'api',
  'supply-chain-solutions': 'all',
  'technology-transfer': 'all'
};

function expectedGroup(routePath) {
  const bare = routePath.replace(/^\/(tr|fa|es|fr)(?=\/)/, '');
  if (bare === '/') return 'home';
  const slug = bare.split('/').pop().replace(/\.html$/i, '');
  return groupBySlug[slug] || null;
}

function expectedSlideCount(group, lang) {
  if (!group) return 0;
  return manifest[group].filter(src => {
    const filename = src.split('/').pop();
    return lang === 'fa' || (!filename.startsWith('FA') && !filename.includes('FA_'));
  }).length;
}

const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'mobile', width: 390, height: 844 }
];

for (const viewport of viewports) {
  test('all localized routes render the mapped slideshow family at ' + viewport.name, async ({ page }) => {
    test.setTimeout(600_000);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const route of inventory) {
      const response = await page.goto(route.path, { waitUntil: 'domcontentloaded' });
      expect(response, route.path + ' returned no response at ' + viewport.name).not.toBeNull();
      expect(response.status(), route.path + ' returned an unsuccessful response at ' + viewport.name)
        .toBeLessThan(400);

      const group = expectedGroup(new URL(page.url()).pathname) || expectedGroup(route.path);
      const showcase = page.locator('.hero-showcase');
      const expectedCount = expectedSlideCount(group, route.lang);
      await expect(showcase, route.path + ' has an unexpected slideshow family at ' + viewport.name)
        .toHaveCount(expectedCount > 0 ? 1 : 0);

      if (expectedCount > 0) {
        await expect(showcase.locator('.slide')).toHaveCount(expectedCount);
        await expect(showcase.locator('.showcase-dot')).toHaveCount(expectedCount);
      }
    }
  });
}
