const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const siteRoot = path.resolve(__dirname, '../..');
const siteOrigin = 'https://www.niaznet.net';
const data = JSON.parse(fs.readFileSync(path.join(siteRoot, 'data/api-class-pages.json'), 'utf8'));
const catalogue = JSON.parse(fs.readFileSync(path.join(siteRoot, 'api-catalog.json'), 'utf8'));
const apiGroups = JSON.parse(fs.readFileSync(path.join(siteRoot, 'data/api-catalog-groups.json'), 'utf8'));
const heldBack = [
  "Alprazolam",
  "Chlordiazepoxide HCl",
  "Chlordiazepoxide",
  "Clonazepam",
  "Clobazam",
  "Etizolam",
  "Midazolam",
  "Midazolam HCl",
  "Midazolam Maleate",
  "Midazolam Hydrochloride",
  "Midazolam Base",
  "Nandrolone Decanoate",
  "Nandrolone Phenylpropionate",
  "Testosterone",
  "Tramadol HCL",
  "Sibutramine HCL",
  "Pseudoephedrine",
  "Pregabalin",
  "ROXARSONE",
  "R-(-)-3-(CARBAMOYLMETHYL)-5-METHYLHEXANOIC ACID (RCMH)",
  "Sildenafil Citrate",
  "SILDENAFIL CITRATE / BASE",
  "Tadalafil",
  "Xalindrone"
];

