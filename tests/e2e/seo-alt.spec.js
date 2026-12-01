const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test('all 103 indexable pages fit desktop, tablet and mobile viewports', async ({ page }) => {
  test.setTimeout(360_000);
  const siteRoot = path.resolve(__dirname, '../..');
  const records = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
    .trim().split(String.fromCharCode(10)).map(line => JSON.parse(line)).filter(record => !record.redirectTo);
  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'tablet', width: 820, height: 1180 },
    { name: 'mobile', width: 390, height: 844 }
  ];
  const pages = [page, await page.context().newPage(), await page.context().newPage()];
  const issues = [];
  try {
    await Promise.all(pages.map((view, index) => view.setViewportSize({
      width: viewports[index].width,
      height: viewports[index].height
    })));
    await Promise.all(pages.map(async (view, index) => {
      const viewport = viewports[index];
      for (const record of records) {
        await view.goto(record.path, { waitUntil: 'domcontentloaded' });
        await view.locator('#app[data-rebuild-rendered="true"]').waitFor({ state: 'attached', timeout: 15_000 });
        await view.evaluate(() => new Promise(resolve =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        ));
        const metrics = await view.evaluate(() => ({
          viewport: window.innerWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
          app: document.getElementById('app')?.scrollWidth || 0
        }));
        if (metrics.document > metrics.viewport + 1 ||
            metrics.body > metrics.viewport + 1 ||
            metrics.app > metrics.viewport + 1) {
          issues.push({ path: record.path, viewport: viewport.name, ...metrics });
        }
      }
    }));
  } finally {
    await Promise.all(pages.slice(1).map(view => view.close()));
  }
  expect(issues).toEqual([]);
});

test('all pre-rendered images include an alt attribute', async ({ page }) => {
  const siteRoot = path.resolve(__dirname, '../..');
  const records = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
    .trim().split(String.fromCharCode(10)).map(line => JSON.parse(line)).filter(record => !record.redirectTo);
  const missing = [];
  for (const record of records) {
    const relativePath = record.path === '/'
      ? 'index.html'
      : record.path.endsWith('/')
        ? record.path.slice(1) + 'index.html'
        : record.path.slice(1);
    const html = fs.readFileSync(path.join(siteRoot, relativePath), 'utf8');
    const imagesWithoutAlt = await page.evaluate(source => {
      const doc = new DOMParser().parseFromString(source, 'text/html');
      if (doc.documentElement.getAttribute('data-prerendered') !== 'true') return [];
      return [...doc.querySelectorAll('img:not([alt])')].map(image => image.getAttribute('src') || '(missing src)');
    }, html);
    if (imagesWithoutAlt.length) missing.push({ path: record.path, images: imagesWithoutAlt });
  }
  expect(missing).toEqual([]);
});

