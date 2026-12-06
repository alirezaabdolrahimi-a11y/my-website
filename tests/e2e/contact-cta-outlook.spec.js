const { test, expect } = require('@playwright/test');

for (const path of ['/', '/api-supply.html']) {
  test(`contact CTA on ${path} opens Outlook and navigates to the shared form`, async ({ page }) => {
    await page.route('https://outlook.office.com/**', route =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Outlook compose test</title>' })
    );
    await page.goto(path);

    const popupPromise = page.waitForEvent('popup');
    await page.locator('.footer-contact-link').click();
    const popup = await popupPromise;

    await expect(popup).toHaveURL(/https:\/\/outlook\.office\.com\/mail\/deeplink\/compose\?/);
    const composeUrl = new URL(popup.url());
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
