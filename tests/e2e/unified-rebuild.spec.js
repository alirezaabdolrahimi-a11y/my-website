const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test.describe('NIAZ NET unified rebuild preview', () => {
  test('clean published URLs resolve through the unified renderer', async ({ page }) => {
    const cases = [
      ['/', 'en'],
      ['/about.html', 'en'],
      ['/tr/about.html', 'tr'],
      ['/fa/about.html', 'fa'],
      ['/tr/api-supply.html', 'tr'],
      ['/fa/api-supply.html', 'fa']
    ];
    for (const [url, language] of cases) {
      await page.goto(url);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('.site-header')).toBeVisible();
      await expect(page.locator('main.not-found')).toHaveCount(0);
      await expect(page.locator('h1').first()).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(url);
    }
  });

  test('Vercel uses static pre-rendering instead of legacy catch-all rewrites', async () => {
    const root = path.resolve(__dirname, '../..');
    const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    expect(config.buildCommand).toBe('node tools/prerender-pages.mjs');
    expect(config.outputDirectory).toBe('.');
    expect(config.routes || []).toHaveLength(0);
  });

  test('static pre-render output preserves 18 primary tiles, 3 VIP tiles and About market links', async () => {
    const root = path.resolve(__dirname, '../..');
    const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    expect((homepage.match(/class="service-card(?: |")/g) || []).length).toBe(18);
    expect((homepage.match(/class="vip-service-link/g) || []).length).toBe(3);
    expect(homepage).toContain('BD / R&amp;D');
    for (const [file, marketPaths] of [
      ['about.html', ['/international-markets.html', '/south-africa-market.html', '/kenya-market.html']],
      ['tr/about.html', ['/tr/international-markets.html', '/tr/south-africa-market.html', '/tr/kenya-market.html']],
      ['fa/about.html', ['/fa/international-markets.html', '/fa/south-africa-market.html', '/fa/kenya-market.html']]
    ]) {
      const html = fs.readFileSync(path.join(root, file), 'utf8');
      for (const marketPath of marketPaths) expect(html).toContain('href="' + marketPath + '"');
    }
    for (const file of [
      'international-markets.html', 'south-africa-market.html', 'kenya-market.html',
      'tr/international-markets.html', 'tr/south-africa-market.html', 'tr/kenya-market.html',
      'fa/international-markets.html', 'fa/south-africa-market.html', 'fa/kenya-market.html'
    ]) {
      expect(fs.existsSync(path.join(root, file))).toBe(true);
    }
  });

  test('homepage renders 18 primary service tiles and 3 separate VIP tiles', async ({ page }) => {
    await page.goto('/rebuild/');
    await expect(page.locator('.site-header')).toBeVisible();
    await expect(page.locator('.services-grid .service-card')).toHaveCount(18);
    await expect(page.locator('.services-grid .import-export-card')).toHaveCount(1);
    await expect(page.locator('.services-grid .import-export-card')).toContainText('IMPORT / EXPORT');
    await expect(page.locator('.whatsapp svg')).toHaveCount(1);
    await expect(page.locator('.footer-contact-link')).toHaveCSS('display', 'inline-flex');
    await expect(page.locator('.services-grid .service-card').nth(0)).toContainText('IMPORT / EXPORT');
    await expect(page.locator('.services-grid .service-card').nth(1)).toContainText('Brand Registration');
    await expect(page.locator('.services-grid .service-card').nth(2)).toContainText('API');
    await expect(page.locator('.services-grid .service-card').nth(6)).toContainText('BD / R&D');
    await expect(page.locator('.services-grid .service-card').filter({ hasText: 'South Africa Market' })).toHaveCount(0);
    await expect(page.locator('.services-grid .service-card').filter({ hasText: 'International Markets' })).toHaveCount(0);
    await expect(page.locator('.services-grid .service-card').filter({ hasText: 'Kenya Market' })).toHaveCount(0);
    await expect(page.locator('.vip-service-list .vip-service-link')).toHaveCount(3);
    await expect(page.locator('#contact')).toBeAttached();
    await expect(page.locator('.main-nav a')).toHaveCount(8);
    await expect(page.locator('.language-select option')).toHaveCount(5);
  });

  test('About Us restores its full content, graphic sections and three market cards in EN, TR and FA', async ({ page }) => {
    for (const [path, language] of [['/about.html','en'], ['/tr/about.html','tr'], ['/fa/about.html','fa']]) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(path));
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('.about-hero-showcase')).toBeVisible();
      await expect(page.locator('.about-facts article')).toHaveCount(4);
      await expect(page.locator('.about-feature-panel')).toHaveCount(2);
      await expect(page.locator('.about-market-card')).toHaveCount(3);
      await expect(page.locator('.about-pathways .about-path-card')).toHaveCount(4);
      await expect(page.locator('.about-portfolio-item')).toHaveCount(15);
      await expect(page.locator('.about-process-item')).toHaveCount(4);
      await expect(page.locator('.about-mvv .panel')).toHaveCount(3);
    }
  });

  test('service tile icon and label form one centered horizontal group', async ({ page }) => {
    await page.goto('/rebuild/');
    const card = page.locator('.services-grid .service-card').nth(1);
    const icon = await card.locator('.service-icon').boundingBox();
    const label = await card.locator('.service-card-title').boundingBox();
    const tile = await card.boundingBox();
    expect(icon.width).toBeGreaterThanOrEqual(50);
    const groupCenter = (icon.x + label.x + label.width) / 2;
    const tileCenter = tile.x + tile.width / 2;
    expect(Math.abs(groupCenter - tileCenter)).toBeLessThanOrEqual(5);
    expect(icon.y + icon.height / 2).toBeCloseTo(label.y + label.height / 2, 0);
  });

  test('market pages are linked from About Us in EN, TR and FA and remain published', async ({ page }) => {
    const cases = [
      ['/rebuild/?page=%2Fabout.html', [
        ['International Markets', '?page=%2Finternational-markets.html'],
        ['South Africa Market', '?page=%2Fsouth-africa-market.html'],
        ['Kenya Market', '?page=%2Fkenya-market.html']
      ]],
      ['/rebuild/?page=%2Ftr%2Fabout.html', [
        ['Uluslararası Pazarlar', '?page=%2Ftr%2Finternational-markets.html'],
        ['Güney Afrika Pazarı', '?page=%2Ftr%2Fsouth-africa-market.html'],
        ['Kenya Pazarı', '?page=%2Ftr%2Fkenya-market.html']
      ]],
      ['/rebuild/?page=%2Ffa%2Fabout.html', [
        ['بازارهای بین‌المللی', '?page=%2Ffa%2Finternational-markets.html'],
        ['بازار آفریقای جنوبی', '?page=%2Ffa%2Fsouth-africa-market.html'],
        ['بازار کنیا', '?page=%2Ffa%2Fkenya-market.html']
      ]]
    ];
    for (const [url, links] of cases) {
      await page.goto(url);
      for (const [label, href] of links) {
        await expect(page.locator('.about-market-card').filter({ hasText: label })).toHaveAttribute('href', href);
      }
    }
    for (const slug of ['international-markets', 'kenya-market', 'south-africa-market']) {
      await page.goto('/rebuild/?page=' + encodeURIComponent('/' + slug + '.html'));
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('main.not-found')).toHaveCount(0);
    }
  });

  test('API catalogue preserves all 239 records and supports search and sorting', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await expect(page.locator('.api-count')).toContainText('239 / 239');
    await expect(page.locator('.api-tools select').first().locator('option')).toHaveCount(8);
    const search = page.locator('.api-tools input[type="search"]');
    const sort = page.locator('.api-tools select').nth(1);
    await search.fill('Atropine Sulphate');
    await expect(page.locator('.api-table tbody tr')).toHaveCount(1);
    await search.fill('');
    await sort.selectOption('name-asc');
    let names = await page.locator('.api-table tbody tr td:first-child').allTextContents();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    await sort.selectOption('name-desc');
    names = await page.locator('.api-table tbody tr td:first-child').allTextContents();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
    await sort.selectOption('category');
    const rows = await page.locator('.api-table tbody tr').evaluateAll(items =>
      items.map(row => [row.cells[1].textContent, row.cells[0].textContent])
    );
    expect(rows).toEqual([...rows].sort((a, b) =>
      a[0].localeCompare(b[0]) || a[1].localeCompare(b[1])
    ));
  });


  test('all localized service detail pages have a Back to All Services link', async () => {
    const root = path.resolve(__dirname, '../..');
    const services = JSON.parse(fs.readFileSync(path.join(root, 'data/rebuild-services.json'), 'utf8'));
    const inventory = fs.readFileSync(path.join(root, 'data/live-page-inventory.jsonl'), 'utf8')
      .split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
    const serviceSlugs = new Set(services.map(service => service.slug));
    const servicePages = inventory.filter(record => serviceSlugs.has(record.path.split('/').pop().replace(/\.html$/, '')));
    expect(servicePages.length).toBe(78);
    for (const record of servicePages) {
      const file = path.join(root, record.path === '/' ? 'index.html' : record.path.slice(1));
      const html = fs.readFileSync(file, 'utf8');
      expect(html, record.path).toContain('class="service-back-link"');
      const locale = record.lang || 'en';
      const target = locale === 'en' ? '/#services' : '/' + locale + '/#services';
      expect(html, record.path).toContain('href="' + target + '"');
    }
  });

  test('service and company CTAs lead to the single localized homepage contact hub', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    const hub = '?page=%2F#niaz-contact-hub';
    await expect(page.locator('.hero-actions a').filter({ hasText: 'Contact Our Team' })).toHaveAttribute('href', hub);
    await expect(page.locator('.hero-actions a').filter({ hasText: 'Become Our Partner' })).toHaveAttribute('href', hub);
    await expect(page.locator('.main-nav a').filter({ hasText: 'Get in Touch' })).toHaveAttribute('href', hub);
    await expect(page.locator('.hero-actions .btn-gold-cta')).toHaveCSS('border-radius', '999px');
    await page.goto('/rebuild/?page=%2Fcontact.html');
    await expect(page.locator('form')).toHaveCount(0);
    await expect(page.locator('a').filter({ hasText: 'EMAIL OUR TEAM' })).toHaveAttribute('href', hub);
    await page.goto('/rebuild/?page=%2Fbecome-our-partner.html');
    await expect(page.locator('form')).toHaveCount(0);
    await expect(page.locator('a').filter({ hasText: 'START A PARTNERSHIP DISCUSSION' })).toHaveAttribute('href', hub);
  });

  test('API catalogue keeps all records inside a 20-row-height scroll window', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    const wrap = page.locator('.api-catalog-wrap');
    await expect(wrap).toBeVisible();
    const rowCount = await page.locator('.api-table tbody tr').count();
    expect(rowCount).toBeGreaterThan(20);
    const dimensions = await wrap.evaluate(element => ({
      maxHeight: getComputedStyle(element).maxHeight,
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight
    }));
    expect(dimensions.maxHeight).toBe('900px');
    expect(dimensions.scrollHeight).toBeGreaterThan(dimensions.clientHeight);
  });

  test('language selector uses the navy and gold pill treatment', async ({ page }) => {
    await page.goto('/rebuild/');
    const language = page.locator('.language-select');
    await expect(language).toHaveCSS('border-radius', '999px');
    await expect(language).toHaveCSS('border-top-width', '1px');
    await expect(language).toHaveCSS('background-color', 'rgb(8, 30, 59)');
    await expect(language.locator('option')).toHaveCount(5);
  });

  test('language switcher routes to the French homepage', async ({ page }) => {
    await page.goto('/rebuild/');
    await page.locator('.language-select').selectOption('fr');
    await expect(page).toHaveURL(/page=%2Ffr%2F/);
    await expect(page.locator('.main-nav')).toContainText('Accueil');
  });

  test('mobile navigation opens and closes with localized accessible labels', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const cases = [
      ['/', 'Open navigation', 'Close navigation'],
      ['/tr/', 'Menüyü aç', 'Menüyü kapat'],
      ['/fa/', 'باز کردن فهرست', 'بستن فهرست'],
      ['/es/', 'Abrir navegación', 'Cerrar navegación'],
      ['/fr/', 'Ouvrir la navigation', 'Fermer la navigation']
    ];
    for (const [route, openLabel, closeLabel] of cases) {
      await page.goto(route);
      const toggle = page.locator('.nav-toggle');
      const nav = page.locator('.main-nav');
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute('aria-label', openLabel);
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await expect(nav).toBeHidden();
      await toggle.click();
      await expect(nav).toBeVisible();
      await expect(toggle).toHaveAttribute('aria-label', closeLabel);
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await toggle.click();
      await expect(nav).toBeHidden();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    }
  });


  test('unified FCM/CMO page preserves the interactive questionnaire in EN/FA/TR', async ({ page }) => {
  const root = path.resolve(__dirname, '../..');
  const downloadRoot = path.join(root, 'downloads/fcm-cmo');
  const languages = ['en','fa','tr','es','fr'];
  const types = ['solid','nonsterile','sterile'];
  for (const language of languages) {
    for (const type of types) {
      for (const extension of ['html','rtf']) {
        expect(fs.existsSync(path.join(downloadRoot, type + '-' + language + '.' + extension))).toBe(true);
      }
    }
  }
  const formScript = fs.readFileSync(path.join(root, 'assets/js/fcm-cmo-forms.js'), 'utf8');
  const contactFlow = fs.readFileSync(path.join(root, 'assets/js/contact-flow.js'), 'utf8');
  expect(contactFlow).toContain("form.id === 'fcmForm'");
  expect(contactFlow).toContain('form#fcmForm');

  for (const [route, language] of [
    ['/rebuild/?page=%2Fcontract-manufacturing.html','en'],
    ['/rebuild/?page=%2Ftr%2Fcontract-manufacturing.html','tr'],
    ['/rebuild/?page=%2Ffa%2Fcontract-manufacturing.html','fa']
  ]) {
    await page.goto(route);
    await expect(page.locator('#fcm-cmo-forms')).toBeVisible();
    await expect(page.locator('#fcmLang')).toHaveValue(language);
    await expect(page.locator('#fcmType option')).toHaveCount(3);
    await page.locator('#fcmType').selectOption('liquid');
    await expect(page.locator('#fcmFields fieldset')).toHaveCount(8);
    await page.locator('#fcmType').selectOption('sterile');
    await expect(page.locator('#fcmFields fieldset')).toHaveCount(8);
  }

  await page.goto('/rebuild/?page=%2Fcontract-manufacturing.html');
  await page.locator('#fcmType').selectOption('solid');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#fcmDownload').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('FCM-CMO-Solid-en.html');
  await page.evaluate(() => {
    window.__fcmPrintCalled = false;
    window.print = () => { window.__fcmPrintCalled = true; };
  });
  await page.locator('#fcmPrint').click();
  expect(await page.evaluate(() => window.__fcmPrintCalled)).toBe(true);
  await page.locator('#fcmForm button[type="submit"]').click();
  await expect(page.locator('#fcmStatus')).toContainText('Please complete the required fields.');

  await page.locator('#fcmLang').selectOption('fa');
  await expect(page).toHaveURL(/page=%2Ffa%2Fcontract-manufacturing\.html/);
  await expect(page.locator('#fcmLang')).toHaveValue('fa');

  const prerendered = fs.readFileSync(path.join(root, 'contract-manufacturing.html'), 'utf8');
  expect(prerendered).toContain('data-fcm-form-mount');
  expect(prerendered).toContain('/assets/css/fcm-cmo-downloads.css');
  await page.goto('/contract-manufacturing.html');
  await expect(page.locator('#fcm-cmo-forms')).toBeVisible();
  await expect(page.locator('#fcmLang')).toHaveValue('en');
});

