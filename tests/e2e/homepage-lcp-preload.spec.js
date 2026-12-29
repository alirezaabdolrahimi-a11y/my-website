const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');

test('homepage hero decoration does not request a broken third-party background image', () => {
  const stylesheet = fs.readFileSync(path.join(__dirname, '../../rebuild/site.css'), 'utf8');
  const heroDecoration = stylesheet.match(/\.hero:before\\{([^}]*)\\}/);

  expect(heroDecoration, 'homepage hero decorative layer is present').not.toBeNull();
  expect(heroDecoration[1]).toContain('linear-gradient(');
  expect(heroDecoration[1]).not.toContain('url(');
  expect(heroDecoration[1]).not.toContain('images.unsplash.com');
});

test('homepage slideshow preload follows the explicit manifest switch', async () => {
  const manifestPath = path.join(__dirname, '../../images/slideshow-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const generatedHomepage = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
  const firstHomeSlide = manifest.home[0];

  if (manifest.homeEnabled === false) {
    expect(generatedHomepage).not.toContain('hero-showcase');
    expect(generatedHomepage).not.toContain(firstHomeSlide);
    expect(generatedHomepage).toContain('Your Global Business Development Partner');
  } else {
    expect(generatedHomepage).toContain(
      '<link rel="preload" as="image" imagesrcset="/images/optimized-slides/00ALL-480.webp 480w, /images/optimized-slides/00ALL-900.webp 900w, /images/optimized-slides/00ALL-1200.webp 1200w" imagesizes="100vw" fetchpriority="high">'
    );
    expect(generatedHomepage).toContain(
      '<img src="' + firstHomeSlide + '" srcset="/images/optimized-slides/00ALL-480.webp 480w, /images/optimized-slides/00ALL-900.webp 900w, /images/optimized-slides/00ALL-1200.webp 1200w" sizes="100vw" alt="Your Global Business Development Partner — 1" decoding="async" fetchpriority="high">'
    );
  }
});

test('homepage hero remains stable with or without the slideshow', async ({ page }) => {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const image = document.querySelector('#app .hero .hero-showcase img[src]');
      if (image && !window.__initialHomepageLcpImage) {
        window.__initialHomepageLcpImage = image;
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });

  await page.goto('/');
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../../images/slideshow-manifest.json'), 'utf8'));
  await expect(page.locator('#app .hero')).toBeVisible();
  if (manifest.homeEnabled === false) {
    await expect(page.locator('#app .hero .hero-showcase')).toHaveCount(0);
    await expect(page.locator('#app .hero')).toContainText('Your Global Business Development Partner');
  } else {
    await expect(page.locator('#app .hero .hero-showcase img[src]')).toBeVisible();
    const originalNodeIsRetained = await page.evaluate(() =>
      Boolean(window.__initialHomepageLcpImage && window.__initialHomepageLcpImage === document.querySelector('#app .hero .hero-showcase img[src]'))
    );
    expect(originalNodeIsRetained).toBe(true);
  }
});


