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
    const afterHtml = fs.readFileSync(file, 'utf8');
    const stylesheetLink = '<link rel="stylesheet" href="/assets/css/hero-showcase.css">';
    expect(afterHtml, record.path).toContain(stylesheetLink);
    const beforeHtml = afterHtml.replace(stylesheetLink, '');

    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const [state, source] of [['before', beforeHtml], ['after', afterHtml]]) {
        const staticHtml = source
          .replace('<head>', '<head><base href="http://127.0.0.1:4173/">')
          .replace(/<script\b[^>]*src=["']\/rebuild\/site\.js["'][^>]*><\/script>/i, '');
        await page.setContent(staticHtml, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('.about-hero-showcase')).toBeVisible();
        await page.waitForFunction(() => Array.from(document.styleSheets)
          .some(sheet => sheet.href && sheet.href.endsWith('/assets/css/about-page.css')));
        if (state === 'after') {
          await page.waitForFunction(() => Array.from(document.styleSheets)
            .some(sheet => sheet.href && sheet.href.endsWith('/assets/css/hero-showcase.css')));
        }
        await page.locator('img[loading="lazy"]').evaluateAll(images => images.forEach(image => {
          image.loading = 'eager';
        }));
        await page.waitForFunction(() => Array.from(document.images).every(image => image.complete));
        await page.waitForFunction(() => {
          const image = document.querySelector('.about-hero-showcase .showcase-image.active img');
          return image && image.complete && image.naturalWidth > 0;
        });
        await page.evaluate(() => document.fonts.ready);
        const heroBounds = await page.locator('.about-hero').boundingBox();
        const showcaseBounds = await page.locator('.about-hero-showcase').boundingBox();
        if (state === 'after') {
          expect(showcaseBounds.x, record.path + ' showcase stays inside hero at ' + width + 'px').toBeGreaterThanOrEqual(heroBounds.x);
          expect(showcaseBounds.x + showcaseBounds.width, record.path + ' showcase right edge stays inside hero at ' + width + 'px').toBeLessThanOrEqual(heroBounds.x + heroBounds.width + 1);
        }
        console.log('ABOUT_HERO_BOUNDS ' + language + ' ' + width + ' ' + state + ' ' + JSON.stringify(heroBounds));
        await page.screenshot({
          path: testInfo.outputPath('rebuild-about-' + state + '-' + language + '-' + width + '.png'),
          fullPage: true,
          animations: 'disabled'
        });
      }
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
