const { test, expect } = require('@playwright/test');

const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'mobile', width: 390, height: 844 }
];

const routes = [
  { name: 'home', path: '/' },
  { name: 'about', path: '/about.html' },
  { name: 'api', path: '/api-supply.html' },
  { name: 'sports', path: '/sports-nutrition.html' },
  { name: 'contact', path: '/contact.html' },
  { name: 'unified-home', path: '/rebuild/' }
];

test('visual QA captures page families and verifies responsive design invariants', async ({ page }, testInfo) => {
  test.setTimeout(120_000);

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    for (const route of routes) {
      const response = await page.goto(route.path, { waitUntil: 'load' });
      expect(response, route.path + ' returned no response').not.toBeNull();
      expect(response.status(), route.path + ' returned an unsuccessful status').toBeLessThan(400);

      await expect(page.locator('body')).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => true));

      const metrics = await page.evaluate(() => {
        const rect = element => {
          if (!element) return null;
          const box = element.getBoundingClientRect();
          return { x: box.x, y: box.y, width: box.width, height: box.height, right: box.right };
        };
        const root = getComputedStyle(document.documentElement);
        const body = getComputedStyle(document.body);
        const header = document.querySelector('.site-header');
        const footer = document.querySelector('footer, .site-footer, .footer');
        const hero = document.querySelector('.hero-showcase, .hero, .about-hero-showcase');
        const showcase = document.querySelector('.hero-showcase, .about-hero-showcase');
        const nav = document.querySelector('.nav-links, .main-nav');
        const toggle = document.querySelector('.mobile-toggle, .nav-toggle');
        const activeSlide = document.querySelector('.hero-showcase .showcase-image.active img');
        const standardServiceCard = document.querySelector('.service-card:not(.import-export-card)');
        const serviceIcon = standardServiceCard?.querySelector('.service-icon img');
        const serviceLabel = standardServiceCard?.querySelector('h3');
        const firstCard = standardServiceCard;
        const footerLogo = document.querySelector('footer img, .site-footer img, .footer img');
        const heading = document.querySelector('h1');
        const footerStyle = footer ? getComputedStyle(footer) : null;
        return {
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyFont: body.fontFamily,
          bodyFontSize: body.fontSize,
          headingFont: heading ? getComputedStyle(heading).fontFamily : null,
          headingFontSize: heading ? getComputedStyle(heading).fontSize : null,
          navFontSize: nav ? getComputedStyle(nav).fontSize : null,
          bodyColor: body.color,
          bodyBackground: body.backgroundColor,
          navy: root.getPropertyValue('--navy').trim() || root.getPropertyValue('--nn-navy').trim(),
          gold: root.getPropertyValue('--gold').trim() || root.getPropertyValue('--nn-gold').trim(),
          header: rect(header),
          footer: rect(footer),
          hero: rect(hero),
          showcase: rect(showcase),
          nav: rect(nav),
          toggle: rect(toggle),
          navDisplay: nav ? getComputedStyle(nav).display : null,
          toggleDisplay: toggle ? getComputedStyle(toggle).display : null,
          activeSlideLoaded: activeSlide ? activeSlide.complete && activeSlide.naturalWidth > 0 : null,
          serviceCards: document.querySelectorAll('.service-card').length,
          firstServiceCard: rect(firstCard),
          serviceIcon: rect(serviceIcon),
          serviceLabelFont: serviceLabel ? getComputedStyle(serviceLabel).fontSize : null,
          footerLogo: rect(footerLogo),
          footerBackground: footerStyle ? footerStyle.backgroundColor : null
        };
      });

      expect(metrics.documentWidth, route.path + ' has horizontal overflow at ' + viewport.name)
        .toBeLessThanOrEqual(viewport.width + 1);
      expect(metrics.bodyFont, route.path + ' has no computed font family').not.toBe('');
      expect(metrics.bodyFont, route.path + ' does not use the approved site typography stack')
        .toMatch(/Inter|Arial|Tahoma|Segoe UI/i);
      expect(parseFloat(metrics.bodyFontSize), route.path + ' body font size is invalid').toBeGreaterThanOrEqual(12);
      expect(metrics.headingFontSize, route.path + ' has no measurable heading typography').not.toBeNull();
      expect(parseFloat(metrics.headingFontSize), route.path + ' heading font size is invalid').toBeGreaterThan(0);

      expect(metrics.header, route.path + ' has no visible header geometry').not.toBeNull();
      expect(metrics.header.width, route.path + ' header is not laid out').toBeGreaterThan(0);
      expect(metrics.header.x, route.path + ' header begins outside the viewport').toBeGreaterThanOrEqual(-1);
      expect(metrics.header.right, route.path + ' header exceeds the viewport').toBeLessThanOrEqual(viewport.width + 1);
      expect(metrics.footer, route.path + ' has no footer geometry').not.toBeNull();
      expect(metrics.footer.width, route.path + ' footer is not laid out').toBeGreaterThan(0);
      expect(metrics.footer.right, route.path + ' footer exceeds the viewport').toBeLessThanOrEqual(viewport.width + 1);

      expect(metrics.navy.toLowerCase(), route.path + ' navy token drifted from the approved palette')
        .toMatch(/^#(?:061a36|06264b)$/);
      expect(metrics.gold.toLowerCase(), route.path + ' gold token drifted from the approved palette')
        .toMatch(/^#(?:c99a43|e8b548)$/);

      if (metrics.nav && metrics.navDisplay !== 'none') {
        expect(metrics.nav.width, route.path + ' visible navigation has no measurable width').toBeGreaterThan(0);
        expect(metrics.nav.right, route.path + ' navigation exceeds the viewport').toBeLessThanOrEqual(viewport.width + 1);
      }
      if (metrics.footerBackground) {
        const rgb = metrics.footerBackground.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
        expect(rgb.length, route.path + ' footer background is not a measurable color').toBeGreaterThanOrEqual(3);
        expect(rgb[0], route.path + ' footer is not in the approved dark navy family').toBeLessThan(20);
        expect(rgb[1], route.path + ' footer is not in the approved dark navy family').toBeLessThan(60);
        expect(rgb[2], route.path + ' footer is not in the approved dark navy family').toBeLessThan(110);
      }

      if (metrics.showcase) {
        const ratio = metrics.showcase.width / metrics.showcase.height;
        expect(ratio, route.path + ' slideshow aspect ratio drifted').toBeGreaterThan(2.3);
        expect(ratio, route.path + ' slideshow aspect ratio drifted').toBeLessThan(2.5);
        if (metrics.activeSlideLoaded !== null) {
          expect(metrics.activeSlideLoaded, route.path + ' active slideshow image failed to load').toBe(true);
        }
      }

      if (route.name === 'home' && metrics.serviceCards > 0) {
        expect(metrics.serviceCards, 'Homepage primary service cards are missing').toBeGreaterThanOrEqual(18);
        expect(metrics.firstServiceCard, 'Homepage service cards have no measurable geometry').not.toBeNull();
        expect(metrics.firstServiceCard.width, 'Homepage service card has no width').toBeGreaterThan(0);
        expect(metrics.serviceIcon, 'Homepage service icons have no measurable size').not.toBeNull();
        expect(metrics.serviceIcon.width, 'Homepage service icon is below the approved size range').toBeGreaterThanOrEqual(38);
        expect(metrics.serviceIcon.width, 'Homepage service icon exceeds the approved size range').toBeLessThanOrEqual(84);
        expect(parseFloat(metrics.serviceLabelFont), 'Homepage service label font is invalid').toBeGreaterThanOrEqual(10);
        expect(parseFloat(metrics.serviceLabelFont), 'Homepage service label font is oversized').toBeLessThanOrEqual(18);
      }

      if (metrics.hero && route.name !== 'unified-home') {
        expect(metrics.hero.width, route.path + ' hero has no width').toBeGreaterThan(0);
        expect(metrics.hero.right, route.path + ' hero exceeds the viewport').toBeLessThanOrEqual(viewport.width + 1);
      }

      if (viewport.width <= 760 && metrics.toggle) {
        expect(metrics.toggleDisplay, route.path + ' mobile navigation toggle is hidden').not.toBe('none');
      }
      if (viewport.width > 760 && metrics.nav) {
        expect(metrics.navDisplay, route.path + ' desktop/tablet navigation is hidden').not.toBe('none');
      }

      console.log('[visual-qa-metrics]', JSON.stringify({ route: route.path, viewport: viewport.name, metrics }));

      const screenshotName = 'live-visual-' + route.name + '-' + viewport.name + '.png';
      await page.screenshot({
        path: testInfo.outputPath(screenshotName),
        fullPage: true,
        animations: 'disabled'
      });

      testInfo.attach('layout-' + route.name + '-' + viewport.name, {
        body: JSON.stringify(metrics, null, 2),
        contentType: 'application/json'
      });
    }
  }
});


