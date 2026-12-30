const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const slideshowManifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../images/slideshow-manifest.json'), 'utf8'));
const homepageSlideshowDisabled = slideshowManifest.homeEnabled === false;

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
    expect((homepage.match(/class="service-card/g) || []).length).toBe(18);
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

  test('site header and footer use one logo asset and compact responsive dimensions across page families', async ({ page, browser }) => {
    const routes = ['/', '/tr/', '/es/', '/fr/', '/brand-registration.html', '/tr/brand-registration.html', '/fa/about.html', '/rebuild/'];
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true
    });
    const mobilePage = await mobileContext.newPage();

    for (const route of routes) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(route);
      await expect(page.locator('.site-header .brand-logo')).toHaveCSS('height', '48px');
      await expect(page.locator('.footer-brand img')).toHaveCSS('height', '44px');
      expect(await page.locator('.site-header .brand-logo').evaluate(img => new URL(img.src).pathname)).toBe('/images/optimized-assets/niaz-net-logo.webp');
      expect(await page.locator('.footer-brand img').evaluate(img => new URL(img.src).pathname)).toBe('/images/optimized-assets/niaz-net-logo.webp');
      await expect(page.locator('.site-header .brand-logo')).toHaveAttribute('width', '512');
      await expect(page.locator('.site-header .brand-logo')).toHaveAttribute('height', '170');
      await expect(page.locator('.footer-brand img')).toHaveAttribute('width', '512');
      await expect(page.locator('.footer-brand img')).toHaveAttribute('height', '170');
      expect(await page.locator('.site-header .brand-logo').evaluate(img => [img.naturalWidth, img.naturalHeight])).toEqual([512, 170]);
      const desktopFooterLogo = page.locator('.footer-brand img');
      await desktopFooterLogo.scrollIntoViewIfNeeded();
      await desktopFooterLogo.evaluate(img => img.decode());
      expect(await desktopFooterLogo.evaluate(img => [img.naturalWidth, img.naturalHeight])).toEqual([512, 170]);

      await mobilePage.goto(route);
      expect(await mobilePage.evaluate(() => window.innerWidth)).toBe(390);
      await expect(mobilePage.locator('.site-header .brand-logo')).toHaveCSS('height', '40px');
      await expect(mobilePage.locator('.footer-brand img')).toHaveCSS('height', '38px');
      expect(await mobilePage.locator('.site-header .brand-logo').evaluate(img => new URL(img.src).pathname)).toBe('/images/optimized-assets/niaz-net-logo.webp');
      expect(await mobilePage.locator('.footer-brand img').evaluate(img => new URL(img.src).pathname)).toBe('/images/optimized-assets/niaz-net-logo.webp');
      await expect(mobilePage.locator('.site-header .brand-logo')).toHaveAttribute('width', '512');
      await expect(mobilePage.locator('.site-header .brand-logo')).toHaveAttribute('height', '170');
      await expect(mobilePage.locator('.footer-brand img')).toHaveAttribute('width', '512');
      await expect(mobilePage.locator('.footer-brand img')).toHaveAttribute('height', '170');
      expect(await mobilePage.locator('.site-header .brand-logo').evaluate(img => [img.naturalWidth, img.naturalHeight])).toEqual([512, 170]);
      const mobileFooterLogo = mobilePage.locator('.footer-brand img');
      await mobileFooterLogo.scrollIntoViewIfNeeded();
      await mobileFooterLogo.evaluate(img => img.decode());
      expect(await mobileFooterLogo.evaluate(img => [img.naturalWidth, img.naturalHeight])).toEqual([512, 170]);
    }
    await mobileContext.close();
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

  test('mobile navigation opens and closes with synchronized accessible state', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/rebuild/');

    const toggle = page.locator('.site-header .mobile-toggle');
    const navigation = page.locator('.site-header .nav-links');

    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(navigation).not.toHaveClass(/(?:^|\s)is-open(?:\s|$)/);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAttribute('aria-label', /close/i);
    await expect(navigation).toHaveClass(/(?:^|\s)is-open(?:\s|$)/);
    await expect(navigation).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-label', /open/i);
    await expect(navigation).not.toHaveClass(/(?:^|\s)is-open(?:\s|$)/);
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
    await expect(card.locator('.service-icon img')).toHaveAttribute('fetchpriority', 'low');
    const icon = await card.locator('.service-icon').boundingBox();
    const label = await card.locator('h3').boundingBox();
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

  test('API service page does not label breadcrumbs and duplicate CTAs as useful links', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await expect(page.locator('h2').filter({ hasText: /^Useful links$/ })).toHaveCount(0);
    await expect(page.locator('.hero-actions a').filter({ hasText: 'Contact Our Team' })).toBeVisible();
    await expect(page.locator('.hero-actions a').filter({ hasText: 'Become Our Partner' })).toBeVisible();
  });

  test('API catalogue preserves all 239 records and supports search and sorting', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await expect(page.locator('.api-count')).toContainText('273 / 273');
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

  test('contact and partner CTAs lead to the shared enquiry form', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await expect(page.locator('.hero-actions a').filter({ hasText: 'Contact Our Team' })).toHaveAttribute('href', /contact\.html#enquiry-form/);
    await expect(page.locator('.hero-actions a').filter({ hasText: 'Become Our Partner' })).toHaveAttribute('href', /contact\.html#enquiry-form/);
    await expect(page.locator('.main-nav a').filter({ hasText: 'Get in Touch' })).toHaveAttribute('href', /contact\.html#enquiry-form/);
    await expect(page.locator('.hero-actions .btn-gold-cta')).toHaveCSS('border-radius', '999px');
    await page.goto('/rebuild/?page=%2Fcontact.html');
    await expect(page.locator('form.form-grid')).toBeVisible();
    await expect(page.locator('.form-note')).toContainText('does not submit directly to a server');
    await expect(page.locator('form#enquiry-form')).toBeVisible();
    await expect(page.locator('a').filter({ hasText: 'EMAIL OUR TEAM' })).toHaveAttribute('href', /#enquiry-form/);
    await page.goto('/rebuild/?page=%2Fbecome-our-partner.html');
    await expect(page.locator('form#enquiry-form')).toBeVisible();
    await expect(page.locator('a').filter({ hasText: 'START A PARTNERSHIP DISCUSSION' })).toHaveAttribute('href', /#enquiry-form/);
  });

  test('API catalogue keeps all records inside a ten-row-height scroll window', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    const wrap = page.locator('.api-catalog-wrap');
    await expect(wrap).toBeVisible();
    const rowCount = await page.locator('.api-table tbody tr').count();
    expect(rowCount).toBe(273);
    const dimensions = await wrap.evaluate(element => ({
      maxHeight: getComputedStyle(element).maxHeight,
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight
    }));
    expect(dimensions.maxHeight).toBe('482px');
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

  test('FCM/CMO downloads use direct file URLs and the anchor exists', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fcontract-manufacturing.html');
    await expect(page.locator('#fcm-downloads')).toBeVisible();
    await expect(page.locator('a[href="/downloads/fcm-cmo/solid-en.rtf"]')).toHaveCount(1);
    const response = await page.request.get('http://127.0.0.1:4173/downloads/fcm-cmo/solid-en.rtf');
    expect(response.status()).toBe(200);
  });

  test('contact form and official external references are retained', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fcontact.html');
    await expect(page.locator('form.form-grid')).toBeVisible();
    await expect(page.locator('form.form-grid input, form.form-grid textarea, form.form-grid select').first()).toBeVisible();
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
      if (decodeURIComponent(url.pathname).includes('/images/Home page/') || url.pathname.includes('/images/optimized-slides/')) slideRequests.push(url.href);    });
    await page.goto('/rebuild/');
    if (homepageSlideshowDisabled) {
      await expect(page.locator('.slideshow, .hero-showcase')).toHaveCount(0);
      expect(slideRequests).toHaveLength(0);
    } else {
      const firstImage = page.locator('.slideshow .slide.is-active img');
      await expect.poll(() => firstImage.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
      expect(slideRequests.length).toBeGreaterThan(0);
      expect(slideRequests.length).toBeLessThanOrEqual(2);
    }
    expect(apiRequests).toHaveLength(0);
    await page.goto('/rebuild/?page=%2Fnot-a-real-page.html');
    if (homepageSlideshowDisabled) await expect(page.locator('.slideshow')).toHaveCount(0);
    else await expect(page.locator('.slideshow')).toHaveCount(1);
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

  test('English and Turkish forms preserve field labels and select options', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fcontact.html');
    await expect(page.locator('.form-field').nth(0).locator('label')).toHaveText('Full name *');
    await expect(page.locator('.form-field').nth(1).locator('label')).toHaveText('Company');
    await expect(page.locator('.form-field').nth(5).locator('select option')).toHaveCount(8);
    await page.goto('/rebuild/?page=%2Fbecome-our-partner.html');
    await expect(page.locator('.form-field').nth(5).locator('select option')).toHaveCount(5);
    await page.goto('/rebuild/?page=%2Ftr%2Fcontact.html');
    await expect(page.locator('.form-field').nth(0).locator('label')).toHaveText('Ad Soyad *');
    await expect(page.locator('.form-field').nth(5).locator('select option')).toHaveCount(8);
    await page.goto('/rebuild/?page=%2Ftr%2Fbecome-our-partner.html');
    await expect(page.locator('.form-field').nth(5).locator('select option')).toHaveCount(5);
  });

  test('API controls remain visible on a mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await expect(page.locator('.api-tools input[type="search"]')).toBeVisible();
    await expect(page.locator('.api-tools select')).toHaveCount(2);
    await expect(page.locator('.table-wrap')).toBeVisible();
  });
  test('root homepage follows the slideshow manifest while preserving all 19 source slides', async ({ page }) => {
    expect(slideshowManifest.home).toHaveLength(19);
    await page.goto('/');
    if (homepageSlideshowDisabled) {
      await expect(page.locator('.slideshow, .hero-showcase')).toHaveCount(0);
      await expect(page.locator('.hero h1')).toBeVisible();
      await expect(page.locator('.hero-actions .btn')).toHaveCount(2);
    } else {
      const slideshow = page.locator('.slideshow');
      await expect(slideshow).toHaveCount(1);
      await expect(slideshow.locator('.slide')).toHaveCount(19);
      await expect(slideshow.locator('.slide-dot')).toHaveCount(19);
    }
  });

  test('shared slideshow manifest preserves all slides and honors the homepage diagnostic switch', async ({ page }) => {
    await page.goto('/rebuild/');
    if (homepageSlideshowDisabled) {
      await expect(page.locator('.slideshow, .hero-showcase')).toHaveCount(0);
      expect(slideshowManifest.home).toHaveLength(19);
      await expect(page.locator('.hero-actions .btn')).toHaveCount(2);
      return;
    }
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

  test('reduced-motion preference disables slideshow autoplay on About page', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/rebuild/?page=%2Fabout.html');
    const activeBefore = await page.locator('.about-hero-showcase .slide.is-active').count();
    await page.waitForTimeout(5200);
    const activeAfter = await page.locator('.about-hero-showcase .slide.is-active').count();
    expect(activeBefore).toBe(1);
    expect(activeAfter).toBe(1);
  });

  test('homepage preserves the live feature, project and verified office sections', async ({ page }) => {
    await page.goto('/rebuild/');
    await expect(page.locator('#about .reasons .reason')).toHaveCount(8);
    await expect(page.locator('#projects .project-card')).toHaveCount(12);
    await expect(page.locator('#offices .office-card')).toHaveCount(2);
    await expect(page.locator('#contact .home-cta')).toBeAttached();
    await expect(page.locator('#contact')).toBeHidden();
  });

  test('Spanish navigation uses its local sections and working English contact fallback', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fes%2F');
    await expect(page.locator('.main-nav a').filter({ hasText: 'Quiénes somos' })).toHaveAttribute('href', '?page=%2Fes%2F#about');
    await expect(page.locator('.main-nav a').filter({ hasText: 'Proyectos' })).toHaveAttribute('href', '?page=%2Fes%2F#projects');
    await expect(page.locator('.main-nav a').filter({ hasText: 'Contacto' })).toHaveAttribute('href', '?page=%2Fcontact.html#enquiry-form');
  });

  test('homepage retains partner strip, network map, project icons and contact details', async ({ page }) => {
    await page.goto('/rebuild/');
    await expect(page.locator('#partners .partner')).toHaveCount(11);
    await expect(page.locator('#about .network-map')).toBeVisible();
    const networkMap = page.locator('#about .network-map img.network-world-map');
    await expect(networkMap).toBeVisible();
    await expect(networkMap).toHaveAttribute('alt', /Spain, Switzerland, Türkiye, Iran, India, China, United Arab Emirates, Italy/);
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
      await expect(page.locator('#about .network-map img.network-world-map')).toBeVisible();
      const networkAlt = await page.locator('#about .network-map img.network-world-map').getAttribute('alt');
      expect(networkAlt.split(', ')).toHaveLength(8);
      await expect(page.locator('#projects .project-card .project-symbol img')).toHaveCount(12);
      await expect(page.locator('#contact .home-contact-item')).toHaveCount(4);
    });
  }

  test('Persian homepage, contact, partner and projects routes are available', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Ffa%2F');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('.services-grid .service-card')).toHaveCount(18);
    await expect(page.locator('.vip-service-list .vip-service-link')).toHaveCount(3);
    await expect(page.locator('#partners .partner')).toHaveCount(11);
    await page.goto('/rebuild/?page=%2Ffa%2Fcontact.html');
    await expect(page.locator('form.form-grid')).toBeVisible();
    await expect(page.locator('form.form-grid input, form.form-grid textarea, form.form-grid select')).toHaveCount(7);
    await page.goto('/rebuild/?page=%2Ffa%2Fbecome-our-partner.html');
    await expect(page.locator('form.form-grid input, form.form-grid textarea, form.form-grid select')).toHaveCount(9);
    await page.goto('/rebuild/?page=%2Ffa%2Fprojects.html');
    await expect(page.locator('h1')).toContainText('پروژه‌ها');
  });

  test('language switcher uses translated Persian routes where available and preserves English fallbacks', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fabout.html');
    await page.locator('.language-select').selectOption('fa');
    await expect(page).toHaveURL(/page=%2Ffa%2Fabout.html/);
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await page.locator('.language-select').selectOption('fa');
    await expect(page).toHaveURL(/page=%2Ffa%2Fapi-supply.html/);
    await expect(page.locator('h1')).toContainText('تأمین API');
    await page.goto('/rebuild/?page=%2Fproject-details.html');
    await page.locator('.language-select').selectOption('fa');
    await expect(page).toHaveURL(/page=%2Ffa%2Fproject-details.html/);
  });

  test('Persian homepage includes all three office cards', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Ffa%2F');
    await expect(page.locator('#offices .office-card')).toHaveCount(3);
  });

  test('sports nutrition pricing, localization, slideshow and brand placeholders match the NIAZ NET design', async ({ page }) => {
    const cases = [
      ['/rebuild/?page=%2Fsports-nutrition.html', 'Bulk whey protein product list and price per kilogram', '20 kg Bag Price', '€590.00'],
      ['/rebuild/?page=%2Ftr%2Fsports-nutrition.html', 'Dökme whey protein ürün listesi ve kilogram fiyatları', '20 kg Çuval Fiyatı', '€590.00'],
      ['/rebuild/?page=%2Ffa%2Fsports-nutrition.html', 'فهرست محصولات پروتئین وی فله و قیمت هر کیلوگرم', 'قیمت کیسه ۲۰ کیلوگرمی', '€590.00']
    ];
    for (const [url, caption, bagHeading, bagPrice] of cases) {
      await page.goto(url);
      await expect(page.locator('.bulk-whey-panel')).toHaveCount(1);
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

  test('Persian API catalogue and translated service pages are present', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Ffa%2Fapi-supply.html');
    await expect(page.locator('.api-count')).toContainText('273 / 273');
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
      ['/fa/licensing-partnerships.html', 'راهبرد صدور مجوز'],      ['/fa/market-entry.html', 'ورود به بازار']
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
      await expect(page).toHaveURL(new RegExp('page=%2Ffa%2Fcontract-manufacturing\\.html' + hash.replace('#', '\\#') + '$'));
    }
  });

  test('API catalogue and FCM downloads render once without duplicated static sections', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fapi-supply.html');
    await expect(page.locator('#api-catalogue')).toHaveCount(1);
    await expect(page.locator('#api-catalogue h2')).toHaveCount(1);
    await expect(page.locator('.content-panel h2').filter({ hasText: 'API Sourcing Coordination' })).toHaveCount(1);
    await page.goto('/rebuild/?page=%2Fcontract-manufacturing.html');
    await expect(page.locator('#fcm-downloads .download-card')).toHaveCount(3);
    await expect(page.locator('#fcm-downloads .download-card p')).toHaveCount(3);
    await expect(page.locator('.content-panel h2').filter({ hasText: 'Download technical enquiry forms' })).toHaveCount(0);
  });

  test('contact and partner forms have one heading, one intro and one mail note', async ({ page }) => {
    await page.goto('/rebuild/?page=%2Fcontact.html');
    await expect(page.locator('form.form-grid')).toHaveCount(1);
    await expect(page.locator('.content-panel h2').filter({ hasText: 'Send an Enquiry' })).toHaveCount(1);
    await expect(page.locator('.form-note')).toHaveCount(1);
    await page.goto('/rebuild/?page=%2Fbecome-our-partner.html');
    await expect(page.locator('.content-panel h2').filter({ hasText: 'Partnership Application' })).toHaveCount(1);
    await expect(page.locator('.form-note')).toHaveCount(1);
  });

  test('desktop, tablet and mobile visual reference screenshots', async ({ page }, testInfo) => {
    const viewports = [
      ['desktop', 1440, 1000],
      ['tablet', 820, 1180],
      ['mobile', 390, 844]
    ];
    const pages = [
      ['homepage', '/', '/rebuild/?page=%2F'],
      ['about', '/about.html', '/rebuild/?page=%2Fabout.html'],
      ['import-export', '/import-export.html', '/rebuild/?page=%2Fimport-export.html']
    ];

    for (const [pageName, livePath, rebuildUrl] of pages) {
      for (const [label, width, height] of viewports) {
        await page.setViewportSize({ width, height });
        await page.goto(rebuildUrl);
        await expect(page.locator('.site-header')).toBeVisible();
        if (pageName === 'homepage') {
          await expect(page.locator('.hero')).toBeVisible();
          await expect(page.locator('.services-layout')).toBeVisible();
        } else {
          await expect(page.locator('h1').first()).toBeVisible();
        }
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => {
          const viewportWidth = document.documentElement.clientWidth;
          const elements = [...document.querySelectorAll('body *')].map(element => {
            const rect = element.getBoundingClientRect();
            const parent = element.parentElement;
            const grandparent = parent?.parentElement;
            const style = window.getComputedStyle(element);
            return {
              tag: element.tagName.toLowerCase(),
              text: element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 100) || '',
              id: element.id,
              className: typeof element.className === 'string' ? element.className : '',
              parent: parent ? parent.tagName.toLowerCase() + (parent.id ? '#' + parent.id : '') + (typeof parent.className === 'string' && parent.className ? '.' + parent.className.trim().replace(/\s+/g, '.') : '') : '',
              grandparent: grandparent ? grandparent.tagName.toLowerCase() + (grandparent.id ? '#' + grandparent.id : '') + (typeof grandparent.className === 'string' && grandparent.className ? '.' + grandparent.className.trim().replace(/\s+/g, '.') : '') : '',
              position: style.position,
              display: style.display,
              transform: style.transform,
              right: Math.round(rect.right * 100) / 100,
              left: Math.round(rect.left * 100) / 100,
              width: Math.round(rect.width * 100) / 100
            };
          }).filter(element => element.right > viewportWidth + 0.5)
            .sort((a, b) => b.right - a.right)
            .slice(0, 12);
          return {
            documentWidth: document.documentElement.scrollWidth,
            viewportWidth,
            overflowingElements: elements
          };
        });
        expect(
          overflow.documentWidth,
          pageName + ' horizontal overflow at ' + width + 'px: ' + JSON.stringify(overflow)
        ).toBeLessThanOrEqual(width);
        await page.screenshot({
          path: testInfo.outputPath('rebuild-' + pageName + '-' + label + '.png'),
          fullPage: true
        });

        try {
          const response = await page.goto('https://www.niaznet.net' + livePath, {
            waitUntil: 'domcontentloaded',
            timeout: 45000
          });
          if (!response || !response.ok()) {
            testInfo.annotations.push({
              type: 'live-reference',
              description: pageName + ' returned ' + (response ? response.status() : 'no response') + ' at ' + label
            });
            continue;
          }
          await page.locator('body').waitFor({ state: 'visible' });
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({
            path: testInfo.outputPath('live-' + pageName + '-' + label + '.png'),
            fullPage: true
          });
        } catch (error) {
          testInfo.annotations.push({
            type: 'live-reference',
            description: pageName + ' screenshot unavailable at ' + label + ': ' + String(error).slice(0, 240)
          });
        }
      }
    }
  });

  test('service pages restore four brand and project logo placeholders', async ({ page }) => {
    for (const route of ['/sports-nutrition.html', '/infant-formula.html']) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      await expect(page.locator('.sports-brand-grid .sports-brand-placeholder')).toHaveCount(4);
    }
  });

  test('Sports Nutrition content is localized and brand cards remain empty until approval', async ({ page }) => {
    const cases = [
      ['/sports-nutrition.html', ['European Brand Representation & Strategic Partnerships', 'Premium European Sports Nutrition Ingredients & Bulk Sourcing', 'Premium Creatine Sourcing: Creapure®', 'Brand Development & Sports Marketing in Iran']],
      ['/tr/sports-nutrition.html', ['Avrupa Markalarının Temsili ve Stratejik İş Ortaklıkları', 'Premium Avrupa Sporcu Beslenmesi Hammaddeleri ve Dökme Tedarik', 'Premium Kreatin Tedariki: Creapure®', "İran'da Marka Geliştirme ve Spor Pazarlaması"]],
      ['/fa/sports-nutrition.html', ['نمایندگی برندهای معتبر اروپایی و مشارکت‌های راهبردی', 'تأمین مواد اولیه ممتاز اروپایی و محصولات ورزشی فله', 'تأمین کراتین ممتاز: Creapure®', 'توسعه برند و بازاریابی ورزشی در ایران']]
    ];
    for (const [route, headings] of cases) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));
      for (const heading of headings) await expect(page.locator('.content-panel').first()).toContainText(heading);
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