test('API catalogue category filters update the count and empty state', async ({ page }) => {
  await page.goto('/rebuild/?page=%2Fapi-supply.html');
  const category = page.locator('#api-catalogue .api-tools select').first();
  await expect(category.locator('option')).toHaveCount(8);
  const firstCategory = await category.locator('option').nth(1).getAttribute('value');
  await category.selectOption(firstCategory);
  const rows = page.locator('#api-catalogue .api-table tbody tr');
  const rowCount = await rows.count();
  expect(rowCount).toBeGreaterThan(0);
  expect(rowCount).toBeLessThan(239);
  await expect(page.locator('#api-catalogue .api-count')).toContainText(rowCount + ' / 239');
  await page.locator('#api-catalogue .api-tools input[type="search"]').fill('NIAZNET-NO-SUCH-API-RECORD');
  await expect(page.locator('#api-catalogue .empty-state')).toBeVisible();
  await expect(page.locator('#api-catalogue .api-catalog-wrap')).toBeHidden();
  await expect(page.locator('#api-catalogue .api-count')).toContainText('0 / 239');
});

  test('FCM/CMO downloads use direct file URLs and the anchor exists', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fcontract-manufacturing.html');
    await expect(page.locator('#fcm-downloads')).toBeVisible();
    await expect(page.locator('a[href="/downloads/fcm-cmo/solid-en.rtf"]')).toHaveCount(1);
    const response = await page.request.get('http://127.0.0.1:4173/downloads/fcm-cmo/solid-en.rtf');
    expect(response.status()).toBe(200);
  });

  test('contact page retains contact details and official external references', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fcontact.html');
    await expect(page.locator('#app')).toContainText('info@niaznet.net');
    await expect(page.locator('#app')).toContainText('+98 21 8832 2100');
    await expect(page.locator('.main-nav a').filter({ hasText: 'Contact' })).toHaveAttribute('href', '?page=%2F#niaz-contact-hub');
    await page.goto('/rebuild/?page=%2Fkenya-market.html');
    const ppb = page.locator('a[href="https://ppb.go.ke/"]');
    await expect(ppb).toHaveAttribute('target', '_blank');
    await expect(ppb).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('homepage defers API data and non-visible slideshow images', async ({ page }) => {
    const apiRequests = [];
    const slideRequests = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.pathname.endsWith('/api-catalog.json')) apiRequests.push(url.href);
      if (decodeURIComponent(url.pathname).includes('/images/Home page/') || url.pathname.includes('/images/optimized-slides/')) slideRequests.push(url.href);
    });
    await page.goto('/rebuild/');
    const firstImage = page.locator('.slideshow .slide.is-active img');
    await expect.poll(() => firstImage.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    expect(apiRequests).toHaveLength(0);
    expect(slideRequests.length).toBeGreaterThan(0);
    expect(slideRequests.length).toBeLessThanOrEqual(2);
    await page.goto('/rebuild/?page=%2Fnot-a-real-page.html');
    await expect(page.locator('.slideshow')).toHaveCount(1);
  });

  test('Persian service cards use their published Persian routes and larger layout', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Ffa%2F');
    const hrefs = await page.locator('.services-grid .service-card, .vip-service-list .vip-service-link')
      .evaluateAll(links => links.map(link => link.getAttribute('href')));
    expect(hrefs).toHaveLength(21);
    await expect(page.locator('.services-grid .service-card')).toHaveCount(18);
    await expect(page.locator('.vip-service-list .vip-service-link')).toHaveCount(3);
    expect(hrefs.every(href => href.includes('%2Ffa%2F'))).toBe(true);
    await expect(page.locator('.language-note')).toContainText('۲۶ صفحه خدمات');
    const card = await page.locator('.services-grid .service-card').nth(1).boundingBox();
    expect(card.width).toBeGreaterThan(215);
    expect(card.height).toBeGreaterThan(55);
    expect(card.height).toBeLessThan(65);
    const borderRight = await page.locator('.language-note').evaluate(el => getComputedStyle(el).borderRightWidth);
    expect(borderRight).toBe('3px');
    await page.goto('/rebuild/?page=%2Fes%2F');
    await expect(page.locator('.services-grid .service-card[href*="%2Fapi-supply.html"]')).toHaveCount(1);
  });

  test('one central contact form preserves localized fields and options in all five languages', async ({ page }) => {
    const cases = [
      ['/rebuild/?page=%2F#niaz-contact-hub', 'Full name *', 'Company', 'Your request and relevant details *'],
      ['/rebuild/?page=%2Ftr%2F#niaz-contact-hub', 'Ad Soyad *', 'Şirket', 'Talebiniz ve ilgili ayrıntılar *'],
      ['/rebuild/?page=%2Ffa%2F#niaz-contact-hub', 'نام و نام خانوادگی *', 'شرکت', 'شرح درخواست و جزئیات *'],
      ['/rebuild/?page=%2Fes%2F#niaz-contact-hub', 'Nombre completo *', 'Empresa', 'Su solicitud y detalles relevantes *'],
      ['/rebuild/?page=%2Ffr%2F#niaz-contact-hub', 'Nom complet *', 'Entreprise', 'Votre demande et les détails utiles *']
    ];
    for (const [route, name, company, details] of cases) {
      await page.goto(route);
      const form = page.locator('#niazContactHubForm');
      await expect(form).toBeVisible();
      await expect(form.locator('.niaz-form-field')).toHaveCount(7);
      await expect(form.locator('.niaz-form-field').nth(0)).toContainText(name);
      await expect(form.locator('.niaz-form-field').nth(1)).toContainText(company);
      await expect(form.locator('.niaz-form-field').nth(5).locator('select option')).toHaveCount(6);
      await expect(form.locator('.niaz-form-field').nth(6)).toContainText(details);
    }
    await page.goto('/rebuild/?page=%2F#niaz-contact-hub');
    await expect(page.locator('#niaz-contact-hub h2')).toHaveCount(1);
    await expect(page.locator('#niazContactHubForm')).toHaveCount(1);
    await expect(page.locator('#niazContactHubForm .niaz-form-note')).toHaveCount(1);
    for (const route of ['/contact.html', '/become-our-partner.html', '/tr/contact.html', '/tr/become-our-partner.html']) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('form.form-grid, #niazContactHubForm')).toHaveCount(0);
    }
  });

  test('API controls remain visible on a mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await expect(page.locator('.api-tools input[type="search"]')).toBeVisible();
    await expect(page.locator('.api-tools select')).toHaveCount(2);
    await expect(page.locator('.table-wrap')).toBeVisible();
  });
  test('root homepage uses the unified 19-slide manifest', async ({ page }) => {
    await page.goto('/');
    const slideshow = page.locator('.slideshow');
    await expect(slideshow).toHaveCount(1);
    await expect(slideshow.locator('.slide')).toHaveCount(19);
    await expect(slideshow.locator('.slide-dot')).toHaveCount(19);
  });

  test('shared slideshow manifest renders matching dots and no arrow controls', async ({ page }) => {
    await page.goto('/rebuild/');
    const slideshow = page.locator('.slideshow');
    await expect(slideshow).toHaveCount(1);
    const slideCount = await slideshow.locator('.slide').count();
    expect(slideCount).toBe(19);
    const slideSources = await slideshow.locator('.slide img').evaluateAll(images =>
      images.map(image => image.getAttribute('src') || image.dataset.src)
    );
    expect(slideSources).toHaveLength(19);
    expect(slideSources[0]).toBe('/images/optimized-slides/00ALL.webp');
    expect(slideSources[18]).toBe('/images/optimized-slides/18Infant.webp');
    await expect(slideshow.locator('.slide-dot')).toHaveCount(slideCount);
    await expect(slideshow.locator('button[aria-label*="previous"], button[aria-label*="next"]')).toHaveCount(0);
    const firstImage = slideshow.locator('.slide.is-active img');
    await expect.poll(() => firstImage.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await slideshow.locator('.slide-dot').nth(1).click();
    await expect(slideshow.locator('.slide').nth(1)).toHaveClass(/is-active/);
  });

  test('all ten slideshow families render their locale-appropriate manifest slides', async ({ page }) => {
    const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../images/slideshow-manifest.json'), 'utf8'));
    const cases = [
      ['/', 'home', 'en'],
      ['/about.html', 'about', 'en'],
      ['/brand-registration.html', 'brand', 'en'],
      ['/sports-nutrition.html', 'sport', 'en'],
      ['/infant-formula.html', 'infant', 'en'],
      ['/cbd-products.html', 'cbd', 'en'],
      ['/api-supply.html', 'api', 'en'],
      ['/cosmoderma.html', 'cosmo', 'en'],
      ['/pet-food.html', 'pet', 'en'],
      ['/import-export.html', 'all', 'en'],
      ['/fa/about.html', 'about', 'fa']
    ];
    for (const [route, group, language] of cases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      const expected = manifest[group].filter(src =>
        language === 'fa' || !/(^|\/)(FA[^/]*|[^/]*FA_[^/]*)\.png$/i.test(src)
      );
      const slideshow = page.locator('.slideshow');
      await expect(slideshow).toHaveCount(1);
      await expect(slideshow.locator('.slide')).toHaveCount(expected.length);
      await expect(slideshow.locator('.slide-dot')).toHaveCount(expected.length);
      const actualOrder = await slideshow.locator('.slide img').evaluateAll(images =>
        images.map(image => image.dataset.src || image.getAttribute('src'))
      );
      expect(actualOrder).toEqual(expected);
      const firstImage = slideshow.locator('.slide.is-active img');
      await expect.poll(() => firstImage.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
      await expect.poll(() => slideshow.locator('.slide img').evaluateAll(images => images.filter(image => image.hasAttribute('src')).length), { timeout: 5000 }).toBeLessThanOrEqual(2);
    }
  });

  test('slideshow dots are keyboard-operable and touch swipe advances one slide', async ({ page }) => {
    await page.goto('/rebuild/');
    const dots = page.locator('.slideshow .slide-dot');
    await dots.nth(1).focus();
    await expect(dots.nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');
    await page.evaluate(() => {
      const root = document.querySelector('.slideshow');
      const makeTouch = x => new Touch({ identifier: 1, target: root, clientX: x, clientY: 100 });
      const start = makeTouch(300);
      const end = makeTouch(220);
      root.dispatchEvent(new TouchEvent('touchstart', {
        bubbles: true, cancelable: true, touches: [start], changedTouches: [start]
      }));
      root.dispatchEvent(new TouchEvent('touchend', {
        bubbles: true, cancelable: true, touches: [], changedTouches: [end]
      }));
    });
    await expect(dots.nth(2)).toHaveAttribute('aria-current', 'true');
  });

  test('a failed slide image shows its accessible fallback state and does not block the next slide', async ({ page }) => {
    await page.route('**/images/optimized-slides/00ALL.webp', route => route.abort());
    await page.goto('/rebuild/');
    const activeSlide = page.locator('.slideshow .slide.is-active');
    await expect.poll(() => activeSlide.evaluate(slide => slide.classList.contains('image-missing'))).toBe(true);
    await expect(activeSlide.locator('img')).toHaveAttribute('alt', /.+/);
    const nextSlideImage = page.locator('.slideshow .slide').nth(1).locator('img');
    await expect.poll(() => nextSlideImage.getAttribute('src'), { timeout: 5000 }).toBe('/images/optimized-slides/01brand.webp');
    await page.locator('.slideshow .slide-dot').nth(1).click();
    const nextImage = page.locator('.slideshow .slide.is-active img');
    await expect.poll(() => nextImage.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  });

  test('reduced-motion preference disables slideshow autoplay', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/rebuild/');
    const activeBefore = await page.locator('.slideshow .slide.is-active').count();
    await page.waitForTimeout(5200);
    const activeAfter = await page.locator('.slideshow .slide.is-active').count();
    expect(activeBefore).toBe(1);
    expect(activeAfter).toBe(1);
  });

  test('homepage preserves the live feature, project and office sections', async ({ page }) => {
    await page.goto('/rebuild/');
    await expect(page.locator('#about .reasons .reason')).toHaveCount(8);
    await expect(page.locator('#projects .project-card')).toHaveCount(12);
    await expect(page.locator('#offices .office-card')).toHaveCount(3);
    await expect(page.locator('#contact .home-cta')).toBeAttached();
    await expect(page.locator('#contact')).toBeHidden();
  });

  test('Spanish navigation uses local sections and the central contact hub', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fes%2F');
    await expect(page.locator('.main-nav a').filter({ hasText: 'Quiénes somos' })).toHaveAttribute('href', '?page=%2Fes%2F#about');
    await expect(page.locator('.main-nav a').filter({ hasText: 'Proyectos' })).toHaveAttribute('href', '?page=%2Fes%2F#projects');
    await expect(page.locator('.main-nav a').filter({ hasText: 'Contacto' })).toHaveAttribute('href', '?page=%2Fes%2F#niaz-contact-hub');
    await page.goto('/rebuild/?page=%2Fes%2F#niaz-contact-hub');
    await expect(page.locator('#niazContactHubForm')).toBeVisible();
    await expect(page.locator('#niazContactHubForm .niaz-form-field').first()).toContainText('Nombre completo *');
  });

  test('homepage retains partner strip, network map, project icons and contact details', async ({ page }) => {
    await page.goto('/rebuild/');
    await expect(page.locator('#partners .partner')).toHaveCount(11);
    await expect(page.locator('#about .network-map')).toBeVisible();
    await expect(page.locator('#about .network-routes circle')).toHaveCount(5);
    await expect(page.locator('#projects .project-card .project-symbol img')).toHaveCount(12);
    await expect(page.locator('#contact .home-contact-item')).toHaveCount(4);
    await expect(page.locator('#contact')).toBeHidden();
    await expect(page.locator('.useful-links')).toHaveCount(0);
  });

  for (const route of ['/', '/tr/', '/es/', '/fr/', '/fa/']) {
    test(`homepage visual data is present for ${route}`, async ({ page }) => {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('#partners .partner')).toHaveCount(11);
      await expect(page.locator('#about .network-map')).toBeVisible();
      await expect(page.locator('#projects .project-card .project-symbol img')).toHaveCount(12);
      await expect(page.locator('#contact .home-contact-item')).toHaveCount(4);
    });
  }

  test('Persian homepage, contact, partner and projects routes use the central enquiry form', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Ffa%2F');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('.services-grid .service-card')).toHaveCount(18);
    await expect(page.locator('.vip-service-list .vip-service-link')).toHaveCount(3);
    await expect(page.locator('.main-nav a')).toHaveCount(7);
    await expect(page.locator('.main-nav a').filter({ hasText: 'تماس با ما' })).toHaveCount(1);
    await expect(page.locator('#partners .partner')).toHaveCount(11);
    for (const [route, heading] of [
      ['/fa/contact.html', 'برای موفقیت مشترک'],
      ['/fa/become-our-partner.html', 'همکاری با ما']
    ]) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('h1')).toContainText(heading);
      await expect(page.locator('form.form-grid, #niazContactHubForm')).toHaveCount(0);
      await expect(page.locator('.main-nav a').filter({ hasText: 'تماس با ما' })).toHaveAttribute('href', '?page=%2Ffa%2F#niaz-contact-hub');
    }
    await page.goto('/rebuild/?page=%2Ffa%2F#niaz-contact-hub');
    await expect(page.locator('#niazContactHubForm')).toBeVisible();
    await expect(page.locator('#niazContactHubForm .niaz-form-field').first()).toContainText('نام و نام خانوادگی *');
    await page.goto('/rebuild/?page=%2Ffa%2Fprojects.html');
    await expect(page.locator('h1')).toContainText('پروژه‌ها');
  });

  test('language switcher uses translated Persian routes and preserves English fallback routes', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fabout.html');
    await page.locator('.language-select').selectOption('fa');
    await expect(page).toHaveURL(/page=%2Ffa%2Fabout.html/);
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await page.locator('.language-select').selectOption('fa');
    await expect(page).toHaveURL(/page=%2Ffa%2Fapi-supply.html/);
    await expect(page.locator('h1')).toContainText('تأمین API');
    await page.goto('/rebuild/?page=%2Fproject-details.html');
    await page.locator('.language-select').selectOption('fa');
    await expect(page).toHaveURL(/page=%2Fproject-details.html/);
  });

  test('Import and Export page includes Kenya, South Africa and International market profiles', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fimport-export.html');
    const cards = page.locator('.market-profile-card');
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(0)).toContainText('Kenya');
    await expect(cards.nth(1)).toContainText('South Africa');
    await expect(cards.nth(2)).toContainText('International Markets');
  });

  test('Persian homepage includes all three office cards', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Ffa%2F');
    await expect(page.locator('#offices .office-card')).toHaveCount(3);
  });

  test('sports nutrition pricing, localization, slideshow and brand placeholders match the NIAZ NET design', async ({ page }) => {
    const cases = [
      ['/rebuild/?page=%2Fsports-nutrition.html', 'Bulk whey protein product list and price per kilogram', '20 kg Bag Price', '€590.00', 'Bulk Whey Protein – Product List & Pricing', 'All products are supplied in bulk form and can be offered in 20 kg bags.', 'Prices are stated in EUR/kg.'],
      ['/rebuild/?page=%2Ftr%2Fsports-nutrition.html', 'Dökme whey protein ürün listesi ve kilogram fiyatları', '20 kg Çuval Fiyatı', '€590.00', 'Dökme Whey Protein – Ürün Listesi ve Fiyatlandırma', 'Tüm ürünler dökme formda tedarik edilir ve 20 kg\'lık çuvallarda sunulabilir.', 'Fiyatlar EUR/kg cinsindendir.'],
      ['/rebuild/?page=%2Ffa%2Fsports-nutrition.html', 'فهرست محصولات پروتئین وی فله و قیمت هر کیلوگرم', 'قیمت کیسه ۲۰ کیلوگرمی', '€590.00', 'پروتئین وی فله – فهرست محصولات و قیمت‌گذاری', 'تمام محصولات به‌صورت فله عرضه می‌شوند و امکان ارائه در کیسه‌های ۲۰ کیلوگرمی وجود دارد.', 'قیمت‌ها بر حسب یورو به‌ازای هر کیلوگرم']
    ];
    for (const [url, caption, bagHeading, bagPrice, sectionHeading, intro, priceNote] of cases) {
      await page.goto(url);
      await expect(page.locator('.bulk-whey-panel')).toHaveCount(1);
      await expect(page.locator('.bulk-whey-panel')).toContainText(sectionHeading);
      await expect(page.locator('.bulk-whey-panel')).toContainText(intro);
      await expect(page.locator('.bulk-whey-panel')).toContainText(priceNote);
      await expect(page.locator('.bulk-whey-table')).toHaveCount(1);
      await expect(page.locator('.bulk-whey-table tbody tr')).toHaveCount(6);
      await expect(page.locator('.bulk-whey-table caption')).toHaveText(caption);
      await expect(page.locator('.bulk-whey-table thead')).toContainText(bagHeading);
      await expect(page.locator('.bulk-whey-table tbody tr').first()).toContainText(bagPrice);
      await expect(page.locator('.hero-showcase .slide')).toHaveCount(3);
      await expect(page.locator('.sports-brand-placeholder')).toHaveCount(4);
      await expect(page.locator('head link[href="/assets/css/sports-nutrition-page.css"]')).toHaveCount(1);
    }
    await page.goto('/rebuild/?page=%2Ffa%2Fsports-nutrition.html');
    await expect(page.locator('.footer-contact')).toContainText('تماس با نیاز نت');
    await expect(page.locator('.footer-contact')).not.toContainText('Contact NIAZ NET');
    await expect(page.locator('.content-link').filter({ hasText: 'Nutraceuticals & Wellness Products' })).toHaveCount(0);
    await page.goto('/rebuild/?page=%2Ftr%2Fsports-nutrition.html');
    await expect(page.locator('.footer-contact')).toContainText('NIAZ NET İletişim');
    await expect(page.locator('.footer-contact')).not.toContainText('Contact NIAZ NET');
  });

  test('Infant Formula renders one localized brand panel with four placeholders', async ({ page }) => {
    const cases = [
      ['/rebuild/?page=%2Finfant-formula.html', 'Selected Brands, Technology & Supply Experience', 'BRAND / PROJECT 01'],
      ['/rebuild/?page=%2Ftr%2Finfant-formula.html', 'Seçilmiş Markalar, Teknoloji ve Tedarik Deneyimi', 'MARKA / PROJE 01'],
      ['/rebuild/?page=%2Ffa%2Finfant-formula.html', 'برندهای منتخب، فناوری و تجربه تأمین', 'برند / پروژه 01']
    ];
    for (const [url, heading, placeholder] of cases) {
      await page.goto(url);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toHaveCount(1);
      await expect(page.locator('.content-panel').getByRole('heading', { name: heading, exact: true })).toHaveCount(0);
      await expect(page.locator('.infant-brand-grid .sports-brand-placeholder')).toHaveCount(4);
      await expect(page.locator('.infant-brand-grid .sports-brand-placeholder').first()).toContainText(placeholder);
    }
  });

  test('Persian API catalogue and translated service pages are present', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Ffa%2Fapi-supply.html');
    await expect(page.locator('.api-count')).toContainText('239 / 239');
    await page.goto('/rebuild/?page=%2Ffa%2Fsports-nutrition.html');
    await expect(page.locator('.bulk-whey-panel')).toHaveCount(1);
    await expect(page.locator('.product-price-table')).toHaveCount(1);
    await expect(page.locator('.product-price-table tbody tr')).toHaveCount(6);
    await expect(page.locator('.product-price-table thead')).toContainText('قیمت / کیلوگرم');
    await expect(page.locator('.product-price-table thead')).toContainText('قیمت کیسه ۲۰ کیلوگرمی');
    await expect(page.locator('.product-price-table tbody tr').first()).toContainText('€590.00');
    await expect(page.locator('.product-price-table tbody tr').first().locator('td').nth(1)).toContainText('پروتئین وی');
    await expect(page.locator('.product-price-table tbody tr').first().locator('td').nth(1)).not.toContainText('Premium Whey Protein');
    await expect(page.locator('.hero-showcase .slide')).toHaveCount(3);
    await expect(page.locator('.sports-brand-placeholder')).toHaveCount(4);
    await page.goto('/rebuild/?page=%2Ffa%2Fcontract-manufacturing.html');
    await expect(page.locator('#fcm-downloads')).toBeVisible();
    await expect(page.locator('a[href="/downloads/fcm-cmo/solid-fa.html"]')).toHaveCount(1);
    await page.goto('/rebuild/?page=%2Ffa%2Fcosmoderma.html');
    await expect(page.locator('h1')).toContainText('کازمودرما');
    await page.goto('/rebuild/?page=%2Ffa%2Finfant-formula.html');
    await expect(page.locator('h1')).toContainText('شیرخشک');
    await page.goto('/rebuild/?page=%2Ffa%2Fimport-export.html');
    await expect(page.locator('h1')).toContainText('واردات و صادرات');
  });

  test('Persian brand, business development, CBD, chamber and agency pages are translated', async ({ page }) => {
    const cases = [
      ['/fa/brand-registration.html', 'ثبت برند'],
      ['/fa/business-development.html', 'توسعه کسب‌وکار'],
      ['/fa/cbd-products.html', 'CBD بدون THC'],
      ['/fa/chamber-of-commerce.html', 'اتاق بازرگانی'],
      ['/fa/exclusive-agency.html', 'نمایندگی انحصاری']
    ];
    for (const [route, heading] of cases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('h1')).toContainText(heading);
    }
  });

  test('About Us exposes all three market pages in English, Persian and Turkish', async ({ page }) => {
    const cases = [
      ['/about.html', ['/kenya-market.html', '/south-africa-market.html', '/international-markets.html']],
      ['/fa/about.html', ['/fa/kenya-market.html', '/fa/south-africa-market.html', '/fa/international-markets.html']],
      ['/tr/about.html', ['/tr/kenya-market.html', '/tr/south-africa-market.html', '/tr/international-markets.html']]
    ];
    for (const [route, hrefs] of cases) {
      await page.goto(route);
      await expect(page.locator('.about-market-cards')).toBeVisible();
      await expect(page.locator('.about-market-profiles-heading')).toHaveText(
        route.startsWith('/fa/') ? 'صفحات بازار' : route.startsWith('/tr/') ? 'Pazar Profilleri' : 'Market Profiles'
      );
      await expect(page.locator('.about-market-card')).toHaveCount(3);
      for (const href of hrefs) {
        await expect(page.locator('.about-market-card[href="' + href + '"]')).toHaveCount(1);
      }
    }
  });

  test('Persian international markets, Kenya, licensing and market-entry routes render', async ({ page }) => {
    const cases = [
      ['/fa/international-business-development.html', 'توسعه کسب‌وکار بین‌المللی'],
      ['/fa/international-markets.html', 'بازارهای واردات و صادرات'],
      ['/fa/kenya-market.html', 'بازار دارویی و سلامت کنیا'],
      ['/fa/licensing-partnerships.html', 'راهبرد صدور مجوز'],
      ['/fa/market-entry.html', 'ورود به بازار']
    ];
    for (const [route, heading] of cases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('h1')).toContainText(heading);
    }
    await page.goto('/rebuild/?page=%2Ffa%2Fkenya-market.html');
    await expect(page.locator('a[href="https://ppb.go.ke/"]')).toHaveAttribute('target', '_blank');
  });

  test('Persian medical, nutraceutical, pet-food, pharmaceutical and private-label routes render', async ({ page }) => {
    const cases = [
      ['/fa/medical-devices.html', 'تجهیزات پزشکی'],
      ['/fa/nutraceuticals.html', 'نوتراسیوتیک‌ها'],
      ['/fa/pet-food.html', 'غذای حیوانات'],
      ['/fa/pharmaceutical-products.html', 'محصولات نهایی دارویی'],
      ['/fa/private-label.html', 'تولید با برند اختصاصی']
    ];
    for (const [route, heading] of cases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('h1')).toContainText(heading);
    }
  });

  test('Persian product registration, regulatory, South Africa, supply chain and technology-transfer routes render', async ({ page }) => {
    const cases = [
      ['/fa/product-registration.html', 'ثبت محصول'],
      ['/fa/regulatory-affairs.html', 'امور رگولاتوری'],
      ['/fa/south-africa-market.html', 'آفریقای جنوبی'],
      ['/fa/supply-chain-solutions.html', 'زنجیره تأمین'],
      ['/fa/technology-transfer.html', 'انتقال فناوری']
    ];
    for (const [route, heading] of cases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('h1')).toContainText(heading);
    }
    await page.goto('/rebuild/?page=%2Ffa%2Fsouth-africa-market.html');
    await expect(page.locator('a[href="https://www.sahpra.org.za/document/guideline-for-the-importation-and-exportation-of-medicines/"]')).toHaveAttribute('target', '_blank');
  });

  test('legacy Persian FCM form routes redirect to the unified category downloads', async ({ page }) => {
    const aliases = [
      ['/fa/fcm-cmo-fa-1.html', '#download-nonsterile'],
      ['/fa/fcm-cmo-fa-2.html', '#download-sterile'],
      ['/fa/fcm-cmo-fa-3.html', '#download-solid']
    ];
    for (const [route, hash] of aliases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page).toHaveURL(url =>
        url.searchParams.get('page') === '/fa/contract-manufacturing.html' && url.hash === hash
      );
    }
  });

  test('API catalogue and detailed sourcing guidance render once in EN, TR and FA', async ({ page }) => {
    const apiCases = [
      ['/api-supply.html', 'API: commercial coordination', 'Information to include in an enquiry'],
      ['/tr/api-supply.html', 'API: Ticari Koordinasyon', 'Talebinizde Bulunması Gereken Bilgiler'],
      ['/fa/api-supply.html', 'API: هماهنگی تجاری', 'اطلاعات لازم برای ارسال درخواست']
    ];
    for (const [route, heading, enquiryHeading] of apiCases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('#api-catalogue')).toHaveCount(1);
      await expect(page.locator('#api-catalogue h2')).toHaveCount(1);
      await expect(page.locator('h2').filter({ hasText: heading })).toHaveCount(1);
      await expect(page.locator('h2').filter({ hasText: enquiryHeading })).toHaveCount(1);
    }
    await page.goto('/rebuild/?page=%2Fcontract-manufacturing.html');
    await expect(page.locator('#fcm-downloads .download-card')).toHaveCount(3);
    await expect(page.locator('#fcm-downloads .download-card p')).toHaveCount(3);
    await expect(page.locator('.content-panel h2').filter({ hasText: 'Download technical enquiry forms' })).toHaveCount(0);
  });



  test('service pages restore four brand and project logo placeholders', async ({ page }) => {
    for (const route of ['/sports-nutrition.html', '/infant-formula.html']) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('.sports-brand-grid .sports-brand-placeholder')).toHaveCount(4);
    }
  });

  test('Sports Nutrition content is localized, evidence-specific and retains four reserved brand slots', async ({ page }) => {
    const cases = [
      ['/sports-nutrition.html', [
        'Bulk Whey Protein Supply at Competitive Prices',
        'Authentic German Creapure® Creatine for the Iranian Market',
        'International Athlete Endorsements & Sports Marketing'
      ], 'about 5.8 times higher in the tested generic samples', 'The report is not hosted on this website', 'average DHT was not detectable in the Creapure® samples'],
      ['/tr/sports-nutrition.html', [
        'Rekabetçi Fiyatlarla Dökme Whey Protein Tedariki',
        'İran Pazarı İçin Orijinal Alman Creapure® Kreatin',
        'Uluslararası Sporcu Reklam Anlaşmaları ve Spor Pazarlaması'
      ], 'yaklaşık 5,8 kat daha yüksek', 'Rapor bu web sitesinde yayımlanmamaktadır', 'Creapure® numunelerinde ortalama DHT tespit edilmemiş'],
      ['/fa/sports-nutrition.html', [
        'تأمین عمده پروتئین وی با قیمت رقابتی',
        'تأمین کراتین اصل Creapure® آلمان برای بازار ایران',
        'قراردادهای تبلیغاتی با ورزشکاران بین‌المللی و بازاریابی ورزشی'
      ], 'حدود ۵٫۸ برابر بیشتر', 'فایل گزارش در این وب‌سایت قرار نمی‌گیرد', 'میانگین DHT در نمونه‌های Creapure® قابل تشخیص نبوده']
    ];
    for (const [route, headings, impurityClaim, reportNote, dhtNote] of cases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      const content = page.locator('.content-panel').first();
      for (const heading of headings) await expect(content).toContainText(heading);
      const text = await content.innerText();
      expect(text).toContain(impurityClaim);
      expect(text).toContain(reportNote);
      expect(text).toContain(dhtNote);
      expect(text).not.toMatch(/40[- ]fold|40 times|۴۰ برابر|چهل برابر/i);
      await expect(page.locator('.sports-brand-placeholder')).toHaveCount(4);
      await expect(page.locator('.sports-brand-placeholder img')).toHaveCount(0);
    }
  });

  test('action buttons and service tiles retain the original raised treatment', async ({ page }) => {
    await page.goto('/rebuild/');
    const button = page.locator('.hero-actions .btn:visible').first();
    await expect(button).toBeVisible();
    const shadow = await button.evaluate(el => getComputedStyle(el).boxShadow);
    expect(shadow).not.toBe('none');
    const card = page.locator('.services-grid > .service-card:not(.import-export-card):visible').first();
    const box = await card.boundingBox();
    expect(box.width).toBeGreaterThan(215);
    expect(box.width).toBeLessThan(235);
    expect(box.height).toBeGreaterThan(55);
    expect(box.height).toBeLessThan(65);
    await expect(card).toHaveCSS('flex-direction', 'row');
    const icon = await card.locator('.service-icon').boundingBox();
    expect(icon.width).toBeGreaterThanOrEqual(39);
    expect(icon.height).toBeGreaterThanOrEqual(39);
  });

  test('service return link sits inside the hero, centered on the CTA-pair axis in EN, FA and TR', async ({ page }) => {
    for (const route of ['/import-export.html', '/fa/import-export.html', '/tr/import-export.html']) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      const hero = page.locator('.hero');
      const actions = hero.locator('.hero-actions');
      const wrapper = hero.locator('.hero-service-back');
      const back = wrapper.locator('.service-back-link');
      await expect(back).toBeVisible();
      const actionsBox = await actions.boundingBox();
      const backBox = await back.boundingBox();
      const wrapperBox = await wrapper.boundingBox();
      expect(backBox.y).toBeGreaterThanOrEqual(actionsBox.y + actionsBox.height + 5);
      expect(Math.abs((wrapperBox.x + wrapperBox.width / 2) - (actionsBox.x + actionsBox.width / 2))).toBeLessThanOrEqual(4);
    }
    await page.goto('/import-export.html');
    await expect(page.locator('.hero .hero-service-back .service-back-link')).toBeVisible();
  });

  test('Import & Export shows the three requested market cards in EN, FA and TR', async ({ page }) => {
    const cases = [
      ['/import-export.html', ['Kenya', 'South Africa', 'International Markets'], ['?page=%2Fkenya-market.html', '?page=%2Fsouth-africa-market.html', '?page=%2Finternational-markets.html']],
      ['/fa/import-export.html', ['کنیا', 'آفریقای جنوبی', 'بازارهای بین‌المللی'], ['?page=%2Ffa%2Fkenya-market.html', '?page=%2Ffa%2Fsouth-africa-market.html', '?page=%2Ffa%2Finternational-markets.html']],
      ['/tr/import-export.html', ['Kenya', 'Güney Afrika', 'Uluslararası Pazarlar'], ['?page=%2Ftr%2Fkenya-market.html', '?page=%2Ftr%2Fsouth-africa-market.html', '?page=%2Ftr%2Finternational-markets.html']]
    ];
    for (const [route, titles, hrefs] of cases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      const cards = page.locator('.market-profile-card');
      await expect(cards).toHaveCount(3);
      await expect(page.locator('.market-profile-grid')).toHaveCSS('display', 'grid');
      await expect(cards.first()).toHaveCSS('display', 'flex');
      for (let index = 0; index < 3; index++) {
        await expect(cards.nth(index)).toContainText(titles[index]);
        await expect(cards.nth(index)).toHaveAttribute('href', hrefs[index]);
      }
    }
    const root = path.resolve(__dirname, '../..');
    const staticPage = fs.readFileSync(path.join(root, 'import-export.html'), 'utf8');
    expect((staticPage.match(/class="market-profile-card"/g) || []).length).toBe(3);
    for (const href of ['/kenya-market.html', '/south-africa-market.html', '/international-markets.html']) {
      expect(staticPage).toContain('href="' + href + '"');
    }
    expect(staticPage.indexOf('class="hero-actions"')).toBeLessThan(staticPage.indexOf('class="hero-service-back"'));
  });

  test('header has no enclosing frame and navigation controls retain the refined navy-and-gold treatment', async ({ page }) => {
    await page.goto('/rebuild/');
    const header = page.locator('.header-inner');
    await expect(header).toHaveCSS('border-radius', '0px');
    await expect(header).toHaveCSS('border-top-width', '0px');
    await expect(header).toHaveCSS('backdrop-filter', 'none');
    await expect(header).toHaveCSS('box-shadow', 'none');
    await expect(page.locator('.main-nav a').first()).toHaveCSS('border-radius', '999px');
    const language = page.locator('.language-select');
    await expect(language).toHaveCSS('border-radius', '999px');
    await expect(language).toHaveCSS('background-color', 'rgb(8, 30, 59)');
    const getInTouch = page.locator('.main-nav .nav-cta');
    await getInTouch.hover();
    await expect(getInTouch).toHaveCSS('color', 'rgb(7, 27, 56)');
    const hoverGradient = await getInTouch.evaluate(el => getComputedStyle(el).backgroundImage);
    expect(hoverGradient).toContain('linear-gradient');
  });

});

