const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const siteRoot = path.resolve(__dirname, '../..');

test('prerendered homepage preloads the responsive optimized hero image candidates', () => {
  const html = fs.readFileSync(path.join(siteRoot, 'index.html'), 'utf8');
  expect(html).toContain('imagesrcset="/images/optimized-slides/00ALL-480.webp 480w, /images/optimized-slides/00ALL-900.webp 900w, /images/optimized-slides/00ALL-1200.webp 1200w"');
  expect(html).toContain('imagesizes="100vw"');
  expect(html).toContain('srcset="/images/optimized-slides/00ALL-480.webp 480w, /images/optimized-slides/00ALL-900.webp 900w, /images/optimized-slides/00ALL-1200.webp 1200w"');
  expect(html).toContain('sizes="100vw"');
  expect(html).toContain('src="/images/optimized-assets/niaz-net-logo.webp"');
  expect(html).toContain('width="512" height="170"');
});

test('homepage runtime keeps the responsive hero candidates on the initial slide', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const heroImage = page.locator('.hero-showcase .slide.is-active img').first();
  await expect(heroImage).toHaveAttribute('srcset', /00ALL-480\.webp 480w/);
  await expect(heroImage).toHaveAttribute('srcset', /00ALL-900\.webp 900w/);
  await expect(heroImage).toHaveAttribute('srcset', /00ALL-1200\.webp 1200w/);
  await expect(heroImage).toHaveAttribute('sizes', '100vw');
  await expect(heroImage).toHaveJSProperty('complete', true);
  expect(await heroImage.evaluate(img => img.currentSrc)).toContain('00ALL-480.webp');
});

test('optimized homepage image assets are valid WebP files within transfer budgets', () => {
  const assets = [
    ['images/optimized-assets/niaz-net-logo.webp', 50_000],
    ['images/optimized-slides/00ALL-480.webp', 65_000],
    ['images/optimized-slides/00ALL-900.webp', 90_000],
    ['images/optimized-slides/00ALL-1200.webp', 130_000]
  ];
  for (const [relativePath, maxBytes] of assets) {
    const file = path.join(siteRoot, relativePath);
    const bytes = fs.readFileSync(file);
    expect(bytes.subarray(0, 4).toString('ascii'), relativePath + ' RIFF signature').toBe('RIFF');
    expect(bytes.subarray(8, 12).toString('ascii'), relativePath + ' WEBP signature').toBe('WEBP');
    expect(bytes.length, relativePath + ' byte budget').toBeLessThan(maxBytes);
  }
  const smallMobileBytes = fs.statSync(path.join(siteRoot, 'images/optimized-slides/00ALL-480.webp')).size;
  const existingMobileBytes = fs.statSync(path.join(siteRoot, 'images/optimized-slides/00ALL-900.webp')).size;
  expect(smallMobileBytes).toBeLessThan(existingMobileBytes * 0.5);
});