test('API catalogue shows ten product rows and scrolls the remaining products', async ({ page }) => {
  await page.goto('/api-supply.html');
  const wrap = page.locator('.api-catalog-wrap');
  await expect(wrap).toBeVisible();
  await expect(wrap.locator('tbody tr')).toHaveCount(273);
  await expect(wrap).toHaveCSS('overflow-y', 'auto');
  const visibleRows = await wrap.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const headerHeight = element.querySelector('thead').getBoundingClientRect().height;
    return [...element.querySelectorAll('tbody tr')].filter((row) => {
      const rowBounds = row.getBoundingClientRect();
      return rowBounds.top >= bounds.top + headerHeight - 1 && rowBounds.bottom <= bounds.bottom + 1;
    }).length;
  });
  expect(visibleRows).toBe(10);
  expect(await wrap.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  const lastRow = wrap.locator('tbody tr').last();
  await lastRow.scrollIntoViewIfNeeded();
  await expect.poll(() => wrap.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(lastRow).toBeInViewport();
  await expect.poll(() => wrap.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const header = element.querySelector('thead th').getBoundingClientRect();
    return header.top >= bounds.top - 1 && header.bottom <= bounds.bottom;
  })).toBe(true);
});


test('Partners navigation opens a dedicated localized partner directory, separate from Projects', async ({ page }) => {
  const cases = [
    ['/', 'Partners', '/partners.html', 'Global Partners'],
    ['/tr/', 'İş Ortakları', '/tr/partners.html', 'Küresel İş Ortakları'],
    ['/fa/', 'شرکای ما', '/fa/partners.html', 'شرکای جهانی'],
    ['/es/', 'Socios', '/es/partners.html', 'Socios Globales'],
    ['/fr/', 'Partenaires', '/fr/partners.html', 'Partenaires internationaux']
  ];
  for (const [home, label, route, heading] of cases) {
    await page.goto(home);
    const link = page.locator('.main-nav a').filter({ hasText: new RegExp('^' + label + '$') });
    await expect(link).toHaveAttribute('href', route);
    const expectedUrl = new URL(route, page.url()).toString();
    await link.click();
    await expect(page).toHaveURL(expectedUrl);
    await expect(page.locator('.hero h1')).toHaveText(heading);
    await expect(page.locator('.partner-strip .partner')).toHaveCount(11);
    await expect(page.locator('h1')).not.toHaveText('Projects');
  }
});

