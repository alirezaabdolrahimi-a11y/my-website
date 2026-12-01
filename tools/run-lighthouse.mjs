import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const baseUrl = process.env.PAGESPEED_BASE_URL || 'https://www.niaznet.net';
const chromePath = process.env.CHROME_PATH;
if (!chromePath) throw new Error('CHROME_PATH is required for the Lighthouse fallback.');

const pages = [
  { key: 'home', label: 'Homepage', path: '/' },
  { key: 'contact', label: 'Contact', path: '/contact.html' },
  { key: 'sports-nutrition', label: 'Sports Nutrition', path: '/sports-nutrition.html' }
];
const strategies = ['mobile', 'desktop'];
const outputDir = path.resolve('artifacts/lighthouse');
fs.mkdirSync(outputDir, { recursive: true });

const round = (value, places = 0) => Number.isFinite(value) ? Number(value.toFixed(places)) : null;
const results = [];
const failures = [];

for (const page of pages) {
  for (const strategy of strategies) {
    const targetUrl = new URL(page.path, baseUrl).toString();
    const outputPath = path.join(outputDir, page.key + '-' + strategy + '.json');
    const args = [
      '--yes',
      'lighthouse@13.6.0',
      targetUrl,
      '--only-categories=performance',
      '--output=json',
      '--output-path=' + outputPath,
      '--chrome-path=' + chromePath,
      '--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage',
      '--quiet'
    ];
    if (strategy === 'desktop') args.push('--preset=desktop');
    else args.push('--form-factor=mobile', '--throttling-method=simulate');

    process.stdout.write('Lighthouse: ' + page.label + ' (' + strategy + ')\n');
    const run = spawnSync('npx', args, { encoding: 'utf8', timeout: 120000 });
    if (run.status !== 0 || !fs.existsSync(outputPath)) {
      const error = (run.stderr || run.stdout || 'Lighthouse exited with status ' + run.status).trim();
      failures.push({ page: page.label, strategy, url: targetUrl, error });
      process.stderr.write('Lighthouse failed: ' + page.label + ' (' + strategy + '): ' + error + '\n');
      continue;
    }

    const report = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    const audits = report.audits || {};
    const result = {
      page: page.label,
      url: targetUrl,
      strategy,
      performanceScore: round((report.categories?.performance?.score ?? NaN) * 100),
      lcpMs: round(audits['largest-contentful-paint']?.numericValue),
      inpMs: round(audits['interaction-to-next-paint']?.numericValue),
      cls: round(audits['cumulative-layout-shift']?.numericValue, 3),
      fcpMs: round(audits['first-contentful-paint']?.numericValue),
      tbtMs: round(audits['total-blocking-time']?.numericValue),
      speedIndexMs: round(audits['speed-index']?.numericValue),
      ttfbMs: round(audits['server-response-time']?.numericValue)
    };
    results.push(result);
    process.stdout.write(
      page.label + ' | ' + strategy + ' | score ' + (result.performanceScore ?? 'n/a') +
      ' | LCP ' + (result.lcpMs ?? 'n/a') + ' ms' +
      ' | INP ' + (result.inpMs ?? 'n/a') + ' ms' +
      ' | CLS ' + (result.cls ?? 'n/a') + '\n'
    );
  }
}

const summary = { baseUrl, generatedAt: new Date().toISOString(), engine: 'Lighthouse CLI (same Lighthouse engine family used by PageSpeed Insights)', results, failures };
fs.writeFileSync(path.join(outputDir, 'summary.json'), JSON.stringify(summary, null, 2));
const markdown = [
  '# NIAZ NET Lighthouse fallback',
  '',
  'Google PageSpeed Insights data was unavailable for this run; these are local Lighthouse lab audits against the pre-rendered static build of the current PR branch. No CrUX field data is included.',
  '',
  '| Page | Strategy | Performance | LCP (ms) | INP (ms) | CLS | FCP (ms) | TBT (ms) | Speed Index (ms) |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...results.map((r) => '| ' + r.page + ' | ' + r.strategy + ' | ' + (r.performanceScore ?? '—') + ' | ' +
    (r.lcpMs ?? '—') + ' | ' + (r.inpMs ?? '—') + ' | ' + (r.cls ?? '—') + ' | ' +
    (r.fcpMs ?? '—') + ' | ' + (r.tbtMs ?? '—') + ' | ' + (r.speedIndexMs ?? '—') + ' |'),
  '',
  failures.length ? '## Lighthouse errors\n\n' + failures.map((f) => '- ' + f.page + ' (' + f.strategy + '): ' + f.error).join('\n') : 'All six Lighthouse lab audits completed successfully.',
  '',
  'This is a lab-data fallback, not Google PageSpeed Insights CrUX field data.'
].join('\n');
fs.writeFileSync(path.join(outputDir, 'summary.md'), markdown + '\n');
if (failures.length) process.exitCode = 1;
