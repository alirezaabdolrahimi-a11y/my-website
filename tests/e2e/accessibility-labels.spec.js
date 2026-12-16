const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const locales = [
  { lang: 'en', route: '/', file: 'index.html', open: 'Open navigation', close: 'Close navigation', language: 'Language', slideshow: 'slideshow', dots: 'Slideshow navigation', show: 'Show slide', essential: 'Essential pages', whatsapp: 'WhatsApp' },
  { lang: 'fa', route: '/fa/', file: 'fa/index.html', open: 'باز کردن منو', close: 'بستن منو', language: 'زبان', slideshow: 'اسلایدشو', dots: 'کنترل اسلایدها', show: 'نمایش اسلاید', essential: 'صفحات اصلی', whatsapp: 'واتساپ' },
  { lang: 'tr', route: '/tr/', file: 'tr/index.html', open: 'Menüyü aç', close: 'Menüyü kapat', language: 'Dil', slideshow: 'slayt gösterisi', dots: 'Slayt gösterisi denetimleri', show: 'Slaytı göster', essential: 'Temel sayfalar', whatsapp: 'WhatsApp' },
  { lang: 'es', route: '/es/', file: 'es/index.html', open: 'Abrir navegación', close: 'Cerrar navegación', language: 'Idioma', slideshow: 'presentación de diapositivas', dots: 'Controles de diapositivas', show: 'Mostrar diapositiva', essential: 'Páginas esenciales', whatsapp: 'WhatsApp' },
  { lang: 'fr', route: '/fr/', file: 'fr/index.html', open: 'Ouvrir la navigation', close: 'Fermer la navigation', language: 'Langue', slideshow: 'diaporama', dots: 'Commandes du diaporama', show: 'Afficher la diapositive', essential: 'Pages essentielles', whatsapp: 'WhatsApp' }
];

const aboutPages = [
  { lang: 'en', route: '/about.html', file: 'about.html', slideshow: 'slideshow', dots: 'Slideshow navigation', show: 'Show slide' },
  { lang: 'tr', route: '/tr/about.html', file: 'tr/about.html', slideshow: 'slayt gösterisi', dots: 'Slayt gösterisi denetimleri', show: 'Slaytı göster' },
  { lang: 'fa', route: '/fa/about.html', file: 'fa/about.html', slideshow: 'اسلایدشو', dots: 'کنترل اسلایدها', show: 'نمایش اسلاید' }
];

test('pre-rendered navigation, language, WhatsApp and no-script labels are localized in all five locales', async () => {
  const root = path.resolve(__dirname, '../..');
  for (const locale of locales) {
    const html = fs.readFileSync(path.join(root, locale.file), 'utf8');
    expect(html, locale.file).toContain('aria-label="' + locale.open + '"');
    expect(html, locale.file).toContain('aria-label="' + locale.language + '"');
    expect(html, locale.file).toContain('aria-label="' + locale.whatsapp + '"');
    expect(html, locale.file).toContain('aria-label="' + locale.essential + '"');
    if (locale.lang !== 'en') {
      expect(html).not.toContain('aria-label="Open navigation"');
      expect(html).not.toContain('aria-label="Language"');
      expect(html).not.toContain('aria-label="Essential pages"');
    }
  }
});

test('pre-rendered slideshow labels and slide controls are localized in EN, TR and FA', async () => {
  const root = path.resolve(__dirname, '../..');
  for (const locale of aboutPages) {
    const html = fs.readFileSync(path.join(root, locale.file), 'utf8');
    expect(html, locale.file).toContain(locale.slideshow);
    expect(html, locale.file).toContain('aria-label="' + locale.dots + '"');
    expect(html, locale.file).toContain('aria-label="' + locale.show + ' 1"');
  }
});

test('runtime navigation and slideshow labels remain localized after JavaScript renders the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const locale of locales) {
    await page.goto('/rebuild/?page=' + encodeURIComponent(locale.route));
    await expect(page.locator('html')).toHaveAttribute('lang', locale.lang);
    const toggle = page.locator('.nav-toggle');
    await expect(toggle).toHaveAttribute('aria-label', locale.open);
    await expect(page.locator('.language-select')).toHaveAttribute('aria-label', locale.language);
    await expect(page.locator('.whatsapp-float')).toHaveAttribute('aria-label', locale.whatsapp);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', locale.close);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', locale.open);
  }

  for (const locale of aboutPages) {
    await page.goto('/rebuild/?page=' + encodeURIComponent(locale.route));
    const slideshow = page.locator('.about-hero-showcase');
    await expect(slideshow).toHaveAttribute('aria-label', new RegExp(locale.slideshow + '$'));
    await expect(slideshow.locator('.slide-dots')).toHaveAttribute('aria-label', locale.dots);
    await expect(slideshow.locator('.slide-dot').first()).toHaveAttribute('aria-label', locale.show + ' 1');
  }
});