test('Projects page places each project-detail link beside its matching category, not in Useful links', async ({ page }) => {
  await page.goto('/projects.html');
  const links = page.locator('.project-detail-link');
  await expect(links).toHaveCount(12);
  await expect(page.locator('h2').filter({ hasText: /^Useful links$/ })).toHaveCount(0);
  await expect(links.nth(0)).toHaveAttribute('href', /project-details\.html\?project=sports-nutrition-brands$/);
  await expect(links.nth(11)).toHaveAttribute('href', /project-details\.html\?project=cmo-pilot-africa$/);
  await expect(links.nth(0).locator('xpath=preceding-sibling::*[1]')).toContainText('Commercial agreements with sports-nutrition supplement brands.');
});


  test('EN and TR Cosmoderma slideshows render all 11 manifest images in identical order', async ({ page }) => {
    const root = path.resolve(__dirname, '../..');
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'images/slideshow-manifest.json'), 'utf8'));
    const expectedSources = manifest.cosmo;
    expect(expectedSources).toHaveLength(11);

    for (const [route, language] of [['/cosmoderma.html', 'en'], ['/tr/cosmoderma.html', 'tr']]) {
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('lang', language);

      const showcase = page.locator('.hero-showcase');
      await expect(showcase).toBeVisible();
      await expect(showcase.locator('.showcase-image')).toHaveCount(11);

      const renderedSources = await showcase.locator('.showcase-image img').evaluateAll(images =>
        images.map(image => image.getAttribute('src') || image.dataset.src)
      );
      expect(renderedSources).toEqual(expectedSources);
      await expect(showcase.locator('.showcase-dots .showcase-dot')).toHaveCount(11);

      const firstImage = showcase.locator('.showcase-image.active img');
      await expect.poll(() => firstImage.evaluate(image =>
        image.complete && image.naturalWidth > 0
      )).toBe(true);
    }
  });


  test('EN and TR Cosmoderma slideshows advance on a horizontal touch swipe', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const route of ['/cosmoderma.html', '/tr/cosmoderma.html']) {
      await page.goto(route);
      const showcase = page.locator('.hero-showcase');
      await expect(showcase.locator('.showcase-dots .showcase-dot')).toHaveCount(11);
      const slides = showcase.locator('.showcase-image');
      await expect(slides.nth(0)).toHaveClass(/active/);

      await showcase.evaluate(root => {
        const startTouch = new Touch({ identifier: 1, target: root, clientX: 220, clientY: 100 });
        root.dispatchEvent(new TouchEvent('touchstart', {
          bubbles: true, touches: [startTouch], targetTouches: [startTouch], changedTouches: [startTouch]
        }));
        const endTouch = new Touch({ identifier: 1, target: root, clientX: 120, clientY: 100 });
        root.dispatchEvent(new TouchEvent('touchend', {
          bubbles: true, touches: [], targetTouches: [], changedTouches: [endTouch]
        }));
      });

      await expect(slides.nth(1)).toHaveClass(/active/);
      await expect(showcase.locator('.showcase-dot').nth(1)).toHaveAttribute('aria-current', 'true');
    }
  });

  test('shared slideshow autoplay advances normally and remains paused for reduced motion', async ({ page }) => {
    const showcase = page.locator('.hero-showcase');
    const slides = showcase.locator('.showcase-image');
    const dots = showcase.locator('.showcase-dot');

    await page.clock.install();
    await page.goto('/cosmoderma.html');
    await expect(dots).toHaveCount(11);
    await expect(slides.nth(0)).toHaveClass(/active/);
    await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true');

    await page.clock.fastForward(5500);
    await expect(slides.nth(1)).toHaveClass(/active/);
    await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(slides.nth(0)).toHaveClass(/active/);
    await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true');
    await page.clock.fastForward(11000);
    await expect(slides.nth(0)).toHaveClass(/active/);
    await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true');
  });


  test('Cosmoderma slideshow marks a failed image without breaking the remaining slides', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/cosmoderma.html');

    const showcase = page.locator('.hero-showcase');
    await expect(showcase.locator('.showcase-dots .showcase-dot')).toHaveCount(11);
    const firstSlide = showcase.locator('.showcase-image').first();
    const firstImage = firstSlide.locator('img');
    await expect(firstImage).toHaveCount(1);
    const handlerAttached = await firstImage.evaluate(image => {
      if (typeof image.onerror !== 'function') return false;
      image.onerror(new Event('error'));
      return true;
    });
    expect(handlerAttached).toBe(true);
    await expect(firstSlide).toHaveClass(/image-missing/);
    await expect(showcase.locator('.showcase-image')).toHaveCount(11);
    await expect(showcase.locator('.showcase-dot')).toHaveCount(11);
  });


  test('project grid has one responsive centering rule and preserves breakpoint alignment', async ({ page }) => {
    const css = fs.readFileSync(path.resolve(__dirname, '../../rebuild/site.css'), 'utf8');
    const rules = [...css.matchAll(/\.project-grid\{([^}]*)\}/g)].map(match => match[1]);
    expect(rules).toHaveLength(2);
    expect(rules[0]).toContain('justify-content:start');
    expect(rules[1]).toContain('justify-content:center');

    await page.goto('/rebuild/?page=%2F');
    const grid = page.locator('.project-grid').first();
    await expect(grid).toBeVisible();
    for (const [width, alignment] of [[1200, 'start'], [900, 'center'], [600, 'center'], [480, 'center']]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(grid).toHaveCSS('justify-content', alignment);
    }
  });


  test('FCM and CMO form styles come from the stylesheet without runtime style injection', async ({ page }) => {
    await page.goto('/');
    await page.setContent('<!doctype html><html><head><link rel="stylesheet" href="/assets/css/service-page-shared.css"><link rel="stylesheet" href="/assets/css/fcm-cmo-downloads.css"></head><body><div id="fcm-cmo-forms-mount"></div></body></html>');
    await page.addScriptTag({ url: '/assets/js/fcm-cmo-forms.js' });

    const form = page.locator('#fcm-cmo-forms');
    await expect(form).toBeVisible();
    await expect(page.locator('style[data-fcm-cmo-forms]')).toHaveCount(0);
    await expect(form.locator('.fcm-fieldset').first()).toHaveCSS('border-radius', '4px');
    await expect(form.locator('.fcm-choice').first()).toHaveCSS('gap', '8px 18px');
    await expect(form.locator('.fcm-actions')).toHaveCSS('gap', '10px');
    await expect(form.locator('.fcm-consent')).toHaveCSS('align-items', 'flex-start');

    await page.emulateMedia({ media: 'print' });
    await expect(form.locator('.fcm-actions')).toHaveCSS('display', 'none');
    await expect(form.locator('.content-panel')).toHaveCSS('padding', '0px');
  });

});

