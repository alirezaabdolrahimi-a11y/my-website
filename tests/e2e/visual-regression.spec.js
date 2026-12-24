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
        const nav = document.querySelector('.nav-links, .main-nav');
        const toggle = document.querySelector('.mobile-toggle, .nav-toggle');
        const activeSlide = document.querySelector('.hero-showcase .showcase-image.active img');
        const serviceIcon = document.querySelector('.service-card .service-icon img');
        const serviceLabel = document.querySelector('.service-card h3');
        const footerLogo = document.querySelector('footer img, .site-footer img, .footer img');
        return {
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyFont: body.fontFamily,
          bodyColor: body.color,
          bodyBackground: body.backgroundColor,
          navy: root.getPropertyValue('--navy').trim() || root.getPropertyValue('--nn-navy').trim(),
          gold: root.getPropertyValue('--gold').trim() || root.getPropertyValue('--nn-gold').trim(),
          header: rect(header),
          footer: rect(footer),
          hero: rect(hero),
          nav: rect(nav),
          toggle: rect(toggle),
          navDisplay: nav ? getComputedStyle(nav).display : null,
          toggleDisplay: toggle ? getComputedStyle(toggle).display : null,
          activeSlideLoaded: activeSlide ? activeSlide.complete && activeSlide.naturalWidth > 0 : null,
          serviceCards: document.querySelectorAll('.service-card').length,
          serviceIcon: rect(serviceIcon),
          serviceLabelFont: serviceLabel ? getComputedStyle(serviceLabel).fontSize : null,
          footerLogo: rect(footerLogo),
          footerBackground: footer ? getComputedStyle(footer).backgroundColor : null
        };
      });

      expect(metrics.documentWidth, route.path + ' has horizontal overflow at ' + viewport.name)
        .toBeLessThanOrEqual(viewport.width + 1);
      expect(metrics.bodyFont, route.path + ' has no computed font family').not.toBe('');
      expect(metrics.header, route.path + ' has no visible header geometry').not.toBeNull();
      expect(metrics.header.width, route.path + ' header is not laid out').toBeGreaterThan(0);
      expect(metrics.footer, route.path + ' has no footer geometry').not.toBeNull();
      expect(metrics.footer.width, route.path + ' footer is not laid out').toBeGreaterThan(0);
      expect(metrics.footer.right, route.path + ' footer exceeds the viewport').toBeLessThanOrEqual(viewport.width + 1);
      expect(metrics.header.x, route.path + ' header begins outside the viewport').toBeGreaterThanOrEqual(-1);
      expect(metrics.header.right, route.path + ' header exceeds the viewport').toBeLessThanOrEqual(viewport.width + 1);
      expect(metrics.navy || metrics.bodyColor, route.path + ' has no detectable theme color').not.toBe('');
      expect(metrics.gold || metrics.bodyBackground, route.path + ' has no detectable accent/background color').not.toBe('');

      if (route.name === 'home' && metrics.serviceCards > 0) {
        expect(metrics.serviceIcon, 'Homepage service icons have no measurable size').not.toBeNull();
        expect(metrics.serviceIcon.width).toBeGreaterThan(0);
        expect(metrics.serviceLabelFont).not.toBeNull();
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