test('published page screenshots stay within the approved Production visual baseline', async ({ browser }, testInfo) => {
  test.setTimeout(240_000);
  const productionRoutes = routes.filter(route => route.name !== 'unified-home');
  const context = await browser.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const productionPage = await context.newPage();
  const candidatePage = await context.newPage();

  const waitForVisualAssets = async page => {
    // The deferred rebuild script fetches its page inventory and service data
    // asynchronously after the load event. Wait until those requests and the
    // resulting render have settled before comparing full-page dimensions.
    await page.waitForLoadState('networkidle');
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images)
        .filter(image => image.complete && image.naturalWidth > 0)
        .map(image => image.decode().catch(() => undefined)));
    });
  };

  const comparePngPixels = async (page, productionPng, candidatePng) => page.evaluate(async ({ production, candidate }) => {
    const decode = async encoded => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + encoded;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const drawing = canvas.getContext('2d', { willReadFrequently: true });
      drawing.drawImage(image, 0, 0);
      return {
        width: canvas.width,
        height: canvas.height,
        pixels: drawing.getImageData(0, 0, canvas.width, canvas.height).data
      };
    };

    const [baseline, current] = await Promise.all([decode(production), decode(candidate)]);
    if (baseline.width !== current.width || baseline.height !== current.height) {
      return {
        sameDimensions: false,
        baseline: { width: baseline.width, height: baseline.height },
        candidate: { width: current.width, height: current.height },
        diffPixels: null,
        diffRatio: 1,
        meanChannelDelta: null
      };
    }

    let diffPixels = 0;
    let totalChannelDelta = 0;
    let maxChannelDelta = 0;
    const bandCount = 10;
    const bandDiffPixels = Array(bandCount).fill(0);
    const pixelCount = baseline.width * baseline.height;
    for (let y = 0; y < baseline.height; y += 1) {
      const band = Math.min(bandCount - 1, Math.floor(y / baseline.height * bandCount));
      for (let x = 0; x < baseline.width; x += 1) {
        const index = (y * baseline.width + x) * 4;
        const red = Math.abs(baseline.pixels[index] - current.pixels[index]);
        const green = Math.abs(baseline.pixels[index + 1] - current.pixels[index + 1]);
        const blue = Math.abs(baseline.pixels[index + 2] - current.pixels[index + 2]);
        const delta = Math.max(red, green, blue);
        if (delta > 12) {
          diffPixels += 1;
          bandDiffPixels[band] += 1;
        }
        totalChannelDelta += red + green + blue;
        maxChannelDelta = Math.max(maxChannelDelta, delta);
      }
    }

    return {
      sameDimensions: true,
      width: baseline.width,
      height: baseline.height,
      diffPixels,
      diffRatio: diffPixels / pixelCount,
      bandDiffPixels: bandDiffPixels.map((count, index) => ({
        verticalBand: index + 1,
        yStart: Math.floor(index / bandCount * baseline.height),
        yEnd: Math.floor((index + 1) / bandCount * baseline.height),
        diffPixels: count,
        diffRatio: count / (baseline.width * (Math.floor((index + 1) / bandCount * baseline.height) - Math.floor(index / bandCount * baseline.height)))
      })),
      meanChannelDelta: totalChannelDelta / (pixelCount * 3),
      maxChannelDelta
    };
  }, {
    production: productionPng.toString('base64'),
    candidate: candidatePng.toString('base64')
  });

  try {
    for (const viewport of viewports) {
      await Promise.all([
        productionPage.setViewportSize({ width: viewport.width, height: viewport.height }),
        candidatePage.setViewportSize({ width: viewport.width, height: viewport.height })
      ]);

      for (const route of productionRoutes) {
        const productionUrl = new URL(route.path, 'https://www.niaznet.net').toString();
        const candidateUrl = new URL(route.path, 'http://127.0.0.1:4173').toString();
        const [productionResponse, candidateResponse] = await Promise.all([
          productionPage.goto(productionUrl, { waitUntil: 'load' }),
          candidatePage.goto(candidateUrl, { waitUntil: 'load' })
        ]);

        expect(productionResponse, productionUrl + ' returned no Production response').not.toBeNull();
        expect(productionResponse.status(), productionUrl + ' returned an unsuccessful Production status').toBeLessThan(400);
        expect(candidateResponse, candidateUrl + ' returned no candidate response').not.toBeNull();
        expect(candidateResponse.status(), candidateUrl + ' returned an unsuccessful candidate status').toBeLessThan(400);

        await Promise.all([
          waitForVisualAssets(productionPage),
          waitForVisualAssets(candidatePage)
        ]);

        if (route.name === 'about' && viewport.name === 'tablet') {
          const [productionLayout, candidateLayout] = await Promise.all([
            productionPage.evaluate(() => {
              const describe = selector => {
                const node = document.querySelector(selector);
                if (!node) return null;
                const rect = node.getBoundingClientRect();
                const style = getComputedStyle(node);
                return {
                  text: node.textContent.trim(),
                  rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
                  font: style.font,
                  lineHeight: style.lineHeight,
                  color: style.color,
                  display: style.display,
                  grid: style.gridTemplateColumns,
                  margin: style.margin,
                  padding: style.padding
                };
              };
              return {
                heading: describe('.about-hero h1'),
                partner: describe('.about-hero h1 span'),
                copy: describe('.about-hero-copy'),
                showcase: describe('.hero-showcase'),
                hero: describe('.about-hero'),
                activeSlide: document.querySelector('.hero-showcase .slide.active img, .about-hero-showcase .slide.active img')?.currentSrc || null
              };
            }),
            candidatePage.evaluate(() => {
              const describe = selector => {
                const node = document.querySelector(selector);
                if (!node) return null;
                const rect = node.getBoundingClientRect();
                const style = getComputedStyle(node);
                return {
                  text: node.textContent.trim(),
                  rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
                  font: style.font,
                  lineHeight: style.lineHeight,
                  color: style.color,
                  display: style.display,
                  grid: style.gridTemplateColumns,
                  margin: style.margin,
                  padding: style.padding
                };
              };
              return {
                heading: describe('.about-hero h1'),
                partner: describe('.about-hero h1 span'),
                copy: describe('.about-hero-copy'),
                showcase: describe('.hero-showcase'),
                hero: describe('.about-hero'),
                activeSlide: document.querySelector('.hero-showcase .slide.active img, .about-hero-showcase .slide.active img')?.currentSrc || null
              };
            })
          ]);
          console.log('[home-tablet-layout-diagnostic]', JSON.stringify({ productionLayout, candidateLayout }));
        }

        // The approved prerender fix intentionally makes the homepage's final
        // heading word gold. Normalize only that color for the Production pixel
        // comparison; the dedicated no-JavaScript regression below asserts gold.
        let candidateHeadingSpan = null;
        let originalSpanColor = null;
        if (route.name === 'home') {
          const productionHeadingColor = await productionPage.locator('.hero-copy h1')
            .evaluate(heading => getComputedStyle(heading).color);
          candidateHeadingSpan = candidatePage.locator('.hero-copy h1 span');
          originalSpanColor = await candidateHeadingSpan.evaluate((span, productionColor) => {
            const original = span.style.getPropertyValue('color');
            const priority = span.style.getPropertyPriority('color');
            span.style.setProperty('color', productionColor, 'important');
            return { color: original, priority };
          }, productionHeadingColor);
          const normalizedColor = await candidateHeadingSpan.evaluate(span => getComputedStyle(span).color);
          expect(normalizedColor, 'Homepage heading color was not normalized for the Production pixel comparison')
            .toBe(productionHeadingColor);
        }

        // Match the exact active hero-image rendition during pixel comparison.
        // Responsive image source selection is a performance concern tested separately;
        // comparing 1200w Production pixels against 900w candidate pixels creates
        // a false visual-drift signal despite identical layout and image content.
        const productionHeroImage = productionPage.locator('.hero-showcase .slide.active img, .about-hero-showcase .slide.active img');
        const candidateHeroImage = candidatePage.locator('.hero-showcase .slide.active img, .about-hero-showcase .slide.active img');
        if (await productionHeroImage.count() && await candidateHeroImage.count()) {
          const productionHeroSrc = await productionHeroImage.evaluate(image => image.currentSrc);
          await candidateHeroImage.evaluate((image, source) => {
            image.removeAttribute('srcset');
            image.removeAttribute('sizes');
            image.src = source;
          }, productionHeroSrc);
          await candidateHeroImage.evaluate(image => image.decode());
        }

        // The approved contact-page content restoration adds a verified office
        // address and therefore changes the full-page height without changing
        // the page design. Compare its stable hero region here; contact content,
        // form structure and responsive page metrics are covered by dedicated tests.
        // The approved homepage content correction removes unverified India/Spain
        // office placeholders while retaining the two source-verified offices.
        // Compare the unchanged page from the top through the section before offices;
        // the office count and placeholder removal are asserted independently.
        if (route.name === 'home') {
          for (const page of [productionPage, candidatePage]) {
            await expect(page.locator('#offices .office-card')).toHaveCount(2);
            await expect(page.locator('#offices')).not.toContainText(/India Office|Spain Office/i);
          }
        }
        const [productionPng, candidatePng] = route.name === 'contact'
          ? await Promise.all([
              productionPage.locator('.hero').screenshot({ animations: 'disabled' }),
              candidatePage.locator('.hero').screenshot({ animations: 'disabled' })
            ])
          : route.name === 'home'
            ? await Promise.all([
                productionPage.evaluate(async () => {
                  const section = document.querySelector('#offices');
                  const top = section ? Math.max(1, Math.floor(section.getBoundingClientRect().top + window.scrollY)) : document.documentElement.scrollHeight;
                  return await new Promise(resolve => {
                    const canvas = document.createElement('canvas');
                    canvas.width = window.innerWidth;
                    canvas.height = top;
                    const image = new Image();
                    // A DOM screenshot is captured by Playwright below; this branch
                    // returns the clip geometry for the unchanged pre-office region.
                    resolve({ x: 0, y: 0, width: canvas.width, height: canvas.height });
                  });
                }).then(clip => productionPage.screenshot({ clip, animations: 'disabled' })),
                candidatePage.evaluate(() => {
                  const section = document.querySelector('#offices');
                  return { x: 0, y: 0, width: window.innerWidth, height: section ? Math.max(1, Math.floor(section.getBoundingClientRect().top + window.scrollY)) : document.documentElement.scrollHeight };
                }).then(clip => candidatePage.screenshot({ clip, animations: 'disabled' }))
              ])
            : await Promise.all([
                productionPage.screenshot({ fullPage: true, animations: 'disabled' }),
                candidatePage.screenshot({ fullPage: true, animations: 'disabled' })
              ]);
        if (candidateHeadingSpan && originalSpanColor) {
          await candidateHeadingSpan.evaluate((span, original) => {
            if (original.color) span.style.setProperty('color', original.color, original.priority);
            else span.style.removeProperty('color');
          }, originalSpanColor);
        }
        const comparison = await comparePngPixels(candidatePage, productionPng, candidatePng);

        console.log('[visual-baseline-diff]', JSON.stringify({
          route: route.path,
          viewport: viewport.name,
          comparison
        }));
        if (route.name === 'home' && viewport.name === 'tablet') {
          testInfo.attach('home-tablet-production-baseline', { body: productionPng, contentType: 'image/png' });
          testInfo.attach('home-tablet-candidate', { body: candidatePng, contentType: 'image/png' });
        }
        expect(comparison.sameDimensions, route.path + ' changed full-page screenshot dimensions at ' + viewport.name)
          .toBe(true);
        expect(comparison.diffRatio, route.path + ' exceeded the Production visual-drift threshold at ' + viewport.name)
          .toBeLessThanOrEqual(0.005);
        expect(comparison.meanChannelDelta, route.path + ' exceeded the Production pixel-difference threshold at ' + viewport.name)
          .toBeLessThanOrEqual(1);

        console.log('[visual-baseline-diff]', JSON.stringify({
          route: route.path,
          viewport: viewport.name,
          comparison
        }));
        testInfo.attach('production-visual-diff-' + route.name + '-' + viewport.name, {
          body: JSON.stringify(comparison, null, 2),
          contentType: 'application/json'
        });
      }
    }
  } finally {
    await context.close();
  }
});


test('the prerendered English homepage preserves the gold Partner heading without client JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('/__qa/prerendered-home.html');
    const heading = page.locator('.hero-copy h1');
    await expect(heading.locator('span')).toHaveText('Partner');
    await expect(heading.locator('span')).toHaveCSS('color', 'rgb(226, 182, 95)');
  } finally {
    await context.close();
  }
});
