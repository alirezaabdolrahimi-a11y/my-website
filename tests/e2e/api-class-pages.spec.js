const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const siteRoot = path.resolve(__dirname, '../..');
const siteOrigin = 'https://www.niaznet.net';
const data = JSON.parse(fs.readFileSync(path.join(siteRoot, 'data/api-class-pages.json'), 'utf8'));
const catalogue = JSON.parse(fs.readFileSync(path.join(siteRoot, 'api-catalog.json'), 'utf8'));
const linkedProducts = data.classes.flatMap(page => page.products);
const unlinkedCount = catalogue.length - linkedProducts.length;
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
  "Xalindrone",
  "Clobenzorex Hydrochloride",
  "Diazepam",
  "Fenproporex Hydrochloride",
  "Lisdexamphetamine Dimesylate",
  "Avizafone Hydrochloride",
  "Clotiazepam",
  "Nimetazepam",
  "Nitrazepam"
];
const flowchemProducts = [
  "Cinnarizine",
  "Clobenzorex Hydrochloride",
  "Clomipramine",
  "Cyclobenzaprine Hydrochloride",
  "Diazepam",
  "Esclicarbazepine Acetate",
  "Fenpiverinium Bromide",
  "Fenproporex Hydrochloride",
  "Flupentixol Decanoate",
  "Flupentixol Dihydrochloride",
  "Homatropine Hydrobromide",
  "Homatropine Methylbromide",
  "Lisdexamphetamine Dimesylate",
  "Mexiletine Hydrochloride",
  "Nefopam Hydrochloride",
  "Oxcarbazepine Acetate",
  "Pitofenone Hydrochloride",
  "Pargeverine Hydrochloride",
  "Pramoxine Hydrochloride",
  "Tiemonium Methylsulfate",
  "Valethamate Bromide",
  "Vonoprazan Fumarate",
  "Tandospirone Citrate",
  "Avizafone Hydrochloride",
  "Cisatracurium Besylate",
  "Clotiazepam",
  "Dyclonine Hydrochloride",
  "Etifoxine Hydrochloride",
  "Meclizine Dihydrochloride",
  "Nimetazepam",
  "Nitrazepam",
  "Rimegepant",
  "Opicapone",
  "Cariprazine"
];

function outputFile(pagePath) {
  return path.join(siteRoot, pagePath.replace(/^\//, ''));
}

function normalize(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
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

test('the English API class pages contain exactly the eligible products in the supplied class counts', () => {
  expect(data.classes).toHaveLength(25);
  expect(data.classes.reduce((sum, page) => sum + page.products.length, 0)).toBe(linkedProducts.length);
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

test('all linked product anchors are globally unique and each product is placed exactly once', () => {
  const anchors = data.classes.flatMap(page => page.products.map(product => product.anchor));
  expect(new Set(anchors).size).toBe(linkedProducts.length);
  for (const page of data.classes) {
    const html = readGenerated(page.path);
    for (const product of page.products) {
      expect(html.split('id="' + product.anchor + '"').length - 1, page.path + '#' + product.anchor).toBe(1);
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

test('class-page HTML, metadata, anchors, links and JSON-LD contain no held-back product names', () => {
  const held = heldBack.map(normalize);
  for (const page of data.classes) {
    const html = readGenerated(page.path).toLowerCase();
    for (const name of held) {
      expect(html, page.path + ' must not contain held-back name: ' + name).not.toContain(name);
    }
  }
});

test('the English API table links every class-page product and leaves held-back items unlinked', () => {
  const html = readGenerated('/api-supply.html');
  const expected = new Map(data.classes.flatMap(page =>
    page.products.map(product => [normalize(product.name), page.path + '#' + product.anchor])));
  const productLinks = linkTargets(html).filter(link => /^\/api-[^#]+\.html#/.test(link.href));
  expect(productLinks).toHaveLength(linkedProducts.length);
  for (const [name, href] of expected) {
    expect(productLinks.some(link => normalize(decodeHtml(link.text)) === name && link.href === href), name).toBe(true);
  }
  for (const name of heldBack) {
    expect(productLinks.some(link => normalize(decodeHtml(link.text)) === normalize(name)), name).toBe(false);
  }
  const apiRows = [...html.matchAll(/<tr><td>[\s\S]*?<\/tr>/g)].map(match => match[0]);
  expect(apiRows).toHaveLength(catalogue.length);
  const unlinkedRows = apiRows.filter(row => !/<a\s+href="\/api-[^#]+\.html#/.test(row));
  expect(unlinkedRows).toHaveLength(unlinkedCount);
  const unlinkedRowNames = unlinkedRows.map(row => {
    const firstCell = row.match(/<td>([\s\S]*?)<\/td>/);
    return normalize(decodeHtml((firstCell?.[1] || '').replace(/<[^>]*>/g, ' ')));
  });
  expect(new Set(unlinkedRowNames).size).toBe(unlinkedCount);
  for (const name of heldBack) {
    expect(unlinkedRowNames.filter(rowName => rowName === normalize(name)), name).toHaveLength(1);
  }
  expect(productLinks).toHaveLength(linkedProducts.length);
});

test('Persian and Turkish API tables remain unchanged and contain no class-page product links', () => {
  for (const lang of ['fa', 'tr']) {
    const html = readGenerated('/' + lang + '/api-supply.html');
    expect(linkTargets(html).filter(link => /^\/api-[^#]+\.html#/.test(link.href))).toHaveLength(0);
  }
});

test('all 25 API class pages are included and sitemap count matches the live inventory', () => {
  const sitemap = fs.readFileSync(path.join(siteRoot, 'sitemap.xml'), 'utf8');
  const inventory = fs.readFileSync(path.join(siteRoot, 'data/live-page-inventory.jsonl'), 'utf8')
    .split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const expectedIndexableCount = inventory.filter(page => !page.redirectTo).length + data.classes.length;
  expect((sitemap.match(/<url><loc>/g) || [])).toHaveLength(expectedIndexableCount);
  for (const page of data.classes) expect(sitemap).toContain('<loc>' + siteOrigin + page.path + '</loc>');
});


test('Flowchem Pharma products are merged into the existing API catalogue without duplicates or schema changes', () => {
  const names = catalogue.map(item => normalize(item.name));
  expect(new Set(names).size).toBe(catalogue.length);
  expect(linkedProducts.length + heldBack.length).toBe(catalogue.length);
  expect(heldBack).toHaveLength(unlinkedCount);

  for (const name of flowchemProducts) {
    const matches = catalogue.filter(item => normalize(item.name) === normalize(name));
    expect(matches, name).toHaveLength(1);
    expect(matches[0].category, name).toBe('API');
    expect(Object.keys(matches[0]).sort(), name).toEqual(['category', 'name', 'note']);
  }

  const html = readGenerated('/api-supply.html');
  const header = html.match(/<thead><tr>([\s\S]*?)<\/tr><\/thead>/);
  expect(header).not.toBeNull();
  expect([...header[1].matchAll(/<th\b/g)]).toHaveLength(2);
  const rows = [...html.matchAll(/<tr><td>[\s\S]*?<\/td><td>[\s\S]*?<\/td><\/tr>/g)];
  expect(rows).toHaveLength(catalogue.length);
});
