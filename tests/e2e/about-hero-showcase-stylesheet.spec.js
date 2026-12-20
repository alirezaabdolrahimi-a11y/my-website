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

  for (const language of ['en', 'fa', 'tr']) {
    const record = aboutPages.find(item => item.lang === language);
    const file = path.join(root, record.path.slice(1));
    const afterHtml = fs.readFileSync(file, 'utf8');
    const stylesheetLink = '<link rel="stylesheet" href="/assets/css/hero-showcase.css">';
    expect(afterHtml, record.path).toContain(stylesheetLink);
    const beforeHtml = afterHtml.replace(stylesheetLink, '');

    for (const width of [1440, 768, 390]) {
      let beforeHeroBounds;
      let beforeBelowHeroLayout;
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
        const belowHeroLayout = await page.locator('.about-hero').evaluate(hero => {
          const siblings = Array.from(hero.parentElement.children);
          return siblings.slice(siblings.indexOf(hero) + 1).map(element => {
            const rect = element.getBoundingClientRect();
            return {
              tagName: element.tagName,
              className: typeof element.className === 'string' ? element.className : '',
              top: Math.round(rect.top + window.scrollY),
              height: Math.round(rect.height)
            };
          });
        });
        if (state === 'before') {
          beforeHeroBounds = heroBounds;
          beforeBelowHeroLayout = belowHeroLayout;
        } else {
          expect(showcaseBounds, record.path + ' showcase exists at ' + width + 'px').not.toBeNull();
          expect(showcaseBounds.width, record.path + ' showcase has width at ' + width + 'px').toBeGreaterThan(0);
          expect(showcaseBounds.height, record.path + ' showcase has height at ' + width + 'px').toBeGreaterThan(0);
          expect(showcaseBounds.x, record.path + ' showcase left edge stays inside hero at ' + width + 'px').toBeGreaterThanOrEqual(heroBounds.x);
          expect(showcaseBounds.x + showcaseBounds.width, record.path + ' showcase right edge stays inside hero at ' + width + 'px').toBeLessThanOrEqual(heroBounds.x + heroBounds.width + 1);
          expect(showcaseBounds.y, record.path + ' showcase top stays inside hero at ' + width + 'px').toBeGreaterThanOrEqual(heroBounds.y);
          expect(showcaseBounds.y + showcaseBounds.height, record.path + ' showcase bottom stays inside hero at ' + width + 'px').toBeLessThanOrEqual(heroBounds.y + heroBounds.height + 1);
          expect(heroBounds.height, record.path + ' hero height is unchanged at ' + width + 'px').toBeCloseTo(beforeHeroBounds.height, 1);
          expect(belowHeroLayout, record.path + ' all sections below hero remain unchanged at ' + width + 'px').toEqual(beforeBelowHeroLayout);
        }
        console.log('ABOUT_HERO_BOUNDS ' + language + ' ' + width + ' ' + state + ' ' + JSON.stringify({heroBounds,showcaseBounds,belowHeroLayout}));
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


test('site integrity checker validates the current shared slideshow stylesheet', () => {
  const root = path.resolve(__dirname, '../..');
  const checker = fs.readFileSync(path.join(root, 'tools/check-site-integrity.py'), 'utf8');
  const stylesheet = fs.readFileSync(path.join(root, 'assets/css/hero-showcase.css'), 'utf8');

  expect(checker).toContain('assets/css/hero-showcase.css');
  expect(checker).not.toContain('assets/css/site-shell-enhancements.css');
  expect(checker).toContain('object-fit:contain;');
  expect(checker).toContain('.hero-showcase .showcase-arrow{display:none;');
  expect(stylesheet).toContain('object-fit:contain;');
  expect(stylesheet).toContain('.hero-showcase .showcase-arrow{display:none;');
});