test('keeps the homepage LCP image optimization isolated from non-homepage routes', async ({ page }) => {
  const manifestPath = path.join(__dirname, '../../images/slideshow-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  await page.goto('/sports-nutrition.html');

  const firstSlideImage = page.locator('#app .hero .hero-showcase .slide img').first();
  await expect(firstSlideImage).toBeVisible();
  await expect(firstSlideImage).toHaveAttribute('src', manifest.sport[0]);
  await expect(page.locator('head link[rel="preload"][as="image"]')).toHaveCount(0);
});

test('keeps homepage hero content connected during hydration', async ({ page }) => {
  await page.addInitScript(() => {
    const state = { image: null, ancestors: new Set(), detached: false };
    const observer = new MutationObserver(records => {
      if (!state.image) {
        state.image = document.querySelector('#app .hero .hero-showcase img[src]');
        if (state.image) {
          let node = state.image;
          while (node) {
            state.ancestors.add(node);
            node = node.parentElement;
          }
        }
      }
      for (const record of records) {
        for (const removed of record.removedNodes) {
          if (state.ancestors.has(removed)) state.detached = true;
        }
      }
    });
    observer.observe(document, { childList: true, subtree: true });
    window.__homepageLcpConnection = state;
  });

  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const heroVisible = await page.locator('#app .hero').isVisible();
  expect(heroVisible).toBe(true);
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../../images/slideshow-manifest.json'), 'utf8'));
  if (manifest.homeEnabled === false) {
    await expect(page.locator('#app .hero .hero-showcase')).toHaveCount(0);
  } else {
    const stayedConnected = await page.evaluate(() => Boolean(window.__homepageLcpConnection.image && !window.__homepageLcpConnection.detached && window.__homepageLcpConnection.image.isConnected));
    expect(stayedConnected).toBe(true);
  }
});


function isWikimediaHost(url) {
  const hostname = new URL(url).hostname.toLowerCase();
  return hostname === 'wikimedia.org' || hostname.endsWith('.wikimedia.org');
}

test('rejects deceptive Wikimedia hostnames in map request checks', () => {
  expect(isWikimediaHost('https://wikimedia.org/maps/world.svg')).toBe(true);
  expect(isWikimediaHost('https://upload.wikimedia.org/maps/world.svg')).toBe(true);
  expect(isWikimediaHost('https://wikimedia.org.attacker.example/maps/world.svg')).toBe(false);
  expect(isWikimediaHost('https://attacker.example/wikimedia.org/maps/world.svg')).toBe(false);
});

test('loads the network map from the site without a third-party map request', async ({ page }) => {
  const mapRequests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.pathname === '/images/network-world-map.svg' || isWikimediaHost(url.href)) {
      mapRequests.push(url.href);
    }
  });

  await page.goto('/');
  const mapResponse = await page.evaluate(async () => {
    const response = await fetch('/images/network-world-map.svg', { cache: 'no-store' });
    return { ok: response.ok, contentType: response.headers.get('content-type') };
  });
  expect(mapResponse.ok).toBe(true);
  expect(mapResponse.contentType).toContain('image/svg+xml');
  expect(mapRequests.some(url => new URL(url).pathname === '/images/network-world-map.svg')).toBe(true);
  expect(mapRequests.some(isWikimediaHost)).toBe(false);
});


test('renders the detailed world map on the homepage and About page', async ({ page }) => {
  await page.goto('/');
  const homepageMap = page.locator('.network-map-modern img.network-world-map');
  await expect(homepageMap).toBeVisible();
  await expect(homepageMap).toHaveAttribute(
    'alt',
    /Spain.*Switzerland.*Türkiye.*Iran.*India.*China.*United Arab Emirates.*Italy/
  );

  await page.goto('/about.html');
  const mapImage = page.locator('.network-map-modern img.network-world-map');
  await expect(mapImage).toBeVisible();
  await expect(mapImage).toHaveAttribute(
    'alt',
    /Spain.*Switzerland.*Türkiye.*Iran.*India.*China.*United Arab Emirates.*Italy/
  );

  const mapResponse = await page.evaluate(async () => {
    const response = await fetch('/images/network-world-map.svg');
    return { ok: response.ok, svg: await response.text() };
  });
  expect(mapResponse.ok).toBe(true);
  const svg = mapResponse.svg;

  const selectedCountryCodes = ['ESP', 'CHE', 'TUR', 'IRN', 'IND', 'CHN', 'ARE', 'ITA'];
  for (const countryCode of selectedCountryCodes) {
    expect(svg).toContain('data-country-code="' + countryCode + '" fill="#36A66A"');
  }
  const routeCountryCodes = new Set(
    [...svg.matchAll(/data-(?:from|to)="([A-Z]{3})"/g)].map(match => match[1])
  );
  expect(routeCountryCodes).toEqual(new Set(selectedCountryCodes));
  expect((svg.match(/class="network-route"/g) || []).length).toBe(7);
  expect(svg).toContain('stroke="#111111"');
  expect((svg.match(/class="country-border"/g) || []).length).toBeGreaterThan(150);
});

test('homepage header and footer logos declare intrinsic dimensions', () => {
  const generatedHomepage = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
  const logoTags = generatedHomepage.match(/<img\b[^>]*src="\/images\/optimized-assets\/niaz-net-logo\.webp"[^>]*>/g) || [];

  expect(logoTags).toHaveLength(2);
  for (const tag of logoTags) {
    expect(tag).toMatch(/\bwidth="512"/);
    expect(tag).toMatch(/\bheight="170"/);
  }
  expect(logoTags.some(tag => /loading="lazy"/.test(tag))).toBe(true);
});
