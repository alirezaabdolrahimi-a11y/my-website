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

test('the fr+tr-only cote-divoire-market group has no x-default', () => {
  const groups = groupedPages(generatedPages());
  const members = groups.get('cote-divoire-market.html') || [];
  const languages = members.map(page => page.record.lang).sort();
  const failures = members.filter(page => page.alternates.some(link => link.lang === 'x-default'))
    .map(page => ({ path: page.record.path, xDefault: page.alternates.filter(link => link.lang === 'x-default') }));
  expect(members.length, 'cote-divoire-market filename group must exist').toBeGreaterThan(0);
  expect(languages).toEqual(['fr', 'tr']);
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
    const generatedTitle = html.match(/<title>([\\s\\S]*?)<\\/title>/i)?.[1] ?? null;
    expect(generatedTitle, pagePath + ' generated title').toBe(expectedTitle);
  }
});
