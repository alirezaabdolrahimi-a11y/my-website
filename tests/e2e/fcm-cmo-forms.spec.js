const { test, expect } = require('@playwright/test');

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

  test('opens all 15 localized HTML questionnaires and verifies they are printable standalone documents', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    const section = page.locator('#fcm-downloads');

    for (const locale of languages) {
      for (const type of types) {
        await section.locator('select[aria-label="Document language"]').selectOption(locale.code);
        const link = section.locator('#download-' + type + ' a[href$=".html"]');
        const href = await link.getAttribute('href');
        await Promise.all([
          page.waitForURL(url => url.pathname === href),
          link.click()
        ]);
        const document = await page.content();
        expect(document).toContain('<html lang="' + locale.code + '"');
        expect(document).toContain('@media print');
        expect(/<(form|input|textarea|select)\b/i.test(document)).toBe(false);
        await page.goBack();
        await expect(page.locator('#fcm-downloads')).toBeVisible();
      }
    }
  });

  test('exposes the online form and category-specific dynamic fields', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    const form = page.locator('#fcmForm');
    await expect(form).toBeVisible();
    const type = page.locator('#fcmType');
    const fields = page.locator('#fcmFields');

    await type.selectOption('solid');
    await expect(fields.locator('[name="granulation"]')).toHaveCount(2);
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

  test('provides an EN/FA/TR online-form language switch with correct document direction', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    const language = page.locator('#fcmLang');
    await expect(language).toBeVisible();

    await language.selectOption('fa');
    await expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search).toBe('/contract-manufacturing.html?lang=fa');
    await expect(page.locator('#fcm-cmo-forms h2')).toHaveText('فرم‌های درخواست تولید قراردادی');
    await expect(page.locator('#fcm-cmo-forms')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('#fcm-cmo-forms')).toHaveAttribute('dir', 'rtl');

    await language.selectOption('tr');
    await expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search).toBe('/tr/contract-manufacturing.html');
    await expect(page.locator('#fcm-cmo-forms h2')).toHaveText('Fason Üretim Talep Formları');
    await expect(page.locator('#fcm-cmo-forms')).toHaveAttribute('lang', 'tr');
    await expect(page.locator('#fcm-cmo-forms')).toHaveAttribute('dir', 'ltr');
  });

  test('submits the online FCM/CMO form to a complete info@niaznet.net mailto draft', async ({ page }) => {
    await page.route('**/assets/js/fcm-cmo-forms.js', async route => {
      const response = await route.fetch();
      const original = await response.text();
      const assignment = "window.location.href='mailto:info@niaznet.net?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.join(";
      const captured = "window.__niaznetCapturedMailto='mailto:info@niaznet.net?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.join(";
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
    const stylesheet = page.locator('link[rel="stylesheet"][href="/assets/css/fcm-cmo-downloads.css"]');
    await expect(stylesheet).toHaveCount(1);
    const printCss = await page.evaluate(() => {
      const sheet = [...document.styleSheets].find(item => item.href?.endsWith('/assets/css/fcm-cmo-downloads.css'));
      return sheet ? [...sheet.cssRules].map(rule => rule.cssText).join('\\n') : '';
    });
    expect(printCss).toContain('@media print');
    expect(printCss).toContain('#fcm-cmo-forms');
    expect(printCss).toContain('visibility: visible');
    await page.locator('#fcmPrint').click();
    expect(await page.evaluate(() => window.__fcmPrintCalled)).toBe(true);
  });

  test('downloads editable HTML forms with real controls for all three product categories', async ({ page }) => {
    await page.goto('/contract-manufacturing.html');
    await expect(page.locator('#fcmForm')).toBeVisible();

    const cases = [
      { type: 'solid', filename: 'FCM-CMO-Solid-en.html', fields: ['name="company"', 'name="product"', 'name="capsule"'] },
      { type: 'liquid', filename: 'FCM-CMO-Non-Sterile-Liquids-en.html', fields: ['name="packVolume"', 'name="closure"'] },
      { type: 'sterile', filename: 'FCM-CMO-Sterile-Liquids-en.html', fields: ['name="autoclave"', 'name="ampvol"'] }
    ];

    for (const item of cases) {
      await page.locator('#fcmType').selectOption(item.type);
      const downloadPromise = page.waitForEvent('download');
      await page.locator('#fcmDownload').click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toBe(item.filename);

      const stream = await download.createReadStream();
      let document = '';
      for await (const chunk of stream) document += chunk.toString();
      expect(document).toContain('<html lang="en"');
      expect(document).toContain('This offline form does not submit information automatically');
      expect(document).toContain('@media print');
      for (const field of item.fields) expect(document).toContain(field);
      expect(/<(input|textarea)\b/i.test(document)).toBe(true);
      expect(/<button\b/i.test(document)).toBe(false);
      expect(/<(input|textarea|select)\b[^>]*\srequired(?:\s|=|>)/i.test(document)).toBe(false);
    }
  });
});