test('mobile service useful-links section keeps a clear gap after service content', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/rebuild/?page=%2Fimport-export.html');
  const usefulLinksSection = page.locator('#app > section.section').filter({ hasText: /Useful links/i }).last();
  await expect(usefulLinksSection).toBeVisible();
  await expect(usefulLinksSection).toHaveCSS('margin-top', '16px');
  const firstUsefulLink = usefulLinksSection.locator('.content-link, .contact-cta').first();
  await expect(firstUsefulLink).toBeVisible();
  const heroActions = await page.locator('.hero-actions').boundingBox();
  const firstLink = await firstUsefulLink.boundingBox();
  expect(firstLink.y).toBeGreaterThan(heroActions.y + heroActions.height);
});


test('ALL service slideshow loads optimized responsive WebP assets for every slide', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/rebuild/?page=%2Fimport-export.html');

  const showcase = page.locator('.hero-showcase');
  const slides = showcase.locator('.showcase-image');
  await expect(slides).toHaveCount(2);
  for (let index = 0; index < 2; index += 1) {
    await showcase.locator('.showcase-dot').nth(index).click();
    const image = slides.nth(index).locator('img');
    await expect.poll(() => image.evaluate(node => node.currentSrc || node.src)).toMatch(/\.webp(?:\?|$)/i);
    const imageBytes = await image.evaluate(async node => {
      const response = await fetch(node.currentSrc || node.src);
      return (await response.blob()).size;
    });
    expect(imageBytes).toBeLessThan(180_000);
  }
});


