const { test, expect } = require('@playwright/test');

const scenarios = [
  {
    name: 'English Contact',
    url: '/contact.html',
    locale: 'en',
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
    requiredCount: 4,
    selectOptions: 5
  }
];

for (const scenario of scenarios) {
  test(\`\${scenario.name}: renders localized fields and validates browser input\`, async ({ page }) => {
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