test('all final-DOM images have alt text or an intentional decorative marker after JavaScript runs', async ({ page }) => {
  test.setTimeout(240_000);
  const siteRoot = path.resolve(__dirname, '../..');
  const records = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
    .trim().split(String.fromCharCode(10)).map(line => JSON.parse(line)).filter(record => !record.redirectTo);
  const issues = [];
  for (const record of records) {
    await page.goto(record.path, { waitUntil: 'domcontentloaded' });
    await page.locator('#app .whatsapp svg').waitFor({ state: 'attached', timeout: 15_000 });
    await page.waitForFunction(() => Boolean(window.NiazContactFlow));
    await page.locator('#app[data-rebuild-rendered="true"]').waitFor({ state: 'attached' });
    await page.locator('a[data-contact-cta]').first().waitFor({ state: 'attached', timeout: 15_000 });
    const pageIssues = await page.locator('#app img').evaluateAll(images => images
      .filter(image => !image.hasAttribute('alt') ||
        (!image.getAttribute('alt').trim() && image.getAttribute('aria-hidden') !== 'true' &&
          !image.closest('.service-icon,[aria-hidden="true"]') && image.getAttribute('role') !== 'presentation' &&
          !/\/images\/service-icons\//i.test(image.getAttribute('src') || '')))
      .map(image => ({ src: image.getAttribute('src') || image.currentSrc || '(missing src)', alt: image.getAttribute('alt'), ariaHidden: image.getAttribute('aria-hidden') })));
    const ctaIssues = await page.locator('a[data-contact-cta]').evaluateAll(links => links
      .map(link => {
        const heading = link.querySelector('h1,h2,h3,h4,.service-card-title');
        const directText = Array.prototype.filter.call(link.childNodes, node => node.nodeType === 3)
          .map(node => node.textContent).join(' ').replace(/\s+/g, ' ').trim();
        return {
          label: ((link.getAttribute('aria-label') || link.getAttribute('title') || heading?.textContent || directText) || '').replace(/\s+/g, ' ').trim(),
          href: link.getAttribute('href') || ''
        };
      })
      .filter(item => {
        const partner = /become.{0,24}partner|partner.{0,24}(enquir|inquir|with|discussion)|partnership.{0,24}(enquir|inquir|discussion)|iş ortağ|ortak.{0,24}(olun|iş)|همکاری با ما|درخواست همکاری|conviértase.{0,20}socio|convertirse.{0,20}socio|socio.{0,20}(solicitud|consulta|contacto)|devenir partenaire/i.test(item.label);
        return partner
          ? !/(?:become-our-partner\.html|#enquiry-form|#niaz-contact-hub)/i.test(item.href)
          : !/(?:contact\.html|#enquiry-form|#niaz-contact-hub)/i.test(item.href);
      }));
    if (pageIssues.length || ctaIssues.length) issues.push({ path: record.path, images: pageIssues, ctas: ctaIssues });
  }
  expect(issues).toEqual([]);
});

test('pre-rendered home and Sports hero slides prioritize the first image and lazy-load the rest', async ({ page }) => {
  const siteRoot = path.resolve(__dirname, '../..');
  const manifest = JSON.parse(fs.readFileSync(path.join(siteRoot, 'images/slideshow-manifest.json'), 'utf8'));
  const cases = [
    { file: 'index.html', first: manifest.home[0], count: 19 },
    { file: 'sports-nutrition.html', first: manifest.sport[0], count: 3 }
  ];
  for (const item of cases) {
    const html = fs.readFileSync(path.join(siteRoot, item.file), 'utf8');
    const slides = await page.evaluate(source => {
      const doc = new DOMParser().parseFromString(source, 'text/html');
      return [...doc.querySelectorAll('.hero-showcase img')].map(image => ({
        src: image.getAttribute('src'),
        loading: image.getAttribute('loading'),
        priority: image.getAttribute('fetchpriority'),
        width: image.getAttribute('width'),
        height: image.getAttribute('height')
      }));
    }, html);
    expect(slides).toHaveLength(item.count);
    expect(slides[0]).toMatchObject({
      src: item.first,
      loading: 'eager',
      priority: 'high',
      width: '1944',
      height: '809'
    });
    expect(slides.slice(1).every(slide => slide.loading === 'lazy')).toBe(true);
  }
});

test('all static hero-showcase image references resolve to existing local assets', async ({ page }) => {
  const siteRoot = path.resolve(__dirname, '../..');
  const records = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
    .trim().split(String.fromCharCode(10)).map(line => JSON.parse(line)).filter(record => !record.redirectTo);
  const missing = [];
  for (const record of records) {
    const relativePath = record.path === '/'
      ? 'index.html'
      : record.path.endsWith('/')
        ? record.path.slice(1) + 'index.html'
        : record.path.slice(1);
    const html = fs.readFileSync(path.join(siteRoot, relativePath), 'utf8');
    const sources = await page.evaluate(source => {
      const doc = new DOMParser().parseFromString(source, 'text/html');
      return [...doc.querySelectorAll('.hero-showcase img[src]')].map(image => image.getAttribute('src'));
    }, html);
    for (const source of sources) {
      const url = new URL(source, 'https://www.niaznet.net/');
      if (!['www.niaznet.net', 'niaznet.net'].includes(url.hostname) || !url.pathname.startsWith('/images/')) continue;
      const assetPath = path.join(siteRoot, decodeURIComponent(url.pathname.slice(1)));
      if (!fs.existsSync(assetPath)) missing.push({ path: record.path, source });
    }
  }
  expect(missing).toEqual([]);
});
