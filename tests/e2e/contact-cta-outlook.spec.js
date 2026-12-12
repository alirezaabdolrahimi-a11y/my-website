const { test, expect } = require('@playwright/test');

const entryPoints = [
  '.footer-contact-link',
  '.hero-actions .contact-cta',
  '.hero-actions .partner-hero-btn',
  '#main-nav a.contact-cta'
];

for (const path of ['/', '/api-supply.html']) {
  for (const selector of entryPoints) {
    test(`contact CTA ${selector} on ${path} opens Outlook and reaches the single enquiry form`, async ({ page, context }) => {
      await context.route('https://outlook.office.com/**', route =>
        route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Outlook compose test</title>' })
      );
      await page.goto(path);

      const outlookPagePromise = context.waitForEvent('page');
      await page.locator(selector).first().click();
      const outlookPage = await outlookPagePromise;

      await expect(outlookPage).toHaveURL(/https:\/\/outlook\.office\.com\/mail\/deeplink\/compose\?/);
      const composeUrl = new URL(outlookPage.url());
      expect(composeUrl.searchParams.get('to')).toBe('info@niaznet.net');

      await expect(page).toHaveURL(/page=%2Fcontact\.html#enquiry-form$/);
      const form = page.locator('form#enquiry-form');
      await expect(form).toBeVisible();
      await expect(form).toBeInViewport();
    });
  }
}

test('WhatsApp links remain direct and are not rewritten to Outlook or the enquiry form', async ({ page }) => {
  await page.goto('/');
  const whatsapp = page.locator('a[href^="https://wa.me/"]').first();
  await expect(whatsapp).toHaveAttribute('href', 'https://wa.me/905340143473');
});