test('Contact, Partner and WhatsApp CTAs route to the localized hub and open Outlook', async ({ page }) => {

  const cases = [
    ['/rebuild/?page=%2F', '?page=%2F#niaz-contact-hub', 'Contact Our Team', 'Become Our Partner', 'Get in Touch'],
    ['/rebuild/?page=%2Ftr%2F', '?page=%2Ftr%2F#niaz-contact-hub', 'Ekibimizle İletişime Geçin', 'İş Ortağımız Olun', 'Bize Ulaşın'],
    ['/rebuild/?page=%2Ffa%2F', '?page=%2Ffa%2F#niaz-contact-hub', 'تماس با تیم ما', 'همکاری با ما', 'تماس با ما'],
    ['/rebuild/?page=%2Fes%2F', '?page=%2Fes%2F#niaz-contact-hub', 'Contacte con nuestro equipo', 'Conviértase en socio', 'Contacte'],
    ['/rebuild/?page=%2Ffr%2F', '?page=%2Ffr%2F#niaz-contact-hub', 'Contacter notre équipe', 'Devenir partenaire', 'Nous contacter']
  ];
  for (const [route, hub, contactLabel, partnerLabel, navLabel] of cases) {
    await page.goto(route);
    await page.evaluate(() => {
      const key = 'niaznet-outlook-drafts';
      sessionStorage.removeItem(key);
      window.open = function (url) {
        const drafts = JSON.parse(sessionStorage.getItem(key) || '[]');
        drafts.push(String(url));
        sessionStorage.setItem(key, JSON.stringify(drafts));
        return null;
      };
    });
    const contact = page.locator('.hero-actions a').filter({ hasText: contactLabel });
    const partner = page.locator('.hero-actions a').filter({ hasText: partnerLabel });
    await expect(contact).toHaveAttribute('href', hub);
    await expect(partner).toHaveAttribute('href', hub);
    await expect(page.locator('.main-nav a').filter({ hasText: navLabel })).toHaveAttribute('href', hub);
    const whatsapp = page.locator('a[aria-label*="WhatsApp"], a[aria-label*="واتساپ"], a[title*="WhatsApp"]').first();
    if (await whatsapp.count()) await expect(whatsapp).toHaveAttribute('href', hub);

    await contact.click();
    await expect(page.locator('#niazContactHubForm')).toBeVisible();
    await partner.click();
    const drafts = await page.evaluate(() => JSON.parse(sessionStorage.getItem('niaznet-outlook-drafts') || '[]'));
    expect(drafts).toHaveLength(2);
    expect(new URL(drafts[0]).searchParams.get('to')).toBe('info@niaznet.net');
    expect(new URL(drafts[0]).searchParams.get('subject')).toBeTruthy();
    expect(new URL(drafts[1]).searchParams.get('to')).toBe('info@niaznet.net');
    const subjects = drafts.map((draft) => new URL(draft).searchParams.get('subject'));
    expect(subjects[1]).toBeTruthy();
    expect(subjects[1]).not.toBe(subjects[0]);
  }
});

