import fs from 'node:fs';
import path from 'node:path';

const baseUrl = process.env.PAGESPEED_BASE_URL || 'https://www.niaznet.net';
const apiKey = process.env.PAGESPEED_API_KEY || '';
const pages = apiKey ? [
  { key: 'home', label: 'Homepage', path: '/' },
  { key: 'contact', label: 'Contact', path: '/contact.html' },
  { key: 'sports-nutrition', label: 'Sports Nutrition', path: '/sports-nutrition.html' }
] : [];
const strategies = ['mobile', 'desktop'];
const outputDir = path.resolve('artifacts/pagespeed');
fs.mkdirSync(outputDir, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const round = (value, places = 0) => Number.isFinite(value) ? Number(value.toFixed(places)) : null;
const metricValue = (audits, id, places = 0) => round(audits?.[id]?.numericValue, places);
const fieldValue = (metrics, id, divisor = 1, places = 0) => {
  const value = metrics?.[id]?.percentile;
  return Number.isFinite(value) ? round(value / divisor, places) : null;
};

const results = [];
const failures = [];
if (!apiKey) {
  failures.push({
    page: 'All pages',
    url: baseUrl,
    strategy: 'mobile and desktop',
    error: 'PAGESPEED_API_KEY is not configured; unauthenticated PSI requests are skipped to avoid exhausting the shared daily quota.'
  });
}

for (const page of pages) {
  for (const strategy of strategies) {
    const targetUrl = new URL(page.path, baseUrl).toString();
    const endpoint = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
    endpoint.searchParams.set('url', targetUrl);
    endpoint.searchParams.set('strategy', strategy);
    endpoint.searchParams.append('category', 'performance');
    if (apiKey) endpoint.searchParams.set('key', apiKey);

    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(180000) });
      const payload = await response.json();
      if (!response.ok) {
        const message = payload?.error?.message || response.statusText || 'Unknown PageSpeed API error';
        throw new Error('HTTP ' + response.status + ': ' + message);
      }

      const lighthouse = payload.lighthouseResult || {};
      const audits = lighthouse.audits || {};
      const field = payload.loadingExperience?.metrics || {};
      const originField = payload.originLoadingExperience?.metrics || {};
      const fieldMetrics = Object.keys(field).length ? field : originField;
      const result = {
        page: page.label,
        url: targetUrl,
        strategy,
        performanceScore: round((lighthouse.categories?.performance?.score ?? NaN) * 100),
        lab: {
          lcpMs: metricValue(audits, 'largest-contentful-paint'),
          inpMs: metricValue(audits, 'interaction-to-next-paint'),
          cls: metricValue(audits, 'cumulative-layout-shift', 3),
          fcpMs: metricValue(audits, 'first-contentful-paint'),
          tbtMs: metricValue(audits, 'total-blocking-time'),
          speedIndexMs: metricValue(audits, 'speed-index'),
          ttfbMs: metricValue(audits, 'server-response-time')
        },
        field: {
          lcpMs: fieldValue(fieldMetrics, 'LARGEST_CONTENTFUL_PAINT_MS'),
          inpMs: fieldValue(fieldMetrics, 'INTERACTION_TO_NEXT_PAINT'),
          cls: fieldValue(fieldMetrics, 'CUMULATIVE_LAYOUT_SHIFT_SCORE', 1000, 3),
          fcpMs: fieldValue(fieldMetrics, 'FIRST_CONTENTFUL_PAINT_MS'),
          ttfbMs: fieldValue(fieldMetrics, 'EXPERIMENTAL_TIME_TO_FIRST_BYTE')
        },
        fieldDataSource: Object.keys(field).length ? 'url' : Object.keys(originField).length ? 'origin fallback' : 'unavailable'
      };
      results.push(result);
      fs.writeFileSync(path.join(outputDir, page.key + '-' + strategy + '.json'), JSON.stringify(payload, null, 2));
      process.stdout.write(
        page.label + ' | ' + strategy + ' | score ' + (result.performanceScore ?? 'n/a') +
        ' | lab LCP ' + (result.lab.lcpMs ?? 'n/a') + ' ms' +
        ' | INP ' + (result.lab.inpMs ?? 'n/a') + ' ms' +
        ' | CLS ' + (result.lab.cls ?? 'n/a') +
        ' | field ' + result.fieldDataSource + '\n'
      );
    } catch (error) {
      const failure = { page: page.label, url: targetUrl, strategy, error: String(error) };
      failures.push(failure);
      process.stderr.write('PageSpeed failed: ' + page.label + ' (' + strategy + '): ' + failure.error + '\n');
    }
    await sleep(1500);
  }
}

const summary = { baseUrl, generatedAt: new Date().toISOString(), results, failures };
fs.writeFileSync(path.join(outputDir, 'summary.json'), JSON.stringify(summary, null, 2));
const table = [
  '# NIAZ NET PageSpeed Insights',
  '',
  'Read-only Google PageSpeed Insights API audit of the current public Production site.',
  '',
  '| Page | Strategy | Performance | Lab LCP (ms) | Lab INP (ms) | Lab CLS | Lab FCP (ms) | Lab TBT (ms) | Field data |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---|',
  ...results.map((r) => '| ' + r.page + ' | ' + r.strategy + ' | ' + (r.performanceScore ?? '—') + ' | ' +
    (r.lab.lcpMs ?? '—') + ' | ' + (r.lab.inpMs ?? '—') + ' | ' + (r.lab.cls ?? '—') + ' | ' +
    (r.lab.fcpMs ?? '—') + ' | ' + (r.lab.tbtMs ?? '—') + ' | ' + r.fieldDataSource + ' |'),
  '',
  failures.length ? '## API errors\n\n' + failures.map((f) => '- ' + f.page + ' (' + f.strategy + '): ' + f.error).join('\n') : 'All six PageSpeed requests completed successfully.',
  '',
  'Field data is route-level CrUX data when available; otherwise origin-level fallback is identified explicitly. Lab metrics are from the Lighthouse run returned by PageSpeed Insights.'
].join('\n');
fs.writeFileSync(path.join(outputDir, 'summary.md'), table + '\n');
if (failures.length) process.exitCode = 1;
