const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const siteRoot = path.resolve(__dirname, '../..');
const siteOrigin = 'https://www.niaznet.net';
const inventory = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
  .trim().split(/\r?\n/).map(line => JSON.parse(line));
const indexable = inventory.filter(record => !record.redirectTo);

function normalize(pagePath) {
  let result = String(pagePath || '/').replace(/\/+/g, '/');
  if (!result.startsWith('/')) result = '/' + result;
  return result;
}

function generatedFile(record) {
  return path.join(siteRoot, record.path === '/'
    ? 'index.html'
    : record.path.endsWith('/')
      ? record.path.slice(1) + 'index.html'
      : record.path.slice(1));
}

function canonicalFor(record, canonicalCounts) {
  const canonical = record.canonical || siteOrigin + normalize(record.path);
  return canonicalCounts.get(canonical) > 1
    ? siteOrigin + normalize(record.path)
    : canonical;
}

function filenameGroup(record) {
  return record.path.endsWith('/') ? 'index.html' : path.basename(record.path);
}

function attribute(tag, name) {
  return tag.match(new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"', 'i'))?.[1] ?? null;
}

function generatedPages() {
  const canonicalCounts = new Map();
  for (const record of inventory) {
    const canonical = record.canonical || siteOrigin + normalize(record.path);
    canonicalCounts.set(canonical, (canonicalCounts.get(canonical) || 0) + 1);
  }

  return indexable.map(record => {
    const html = fs.readFileSync(generatedFile(record), 'utf8');
    const linkTags = html.match(/<link\b[^>]*>/gi) || [];
    const alternateTags = linkTags.filter(tag =>
      attribute(tag, 'rel') === 'alternate' && attribute(tag, 'hreflang') !== null);
    const alternates = alternateTags.map(tag => ({
      lang: attribute(tag, 'hreflang'),
      href: attribute(tag, 'href')
    }));
    const canonicalTag = linkTags.find(tag => attribute(tag, 'rel') === 'canonical');
    return {
      record,
      canonical: canonicalTag ? attribute(canonicalTag, 'href') : null,
      alternates,
      group: filenameGroup(record),
      expectedCanonical: canonicalFor(record, canonicalCounts)
    };
  });
}

function groupedPages(pages) {
  const groups = new Map();
  for (const page of pages) {
    if (!groups.has(page.group)) groups.set(page.group, []);
    groups.get(page.group).push(page);
  }
  return groups;
}

test('generated HTML has a self-referencing hreflang matching each page canonical', () => {
  const pages = generatedPages();
  const failures = [];
  for (const page of pages) {
    const selfLinks = page.alternates.filter(link => link.lang === page.record.lang);
    if (!page.canonical || page.canonical !== page.expectedCanonical ||
        selfLinks.length !== 1 || selfLinks[0].href !== page.canonical) {
      failures.push({
        path: page.record.path,
        canonical: page.canonical,
        expectedCanonical: page.expectedCanonical,
        selfLinks
      });
    }
  }
  console.log('HREFLANG COVERAGE:', pages.length, 'indexable pages across', groupedPages(pages).size, 'filename groups');
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});

test('generated HTML uses reciprocal hreflang language sets and targets within every filename group', () => {
  const groups = groupedPages(generatedPages());
  const failures = [];
  for (const [groupName, members] of groups) {
    const expected = [...new Set(members.map(page => page.record.lang))].sort();
    const expectedByLanguage = new Map(members.map(page => [page.record.lang, page.expectedCanonical]));
    for (const page of members) {
      const languageLinks = page.alternates.filter(link => link.lang !== 'x-default');
      const actual = languageLinks.map(link => link.lang).sort();
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        failures.push({ group: groupName, path: page.record.path, expected, actual });
      }
      for (const link of languageLinks) {
        if (expectedByLanguage.get(link.lang) !== link.href) {
          failures.push({
            group: groupName,
            path: page.record.path,
            hreflang: link.lang,
            expectedHref: expectedByLanguage.get(link.lang),
            actualHref: link.href
          });
        }
      }
    }
  }
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});