test('all localized Contact and Partner detail-page CTAs reach the central form and open the correct Outlook draft', async ({ page }) => {
  const cases = [
    ['/contact.html', 'EMAIL OUR TEAM', '/'],
    ['/become-our-partner.html', 'START A PARTNERSHIP DISCUSSION', '/', true],
    ['/tr/contact.html', 'EKİBİMİZE E-POSTA GÖNDERİN', '/tr/'],
    ['/tr/become-our-partner.html', 'ORTAKLIK TALEBİNİZİ E-POSTA İLE GÖNDERİN', '/tr/', true],
    ['/fa/contact.html', 'ارسال ایمیل به تیم ما', '/fa/'],
    ['/fa/become-our-partner.html', 'آغاز گفت‌وگوی همکاری', '/fa/', true],
    ['/es/contact.html', 'Enviar una consulta', '/es/'],
    ['/es/become-our-partner.html', 'Iniciar una solicitud de colaboración', '/es/', true],
    ['/fr/contact.html', 'Envoyer une demande', '/fr/'],
    ['/fr/become-our-partner.html', 'Démarrer une demande de partenariat', '/fr/', true]
  ];
  for (const [route, label, home, isPartner] of cases) {
    await page.goto(route);
    await page.evaluate(() => {
      const key = 'niaznet-outlook-drafts';
      sessionStorage.removeItem(key);
      window.open = function (url) {
        const drafts = JSON.parse(sessionStorage.getItem(key) || '[]');
        drafts.push(String(url));
        sessionStorage.setItem(key, JSON.stringify(drafts));
        return null;
      };
    });
    const cta = page.locator('a').filter({ hasText: label }).first();
    const hub = home + '#niaz-contact-hub';
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute('data-contact-cta', 'true');
    await expect(cta).toHaveAttribute('href', hub);
    await cta.click();
    await expect(page.locator('#niazContactHubForm')).toBeVisible();
    const drafts = await page.evaluate(() => JSON.parse(sessionStorage.getItem('niaznet-outlook-drafts') || '[]'));
    expect(drafts).toHaveLength(1);
    const draft = new URL(drafts[0]);
    expect(draft.hostname).toBe('outlook.office.com');
    expect(draft.searchParams.get('to')).toBe('info@niaznet.net');
    const subject = draft.searchParams.get('subject') || '';
    expect(subject).toBeTruthy();
    if (isPartner) expect(subject).toMatch(/partner|partenariat|ortak|همکاری|colaboraci[oó]n|socio/i);
    else expect(subject).not.toMatch(/partner|partenariat|ortak|همکاری|colaboraci[oó]n|socio/i);
  }
});

