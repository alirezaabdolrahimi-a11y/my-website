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



const legacyLocalizedPages = [
  {
    lang: 'es',
    file: 'es/index.html',
    labels: {
      home: 'Inicio de Niaz Net Tehran',
      open: 'Abrir navegación',
      navigation: 'Navegación principal',
      featured: 'Servicios destacados',
      services: 'Nuestros servicios',
      vip: 'Consultar sobre servicios VIP',
      map: 'Mapa mundial de las ubicaciones comerciales en España, Suiza, Türkiye, Irán e India',
      mapRoutes: 'Ubicaciones comerciales en Europa y Asia',
      email: 'Su dirección de correo electrónico'
    },
    slides: [
      'Productos globales, oportunidades globales',
      'Alianzas de marca',
      'Comercio global',
      'Nutrición deportiva',
      'Fórmula infantil',
      'Aislado de CBD sin THC — grado farmacéutico puro',
      'Producción de medicina estética de lujo',
      'Alimentos premium para mascotas',
      'Cartera global de productos',
      'Nutrición para el rendimiento',
      'Soluciones globales de marcas, ingredientes y exportación',
      'Adquisición y registro de marcas',
      'Marcas internacionales de nutrición deportiva',
      'Fabricación de cosmoderma y estética',
      'Ingredientes farmacéuticos y API',
      'Aislado de CBD sin THC — grado farmacéutico puro',
      'Producción de cosmoderma',
      'Producción premium de alimentos para mascotas'
    ]
  },
  {
    lang: 'fr',
    file: 'fr/index.html',
    labels: {
      home: 'Accueil de Niaz Net Tehran',
      open: 'Ouvrir la navigation',
      navigation: 'Navigation principale',
      featured: 'Services à la une',
      services: 'Nos services',
      vip: 'Contacter au sujet des services VIP',
      map: 'Carte du monde montrant les implantations commerciales en Espagne, en Suisse, en Türkiye, en Iran et en Inde',
      mapRoutes: 'Implantations commerciales en Europe et en Asie',
      email: 'Votre adresse e-mail'
    },
    slides: [
      'Produits mondiaux, opportunités mondiales',
      'Partenariats de marque',
      'Commerce mondial',
      'Nutrition sportive',
      'Préparations infantiles',
      'Isolat de CBD sans THC — qualité pharmaceutique pure',
      'Production de médecine esthétique de luxe',
      'Aliments premium pour animaux',
      'Portefeuille mondial de produits',
      'Nutrition de performance',
      'Solutions mondiales de marques, ingrédients et exportation',
      'Acquisition et enregistrement de marques',
      'Marques internationales de nutrition sportive',
      'Fabrication cosmoderma et esthétique',
      'Ingrédients pharmaceutiques et API',
      'Isolat de CBD sans THC — qualité pharmaceutique pure',
      'Production cosmoderma',
      'Production premium d’aliments pour animaux'
    ]
  }
];

test('legacy Spanish and French homepage source accessibility labels and slideshow descriptions are localized', () => {
  const root = path.resolve(__dirname, '../..');
  for (const locale of legacyLocalizedPages) {
    const html = fs.readFileSync(path.join(root, locale.file), 'utf8');
    for (const [key, value] of Object.entries(locale.labels)) {
      const attribute = key === 'home' ? 'aria-label' :
        key === 'open' ? 'aria-label' :
        key === 'navigation' ? 'aria-label' :
        key === 'featured' ? 'aria-label' :
        key === 'services' ? 'aria-label' :
        key === 'vip' ? 'aria-label' :
        key === 'map' ? 'aria-label' :
        key === 'mapRoutes' ? 'aria-label' : 'aria-label';
      expect(html, locale.file + ' ' + key).toContain(attribute + '="' + value + '"');
    }
    for (const description of locale.slides) {
      expect(html, locale.file + ' slide description').toContain('alt="' + description + '"');
    }
    expect(html, locale.file).not.toContain('aria-label="Open navigation"');
    expect(html, locale.file).not.toContain('aria-label="Main navigation"');
    expect(html, locale.file).not.toContain('alt="Global Products, Global Opportunities"');
  }
});

test('legacy Spanish and French service-detail accessibility descriptions are localized', async ({ page }) => {
  const cases = [
    { slug: 'brand-registration', es: 'Servicios destacados', fr: 'Services à la une', esAlt: 'Productos globales, oportunidades globales', frAlt: 'Produits mondiaux, opportunités mondiales' },
    { slug: 'api-supply', es: 'Presentación de servicios de abastecimiento de API e ingredientes farmacéuticos', fr: 'Diaporama sur l’approvisionnement en API et les ingrédients pharmaceutiques', esAlt: 'Servicios de abastecimiento de ingredientes farmacéuticos', frAlt: 'Services d’approvisionnement en ingrédients pharmaceutiques' },
    { slug: 'sports-nutrition', es: 'Presentación de nutrición deportiva y suplementos', fr: 'Diaporama sur la nutrition sportive et les compléments', esAlt: 'Productos globales, oportunidades globales', frAlt: 'Produits mondiaux, opportunités mondiales' },
    { slug: 'infant-formula', es: 'Presentación de fórmulas infantiles y nutrición para bebés', fr: 'Présentation des préparations infantiles et de la nutrition des bébés', esAlt: 'Fórmula infantil y nutrición para bebés', frAlt: 'Préparations infantiles et nutrition des bébés' },
    { slug: 'cosmoderma', es: 'Cosmoderma (toxina botulínica y rellenos dérmicos) — presentación del servicio', fr: 'Cosmoderma (toxine botulique et produits de comblement) — présentation du service', esAlt: 'Cosmoderma (toxina botulínica y rellenos dérmicos) — visual del servicio 1', frAlt: 'Cosmoderma (toxine botulique et produits de comblement) — visuel du service 1' },
    { slug: 'import-export', es: 'Importación y exportación — presentación del servicio', fr: 'Importation et exportation — présentation du service', esAlt: 'Importación y exportación — visual del servicio 1', frAlt: 'Importation et exportation — visuel du service 1', esMarkets: 'Páginas de mercados africanos', frMarkets: 'Pages des marchés africains' }
  ];
  for (const locale of [{ prefix: '/es/', lang: 'es' }, { prefix: '/fr/', lang: 'fr' }]) {
    for (const item of cases) {
      await page.goto('/?service=' + item.slug);
      await page.setContent('<!doctype html><html lang="' + locale.lang + '"><body><header class="site-header"><a href="#home"></a></header><div id="serviceGrid"></div><main></main><script>window.renderNiazServiceGrid = function () {};</script></body></html>');
      await page.addScriptTag({ url: '/assets/js/localized-homepage.js' });
      await expect(page.locator('main .hero-showcase').first()).toHaveAttribute('aria-label', item[locale.lang]);
      await expect(page.locator('main .hero-showcase img').first()).toHaveAttribute('alt', item[locale.lang + 'Alt']);
      if (item[locale.lang + 'Markets']) {
        await expect(page.locator('main .project-grid')).toHaveAttribute('aria-label', item[locale.lang + 'Markets']);
      }
    }
  }
});
