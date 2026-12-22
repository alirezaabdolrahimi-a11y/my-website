const { test, expect } = require('@playwright/test');

test.use({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true
});

test('capture production mobile LCP element and image resource timings', async ({ page }) => {
  await page.addInitScript(() => {
    window.__niazLcpEntries = [];
    window.__niazLongTasks = [];
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          const element = entry.element;
          const rect = element?.getBoundingClientRect?.();
          const style = element ? getComputedStyle(element) : null;
          window.__niazLcpEntries.push({
            startTime: entry.startTime,
            renderTime: entry.renderTime,
            loadTime: entry.loadTime,
            size: entry.size,
            url: entry.url || null,
            tagName: element?.tagName || null,
            id: element?.id || null,
            className: typeof element?.className === 'string' ? element.className : null,
            outerHTML: element?.outerHTML?.slice(0, 1200) || null,
            currentSrc: element?.currentSrc || null,
            src: element?.src || null,
            naturalWidth: element?.naturalWidth || null,
            naturalHeight: element?.naturalHeight || null,
            rect: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null,
            objectFit: style?.objectFit || null
          });
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (error) {
      window.__niazLcpObserverError = String(error);
    }
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          window.__niazLongTasks.push({ startTime: entry.startTime, duration: entry.duration });
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });

  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(String(error)));
  await page.goto('https://www.niaznet.net/', { waitUntil: 'load', timeout: 45000 });
  await page.waitForTimeout(12000);

  const diagnostics = await page.evaluate(() => {
    const resources = performance.getEntriesByType('resource').map(entry => ({
      name: entry.name,
      initiatorType: entry.initiatorType,
      startTime: entry.startTime,
      duration: entry.duration,
      transferSize: entry.transferSize,
      encodedBodySize: entry.encodedBodySize,
      decodedBodySize: entry.decodedBodySize
    })).filter(entry => {
      const isImage = /\.(?:avif|webp|png|jpe?g|svg)(?:[?#]|$)/i.test(entry.name);
      const isStylesheet = entry.initiatorType === 'link' && /\.css(?:[?#]|$)/i.test(entry.name);
      const isExternal = new URL(entry.name).origin !== location.origin;
      return isImage || isStylesheet || isExternal || entry.initiatorType === 'css';
    });
    const hero = document.querySelector('.hero');
    const heroBefore = hero ? getComputedStyle(hero, '::before') : null;

    return {
      url: location.href,
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      lcpEntries: window.__niazLcpEntries || [],
      longTasks: window.__niazLongTasks || [],
      observerError: window.__niazLcpObserverError || null,
      heroBackgroundImage: heroBefore?.backgroundImage || null,
      heroBackgroundOpacity: heroBefore?.opacity || null,
      criticalResources: resources
    };
  });

  console.log('[NIAZ_PRODUCTION_LCP_DIAGNOSTIC]' + JSON.stringify({
    ...diagnostics,
    pageErrors
  }));

  expect(diagnostics.lcpEntries.length, 'LCP observer should capture at least one candidate').toBeGreaterThan(0);
});