test('representative page families load without browser console, runtime or network errors', async ({ page }) => {
  const diagnostics = [];
  const isLocalRequest = url => /^http:\/\/127\.0\.0\.1:4173(?:\/|$)/.test(url);

  page.on('pageerror', error => {
    diagnostics.push('pageerror: ' + error.message);
  });
  page.on('console', message => {
    if (message.type() === 'error') {
      const location = message.location();
      diagnostics.push('console.error: ' + message.text() + (location.url ? ' (' + location.url + ')' : ''));
    }
  });
  page.on('requestfailed', request => {
    if (isLocalRequest(request.url())) {
      diagnostics.push('requestfailed: ' + request.url() + ' — ' + (request.failure()?.errorText || 'unknown'));
    }
  });
  page.on('response', response => {
    if (isLocalRequest(response.url()) && response.status() >= 400) {
      diagnostics.push('HTTP ' + response.status() + ': ' + response.url());
    }
  });

  const routes = [
    '/',
    '/fa/',
    '/tr/',
    '/es/',
    '/fr/',
    '/about.html',
    '/api-supply.html',
    '/sports-nutrition.html',
    '/tr/sports-nutrition.html',
    '/fa/sports-nutrition.html',
    '/infant-formula.html',
    '/contact.html',
    '/tr/contact.html',
    '/fa/contact.html',
    '/partners.html',
    '/projects.html'
  ];

  for (const route of routes) {
    const response = await page.goto(route, { waitUntil: 'load' });
    expect(response, 'No HTTP response for ' + route).not.toBeNull();
    expect(response.status(), route + ' returned an unsuccessful status').toBeLessThan(400);
    await expect(page.locator('body'), route + ' did not render a visible body').toBeVisible();
  }

  expect(diagnostics, 'Browser diagnostics across representative page families').toEqual([]);
});