test('every hreflang href is an absolute HTTPS canonical URL for an indexable inventory page', () => {
  const pages = generatedPages();
  const canonicalCounts = new Map();
  for (const record of inventory) {
    const canonical = record.canonical || siteOrigin + normalize(record.path);
    canonicalCounts.set(canonical, (canonicalCounts.get(canonical) || 0) + 1);
  }
  const indexableByCanonical = new Map(indexable.map(record => [
    canonicalFor(record, canonicalCounts),
    record
  ]));
  const failures = [];
  for (const page of pages) {
    for (const link of page.alternates) {
      let validUrl = false;
      try {
        const parsed = new URL(link.href);
        validUrl = parsed.protocol === 'https:' &&
          parsed.origin === siteOrigin &&
          link.href.startsWith(siteOrigin + '/');
      } catch {}
      const target = indexableByCanonical.get(link.href);
      if (!validUrl || !target) {
        failures.push({ path: page.record.path, hreflang: link.lang, href: link.href, indexableTarget: Boolean(target) });
      }
    }
  }
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});

test('x-default appears on every member of English groups and targets the English page', () => {
  const groups = groupedPages(generatedPages());
  const failures = [];
  for (const [groupName, members] of groups) {
    const english = members.find(page => page.record.lang === 'en');
    const expectedHref = english?.expectedCanonical ?? null;
    for (const page of members) {
      const defaults = page.alternates.filter(link => link.lang === 'x-default');
      if (english ? defaults.length !== 1 || defaults[0].href !== expectedHref : defaults.length !== 0) {
        failures.push({
          group: groupName,
          path: page.record.path,
          hasEnglish: Boolean(english),
          expectedHref,
          xDefault: defaults
        });
      }
    }
  }
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});

test('generated HTML has no duplicate hreflang values on any indexable page', () => {
  const failures = [];
  for (const page of generatedPages()) {
    const values = page.alternates.map(link => link.lang);
    const duplicates = values.filter((value, index) => values.indexOf(value) !== index);
    if (duplicates.length) failures.push({ path: page.record.path, duplicates });
  }
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});

test('the fa+fr+tr cote-divoire-market group has no x-default', () => {
  const groups = groupedPages(generatedPages());
  const members = groups.get('cote-divoire-market.html') || [];
  const languages = members.map(page => page.record.lang).sort();
  const failures = members.filter(page => page.alternates.some(link => link.lang === 'x-default'))
    .map(page => ({ path: page.record.path, xDefault: page.alternates.filter(link => link.lang === 'x-default') }));
  expect(members.length, 'cote-divoire-market filename group must exist').toBeGreaterThan(0);
  expect(languages).toEqual(['fa', 'fr', 'tr']);
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});

test('Turkish business-development SEO titles are distinct and remain fully localized', () => {
  const expectedTitles = new Map([
    ['/tr/business-development.html', 'Uluslararası Ticari İş Geliştirme | NIAZ NET'],
    ['/tr/international-business-development.html', 'Uluslararası İş Geliştirme ve Sınır Ötesi Büyüme | NIAZ NET']
  ]);
  const turkishPages = indexable.filter(record => record.lang === 'tr');
  const turkishTitles = turkishPages.map(record => record.title);
  expect(new Set(turkishTitles).size, 'Turkish SEO titles must be unique').toBe(turkishTitles.length);

  for (const [pagePath, expectedTitle] of expectedTitles) {
    const record = inventory.find(page => page.path === pagePath);
    expect(record?.title, pagePath + ' inventory title').toBe(expectedTitle);
    const html = fs.readFileSync(generatedFile(record), 'utf8');
    const generatedTitle = html.match(/<title>(.*?)<\/title>/i)?.[1] ?? null;
    expect(generatedTitle, pagePath + ' generated title').toBe(expectedTitle);
  }
});


test('generated Persian pages include localized Twitter metadata and logo alt text', () => {
  const persianPages = generatedPages().filter(page => page.record.lang === 'fa');
  const failures = [];
  for (const page of persianPages) {
    const html = fs.readFileSync(generatedFile(page.record), 'utf8');
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? null;
    const description = html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? null;
    const twitterTitle = html.match(/<meta name="twitter:title" content="([^"]*)"/i)?.[1] ?? null;
    const twitterDescription = html.match(/<meta name="twitter:description" content="([^"]*)"/i)?.[1] ?? null;
    const logoTags = [...html.matchAll(/<img\b[^>]*src="\/images\/optimized-assets\/niaz-net-logo\.webp"[^>]*>/gi)].map(match => attribute(match[0], 'alt'));
    if (!title || !description || twitterTitle !== title || twitterDescription !== description ||
        logoTags.length < 2 || logoTags.some(alt => alt !== 'لوگوی NIAZ NET')) {
      failures.push({ path: page.record.path, title, description, twitterTitle, twitterDescription, logoTags });
    }
  }
  expect(persianPages.length, 'Persian generated pages must exist').toBeGreaterThan(0);
  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});

