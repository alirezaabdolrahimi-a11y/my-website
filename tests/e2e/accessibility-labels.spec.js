const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const locales = [
  { lang: 'en', route: '/', file: 'index.html', open: 'Open navigation', close: 'Close navigation', language: 'Language', slideshow: 'slideshow', dots: 'Slideshow navigation', show: 'Show slide', essential: 'Essential pages', whatsapp: 'WhatsApp', services: 'Our Services', downloadLanguage: 'Document language' },
  { lang: 'fa', route: '/fa/', file: 'fa/index.html', open: 'باز کردن منو', close: 'بستن منو', language: 'زبان', slideshow: 'اسلایدشو', dots: 'کنترل اسلایدها', show: 'نمایش اسلاید', essential: 'صفحات اصلی', whatsapp: 'واتساپ', services: 'خدمات ما', downloadLanguage: 'زبان مدرک' },
  { lang: 'tr', route: '/tr/', file: 'tr/index.html', open: 'Menüyü aç', close: 'Menüyü kapat', language: 'Dil', slideshow: 'slayt gösterisi', dots: 'Slayt gösterisi denetimleri', show: 'Slaytı göster', essential: 'Temel sayfalar', whatsapp: 'WhatsApp', services: 'Hizmetlerimiz', downloadLanguage: 'Belge dili' },
  { lang: 'es', route: '/es/', file: 'es/index.html', open: 'Abrir navegación', close: 'Cerrar navegación', language: 'Idioma', slideshow: 'presentación de diapositivas', dots: 'Controles de diapositivas', show: 'Mostrar diapositiva', essential: 'Páginas esenciales', whatsapp: 'WhatsApp', services: 'Nuestros servicios', downloadLanguage: 'Idioma del documento' },
  { lang: 'fr', route: '/fr/', file: 'fr/index.html', open: 'Ouvrir la navigation', close: 'Fermer la navigation', language: 'Langue', slideshow: 'diaporama', dots: 'Commandes du diaporama', show: 'Afficher la diapositive', essential: 'Pages essentielles', whatsapp: 'WhatsApp', services: 'Nos services', downloadLanguage: 'Langue du document' }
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

test('legacy Spanish and French service-detail accessibility descriptions are localized', async ({ page }) => {
  const cases = [
    { slug: 'brand-registration', es: 'Servicios destacados', fr: 'Services à la une', esAlts: ['Productos globales, oportunidades globales', 'Cartera global de productos', 'Soluciones globales de marcas, ingredientes y exportación', 'Adquisición y registro de marcas'], frAlts: ['Produits mondiaux, opportunités mondiales', 'Portefeuille mondial de produits', 'Solutions mondiales de marques, ingrédients et exportation', 'Acquisition et enregistrement de marques'] },
    { slug: 'api-supply', es: 'Presentación de servicios de abastecimiento de API e ingredientes farmacéuticos', fr: 'Diaporama sur l’approvisionnement en API et les ingrédients pharmaceutiques', esAlts: ['Servicios de abastecimiento de ingredientes farmacéuticos', 'Coordinación del suministro farmacéutico', 'Coordinación internacional del abastecimiento farmacéutico'], frAlts: ['Services d’approvisionnement en ingrédients pharmaceutiques', 'Coordination de l’approvisionnement pharmaceutique', 'Coordination de l’approvisionnement pharmaceutique international'] },
    { slug: 'sports-nutrition', es: 'Presentación de nutrición deportiva y suplementos', fr: 'Diaporama sur la nutrition sportive et les compléments', esAlts: ['Productos globales, oportunidades globales', 'Nutrición deportiva', 'Marcas internacionales de nutrición deportiva'], frAlts: ['Produits mondiaux, opportunités mondiales', 'Nutrition sportive', 'Marques internationales de nutrition sportive'], esBrandGrid: 'Espacios reservados para cuatro logotipos de marcas deportivas', frBrandGrid: 'Espaces réservés à quatre logos de marques de nutrition sportive' },
    { slug: 'infant-formula', es: 'Presentación de fórmulas infantiles y nutrición para bebés', fr: 'Présentation des préparations infantiles et de la nutrition des bébés', esAlts: ['Fórmula infantil y nutrición para bebés', 'Presentación de productos de nutrición infantil 1', 'Presentación de productos de nutrición infantil 2', 'Presentación de productos de nutrición infantil 3'], frAlts: ['Préparations infantiles et nutrition des bébés', 'Présentation de produit de nutrition infantile 1', 'Présentation de produit de nutrition infantile 2', 'Présentation de produit de nutrition infantile 3'], esBrandGrid: 'Espacios reservados para cuatro marcas de nutrición infantil o referencias de proyectos', frBrandGrid: 'Espaces réservés à quatre marques de nutrition infantile ou références de projets' },
    { slug: 'cosmoderma', es: 'Cosmoderma (toxina botulínica y rellenos dérmicos) — presentación del servicio', fr: 'Cosmoderma (toxine botulique et produits de comblement) — présentation du service' },
    { slug: 'import-export', es: 'Servicios de importación y exportación — presentación del servicio', fr: 'Services d’importation et d’exportation — présentation du service', esMarkets: 'Páginas de mercados africanos', frMarkets: 'Pages des marchés africains' }
  ];
  for (const locale of [{ lang: 'es' }, { lang: 'fr' }]) {
    for (const item of cases) {
      await page.goto('/?service=' + item.slug);
      await page.setContent('<!doctype html><html lang="' + locale.lang + '"><body><header class="site-header"><a href="#home"></a></header><div id="serviceGrid"></div><main></main><script>window.renderNiazServiceGrid = function () {};</script></body></html>');
      await page.addScriptTag({ url: '/assets/js/localized-homepage.js' });
      await expect(page.locator('main .hero-showcase').first()).toHaveAttribute('aria-label', item[locale.lang]);
      await expect(page.locator('main .hero-actions .btn').first()).toHaveAttribute('aria-label', locale.lang === 'fr' ? 'Retour à tous les services' : 'Volver a todos los servicios');
      const images = page.locator('main .hero-showcase img');
      const expectedAlts = item[locale.lang + 'Alts'];
      if (expectedAlts) {
        await expect(images).toHaveCount(expectedAlts.length);
        for (let index = 0; index < expectedAlts.length; index++) {
          await expect(images.nth(index)).toHaveAttribute('alt', expectedAlts[index]);
        }
      } else {
        const imageCount = await images.count();
        const visualLabel = locale.lang === 'fr' ? 'visuel du service' : 'visual del servicio';
        for (let index = 0; index < imageCount; index++) {
          const alt = await images.nth(index).getAttribute('alt');
          const serviceName = item[locale.lang].replace(locale.lang === 'fr' ? ' — présentation du service' : ' — presentación del servicio', '');
          expect(alt).toBe(serviceName + ' — ' + visualLabel + ' ' + (index + 1));
        }
      }
      if (item[locale.lang + 'BrandGrid']) {
        await expect(page.locator('main .sports-brand-grid')).toHaveAttribute('aria-label', item[locale.lang + 'BrandGrid']);
      }
      if (item[locale.lang + 'Markets']) {
        await expect(page.locator('main .project-grid')).toHaveAttribute('aria-label', item[locale.lang + 'Markets']);
      }
    }
  }
});

test('infant-formula brand network heading and accessible name match the page language', async ({ page }) => {
  const cases = [
    { route: '/infant-formula.html', heading: 'Selected Brands, Technology & Supply Experience' },
    { route: '/fa/infant-formula.html', heading: 'برندهای منتخب، فناوری و تجربه تأمین' },
    { route: '/tr/infant-formula.html', heading: 'Seçilmiş Markalar, Teknoloji ve Tedarik Deneyimi' }
  ];
  for (const locale of cases) {
    await page.goto('/rebuild/?page=' + encodeURIComponent(locale.route));
    const section = page.locator('.niaz-brand-network');
    await expect(section.locator('h2')).toHaveText(locale.heading);
    await expect(section.locator('.sports-brand-grid')).toHaveAttribute('aria-label', locale.heading);
  }
});

test('every published route keeps shared accessibility labels and slideshow controls in its page language', async ({ page }) => {
  const root = path.resolve(__dirname, '../..');
  const records = fs.readFileSync(path.join(root, 'data/live-page-inventory.jsonl'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map(line => JSON.parse(line))
    .filter(record => !record.redirectTo);
  const localeByLanguage = new Map(locales.map(locale => [locale.lang, locale]));

  for (const record of records) {
    const locale = localeByLanguage.get(record.lang);
    expect(locale, record.path).toBeTruthy();

    await page.goto(record.path, { waitUntil: 'commit' });
    await expect(page.locator('html'), record.path).toHaveAttribute('lang', record.lang);
    await expect(page.locator('.nav-toggle'), record.path).toHaveAttribute('aria-label', locale.open);
    await expect(page.locator('.language-select'), record.path).toHaveAttribute('aria-label', locale.language);
    await expect(page.locator('.whatsapp-float'), record.path).toHaveAttribute('aria-label', locale.whatsapp);

    const network = record.network || record.aboutLayout?.network;
    if (network?.locations?.length) {
      const locationNames = network.locations.map(location => Array.isArray(location) ? location[0] : location.name).join(', ');
      await expect(page.locator('.network-map-modern').first(), record.path).toHaveAttribute('aria-label', locationNames);
    }

    const serviceSection = page.locator('.service-section').first();
    if (await serviceSection.count()) {
      await expect(serviceSection, record.path).toHaveAttribute('aria-label', locale.services);
    }

    const downloadLanguage = page.locator('#fcm-downloads select').first();
    if (await downloadLanguage.count()) {
      await expect(downloadLanguage, record.path).toHaveAttribute('aria-label', locale.downloadLanguage);
    }

    const slideshow = page.locator('.hero-showcase').first();
    if (await slideshow.count()) {
      await expect(slideshow, record.path).toHaveAttribute('aria-label', new RegExp(locale.slideshow + '$'));
      await expect(slideshow.locator('.slide-dots'), record.path).toHaveAttribute('aria-label', locale.dots);
      await expect(slideshow.locator('.slide-dot').first(), record.path).toHaveAttribute('aria-label', locale.show + ' 1');
      const heading = (await page.locator('h1').first().innerText()).replace(/\s+/g, ' ').trim();
      const images = slideshow.locator('img');
      for (let index = 0; index < await images.count(); index++) {
        await expect(images.nth(index), record.path + ' slide ' + (index + 1)).toHaveAttribute('alt', heading + ' — ' + (index + 1));
      }
    }
  }
});

test('API catalogue controls expose localized accessible names on every published API route', async ({ page }) => {
  const cases = [
    { route: '/api-supply.html', search: 'Search by product or category', categories: 'All categories', sort: 'Sort: original order' },
    { route: '/fa/api-supply.html', search: 'جست‌وجو بر اساس نام محصول یا دسته', categories: 'همه دسته‌ها', sort: 'مرتب‌سازی: ترتیب اصلی' },
    { route: '/tr/api-supply.html', search: 'Ürün veya kategori ara', categories: 'Tüm kategoriler', sort: 'Sıralama: özgün sıra' }
  ];
  for (const locale of cases) {
    await page.goto('/rebuild/?page=' + encodeURIComponent(locale.route));
    const controls = page.locator('.api-tools');
    await expect(controls.locator('input[type="search"]')).toHaveAttribute('aria-label', locale.search);
    await expect(controls.locator('select').nth(0)).toHaveAttribute('aria-label', locale.categories);
    await expect(controls.locator('select').nth(1)).toHaveAttribute('aria-label', locale.sort);
  }
});

test('all remaining localized service slideshows expose localized group and image descriptions', async ({ page }) => {
  const services = [
    { slug: 'medical-devices', es: 'Dispositivos médicos y equipos sanitarios', fr: 'Dispositifs médicaux et équipements de santé' },
    { slug: 'cbd-products', es: 'Productos de CBD sin THC', fr: 'Produits CBD sans THC' },
    { slug: 'exclusive-agency', es: 'Representación exclusiva', fr: 'Représentation exclusive' },
    { slug: 'business-development', es: 'Desarrollo empresarial', fr: 'Développement commercial' },
    { slug: 'chamber-of-commerce', es: 'Cámara de comercio privada', fr: 'Chambre de commerce privée' },
    { slug: 'market-entry', es: 'Estrategia y soluciones de entrada al mercado', fr: 'Stratégie et solutions d’entrée sur le marché' },
    { slug: 'licensing-partnerships', es: 'Licencias y alianzas estratégicas', fr: 'Licences et partenariats stratégiques' },
    { slug: 'pharmaceutical-products', es: 'Productos farmacéuticos terminados', fr: 'Produits pharmaceutiques finis' },
    { slug: 'product-registration', es: 'Registro de productos y coordinación de expedientes', fr: 'Enregistrement des produits et coordination des dossiers' },
    { slug: 'regulatory-affairs', es: 'Asuntos regulatorios y cumplimiento', fr: 'Affaires réglementaires et conformité' },
    { slug: 'contract-manufacturing', es: 'Fabricación por contrato (FCM y CMO)', fr: 'Fabrication à façon (FCM et CMO)' },
    { slug: 'technology-transfer', es: 'Transferencia de tecnología y producción local', fr: 'Transfert de technologie et production locale' },
    { slug: 'international-business-development', es: 'Desarrollo empresarial internacional', fr: 'Développement commercial international' },
    { slug: 'supply-chain-solutions', es: 'Soluciones de cadena de suministro', fr: 'Solutions de chaîne d’approvisionnement' },
    { slug: 'private-label', es: 'Marca propia y desarrollo de marca', fr: 'Marque de distributeur et développement de marque' },
    { slug: 'pet-food', es: 'Alimentación y nutrición animal', fr: 'Alimentation et nutrition animales' },
    { slug: 'nutraceuticals', es: 'Nutracéuticos y productos de bienestar', fr: 'Nutraceutiques et produits de bien-être' }
  ];
  const locales = [
    { lang: 'es', slideshow: 'presentación del servicio', visual: 'visual del servicio' },
    { lang: 'fr', slideshow: 'présentation du service', visual: 'visuel du service' }
  ];

  for (const locale of locales) {
    for (const service of services) {
      await page.goto('/?service=' + service.slug);
      await page.setContent('<!doctype html><html><body><header class="site-header"><a href="#home"></a></header><div id="serviceGrid"></div><main></main><script>window.renderNiazServiceGrid = function () {};</script></body></html>');
      await page.locator('html').evaluate((element, lang) => { element.lang = lang; }, locale.lang);
      await expect(page.locator('html')).toHaveAttribute('lang', locale.lang);
      await page.addScriptTag({ url: '/assets/js/localized-homepage.js' });

      const name = service[locale.lang];
      const slideshow = page.locator('main .hero-showcase').first();
      await expect(slideshow).toHaveAttribute('aria-label', name + ' — ' + locale.slideshow);
      const images = slideshow.locator('img');
      const count = await images.count();
      expect(count, service.slug + ' ' + locale.lang).toBeGreaterThan(0);
      for (let index = 0; index < count; index++) {
        await expect(images.nth(index)).toHaveAttribute('alt', name + ' — ' + locale.visual + ' ' + (index + 1));
      }
    }
  }
});

test('Persian translation runtime uses zero-width non-joiners only between Arabic-script letters', () => {
  const root = path.resolve(__dirname, '../..');
  const source = fs.readFileSync(path.join(root, 'fa-translation-runtime.js'), 'utf8');
  const matches = [...source.matchAll(/\u200c/g)];
  expect(matches.length).toBeGreaterThan(0);

  for (const match of matches) {
    const previous = Array.from(source.slice(0, match.index)).pop();
    const next = Array.from(source.slice(match.index + match[0].length))[0];
    expect(previous && /\p{Script=Arabic}/u.test(previous), 'ZWNJ must follow an Arabic-script letter').toBe(true);
    expect(next && /\p{Script=Arabic}/u.test(next), 'ZWNJ must precede an Arabic-script letter').toBe(true);
  }
});