test('project detail query renders all localized project titles, descriptions and metadata', async ({ page }) => {
  const root = path.resolve(__dirname, '../..');
  const inventory = fs.readFileSync(path.join(root, 'data/live-page-inventory.jsonl'), 'utf8')
    .split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));

  for (const [route, language] of [['/project-details.html', 'en'], ['/tr/project-details.html', 'tr']]) {
    const record = inventory.find(item => item.path === route);
    expect(record && record.projectDetails, route + ' should include source-backed project details').toBeTruthy();
    expect(Object.keys(record.projectDetails)).toHaveLength(12);

    for (const [key, project] of Object.entries(record.projectDetails)) {
      await page.goto('/rebuild/?page=' + encodeURIComponent(route) + '&project=' + encodeURIComponent(key));
      const longSuffix = language === 'tr'
        ? ' NIAZ NET, ilgili ticari görüşmeleri, iş ortağı tanıtımlarını ve proje takibini koordine eder. Ürün, tedarikçi, üretim, mevzuat ve pazar ayrıntıları her fırsat için sorumlu taraflarla doğrulanır.'
        : ' NIAZ NET coordinates relevant commercial discussions, partner introductions and project follow-up. Specific product, supplier, manufacturing, regulatory and market details are confirmed with the responsible parties for each opportunity.';
      const longDescription = project.description + longSuffix;
      const expectedTitle = project.title + (language === 'tr' ? ' | Projeler | NIAZ NET' : ' | Projects | NIAZ NET');

      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('.hero h1')).toHaveText(project.title);
      await expect(page.locator('.hero-description')).toHaveText(project.description);
      await expect(page.locator('.content-panel h2').first()).toHaveText(project.title);
      await expect(page.locator('.content-panel p').first()).toHaveText(longDescription);
      await expect(page).toHaveTitle(expectedTitle);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', project.description);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        'https://www.niaznet.net' + route + '?project=' + encodeURIComponent(key)
      );
    }
  }
});

