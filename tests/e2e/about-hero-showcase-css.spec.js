const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const aboutPages = fs.readFileSync(path.join(root, 'data/live-page-inventory.jsonl'), 'utf8')
  .trim()
  .split(/\r?\n/)
  .map(line => JSON.parse(line))
  .filter(record => /(^|\/)about\.html$/.test(record.path));

test('all generated About pages load the hero stylesheet without changing content outside the hero', async ({ browser }, testInfo) => {
  const stylesheet = '<link rel="stylesheet" href="/assets/css/hero-showcase.css">';
  expect(aboutPages.length).toBeGreaterThan(0);

  for (const record of aboutPages) {
    const html = fs.readFileSync(path.join(root, record.path.replace(/^\//, '')), 'utf8');
    expect(html, record.path).toContain(stylesheet);
    expect(html, record.path).toContain('class="slideshow hero-showcase about-hero-showcase"');
  }

  for (const lang of ['en', 'fa']) {
    const record = aboutPages.find(page => page.lang === lang);
    expect(record, `Missing About page for ${lang}`).toBeTruthy();
    const html = fs.readFileSync(path.join(root, record.path.replace(/^\//, '')), 'utf8');
    const beforeHtml = html.replace(stylesheet, '');
    for (const width of [1440, 768, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 1000 } });
      const page = await context.newPage();
      const base = '<base href="http://127.0.0.1:4173/">';
      await page.setContent(beforeHtml.replace('<head>', '<head>' + base), { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => Promise.all([...document.images].map(image => image.decode().catch(() => {}))));
      await page.screenshot({
        path: testInfo.outputPath(`rebuild-about-${lang}-${width}-before.png`),
        fullPage: true
      });

      const outsideHeroBefore = await page.locator('main section').evaluateAll(sections =>
        sections.map(section => {
          const rect = section.getBoundingClientRect();
          return { text: section.querySelector('h2, h3')?.textContent?.trim() || '', x: rect.x, y: rect.y, width: rect.width, height: rect.height };
        })
      );

      await page.evaluate(href => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.append(link);
      }, '/assets/css/hero-showcase.css');
      await page.waitForFunction(() => [...document.styleSheets].some(sheet => sheet.href?.endsWith('/assets/css/hero-showcase.css')));
      await page.evaluate(() => Promise.all([...document.images].map(image => image.decode().catch(() => {}))));
      await page.screenshot({
        path: testInfo.outputPath(`rebuild-about-${lang}-${width}-after.png`),
        fullPage: true
      });

      const outsideHeroAfter = await page.locator('main section').evaluateAll(sections =>
        sections.map(section => {
          const rect = section.getBoundingClientRect();
          return { text: section.querySelector('h2, h3')?.textContent?.trim() || '', x: rect.x, y: rect.y, width: rect.width, height: rect.height };
        })
      );
      expect(outsideHeroAfter, `Non-hero section geometry changed for ${record.path} at ${width}px`).toEqual(outsideHeroBefore);
      await context.close();
    }
  }
});
