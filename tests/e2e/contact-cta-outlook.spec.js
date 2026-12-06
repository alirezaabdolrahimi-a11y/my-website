const { test, expect } = require('@playwright/test');

for (const path of ['/', '/api-supply.html']) {
  test(`contact CTA on ${path} opens Outlook and navigates to the shared form`, async ({ page, context }) => {
    await context.route('https://outlook.office.com/**', route =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Outlook compose test</title>' })
    );
    await page.goto(path);

    // noopener intentionally detaches the new tab from its opener, so observe it
    // at the browser-context level rather than through page.waitForEvent('popup').
    const outlookPagePromise = context.waitForEvent('page');
    await page.locator('.footer-contact-link').click();
    const outlookPage = await outlookPagePromise;

    await expect(outlookPage).toHaveURL(/https:\/\/outlook\.office\.com\/mail\/deeplink\/compose\?/);
    const composeUrl = new URL(outlookPage.url());
    expect(composeUrl.searchParams.get('to')).toBe('info@niaznet.net');

    await expect(page).toHaveURL(/#niaz-contact-hub$/);
    await expect(page.locator('#niazContactHubForm')).toBeVisible();
  });
}

test('WhatsApp links remain direct and are not rewritten to the contact form', async ({ page }) => {
  await page.goto('/');
  const whatsapp = page.locator('a[href^="https://wa.me/"]').first();
  await expect(whatsapp).toHaveAttribute('href', 'https://wa.me/905340143473');
});