test('mobile contact, partner and FCM pages keep the floating WhatsApp control clear of enquiry actions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const routes = [
    '/contact.html', '/become-our-partner.html',
    '/tr/contact.html', '/tr/become-our-partner.html',
    '/fa/contact.html', '/fa/become-our-partner.html',
    '/es/contact.html', '/es/become-our-partner.html',
    '/fr/contact.html', '/fr/become-our-partner.html',
    '/contract-manufacturing.html', '/tr/contract-manufacturing.html', '/fa/contract-manufacturing.html'
  ];
  for (const route of routes) {
    await page.goto('/rebuild/?page=' + encodeURIComponent(route));
    await expect(page.locator('.whatsapp-float')).toBeHidden();
    await expect(page.locator('.footer-contact')).toContainText('+90 534 014 3473');
  }
});

test('localized homepage contact form supports direct website sending and Outlook fallback', async ({ page }) => {
  await page.addInitScript(() => {
    window.__openedOutlookDraft = '';
    window.open = function (url) { window.__openedOutlookDraft = String(url); return null; };
  });
  await page.route('**/api/contact', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ success: true })
  }));
  const routes = [
    '/rebuild/?page=%2F#niaz-contact-hub',
    '/rebuild/?page=%2Ftr%2F#niaz-contact-hub',
    '/rebuild/?page=%2Ffa%2F#niaz-contact-hub',
    '/rebuild/?page=%2Fes%2F#niaz-contact-hub',
    '/rebuild/?page=%2Ffr%2F#niaz-contact-hub'
  ];
  for (const route of routes) {
    await page.goto(route);
    const form = page.locator('#niazContactHubForm');
    await expect(form).toBeVisible();
    await form.locator('input[type="text"]').first().fill('NIAZ NET QA');
    await form.locator('input[type="email"]').fill('qa@example.com');
    await form.locator('textarea').fill('Automated enquiry flow verification');
    await expect(form.locator('[data-open-outlook]')).toBeVisible();
    await form.locator('[data-open-outlook]').click();
    const draftUrl = await page.evaluate(() => window.__openedOutlookDraft);
    expect(draftUrl).toContain('outlook.office.com/mail/deeplink/compose');
    const draft = new URL(draftUrl);
    expect(draft.searchParams.get('to')).toBe('info@niaznet.net');
    expect(draft.searchParams.get('body')).toContain('NIAZ NET QA');
    expect(draft.searchParams.get('body')).toContain('qa@example.com');
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[data-contact-status]')).not.toBeEmpty();
  }
});


