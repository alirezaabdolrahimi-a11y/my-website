const { test, expect } = require('@playwright/test');

test('capture desktop, tablet and mobile visual evidence for live Production and the unified rebuild', async ({ page }, testInfo) => {
  test.setTimeout(300_000);
  const routes = [
    ['home', '/'],
    ['about', '/about.html'],
    ['sports-nutrition', '/sports-nutrition.html'],
    ['contact', '/contact.html'],
    ['partner', '/become-our-partner.html'],
    ['international-markets', '/international-markets.html'],
    ['import-export', '/import-export.html'],
    ['api-supply', '/api-supply.html'],
    ['contract-manufacturing', '/contract-manufacturing.html'],
    ['infant-formula', '/infant-formula.html'],
    ['cosmoderma', '/cosmoderma.html'],
    ['projects', '/projects.html'],
    ['kenya-market', '/kenya-market.html'],
    ['south-africa-market', '/south-africa-market.html'],
    ['pet-food', '/pet-food.html']
  ];
  const viewports = [
    ['desktop', { width: 1440, height: 1000 }],
    ['tablet', { width: 820, height: 1024 }],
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
      if (route.endsWith('/contract-manufacturing.html')) {
        await page.locator('#fcm-cmo-forms').waitFor({ state: 'visible', timeout: 20_000 });
      }
      if (route.endsWith('/api-supply.html')) {
        await expect(page.locator('#api-catalogue .api-table tbody tr')).toHaveCount(239, { timeout: 20_000 });
      }
      if (route.endsWith('/import-export.html')) {
        await expect(page.locator('.market-profile-card')).toHaveCount(3, { timeout: 20_000 });
      }
      await page.waitForFunction(() => Boolean(window.NiazContactFlow));
      await page.evaluate(() => document.fonts.ready);
      const localWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      if (localWidth > viewport.width) {
        const offenders = await page.evaluate(() => Array.from(document.querySelectorAll('body *')).map((element) => {
          const rect = element.getBoundingClientRect();
          const style = window.getComputedStyle(element);
          return { tag: element.tagName.toLowerCase(), id: element.id, className: String(element.className || ''), left: Math.round(rect.left * 100) / 100, right: Math.round(rect.right * 100) / 100, width: Math.round(rect.width * 100) / 100, scrollWidth: element.scrollWidth, position: style.position, overflowX: style.overflowX, minWidth: style.minWidth, maxWidth: style.maxWidth };
        }).filter((item) => item.right > window.innerWidth + 0.5 || item.left < -0.5).sort((a, b) => b.right - a.right).slice(0, 20));
        console.log('[overflow-debug] ' + name + ' ' + device + ' viewport=' + viewport.width + ' document=' + localWidth + ' offenders=' + JSON.stringify(offenders));
      }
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
        // Production is intentionally not updated until the user approves release.
        // Compare its current rendering without requiring features that exist only in the rebuild.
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