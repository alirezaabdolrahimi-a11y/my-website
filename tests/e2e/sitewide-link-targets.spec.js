const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const inventory = fs.readFileSync(
  path.join(root, 'data/live-page-inventory.jsonl'),
  'utf8'
).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));

test('all rendered internal route, anchor and download links resolve', async ({ page, request, baseURL }) => {
  test.setTimeout(600_000);

  const origin = new URL(baseURL).origin;
  const targets = new Map();

  for (const record of inventory) {
    const response = await page.goto(record.path, { waitUntil: 'domcontentloaded' });
    expect(response, record.path + ' returned no response while collecting links').not.toBeNull();
    expect(response.status(), record.path + ' returned an unsuccessful response while collecting links')
      .toBeLessThan(400);

    const links = await page.locator('a[href]').evaluateAll(anchors =>
      anchors.map(anchor => ({
        href: anchor.href,
        label: (anchor.textContent || '').trim() || anchor.getAttribute('aria-label') || anchor.href
      }))
    );

    for (const link of links) {
      if (/^(mailto:|tel:|javascript:|data:)/i.test(link.href)) continue;
      const target = new URL(link.href);
      if (target.origin !== origin || !target.hash || target.hash === '#') {
        if (target.origin !== origin) continue;
      }
      const key = target.href;
      if (!targets.has(key)) targets.set(key, { url: target, source: record.path, label: link.label });
    }
  }

  expect(targets.size, 'rendered pages should contain local targets to verify').toBeGreaterThan(0);

  for (const { url, source, label } of targets.values()) {
    const response = await request.get(url.href);
    expect(response.status(), source + ' → ' + label + ' (' + url.pathname + ')').toBeLessThan(400);

    if (url.pathname.toLowerCase().endsWith('.rtf')) {
      const body = await response.body();
      expect(body.length, source + ' → empty download ' + url.pathname).toBeGreaterThan(0);
      continue;
    }

    if (url.hash) {
      await page.goto(url.href, { waitUntil: 'domcontentloaded' });
      const anchor = decodeURIComponent(url.hash.slice(1));
      const exists = await page.locator('[id]').evaluateAll((elements, id) =>
        elements.some(element => element.id === id), anchor);
      expect(exists, source + ' → missing anchor #' + anchor + ' on ' + url.pathname).toBe(true);
    }
  }
});