test('FCM/CMO forms use the shared website-send and Outlook fallback flow', async ({ page }) => {
  await page.goto('/rebuild/?page=%2Fcontract-manufacturing.html');
  await expect(page.locator('#fcmForm [data-open-outlook]')).toBeVisible();
  await expect(page.locator('#fcmForm button[type="submit"]')).toHaveText('Send via website');

  let requestPayload;
  let attempt = 0;
  await page.route('**/api/contact', async route => {
    attempt += 1;
    requestPayload = JSON.parse(route.request().postData() || '{}');
    if (attempt === 1) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
    } else {
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, code: 'email_service_not_configured' }) });
    }
  });

  await page.locator('#fcmType').selectOption('liquid');
  const fillRequired = async () => {
    await page.locator('#fcmForm [name="company"]').fill('Example Pharma');
    await page.locator('#fcmForm [name="contact"]').fill('Jane Doe');
    await page.locator('#fcmForm [name="email"]').fill('jane@example.com');
    await page.locator('#fcmForm [name="product"]').fill('Example tablets');
    await page.locator('#fcmForm [name="consent"]').check();
  };
  await fillRequired();
  await page.locator('#fcmForm button[type="submit"]').click();
  await expect(page.locator('#fcmStatus')).toContainText('successfully');
  expect(requestPayload.subject).toContain('FCM & CMO Enquiry');
  expect(requestPayload.subject).toContain('Non-Sterile Liquids');
  await expect(page.locator('#fcmType')).toHaveValue('liquid');
  await expect(page.locator('#fcmForm')).toHaveAttribute('data-mail-subject', /Non-Sterile Liquids/);
  expect(requestPayload.fields['Contact name']).toBe('Jane Doe');
  expect(requestPayload.fields['Business email']).toBe('jane@example.com');
  expect(requestPayload.fields['Enquiry details']).toContain('Product name: Example tablets');
  expect(Object.keys(requestPayload.fields).length).toBeLessThanOrEqual(5);
  expect(requestPayload.website_url).toBe('');

  await fillRequired();
  await page.locator('#fcmForm button[type="submit"]').click();
  await expect(page.locator('#fcmStatus')).toContainText('not available');
  const popupPromise = page.waitForEvent('popup');
  await page.locator('#fcmForm [data-open-outlook]').click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(/outlook\.office\.com\/mail\/deeplink\/compose/);
  expect(decodeURIComponent(popup.url())).toContain('info@niaznet.net');
  expect(decodeURIComponent(popup.url())).toContain('Non-Sterile Liquids');

  await page.goto('/rebuild/?page=%2Ffa%2Fcontract-manufacturing.html');
  await expect(page.locator('#fcmForm button[type="submit"]')).toHaveText('ارسال درخواست از طریق وب‌سایت');
  await expect(page.locator('#fcmForm [data-open-outlook]')).toHaveText('بازکردن پیش‌نویس Outlook');
  await page.goto('/rebuild/?page=%2Ftr%2Fcontract-manufacturing.html');
  await expect(page.locator('#fcmForm button[type="submit"]')).toHaveText('Web sitesi üzerinden gönder');
  await expect(page.locator('#fcmForm [data-open-outlook]')).toHaveText('Outlook taslağını aç');
});