test('legacy Persian runtime localizes Open Graph, Twitter, image alt and title attributes', async ({ page }) => {
  const metaDescriptions = [
    'Coordinate sourcing enquiries for active pharmaceutical ingredients (APIs), product specifications, quality documents, quotations and supplier discussions.',
    'Explore business partnership opportunities with NIAZ NET in international distribution, sourcing, market entry and strategic business development.',
    'Coordinate brand registration and market-entry planning for pharmaceutical, healthcare, nutrition and cosmetic products, subject to local rules.',
    'Structure international business-development opportunities through partner identification, commercial introductions and market planning.',
    'Coordinate preliminary CBD_NON THC product enquiries only where lawful, after reviewing product classification, licensing and destination-market requirements.',
    'Explore contract manufacturing through discussions on product specifications, manufacturer capabilities, production terms and quality requirements.',
    'NIAZ NET global commercial representation for MASPORT botulinum toxin. Institutional distributor and qualified healthcare professional enquiries for Türkiye and international markets.',
    'Coordinate import and export enquiries, buyer-supplier communication, quotations, trade documents and logistics follow-up for eligible products.',
    'Coordinate finished-pharmaceutical enquiries, product portfolios, supplier information, distribution discussions and market-specific requirements.'
  ];

  await page.goto('/about.html?lang=fa');
  await page.evaluate(() => {
    const description = document.querySelector('meta[name="description"]');
    description.setAttribute('content', 'Learn about NIAZ NET, its international business development approach, strategic sourcing, distribution, trade and partnership services.');
    document.querySelectorAll('meta[name="twitter:title"], meta[name="twitter:description"]').forEach(element => element.remove());
  });
  await page.addScriptTag({ url: '/fa-translation-runtime.js' });
  await page.waitForFunction(() => document.documentElement.dataset.faTranslationRuntimeLoaded === 'true');

  const title = await page.title();
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /[\u0600-\u06FF]/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', description);
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', title);
  await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute('content', description);

  await page.evaluate(descriptions => {
    const container = document.createElement('section');
    container.id = 'fa-metadata-translation-regression';
    for (const text of descriptions) {
      const paragraph = document.createElement('p');
      paragraph.className = 'fa-meta-description';
      paragraph.textContent = text;
      container.append(paragraph);
    }
    const image = document.createElement('img');
    image.id = 'fa-logo-alt-regression';
    image.alt = 'NIAZ NET gold monogram and white wordmark';
    const link = document.createElement('a');
    link.id = 'fa-social-title-regression';
    link.title = 'LinkedIn profile URL to be added';
    container.append(image, link);
    document.body.append(container);
  }, metaDescriptions);

  const translatedDescriptions = page.locator('#fa-metadata-translation-regression .fa-meta-description');
  await expect(translatedDescriptions).toHaveCount(9);
  for (let i = 0; i < 9; i++) await expect(translatedDescriptions.nth(i)).toHaveText(/[\u0600-\u06FF]/);

  const image = page.locator('#fa-logo-alt-regression');
  const link = page.locator('#fa-social-title-regression');
  await expect(image).toHaveAttribute('alt', 'نشان مونوگرام طلایی و نام‌نوشت سفید NIAZ NET');
  await expect(link).toHaveAttribute('title', 'نشانی پروفایل لینکدین به‌زودی افزوده می‌شود');
  await image.evaluate(element => element.setAttribute('alt', 'NIAZ NET'));
  await link.evaluate(element => element.setAttribute('title', 'Instagram profile URL to be added'));
  await expect(image).toHaveAttribute('alt', 'لوگوی NIAZ NET');
  await expect(link).toHaveAttribute('title', 'نشانی پروفایل اینستاگرام به‌زودی افزوده می‌شود');
});


