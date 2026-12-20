const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');

test('preloads the first homepage slideshow image', async ({ request }) => {
  const manifestPath = path.join(__dirname, '../../images/slideshow-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const generatedHomepage = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
  const firstHomeSlide = manifest.home[0];

  expect(generatedHomepage).toContain(
    '<link rel="preload" as="image" href="' + firstHomeSlide + '" fetchpriority="high">'
  );
});
