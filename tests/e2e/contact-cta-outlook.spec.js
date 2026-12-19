const { test, expect } = require('@playwright/test');

const scenarios = [
  {
    path: '/',
    contactPath: '/contact.html',
    locale: 'en',
    firstField: 'Full name *',
    subject: 'NIAZ NET Business Enquiry',
    selectors: [
      '.footer-contact-link',
      '.hero-actions .contact-cta',
      '.hero-actions .partner-hero-btn',
      '#main-nav a.contact-cta',
      '.vip-arrow'
    ]
  },
  {
    path: '/api-supply.html',
    contactPath: '/contact.html',
    locale: 'en',
    firstField: 'Full name *',
    subject: 'NIAZ NET Business Enquiry',
    selectors: [
      '.footer-contact-link',
      '.hero-actions .contact-cta',
      '.hero-actions .partner-hero-btn',
      '#main-nav a.contact-cta'
    ]
  },
  {
    path: '/about.html',
    contactPath: '/contact.html',
    locale: 'en',
    firstField: 'Full name *',
    subject: 'NIAZ NET Business Enquiry',
    selectors: ['.about-cta a.contact-cta']
  },
  {
    path: '/tr/',
    contactPath: '/tr/contact.html',
    locale: 'tr',
    firstField: 'Ad Soyad *',
    subject: 'NIAZ NET Ticari Talep',
    selectors: ['.footer-contact-link']
  },
  {
    path: '/tr/sports-nutrition.html',
    contactPath: '/tr/contact.html',
    locale: 'tr',
    firstField: 'Ad Soyad *',
    subject: 'NIAZ NET Ticari Talep',
    selectors: ['.content-panel a.contact-cta']
  },
  {
    path: '/fa/',
    contactPath: '/fa/contact.html',
    locale: 'fa',
    firstField: 'نام و نام خانوادگی',
    subject: 'درخواست تجاری - نیازنت',
    selectors: ['.footer-contact-link']
  },
  {
    path: '/es/',
    contactPath: '/contact.html',
    locale: 'es',
    firstField: 'Full name *',
    subject: 'Consulta comercial - NIAZ NET',
    selectors: ['.footer-contact-link']
  },
  {
    path: '/fr/',
    contactPath: '/contact.html',
    locale: 'fr',
    firstField: 'Full name *',
    subject: 'Demande commerciale - NIAZ NET',
    selectors: ['.footer-contact-link']
  }
];

for (const scenario of scenarios) {
  for (const selector of scenario.selectors) {
    test(`contact CTA ${selector} on ${scenario.path} opens localized Outlook and reaches the single enquiry form`, async ({ page, context }) => {
      await context.route('https://outlook.office.com/**', route =>
        route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Outlook compose test</title>' })
      );
      await page.goto(scenario.path);
      await expect(page.locator('#main-nav a.contact-cta')).toHaveCount(scenario.locale === 'fa' ? 1 : 2);

      const outlookPagePromise = context.waitForEvent('page');
      await page.locator(selector).first().click();
      const outlookPage = await outlookPagePromise;

      await expect(outlookPage).toHaveURL(/https:\/\/outlook\.office\.com\/mail\/deeplink\/compose\?/);
      const composeUrl = new URL(outlookPage.url());
      expect(composeUrl.searchParams.get('to')).toBe('info@niaznet.net');
      expect(composeUrl.searchParams.get('subject')).toBe(scenario.subject);

      await expect(page).toHaveURL(url => {
        const current = new URL(url);
        return current.pathname === scenario.contactPath && current.hash === '#enquiry-form';
      });
      const form = page.locator('form#enquiry-form');
      await expect(form).toBeVisible();
      await expect(form).toBeInViewport();
      await expect(form.locator('label').first()).toHaveText(scenario.firstField);
    });
  }
}

test('WhatsApp links remain direct and are not rewritten to Outlook or the enquiry form', async ({ page }) => {
  await page.goto('/');
  const whatsapp = page.locator('a[href^="https://wa.me/"]').first();
  await expect(whatsapp).toHaveAttribute('href', 'https://wa.me/905340143473');
});


test('legacy homepage contact section stays hidden until its CTA is activated', async ({ page }) => {
  const os = require('node:os');
  const path = require('node:path');
  const legacyIndexPath = path.join(os.tmpdir(), 'niaznet-legacy-index.html');
  await page.route(url => new URL(url).pathname === '/index.html', route =>
    route.fulfill({ path: legacyIndexPath })
  );

  await page.goto('/index.html');
  const contactSection = page.locator('#contact');
  const contactHub = page.locator('#niaz-contact-hub');

  await expect(contactSection).toHaveCount(1);
  await expect(contactSection).toBeHidden();
  await expect(contactHub).toHaveCount(1);
  await expect(contactHub).toBeHidden();

  await page.locator('.footer-contact-link').click();

  await expect(page).toHaveURL(url => {
    const currentUrl = new URL(url);
    return currentUrl.pathname === '/index.html' && currentUrl.hash === '#niaz-contact-hub';
  });
  await expect(contactSection).toBeVisible();
  await expect(contactHub).toBeVisible();
  await expect(page.locator('#niazContactHubForm')).toHaveCount(1);
});
