const { test, expect } = require('@playwright/test');

const localeRoutes = [
  { name: 'English', path: '/' },
  { name: 'Persian', path: '/fa/' },
  { name: 'Turkish', path: '/tr/' }
];

for (const locale of localeRoutes) {
  test(`${locale.name} homepage responds and renders`, async ({ page }) => {
    const response = await page.goto(locale.path);
    expect(response, `No HTTP response for ${locale.path}`).not.toBeNull();
    expect(response.status(), `${locale.path} returned an unsuccessful status`).toBeLessThan(400);
    await expect(page.locator('body')).toBeVisible();
    await expect(page).toHaveTitle(/\S+/);
  });
}

test('homepage has no uncaught JavaScript errors during initial load', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(pageErrors).toEqual([]);
});

test('Persian homepage is rendered by the unified site renderer', async ({ page }) => {
  await page.goto('/fa/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.hero h1')).toHaveText('شریک توسعه کسب‌وکار جهانی شما');
  await expect(page.locator('.language-select')).toHaveValue('fa');
});


test('Persian translation runtime handles dynamic content without rescanning the full page', async ({ page }) => {
  await page.addInitScript(() => {
    const originalCreateTreeWalker = document.createTreeWalker.bind(document);
    window.__faBodyTreeWalkerCalls = 0;
    document.createTreeWalker = function (root, ...args) {
      if (root === document.body) window.__faBodyTreeWalkerCalls += 1;
      return originalCreateTreeWalker(root, ...args);
    };
  });

  await page.goto('/?lang=fa');
  await page.setContent('<!doctype html><html lang="en"><head><title>Translation test</title></head><body><nav><a class="lang" href="/">EN</a></nav><main><p>About Us</p></main></body></html>');
  await page.addScriptTag({ url: '/fa-translation.js' });
  await page.waitForFunction(() => document.documentElement.dataset.faTranslationRuntimeLoaded === 'true');
  await page.waitForFunction(() => window.__faBodyTreeWalkerCalls === 1);

  await page.evaluate(() => {
    const container = document.createElement('div');
    container.id = 'fa-dynamic-translation-test';

    const link = document.createElement('a');
    link.href = '/about.html';
    link.textContent = 'Contact Our Team';

    const button = document.createElement('button');
    button.setAttribute('aria-label', 'Home');

    container.append(link, button);
    document.body.append(container);
  });

  const link = page.locator('#fa-dynamic-translation-test a');
  const button = page.locator('#fa-dynamic-translation-test button');
  await expect(link).toHaveText('تماس با تیم ما');
  await expect(link).toHaveAttribute('href', '/fa/about.html');
  await expect(button).toHaveAttribute('aria-label', 'صفحه اصلی');

  await link.evaluate(element => element.setAttribute('href', '/contact.html'));
  await button.evaluate(element => element.setAttribute('aria-label', 'Contact'));
  await expect(link).toHaveAttribute('href', '/contact.html?lang=fa');
  await expect(button).toHaveAttribute('aria-label', 'تماس با ما');

  await page.evaluate(() => document.body.appendChild(document.createTextNode('Contact Our Team')));
  await expect.poll(() => page.evaluate(() => document.body.lastChild.nodeValue)).toBe('تماس با تیم ما');

  expect(await page.evaluate(() => window.__faBodyTreeWalkerCalls)).toBe(1);
});