test('contact API validates contact and partnership fields in all five languages without attempting real email delivery', async () => {
  const handler = require('../../api/contact');
  const original = {
    tenant: process.env.MS_GRAPH_TENANT_ID,
    client: process.env.MS_GRAPH_CLIENT_ID,
    secret: process.env.MS_GRAPH_CLIENT_SECRET
  };
  delete process.env.MS_GRAPH_TENANT_ID;
  delete process.env.MS_GRAPH_CLIENT_ID;
  delete process.env.MS_GRAPH_CLIENT_SECRET;
  const cases = [
    { 'Full name': 'QA User', 'Business email': 'qa@example.com', 'Request details': 'Test request' },
    { 'Ad Soyad': 'QA User', 'İş e-postası': 'qa@example.com', 'Talep ayrıntıları': 'Test request' },
    { 'نام و نام خانوادگی': 'QA User', 'ایمیل کاری': 'qa@example.com', 'شرح درخواست': 'Test request' },
    { 'Nombre completo': 'QA User', 'Correo empresarial': 'qa@example.com', 'Detalles de la solicitud': 'Test request' },
    { 'Nom complet': 'QA User', 'E-mail professionnel': 'qa@example.com', 'Détails de la demande': 'Test request' },
    { 'Full name': 'QA User', 'Business email': 'qa@example.com', 'Partnership proposal': 'Test proposal' },
    { 'Ad Soyad': 'QA User', 'İş e-postası': 'qa@example.com', 'İş birliği önerisi': 'Test proposal' },
    { 'نام و نام خانوادگی': 'QA User', 'ایمیل کاری': 'qa@example.com', 'پیشنهاد همکاری': 'Test proposal' },
    { 'Nombre completo': 'QA User', 'Correo empresarial': 'qa@example.com', 'Propuesta de colaboración': 'Test proposal' },
    { 'Nom complet': 'QA User', 'E-mail professionnel': 'qa@example.com', 'Proposition de partenariat': 'Test proposal' }
  ];
  try {
    for (const fields of cases) {
      let status = 0, body = {};
      const response = {
        status(code) { status = code; return this; },
        setHeader() {},
        json(value) { body = value; return this; }
      };
      await handler({ method: 'POST', headers: { origin: 'https://www.niaznet.net', 'content-type': 'application/json' }, body: { fields } }, response);
      expect(status).toBe(503);
      expect(body.code).toBe('email_service_not_configured');
    }
  } finally {
    if (original.tenant !== undefined) process.env.MS_GRAPH_TENANT_ID = original.tenant;
    if (original.client !== undefined) process.env.MS_GRAPH_CLIENT_ID = original.client;
    if (original.secret !== undefined) process.env.MS_GRAPH_CLIENT_SECRET = original.secret;
  }
});

