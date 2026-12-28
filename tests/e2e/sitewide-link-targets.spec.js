const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const inventory = fs.readFileSync(
  path.join(root, 'data/live-page-inventory.jsonl'),
  'utf8'
).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));

test('all inventoried internal route, anchor and download links resolve', async ({ page, request, baseURL }) => {
  test.setTimeout(600_000);

  const targets = new Map();
  for (const record of inventory) {
    for (const link of record.links || []) {
      if (!link.href || /^(https?:|mailto:|tel:|javascript:|data:)/i.test(link.href)) continue;
      const target = new URL(link.href, baseURL + record.path);
      if (target.origin !== baseURL) continue;
      if (target.hash === '#' || target.hash === '#') target.hash = '';
      const key = target.href;
      if (!targets.has(key)) targets.set(key, { url: target, source: record.path, label: link.text || link.href });
    }
  }

  expect(targets.size, 'inventory should contain local targets to verify').toBeGreaterThan(0);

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
