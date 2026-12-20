const { test, expect } = require('@playwright/test');

test('preloads the first homepage slideshow image', async ({ page, request }) => {
  const manifestResponse = await request.get('/images/slideshow-manifest.json');
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  const firstHomeSlide = manifest.home[0];

  await page.goto('/index.html');
  const preloadHrefs = await page.locator('link[rel="preload"][as="image"]').evaluateAll(
    links => links.map(link => new URL(link.href).pathname)
  );

  expect(preloadHrefs).toContain(firstHomeSlide);
});
