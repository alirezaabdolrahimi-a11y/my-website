const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

const localeCases = [
  { code: 'en', url: '/contract-manufacturing.html', title: 'Contract Manufacturing Enquiry Forms', dir: 'ltr' },
  { code: 'fa', url: '/contract-manufacturing.html?lang=fa', title: 'فرم‌های درخواست تولید قراردادی', dir: 'rtl' },
  { code: 'tr', url: '/tr/contract-manufacturing.html', title: 'Fason Üretim Talep Formları', dir: 'ltr' }
];

test.describe('FCM/CMO enquiry form browser coverage', () => {
  test('changes the dynamic field groups for solid, non-sterile liquid and sterile forms', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    const fields = page.locator('#fcmFields');

    await expect(fields.locator('input[name="granulation"][value="wet"]')).toHaveCount(1);
    await expect(fields.locator('textarea[name="capsule"]')).toHaveCount(1);
    await expect(fields.locator('textarea[name="packVolume"]')).toHaveCount(0);
    await expect(fields.locator('input[name="process"][value="aseptic"]')).toHaveCount(0);

    await page.locator('#fcmType').selectOption('liquid');
    await expect(fields.locator('textarea[name="packVolume"]')).toHaveCount(1);
    await expect(fields.locator('textarea[name="closure"]')).toHaveCount(1);
    await expect(fields.locator('input[name="granulation"]')).toHaveCount(0);
    await expect(fields.locator('input[name="process"]')).toHaveCount(0);

    await page.locator('#fcmType').selectOption('sterile');
    await expect(fields.locator('input[name="process"][value="aseptic"]')).toHaveCount(1);
    await expect(fields.locator('input[name="process"][value="terminal"]')).toHaveCount(1);
    await expect(fields.locator('textarea[name="autoclave"]')).toHaveCount(1);
    await expect(fields.locator('textarea[name="ampvol"]')).toHaveCount(1);
    await expect(fields.locator('textarea[name="packVolume"]')).toHaveCount(0);
  });

  test('switches the form language between EN, FA query mode and TR route', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    await expect(page.locator('#fcm-cmo-forms h2')).toHaveText(localeCases[0].title);

    await page.locator('#fcmLang').selectOption('fa');
    await expect(page).toHaveURL(/\/contract-manufacturing\.html\?lang=fa$/);
    await expect(page.locator('#fcmLang')).toHaveValue('fa');
    await expect(page.locator('#fcm-cmo-forms h2')).toHaveText(localeCases[1].title);
    await expect(page.locator('#fcmType option').first()).toHaveText('اشکال جامد (قرص و کپسول)');

    await page.locator('#fcmLang').selectOption('tr');
    await expect(page).toHaveURL(/\/tr\/contract-manufacturing\.html$/);
    await expect(page.locator('#fcmLang')).toHaveValue('tr');
    await expect(page.locator('#fcm-cmo-forms h2')).toHaveText(localeCases[2].title);
    await expect(page.locator('#fcmType option').first()).toHaveText('Katı Dozaj Formları (Tablet ve Kapsül)');

    await page.locator('#fcmLang').selectOption('en');
    await expect(page).toHaveURL(/\/contract-manufacturing\.html$/);
    await expect(page.locator('#fcmLang')).toHaveValue('en');
    await expect(page.locator('#fcm-cmo-forms h2')).toHaveText(localeCases[0].title);
  });

  test('submits the real form handler and prepares a complete info@niaznet.net mailto draft', async ({ page }) => {
    await page.route('**/assets/js/fcm-cmo-forms.js', async route => {
      const response = await route.fetch();
      const original = await response.text();
      const assignment = "window.location.href='mailto:info@niaznet.net?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)";
      const captured = "window.__niaznetCapturedMailto='mailto:info@niaznet.net?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)";
      expect(original.split(assignment)).toHaveLength(2);
      await route.fulfill({ response, body: original.replace(assignment, captured) });
    });

    await page.goto('/contract-manufacturing.html');
    await page.locator('#fcmType').selectOption('solid');
    await page.locator('#fcmForm input[name="company"]').fill('NIAZNET_TEST_COMPANY');
    await page.locator('#fcmForm input[name="contact"]').fill('NIAZNET_TEST_CONTACT');
    await page.locator('#fcmForm input[name="email"]').fill('fcm-test@example.com');
    await page.locator('#fcmForm input[name="product"]').fill('NIAZNET_TEST_PRODUCT');
    await page.locator('#fcmForm input[name="consent"]').check();
    await page.locator('#fcmForm button[type="submit"]').click();

    const mailto = await page.evaluate(() => window.__niaznetCapturedMailto);
    expect(mailto).toMatch(/^mailto:info@niaznet\.net\?/);
    const query = new URL(mailto).searchParams;
    expect(query.get('subject')).toContain('FCM & CMO Enquiry');
    expect(query.get('subject')).toContain('Solid Dosage Forms');
    expect(query.get('body')).toContain('Company name: NIAZNET_TEST_COMPANY');
    expect(query.get('body')).toContain('Contact person: NIAZNET_TEST_CONTACT');
    expect(query.get('body')).toContain('Business email: fcm-test@example.com');
    expect(query.get('body')).toContain('Product name: NIAZNET_TEST_PRODUCT');
    await expect(page.locator('#fcmStatus')).toContainText('info@niaznet.net');
  });

  test('print action invokes the browser print flow', async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => { window.__fcmPrintCalled = true; };
    });
    await page.goto('/contract-manufacturing.html');
    await page.locator('#fcmPrint').click();
    expect(await page.evaluate(() => window.__fcmPrintCalled)).toBe(true);
  });

  test('downloads editable standalone HTML for every product type and supported form locale', async ({ page }, testInfo) => {
    const types = [
      { value: 'solid', filename: 'FCM-CMO-Solid', field: 'name="granulation"' },
      { value: 'liquid', filename: 'FCM-CMO-Non-Sterile-Liquids', field: 'name="packVolume"' },
      { value: 'sterile', filename: 'FCM-CMO-Sterile-Liquids', field: 'name="autoclave"' }
    ];

    for (const locale of localeCases) {
      await page.goto(locale.url);
      await expect(page.locator('#fcmLang')).toHaveValue(locale.code);
      for (const type of types) {
        await page.locator('#fcmType').selectOption(type.value);
        const downloadPromise = page.waitForEvent('download');
        await page.locator('#fcmDownload').click();
        const download = await downloadPromise;
        expect(download.suggestedFilename()).toBe(type.filename + '-' + locale.code + '.html');

        const outputPath = testInfo.outputPath(type.filename + '-' + locale.code + '.html');
        await download.saveAs(outputPath);
        const document = await fs.readFile(outputPath, 'utf8');
        expect(document).toContain('<html lang="' + locale.code + '" dir="' + locale.dir + '">');
        expect(document).toContain(type.field);
        expect(document).toContain('info@niaznet.net');
        expect(document).toContain('offline');
        expect(document).not.toContain('id="fcmDownload"');
        expect(document).not.toContain('required');
      }
    }
  });
});