test('Persian project cards open all 12 localized project-detail variants', async ({ page }) => {
  const root = path.resolve(__dirname, '../..');
  const inventory = fs.readFileSync(path.join(root, 'data/live-page-inventory.jsonl'), 'utf8')
    .split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const projectsPage = inventory.find(item => item.path === '/fa/projects.html');
  const record = inventory.find(item => item.path === '/fa/project-details.html');

  expect(projectsPage, 'Persian Projects route should exist').toBeTruthy();
  expect(record && record.projectDetails, 'Persian project-detail route should contain localized project data').toBeTruthy();
  expect(Object.keys(record.projectDetails)).toHaveLength(12);

  const keys = Object.keys(record.projectDetails);
  const links = projectsPage.links.filter(link => link.href.startsWith('/fa/project-details.html?project='));
  expect(links).toHaveLength(12);
  for (const key of keys) {
    expect(links.some(link => link.href === '/fa/project-details.html?project=' + encodeURIComponent(key))).toBe(true);
  }

  await page.goto('/fa/projects.html');
  const renderedLinks = page.locator('a.project-detail-link');
  await expect(renderedLinks).toHaveCount(12);
  const renderedTargets = await renderedLinks.evaluateAll(anchors => anchors.map(anchor => {
    const url = new URL(anchor.href);
    return { path: url.pathname, project: url.searchParams.get('project') };
  }));
  expect(renderedTargets).toEqual(keys.map(project => ({ path: '/fa/project-details.html', project })));

  const longSuffix = ' نیازنت هماهنگی گفت‌وگوهای تجاری مرتبط، معرفی شرکای بالقوه و پیگیری پروژه را انجام می‌دهد. جزئیات محصول، تأمین‌کننده، تولید، مقررات و بازار برای هر فرصت با طرف‌های مسئول تأیید می‌شوند.';

  for (const [key, project] of Object.entries(record.projectDetails)) {
    await page.goto('/fa/project-details.html?project=' + encodeURIComponent(key));
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('.hero h1')).toHaveText(project.title);
    await expect(page.locator('.hero-description')).toHaveText(project.description);
    await expect(page.locator('.content-panel h2').first()).toHaveText(project.title);
    await expect(page.locator('.content-panel p').first()).toHaveText(project.description + longSuffix);
    await expect(page).toHaveTitle(project.title + ' | پروژه‌ها | نیازنت');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', project.description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://www.niaznet.net/fa/project-details.html?project=' + encodeURIComponent(key)
    );
  }
});

