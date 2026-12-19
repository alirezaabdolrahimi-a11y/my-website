const { test, expect } = require('@playwright/test');

const scenarios = [
  {
    name: 'English Contact',
    url: '/contact.html',
    locale: 'en',
    bodyFieldNames: ["Full name","Company","Job title / Position","Phone / WhatsApp","Business email","Request type","Request details"],
    labels: [
      'Full name *',
      'Company',
      'Job title / Position',
      'Phone / WhatsApp',
      'Business email *',
      'Request type',
      'Request details *'
    ],
    requiredCount: 3,
    selectOptions: 8
  },
  {
    name: 'English Become Our Partner',
    url: '/become-our-partner.html',
    locale: 'en',
    bodyFieldNames: ["Full name","Company","Job title / Position","Phone / WhatsApp","Business email","Partner type","Product or service","Target market","Partnership proposal"],
    labels: [
      'Full name *',
      'Company *',
      'Job title / Position',
      'Phone / WhatsApp *',
      'Business email *',
      'Partner type',
      'Product or service',
      'Target market',
      'Partnership proposal *'
    ],
    requiredCount: 5,
    selectOptions: 5
  },
  {
    name: 'Turkish Contact',
    url: '/tr/contact.html',
    locale: 'tr',
    bodyFieldNames: ["Ad Soyad","Şirket","Görev / Pozisyon","Telefon / WhatsApp","İş e-postası","Talep türü","Talep ayrıntıları"],
    labels: [
      'Ad Soyad *',
      'Şirket',
      'Görev / Pozisyon',
      'Telefon / WhatsApp',
      'İş e-postası *',
      'Talep türü',
      'Talep ayrıntıları *'
    ],
    requiredCount: 3,
    selectOptions: 8
  },
  {
    name: 'Turkish Become Our Partner',
    url: '/tr/become-our-partner.html',
    locale: 'tr',
    bodyFieldNames: ["Ad Soyad","Şirket","Görev / Pozisyon","Telefon / WhatsApp","İş e-postası","İş ortağı türü","Ürün veya hizmet","Hedef pazar","İş birliği önerisi"],
    labels: [
      'Ad Soyad *',
      'Şirket *',
      'Görev / Pozisyon',
      'Telefon / WhatsApp *',
      'İş e-postası *',
      'İş ortağı türü',
      'Ürün veya hizmet',
      'Hedef pazar',
      'İş birliği önerisi *'
    ],
    requiredCount: 5,
    selectOptions: 5
  },
  {
    name: 'Persian Contact query mode',
    url: '/rebuild/?page=%2Ffa%2Fcontact.html',
    locale: 'fa',
    bodyFieldNames: ["نام و نام خانوادگی","شرکت","سمت","تلفن","ایمیل کاری","نوع درخواست","شرح درخواست"],
    labels: [
      'نام و نام خانوادگی',
      'نام شرکت',
      'سمت / عنوان شغلی',
      'تلفن / واتساپ',
      'ایمیل کاری',
      'نوع درخواست',
      'شرح درخواست'
    ],
    requiredCount: 3,
    selectOptions: 8
  },
  {
    name: 'Persian Become Our Partner query mode',
    url: '/rebuild/?page=%2Ffa%2Fbecome-our-partner.html',
    locale: 'fa',
    bodyFieldNames: ["نام و نام خانوادگی","شرکت","سمت","تلفن","ایمیل کاری","نوع شریک","محصول یا خدمت","بازار هدف","پیشنهاد همکاری"],
    labels: [
      'نام و نام خانوادگی',
      'نام شرکت',
      'سمت / عنوان شغلی',
      'تلفن / واتساپ',
      'ایمیل کاری',
      'نوع همکاری',
      'محصول یا خدمت',
      'بازار هدف',
      'پیشنهاد همکاری'
    ],
    requiredCount: 5,
    selectOptions: 5
  }
];