test('contact API rejects unsupported methods and silently handles the honeypot', async () => {
  const handler = require('../../api/contact');
  const invoke = async request => {
    let status = 0, body = {};
    const response = {
      status(code) { status = code; return this; },
      setHeader() {},
      json(value) { body = value; return this; }
    };
    await handler(request, response);
    return { status, body };
  };
  const method = await invoke({ method: 'GET', headers: {} });
  expect(method.status).toBe(405);
  expect(method.body.code).toBe('method_not_allowed');

  const missingOrigin = await invoke({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: { fields: {} }
  });
  expect(missingOrigin.status).toBe(403);
  expect(missingOrigin.body.code).toBe('origin_not_allowed');

  const wrongContentType = await invoke({
    method: 'POST',
    headers: { origin: 'https://www.niaznet.net', 'content-type': 'text/plain' },
    body: { fields: {} }
  });
  expect(wrongContentType.status).toBe(415);
  expect(wrongContentType.body.code).toBe('unsupported_media_type');

  const oversized = await invoke({
    method: 'POST',
    headers: { origin: 'https://www.niaznet.net', 'content-type': 'application/json' },
    body: { fields: { 'Full name': 'x'.repeat(140000) } }
  });
  expect(oversized.status).toBe(413);
  expect(oversized.body.code).toBe('payload_too_large');

  const spam = await invoke({
    method: 'POST',
    headers: { origin: 'https://www.niaznet.net', 'content-type': 'application/json' },
    body: { website_url: 'automated spam', fields: {} }
  });
  expect(spam.status).toBe(200);
  expect(spam.body.success).toBe(true);
  test('Côte d’Ivoire pages omit x-default in prerendered HTML and sitemap', () => {
    const root = path.resolve(__dirname, '../..');
    for (const file of ['cote-divoire-market.html', 'tr/cote-divoire-market.html']) {
      const html = fs.readFileSync(path.join(root, file), 'utf8');
      expect(html).not.toContain('hreflang="x-default"');
    }
    const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
    const entries = sitemap.split('<url>').slice(1).map(entry => '<url>' + entry.split('</url>')[0] + '</url>').filter(entry => entry.includes('cote-divoire-market.html'));
    expect(entries).toHaveLength(2);
    for (const entry of entries) expect(entry).not.toContain('hreflang="x-default"');
  });

  test('legacy Persian FCM/CMO aliases have exact permanent Vercel redirects', () => {
    const root = path.resolve(__dirname, '../..');
    const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    const expected = [
      { source: '/fa/fcm-cmo-fa-1.html', destination: '/fa/contract-manufacturing.html', statusCode: 301 },
      { source: '/fa/fcm-cmo-fa-2.html', destination: '/fa/contract-manufacturing.html', statusCode: 301 },
      { source: '/fa/fcm-cmo-fa-3.html', destination: '/fa/contract-manufacturing.html', statusCode: 301 }
    ];
    expect(config.redirects.filter(rule => rule.source.startsWith('/fa/fcm-cmo-fa-'))).toEqual(expected);
  });

  test('all pre-rendered pages have one H1, no skipped heading levels and no duplicate heading text', async ({ page }) => {
    const siteRoot = path.resolve(__dirname, '../..');
    const records = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
      .trim().split(/\r?\n/).map(line => JSON.parse(line)).filter(record => !record.redirectTo);
    const failures = [];

    for (const record of records) {
      const relativePath = record.path === '/'
        ? 'index.html'
        : record.path.endsWith('/')
          ? record.path.slice(1) + 'index.html'
          : record.path.slice(1);
      const html = fs.readFileSync(path.join(siteRoot, relativePath), 'utf8');
      const audit = await page.evaluate(source => {
        const doc = new DOMParser().parseFromString(source, 'text/html');
        const headings = [...doc.querySelectorAll('h1,h2,h3,h4')]
          .map(node => ({ level: Number(node.tagName.slice(1)), text: node.textContent.replace(/\s+/g, ' ').trim() }))
          .filter(item => item.text);
        const h1Count = headings.filter(item => item.level === 1).length;
        const skipped = [];
        if (headings.length && headings[0].level !== 1) skipped.push('outline does not start with h1');
        for (let i = 1; i < headings.length; i++) {
          if (headings[i].level > headings[i - 1].level + 1) {
            skipped.push('h' + headings[i - 1].level + ' to h' + headings[i].level + ': ' + headings[i].text);
          }
        }
        const seen = new Set();
        const duplicates = [];
        for (const item of headings) {
          const key = item.text.toLowerCase();
          if (seen.has(key)) duplicates.push(item.text);
          else seen.add(key);
        }
        return { h1Count, skipped, duplicates };
      }, html);

      if (audit.h1Count !== 1 || audit.skipped.length || audit.duplicates.length) {
        failures.push({ path: record.path, ...audit });
      }
    }

    expect(failures).toEqual([]);
  });

});