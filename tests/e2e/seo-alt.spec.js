const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const siteRoot = path.resolve(__dirname, '../..');
const inventory = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
  .trim().split(/\r?\n/).map(line => JSON.parse(line)).filter(record => !record.redirectTo);

function generatedFile(record) {
  return path.join(siteRoot, record.path === '/'
    ? 'index.html'
    : record.path.endsWith('/')
      ? record.path.slice(1) + 'index.html'
      : record.path.slice(1));
}

test('generated HTML on every indexable page gives every image an alt attribute', async ({}, testInfo) => {
  const missing = [];
  for (const record of inventory) {
    const html = fs.readFileSync(generatedFile(record), 'utf8');
    const tags = html.match(/<img\b[^>]*>/gi) || [];
    const absent = tags.filter(tag => !/\salt\s*=/.test(tag));
    if (record.path === '/') {
      console.log('English homepage generated <img> elements without alt:', JSON.stringify(absent));
      await testInfo.attach('generated-home-en.html', { body: html, contentType: 'text/html' });
    }
    if (record.path === '/fa/') {
      await testInfo.attach('generated-home-fa.html', { body: html, contentType: 'text/html' });
    }
    if (absent.length) missing.push({ path: record.path, images: absent });
  }
  expect(missing).toEqual([]);
});

test('final rendered DOM keeps alt attributes and uses project-card titles as image alt text', async ({ page }) => {
  test.setTimeout(240_000);
  const issues = [];
  for (const record of inventory) {
    await page.goto(record.path, { waitUntil: 'domcontentloaded' });
    await page.locator('#app .whatsapp-float svg').waitFor({ state: 'attached', timeout: 15_000 });
    const result = await page.locator('#app').evaluate(app => {
      const missing = [...app.querySelectorAll('img:not([alt])')].map(image =>
        image.getAttribute('src') || '(missing src)');
      const projectCards = [...app.querySelectorAll('.project-card')].map(card => {
        const image = card.querySelector('.project-symbol img');
        if (!image) return null;
        const title = card.querySelector('h3')?.textContent.trim() || '';
        return { title, alt: image.getAttribute('alt') };
      }).filter(Boolean).filter(item => item.alt !== (item.title || ''));
      return { missing, projectCards };
    });
    if (record.path === '/') {
      console.log('English homepage final-DOM <img> elements without alt:', JSON.stringify(result.missing));
    }
    if (result.missing.length || result.projectCards.length) {
      issues.push({ path: record.path, ...result });
    }
  }
  expect(issues).toEqual([]);
});
