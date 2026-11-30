const { test, expect } = require('@playwright/test');

test('capture desktop, tablet and mobile visual evidence for live Production and the unified rebuild', async ({ page }, testInfo) => {
  test.setTimeout(300_000);
  const routes = [
    ['home', '/'],
    ['sports-nutrition', '/sports-nutrition.html'],
    ['contact', '/contact.html'],
    ['partner', '/become-our-partner.html']
  ];
  const viewports = [
    ['desktop', { width: 1440, height: 1000 }],
    ['tablet', { width: 768, height: 1024 }],
    ['mobile', { width: 390, height: 844 }]
  ];
  const failures = [];
  for (const [device, viewport] of viewports) {
    await page.setViewportSize(viewport);
    for (const [name, route] of routes) {
      const localPath = testInfo.outputPath('rebuild-' + name + '-' + device + '.png');
      await page.setExtraHTTPHeaders({ Referer: 'https://www.niaznet.net/' });
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.locator('#app[data-rebuild-rendered="true"]').waitFor({ state: 'attached', timeout: 20_000 });
      await page.locator('#app .site-header').waitFor({ state: 'visible', timeout: 20_000 });
      await page.waitForFunction(() => Boolean(window.NiazContactFlow));
      await page.evaluate(() => document.fonts.ready);
      const localWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(localWidth).toBeLessThanOrEqual(viewport.width);
      await page.screenshot({ path: localPath, fullPage: true, animations: 'disabled' });
      await testInfo.attach('rebuild-' + name + '-' + device, { path: localPath, contentType: 'image/png' });

      const livePath = testInfo.outputPath('live-' + name + '-' + device + '.png');
      await page.setExtraHTTPHeaders({});
      try {
        const response = await page.goto('https://www.niaznet.net' + route, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        if (!response || !response.ok()) {
          failures.push(route + ' returned ' + (response ? response.status() : 'no response'));
          continue;
        }
        await page.locator('body').waitFor({ state: 'visible' });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: livePath, fullPage: true, animations: 'disabled' });
        await testInfo.attach('live-' + name + '-' + device, { path: livePath, contentType: 'image/png' });
      } catch (error) {
        failures.push(route + ': ' + String(error).slice(0, 250));
      }
    }
  }
  if (failures.length) {
    testInfo.annotations.push({ type: 'warning', description: 'Production visual capture could not cover every route: ' + failures.join(' | ') });
  }
  expect(failures, 'Production routes should be reachable for direct visual comparison').toEqual([]);
});