test('unknown project detail keys use the documented default project', async ({ page }) => {
  await page.goto('/rebuild/?page=%2Fproject-details.html&project=unknown-project');
  await expect(page.locator('.hero h1')).toHaveText('Sports Nutrition Brands');
  await expect(page.locator('.hero-description')).toHaveText('Commercial agreements with sports-nutrition supplement brands.');
  await expect(page).toHaveTitle('Sports Nutrition Brands | Projects | NIAZ NET');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://www.niaznet.net/project-details.html?project=sports-nutrition-brands'
  );
});

test('Persian About and Projects CTAs use the localized shared enquiry form', async ({ page }) => {
  for (const route of ['/fa/about.html', '/fa/projects.html']) {
    await page.goto(route);
    const localizedCtas = page.locator('a.contact-cta[href="/fa/contact.html#enquiry-form"]');
    expect(await localizedCtas.count()).toBeGreaterThan(1);
    await expect(page.locator('a[href="/become-our-partner.html"]')).toHaveCount(0);
    await expect(page.locator('a[href="/contact.html"]')).toHaveCount(0);
  }
});

test('Persian market pages link to a fully localized Côte d’Ivoire route', async ({ page }) => {
  for (const route of ['/fa/kenya-market.html', '/fa/south-africa-market.html']) {
    await page.goto(route);
    const marketLink = page.locator('a').filter({ hasText: /ساحل عاج|Côte d’Ivoire/i }).first();
    await expect(marketLink).toHaveAttribute('href', '/fa/cote-divoire-market.html');
  }

  await page.goto('/fa/cote-divoire-market.html');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('h1')).toHaveText('بازار دارو و سلامت ساحل عاج');
  await expect(page.getByRole('link', { name: /درگاه رسمی/ })).toHaveAttribute(
    'href',
    'https://pwic.ci/procedures/importation-produits-pharmaceutiques'
  );
});