test('Persian project details translate all dynamic project text', async ({ page }) => {
  const projects = [
    { title: 'Sports Nutrition Brands', description: 'Commercial agreements with sports-nutrition supplement brands.' },
    { title: 'Infant Formula Manufacturers', description: 'Agreements with infant-formula manufacturers.' },
    { title: 'Infant Formula Production Lines', description: 'Projects involving manufacturers of infant-formula production lines.' },
    { title: 'Botulinum Toxin & Dermal Fillers', description: 'Agreements with manufacturers of botulinum toxin and dermal filler products.' },
    { title: 'CBD_NON THC Products', description: 'Commercial agreements with CBD_NON THC manufacturers.' },
    { title: 'Vitamin Supplements', description: 'An agreement with a vitamin-supplement manufacturer.' },
    { title: 'Medical Devices', description: 'Agreements with medical-device manufacturers.' },
    { title: 'Dog Food', description: 'An agreement with a dog-food manufacturer.' },
    { title: 'Industrial Production Lines', description: 'Projects with industrial production-line manufacturers.' },
    { title: 'CMO Project — Africa', description: 'Contract manufacturing for one brand across four products for the African market.' },
    { title: 'CMO Project — CIS', description: 'Contract manufacturing for one brand across four products for CIS markets.' },
    { title: 'CMO Pilot — Africa', description: 'Pilot / trial-stage project for one brand covering 300 products. Operations are expected to launch soon.' }
  ];
  const suffix = ' NIAZ NET coordinates relevant commercial discussions, partner introductions and project follow-up. Specific product, supplier, manufacturing, regulatory and market details are confirmed with the responsible parties for each opportunity.';

  await page.goto('/project-details.html?lang=fa');
  await page.addScriptTag({ url: '/fa-translation-runtime.js' });
  await page.waitForFunction(() => document.documentElement.dataset.faTranslationRuntimeLoaded === 'true');
  await page.evaluate(({ projects, suffix }) => {
    const container = document.createElement('section');
    container.id = 'fa-project-detail-regression';
    for (const project of projects) {
      const title = document.createElement('h3');
      title.className = 'project-title';
      title.textContent = project.title;
      const description = document.createElement('p');
      description.className = 'project-description';
      description.textContent = project.description;
      const longDescription = document.createElement('p');
      longDescription.className = 'project-long-description';
      longDescription.textContent = project.description + suffix;
      container.append(title, description, longDescription);
    }
    document.body.append(container);
  }, { projects, suffix });

  const titles = page.locator('#fa-project-detail-regression .project-title');
  const descriptions = page.locator('#fa-project-detail-regression .project-description');
  const longDescriptions = page.locator('#fa-project-detail-regression .project-long-description');
  await expect(titles).toHaveCount(12);
  await expect(descriptions).toHaveCount(12);
  await expect(longDescriptions).toHaveCount(12);
  for (let i = 0; i < 12; i++) {
    await expect(titles.nth(i)).toHaveText(/[\u0600-\u06FF]/);
    await expect(descriptions.nth(i)).toHaveText(/[\u0600-\u06FF]/);
    await expect(longDescriptions.nth(i)).toHaveText(/[\u0600-\u06FF]/);
    await expect(longDescriptions.nth(i)).not.toContainText('NIAZ NET coordinates relevant commercial discussions');
  }
});

test('Persian legacy runtime localizes accessibility labels and descriptions', async ({ page }) => {
  await page.goto('/?lang=fa');
  await page.setContent('<!doctype html><html lang="en"><head><title>Accessibility translation test</title></head><body><button id="fa-accessibility-test" aria-label="Niaz Net Tehran home" aria-description="LinkedIn profile URL not yet provided">Home</button></body></html>');
  await page.addScriptTag({ url: '/fa-translation.js' });
  await page.waitForFunction(() => document.documentElement.dataset.faTranslationRuntimeLoaded === 'true');

  const control = page.locator('#fa-accessibility-test');
  await expect(control).toHaveAttribute('aria-label', 'صفحه اصلی نیازنت تهران');
  await expect(control).toHaveAttribute('aria-description', 'نشانی پروفایل لینکدین هنوز ارائه نشده است');

  await control.evaluate(element => element.setAttribute('aria-description', 'Instagram profile URL not yet provided'));
  await expect(control).toHaveAttribute('aria-description', 'نشانی پروفایل اینستاگرام هنوز ارائه نشده است');
});