for (const scenario of scenarios) {
  test(scenario.name + ': submit prepares the complete info@niaznet.net email draft', async ({ page }) => {
    // Keep the production submit handler intact, but capture its final mailto target
    // instead of handing control to an operating-system email application in CI.
    const captureMailto = async route => {
      const response = await route.fetch();
      const original = await response.text();
      const assignment = "window.location.href = 'mailto:info@niaznet.net?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);";
      const captured = "window.__niaznetCapturedMailto = 'mailto:info@niaznet.net?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);";
      const parts = original.split(assignment);
      if (parts.length === 2) {
        await route.fulfill({ response, body: original.replace(assignment, captured) });
      } else {
        await route.fulfill({ response });
      }
    };
    await page.route('**/site-shell.js', captureMailto);
    await page.route('**/rebuild/site.js', captureMailto);

    await page.goto(scenario.url);
    const form = page.locator('form#enquiry-form');
    await expect(form).toBeVisible();

    for (const input of await form.locator('input:not([type="hidden"])').all()) {
      const type = await input.getAttribute('type');
      await input.fill(type === 'email' ? 'contact@example.com' : 'MAILTO_INPUT_SENTINEL');
    }
    for (const select of await form.locator('select').all()) {
      await select.selectOption({ index: 0 });
    }
    for (const textarea of await form.locator('textarea').all()) {
      await textarea.fill('MAILTO_BODY_SENTINEL');
    }

    await form.locator('button[type="submit"]').click();

    const mailto = await page.evaluate(() => window.__niaznetCapturedMailto);
    expect(mailto).toMatch(/^mailto:info@niaznet\.net\?/);
    const query = new URL(mailto).searchParams;
    expect(query.get('subject')).toMatch(/^NIAZ NET — /);
    const body = query.get('body') || '';
    expect(body.split('\n').map(line => line.split(': ')[0])).toEqual(scenario.bodyFieldNames);
    expect(body).toContain('contact@example.com');
    expect(body).toContain('MAILTO_INPUT_SENTINEL');
    expect(body).toContain('MAILTO_BODY_SENTINEL');
  });
}

for (const scenario of scenarios) {
  test(scenario.name + ': renders localized fields and validates browser input', async ({ page }) => {
    await page.goto(scenario.url);

    await expect(page.locator('html')).toHaveAttribute('lang', scenario.locale);
    const form = page.locator('form#enquiry-form');
    await expect(form).toBeVisible();

    const labels = await form.locator('.form-field label').allTextContents();
    expect(labels).toEqual(scenario.labels);

    await expect(form.locator('input[type="email"]')).toHaveCount(1);
    await expect(form.locator('select')).toHaveCount(1);
    await expect(form.locator('select option')).toHaveCount(scenario.selectOptions);
    await expect(form.locator('textarea')).toHaveCount(1);
    await expect(form.locator('input[required], select[required], textarea[required]'))
      .toHaveCount(scenario.requiredCount);

    expect(await form.evaluate(element => element.checkValidity())).toBe(false);

    for (const input of await form.locator('input').all()) {
      const type = await input.getAttribute('type');
      await input.fill(type === 'email' ? 'contact@example.com' : 'Test value');
    }
    for (const select of await form.locator('select').all()) {
      await select.selectOption({ index: 0 });
    }
    for (const textarea of await form.locator('textarea').all()) {
      await textarea.fill('Browser test enquiry details.');
    }

    expect(await form.evaluate(element => element.checkValidity())).toBe(true);

    await form.locator('input[type="email"]').fill('not-an-email');
    expect(await form.evaluate(element => element.checkValidity())).toBe(false);

    await form.locator('input[type="email"]').fill('contact@example.com');
    expect(await form.evaluate(element => element.checkValidity())).toBe(true);
  });
}

test('Turkish contact and partner forms preserve responsive layout at desktop, tablet and mobile widths', async ({ page }, testInfo) => {
  const viewports = [
    ['desktop', 1440, 2],
    ['tablet', 820, 2],
    ['mobile', 390, 1]
  ];

  for (const [pageName, route] of [
    ['contact', '/tr/contact.html'],
    ['partner', '/tr/become-our-partner.html']
  ]) {
    for (const [size, width, expectedColumns] of viewports) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/rebuild/?page=' + encodeURIComponent(route));

      const form = page.locator('form#enquiry-form');
      await expect(form).toBeVisible();
      const layout = await form.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        const fields = [...element.querySelectorAll('input, select, textarea')].map(field => {
          const rect = field.getBoundingClientRect();
          return { left: rect.left, right: rect.right };
        });
        return {
          columns: getComputedStyle(element).gridTemplateColumns.split(' ').length,
          left: bounds.left,
          right: bounds.right,
          fields
        };
      });

      expect(layout.columns, pageName + ' form columns at ' + size).toBe(expectedColumns);
      expect(layout.left, pageName + ' form left edge at ' + size).toBeGreaterThanOrEqual(0);
      expect(layout.right, pageName + ' form right edge at ' + size).toBeLessThanOrEqual(width + 0.5);
      for (const field of layout.fields) {
        expect(field.left, pageName + ' field left edge at ' + size).toBeGreaterThanOrEqual(layout.left - 0.5);
        expect(field.right, pageName + ' field right edge at ' + size).toBeLessThanOrEqual(layout.right + 0.5);
      }

      await page.screenshot({
        path: testInfo.outputPath('turkish-' + pageName + '-' + size + '.png'),
        fullPage: true
      });
    }
  }
});
