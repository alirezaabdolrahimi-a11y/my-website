const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');

test('preloads the first homepage slideshow image', async () => {
  const manifestPath = path.join(__dirname, '../../images/slideshow-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const generatedHomepage = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
  const firstHomeSlide = manifest.home[0];

  expect(generatedHomepage).toContain(
    '<link rel="preload" as="image" href="' + firstHomeSlide + '" fetchpriority="high">'
  );
  expect(generatedHomepage).toContain(
    '<img src="' + firstHomeSlide + '" alt="Your Global Business Development Partner — 1" decoding="async" fetchpriority="high">'
  );
});

test('preserves the prerendered homepage LCP image through client rendering', async ({ page }) => {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const image = document.querySelector('#app .hero .hero-showcase img[src]');
      if (image && !window.__initialHomepageLcpImage) {
        window.__initialHomepageLcpImage = image;
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });

  await page.goto('/');
  await expect(page.locator('#app .hero .hero-showcase img[src]')).toBeVisible();

  const originalNodeIsRetained = await page.evaluate(() =>
    Boolean(
      window.__initialHomepageLcpImage &&
      window.__initialHomepageLcpImage === document.querySelector('#app .hero .hero-showcase img[src]')
    )
  );
  expect(originalNodeIsRetained).toBe(true);
});


test('does not add the homepage LCP preload to non-homepage routes', async ({ page }) => {
  const response = await page.goto('/sports-nutrition.html');
  expect(response).not.toBeNull();
  const initialHtml = await response.text();

  expect(initialHtml).toContain('<img src="/images/Sport/');
  expect(initialHtml).not.toContain('<link rel="preload" as="image"');
  expect(initialHtml).not.toContain('fetchpriority="high"');
});

test('keeps non-homepage first slideshow image at normal loading priority after hydration', async ({ page }) => {
  await page.goto('/sports-nutrition.html');

  const firstSlideImage = page.locator('#app .hero .hero-showcase .slide img').first();
  await expect(firstSlideImage).toBeVisible();
  await expect(firstSlideImage).not.toHaveAttribute('fetchpriority', 'high');
  await expect(firstSlideImage).not.toHaveAttribute('loading', 'eager');
});
