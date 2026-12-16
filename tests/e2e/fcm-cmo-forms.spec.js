const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

const languages = [
  { code: 'en', solid: 'Solid dosage forms', nonsterile: 'Non-sterile liquids', sterile: 'Sterile liquids (injectables)' },
  { code: 'fa', solid: 'اشکال دارویی جامد', nonsterile: 'مایعات غیراستریل', sterile: 'مایعات استریل (تزریقی)' },
  { code: 'tr', solid: 'Katı dozaj formları', nonsterile: 'Steril olmayan sıvılar', sterile: 'Steril sıvılar (enjeksiyon)' },
  { code: 'es', solid: 'Formas farmacéuticas sólidas', nonsterile: 'Líquidos no estériles', sterile: 'Líquidos estériles (inyectables)' },
  { code: 'fr', solid: 'Formes pharmaceutiques solides', nonsterile: 'Liquides non stériles', sterile: 'Liquides stériles (injectables)' }
];
const types = ['solid', 'nonsterile', 'sterile'];

test.describe('FCM/CMO browser verification on the current rebuilt route', () => {
  test('switches document language and updates all three HTML/RTF download destinations', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    const section = page.locator('#fcm-downloads');
    await expect(section).toBeVisible();
    const language = section.locator('select[aria-label="Document language"]');
    await expect(language).toHaveValue('en');

    for (const locale of languages) {
      await language.selectOption(locale.code);
      for (const type of types) {
        const card = section.locator('#download-' + type);
        await expect(card.locator('h3')).toHaveText(locale[type]);
        const links = card.locator('.download-actions a');
        await expect(links).toHaveCount(2);
        await expect(links.nth(0)).toHaveAttribute('href', '/downloads/fcm-cmo/' + type + '-' + locale.code + '.html');
        await expect(links.nth(1)).toHaveAttribute('href', '/downloads/fcm-cmo/' + type + '-' + locale.code + '.rtf');
      }
    }
  });

  test('downloads all 15 localized HTML questionnaires and verifies they are printable standalone documents', async ({ page }, testInfo) => {
    await page.goto('/contract-manufacturing.html');
    const section = page.locator('#fcm-downloads');
    const language = section.locator('select[aria-label="Document language"]');

    for (const locale of languages) {
      await language.selectOption(locale.code);
      for (const type of types) {
        const downloadPromise = page.waitForEvent('download');
        await section.locator('#download-' + type + ' a[href$=".html"]').click();
        const download = await downloadPromise;
        const outputPath = testInfo.outputPath(type + '-' + locale.code + '.html');
        await download.saveAs(outputPath);
        const document = await fs.readFile(outputPath, 'utf8');
        expect(document).toContain('<html lang="' + locale.code + '"');
        expect(document.includes('@media print')).toBe(true);
        expect(['<form', '<input', '<textarea', '<select'].some(tag => document.toLowerCase().includes(tag))).toBe(false);
      }
    }
  });

  test('exposes the online form and dynamic fields for solid, non-sterile liquid and sterile products', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    const form = page.locator('#fcmForm');
    await expect(form).toBeVisible();
    const type = page.locator('#fcmType');
    const fields = page.locator('#fcmFields');

    await type.selectOption('solid');
    await expect(fields.locator('[name="granulation"]')).toHaveCount(1);
    await expect(fields.locator('[name="capsule"]')).toHaveCount(1);

    await type.selectOption('liquid');
    await expect(fields.locator('[name="packVolume"]')).toHaveCount(1);
    await expect(fields.locator('[name="closure"]')).toHaveCount(1);
    await expect(fields.locator('[name="granulation"]')).toHaveCount(0);

    await type.selectOption('sterile');
    await expect(fields.locator('[name="process"][value="aseptic"]')).toHaveCount(1);
    await expect(fields.locator('[name="process"][value="terminal"]')).toHaveCount(1);
    await expect(fields.locator('[name="autoclave"]')).toHaveCount(1);
    await expect(fields.locator('[name="ampvol"]')).toHaveCount(1);
  });

  test('provides an EN/FA/TR online-form language switch', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    const language = page.locator('#fcmLang');
    await expect(language).toBeVisible();

    await language.selectOption('fa');
    await expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search).toBe('/contract-manufacturing.html?lang=fa');
    await expect(page.locator('#fcm-cmo-forms h2')).toHaveText('فرم‌های درخواست تولید قراردادی');

    await language.selectOption('tr');
    await expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search).toBe('/tr/contract-manufacturing.html');
    await expect(page.locator('#fcm-cmo-forms h2')).toHaveText('Fason Üretim Talep Formları');
  });

  test('submits the online FCM/CMO form to a complete info@niaznet.net mailto draft', async ({ page }) => {
    await page.route('**/assets/js/fcm-cmo-forms.js', async route => {
      const response = await route.fetch();
      const original = await response.text();
      const assignment = "window.location.href='mailto:info@niaznet.net?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)";
      const captured = "window.__niaznetCapturedMailto='mailto:info@niaznet.net?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)";
      expect(original.split(assignment)).toHaveLength(2);
      await route.fulfill({ response, body: original.replace(assignment, captured) });
    });

    await page.goto('/contract-manufacturing.html');
    const form = page.locator('#fcmForm');
    await expect(form).toBeVisible();
    await form.locator('input[name="company"]').fill('NIAZNET_TEST_COMPANY');
    await form.locator('input[name="contact"]').fill('NIAZNET_TEST_CONTACT');
    await form.locator('input[name="email"]').fill('fcm-test@example.com');
    await form.locator('input[name="product"]').fill('NIAZNET_TEST_PRODUCT');
    await form.locator('input[name="consent"]').check();
    await form.locator('button[type="submit"]').click();

    const mailto = await page.evaluate(() => window.__niaznetCapturedMailto);
    expect(mailto.startsWith('mailto:info@niaznet.net?')).toBe(true);
    const query = new URL(mailto).searchParams;
    expect(query.get('subject')).toContain('FCM & CMO Enquiry');
    expect(query.get('body')).toContain('Company name: NIAZNET_TEST_COMPANY');
    expect(query.get('body')).toContain('Contact person: NIAZNET_TEST_CONTACT');
    expect(query.get('body')).toContain('Business email: fcm-test@example.com');
    expect(query.get('body')).toContain('Product name: NIAZNET_TEST_PRODUCT');
  });

  test('provides a print action for the online FCM/CMO form', async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => { window.__fcmPrintCalled = true; };
    });
    await page.goto('/contract-manufacturing.html');
    await page.locator('#fcmPrint').click();
    expect(await page.evaluate(() => window.__fcmPrintCalled)).toBe(true);
  });

  test('downloads editable HTML with actual form controls, not only a static printable questionnaire', async ({ page }, testInfo) => {
    await page.goto('/contract-manufacturing.html');
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#download-solid a[href$=".html"]').click();
    const download = await downloadPromise;
    const outputPath = testInfo.outputPath('solid-editable.html');
    await download.saveAs(outputPath);
    const document = await fs.readFile(outputPath, 'utf8');
    expect(['<form', '<input', '<textarea', '<select'].some(tag => document.toLowerCase().includes(tag))).toBe(true);
  });
});