test('legacy Persian accessibility labels are covered and generated Persian labels are localized', () => {
  const legacyHtmlPaths = [
    'about.html', 'api-supply.html', 'become-our-partner.html', 'brand-registration.html',
    'business-development.html', 'cbd-products.html', 'chamber-of-commerce.html', 'contact.html',
    'contract-manufacturing.html', 'cosmoderma.html', 'cote-divoire-market.html', 'exclusive-agency.html',
    'import-export.html', 'index.html', 'infant-formula.html', 'international-business-development.html',
    'international-markets.html', 'kenya-market.html', 'licensing-partnerships.html', 'market-entry.html',
    'medical-devices.html', 'nutraceuticals.html', 'pet-food.html', 'pharmaceutical-products.html',
    'private-label.html', 'product-registration.html', 'project-details.html', 'projects.html',
    'regulatory-affairs.html', 'south-africa-market.html', 'sports-nutrition.html',
    'supply-chain-solutions.html', 'technology-transfer.html'
  ];
  const runtime = fs.readFileSync(path.join(siteRoot, 'fa-translation-runtime.js'), 'utf8');
  const missing = [];
  for (const file of legacyHtmlPaths) {
    const html = fs.readFileSync(path.join(siteRoot, file), 'utf8');
    for (const match of html.matchAll(/\baria-(?:label|description)=["']([^"']+)["']/gi)) {
      const label = match[1].replace(/&amp;/g, '&');
      if (!runtime.includes(JSON.stringify(label)) && !runtime.includes("'" + label + "'")) missing.push({ file, label });
    }
  }

  const generatedEnglishLabels = [];
  for (const page of generatedPages().filter(item => item.record.lang === 'fa')) {
    const html = fs.readFileSync(generatedFile(page.record), 'utf8');
    for (const match of html.matchAll(/\baria-label="([^"]+)"/gi)) {
      if (!/[\u0600-\u06FF]/.test(match[1])) generatedEnglishLabels.push({ path: page.record.path, label: match[1] });
    }
  }
  expect(missing, JSON.stringify(missing, null, 2)).toEqual([]);
  expect(generatedEnglishLabels, JSON.stringify(generatedEnglishLabels, null, 2)).toEqual([]);
});

test('legacy Persian runtime translates aria-label and aria-description without changing describedby IDs', async ({ page }) => {
  await page.goto('/about.html?lang=fa');
  await page.addScriptTag({ url: '/fa-translation-runtime.js' });
  await page.waitForFunction(() => document.documentElement.dataset.faTranslationRuntimeLoaded === 'true');

  await page.evaluate(() => {
    const container = document.createElement('section');
    container.id = 'fa-accessibility-translation-regression';

    const labelled = document.createElement('button');
    labelled.id = 'fa-accessibility-label';
    labelled.setAttribute('aria-label', 'Open navigation');

    const described = document.createElement('button');
    described.id = 'fa-accessibility-description';
    described.setAttribute('aria-description', 'Your email address');

    const help = document.createElement('p');
    help.id = 'fa-accessibility-help';
    help.textContent = 'Your email address';

    const input = document.createElement('input');
    input.id = 'fa-accessibility-describedby';
    input.setAttribute('aria-describedby', 'fa-accessibility-help');

    container.append(labelled, described, help, input);
    document.body.append(container);
  });

  await expect(page.locator('#fa-accessibility-label')).toHaveAttribute('aria-label', 'باز کردن منو');
  await expect(page.locator('#fa-accessibility-description')).toHaveAttribute('aria-description', 'نشانی ایمیل شما');
  await expect(page.locator('#fa-accessibility-help')).toHaveText('نشانی ایمیل شما');
  await expect(page.locator('#fa-accessibility-describedby')).toHaveAttribute('aria-describedby', 'fa-accessibility-help');

  await page.locator('#fa-accessibility-label').evaluate(element => element.setAttribute('aria-label', 'Main navigation'));
  await page.locator('#fa-accessibility-description').evaluate(element => element.setAttribute('aria-description', 'Open navigation'));
  await expect(page.locator('#fa-accessibility-label')).toHaveAttribute('aria-label', 'منوی اصلی');
  await expect(page.locator('#fa-accessibility-description')).toHaveAttribute('aria-description', 'باز کردن منو');
});