function outputFile(pagePath) {
  return path.join(siteRoot, pagePath.replace(/^\//, ''));
}

function normalize(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeProduct(value) {
  return String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function decodeHtml(value) {
  return value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function readGenerated(pagePath) {
  return fs.readFileSync(outputFile(pagePath), 'utf8');
}

function linkTargets(html) {
  return [...html.matchAll(/<a\s+href="([^"]+)"[^>]*>([^<]*)<\/a>/g)]
    .map(match => ({ href: match[1], text: match[2] }));
}

test('the 25 English API class pages contain exactly 215 eligible products in the supplied class counts', () => {
  expect(data.classes).toHaveLength(25);
  expect(data.classes.reduce((sum, page) => sum + page.products.length, 0)).toBe(215);
  for (const page of data.classes) {
    const html = readGenerated(page.path);
    expect(page.products.length, page.className).toBe(page.expected);
    expect(html).toContain('<h1>' + escapeHtml(page.h1) + '</h1>');
    expect(html).toContain('<p>' + escapeHtml(page.intro) + '</p>');
    for (const product of page.products) {
      expect(html).toContain('<li id="' + product.anchor + '">' + escapeHtml(product.name) + '</li>');
    }
  }
});

test('each class page has the supplied title, meta, canonical, English hreflang and x-default', () => {
  for (const page of data.classes) {
    const html = readGenerated(page.path);
    expect(html).toContain('<title>' + escapeHtml(page.title) + '</title>');
    expect(html).toContain('<meta name="description" content="' + escapeHtml(page.description) + '">');
    expect(html).toContain('<link rel="canonical" href="' + siteOrigin + page.path + '">');
    expect(html).toContain('<link rel="alternate" hreflang="en" href="' + siteOrigin + page.path + '">');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="' + siteOrigin + page.path + '">');
    const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(jsonLd, page.path).not.toBeNull();
    expect(JSON.parse(jsonLd[1])['@graph'].some(node => node['@type'] === 'Organization')).toBe(true);
  }
});

test('class-page product names and IDs contain no held-back product names', () => {
  const held = heldBack.map(normalize);
  for (const page of data.classes) {
    const html = readGenerated(page.path).toLowerCase();
    for (const name of held) {
      expect(html, page.path + ' must not contain held-back name: ' + name).not.toContain(name);
    }
  }
});

test('the English API table links exactly the 215 class-page products and leaves held-back items unlinked', () => {
  const html = readGenerated('/api-supply.html');
  const expected = new Map(data.classes.flatMap(page =>
    page.products.map(product => [normalize(product.name), page.path + '#' + product.anchor])));
  const productLinks = linkTargets(html).filter(link => /^\/api-[^#]+\.html#/.test(link.href));
  expect(productLinks).toHaveLength(215);
  for (const [name, href] of expected) {
    expect(productLinks.some(link => normalize(decodeHtml(link.text)) === name && link.href === href), name).toBe(true);
  }
  for (const name of heldBack) {
    expect(productLinks.some(link => normalize(decodeHtml(link.text)) === normalize(name)), name).toBe(false);
  }
  const apiRows = [...html.matchAll(/<tr data-api-product="([^"]+)" data-api-category="([^"]+)">/g)];
  expect(apiRows).toHaveLength(catalogue.length);
  expect(productLinks).toHaveLength(215);
});

test('the API catalogue has four categorized tables and one remaining table, with no repeated products', () => {
  const html = readGenerated('/api-supply.html');
  const rows = [...html.matchAll(/<tr data-api-product="([^"]+)" data-api-category="([^"]+)">/g)];
  const names = rows.map(match => decodeHtml(match[1]));
  expect(names).toHaveLength(239);
  expect(new Set(names.map(normalizeProduct)).size).toBe(239);
  for (const rowMatch of html.matchAll(/<tr data-api-product="([^"]+)" data-api-category="([^"]+)">([\\s\\S]*?)<\\/tr>/g)) {
    const item = catalogue.find(entry => normalizeProduct(entry.name) === normalizeProduct(decodeHtml(rowMatch[1])));
    expect(item, rowMatch[1]).toBeDefined();
    const group = apiGroups.groups.find(entry => entry.category === item.category) || apiGroups.general;
    const cells = [...rowMatch[3].matchAll(/<td>([\\s\\S]*?)<\\/td>/g)]
      .map(match => decodeHtml(match[1].replace(/<[^>]+>/g, '')).trim());
    expect(cells).toEqual(group.columns.map(column => String(item[column.field] ?? '—')));
  }

  for (const group of apiGroups.groups) {
    const section = html.match(new RegExp('<section class="api-catalog-group" data-api-group="' + group.id + '">([\\s\\S]*?)<\\/section>'));
    expect(section, group.id).not.toBeNull();
    const groupNames = [...section[1].matchAll(/data-api-product="([^"]+)"/g)]
      .map(match => decodeHtml(match[1]));
    const expectedNames = catalogue.filter(item => item.category === group.category).map(item => item.name);
    expect(groupNames).toHaveLength(group.expectedCount);
    expect(groupNames.map(normalizeProduct).sort()).toEqual(expectedNames.map(normalizeProduct).sort());
    for (const column of group.columns) {
      expect(section[1]).toContain('<th>' + escapeHtml(column.label.en) + '</th>');
    }
  }

  const general = html.match(new RegExp('<section class="api-catalog-group" data-api-group="' + apiGroups.general.id + '">([\\s\\S]*?)<\\/section>'));
  expect(general).not.toBeNull();
  const generalRows = [...general[1].matchAll(/data-api-product="([^"]+)"/g)];
  expect(generalRows).toHaveLength(apiGroups.general.expectedCount);
  expect(apiGroups.general.expectedCount).toBe(201);

  const veterinary = html.match(/<section class="api-catalog-group" data-api-group="veterinary-apis">([\\s\\S]*?)<\\/section>/);
  expect(veterinary[1]).toContain('Niclosamide');
  expect(html.match(/<section class="api-catalog-group" data-api-group="human-apis">([\\s\\S]*?)<\\/section>/)[1]).not.toContain('Niclosamide');
});

test('Persian and Turkish API catalogue tables include all products without English class-page links', () => {
  for (const lang of ['fa', 'tr']) {
    const html = readGenerated('/' + lang + '/api-supply.html');
    expect([...html.matchAll(/<tr data-api-product="([^"]+)" data-api-category="([^"]+)">/g)]).toHaveLength(catalogue.length);
    expect(linkTargets(html).filter(link => /^\/api-[^#]+\.html#/.test(link.href))).toHaveLength(0);
  }
});

test('Pharmaceutical Products remains reserved for finished products', () => {
  const html = readGenerated('/pharmaceutical-products.html');
  expect(html).toContain('<h1>Pharmaceutical Finished Products</h1>');
  expect(html).not.toContain('data-api-group=');
});

test('all 25 pages are included in the generated sitemap, for 124 indexable URLs total', () => {
  const sitemap = fs.readFileSync(path.join(siteRoot, 'sitemap.xml'), 'utf8');
  expect((sitemap.match(/<url><loc>/g) || [])).toHaveLength(124);
  for (const page of data.classes) expect(sitemap).toContain('<loc>' + siteOrigin + page.path + '</loc>');
});
