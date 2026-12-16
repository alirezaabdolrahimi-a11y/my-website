const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test('About pages load the hero showcase stylesheet only where the slideshow is rendered', async ({ page }, testInfo) => {
  const root = path.resolve(__dirname, '../..');
  const inventory = fs.readFileSync(path.join(root, 'data/live-page-inventory.jsonl'), 'utf8')
    .split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const aboutPages = inventory.filter(record => record.path.endsWith('/about.html'));
  expect(aboutPages.map(record => record.path).sort()).toEqual([
    '/about.html',
    '/fa/about.html',
    '/tr/about.html'
  ]);

  for (const language of ['en', 'tr']) {
    const record = aboutPages.find(item => item.lang === language);
    const file = path.join(root, record.path.slice(1));
    const html = fs.readFileSync(file, 'utf8')
      .replace('<head>', '<head><base href="http://127.0.0.1:4173/">');

    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.setContent(html, { waitUntil: 'networkidle' });
      await expect(page.locator('.about-hero-showcase')).toBeVisible();
      await page.screenshot({
        path: testInfo.outputPath('rebuild-about-' + language + '-' + width + '.png'),
        fullPage: true
      });
    }
  }

  for (const record of aboutPages) {
    const file = path.join(root, record.path.slice(1));
    const html = fs.readFileSync(file, 'utf8');
    expect(html, record.path).toContain('<link rel="stylesheet" href="/assets/css/hero-showcase.css">');
  }

  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  expect(homepage).not.toContain('/assets/css/hero-showcase.css');
});
