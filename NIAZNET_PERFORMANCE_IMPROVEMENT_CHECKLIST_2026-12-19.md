# NIAZ NET — Performance Improvement Checklist

**Created:** 19 December 2026  
**Baseline URL:** https://www.niaznet.net/  
**Report timestamp:** 19 December 2026, 07:05 (GMT+3:30)  
**Related master audit:** `NIAZNET_MASTER_TECHNICAL_AUDIT_2026-11-22.md`, item #183  
**Related historical parity audit:** `REBUILD_PARITY_AUDIT_2026-11-27.md`

## Operating rules

- Diagnosis before implementation. Capture evidence for the exact LCP element and network resource before changing anything.
- Do not delete, recompress, replace, rename or reorder images until each candidate is traced to its real page usage and visual quality can be preserved.
- Do not change the approved slideshow, image dimensions, artwork, layout, colors, fonts or visual system without explicit approval.
- No Production deployment, manual deployment, Vercel Production setting changes, secrets, paid tools or new services.
- Use one small, reversible source change per branch/PR, with a regression test and before/after evidence.
- Keep this performance work separate from the older sequential technical-audit checklist; cross-reference findings without mixing scopes.
- Preserve the original baseline. Re-test under the same mobile/desktop conditions after each approved repair.

## 1. Recorded baseline

### Mobile

Device emulation: Moto G Power; Lighthouse 13.8.0; Slow 4G; single-page initial load.

| Metric | Baseline |
|---|---:|
| Performance | 74 |
| Accessibility | 92 |
| Best Practices | 96 |
| SEO | 100 |
| First Contentful Paint | 1.1 s |
| Largest Contentful Paint | 12.1 s |
| Total Blocking Time | 0 ms |
| Cumulative Layout Shift | 0 |
| Speed Index | 3.7 s |
| Total transferred payload | 3,785 KiB |

### Desktop

| Metric | Baseline |
|---|---:|
| Performance | 89 |
| Accessibility | 92 |
| Best Practices | 96 |
| SEO | 100 |
| First Contentful Paint | 0.2 s |
| Largest Contentful Paint | 2.2 s |
| Total Blocking Time | 0 ms |
| Cumulative Layout Shift | 0 |
| Speed Index | 0.4 s |
| Total transferred payload | 3,292 KiB |

### Lighthouse opportunities and diagnostics

- Image delivery: estimated savings ~2,884 KiB.
- Cache lifetimes: estimated savings ~498 KiB.
- Render-blocking requests: estimated savings ~150 ms.
- Image elements missing explicit width/height.
- JavaScript minification: estimated savings ~4 KiB.
- Total mobile payload: 3,785 KiB.
- Browser console errors were reported under Best Practices.
- Real-user CrUX data: unavailable. These lab values are not field Core Web Vitals.

## 2. Investigation sequence — remaining diagnostic evidence

- [ ] Open **LCP breakdown** and record the exact LCP DOM element, its image/text source, URL, transfer size, request start, resource load delay, resource load duration and render delay.
- [ ] Open **Improve image delivery** and record each image URL, displayed dimensions, intrinsic dimensions, format, transfer size and estimated savings. Map each URL to its source asset and every page/manifest reference.
- [ ] Open **View Treemap** and record the largest JavaScript/CSS/image resources, their source files and whether they are needed on the homepage's initial render.
- [ ] Inspect the network dependency tree and identify render-blocking requests and critical request chains.
- [ ] Inspect cache headers/lifetimes for the resources responsible for the ~498 KiB estimate.
- [ ] Capture the browser console errors with exact message, URL and stack/source location.
- [ ] Repeat baseline capture only if report conditions differ; keep the original numbers intact.

## 3. Repair priorities — only after evidence

1. **Critical: mobile LCP 12.1 s.** Identify the exact element and determine whether the delay is discovery, priority, transfer, decoding or rendering. Do not assume it is the hero image until LCP breakdown proves it.
2. **Very high: image delivery.** Resolve the ~2,884 KiB estimate by exact file and page mapping. Preserve image quality, approved artwork and slideshow sequence.
3. **High: payload and caching.** Review the 3,785 KiB mobile payload and the ~498 KiB cache opportunity.
4. **Medium: render-blocking resources.** Evaluate the ~150 ms opportunity only after LCP critical path is understood.
5. **Low/targeted: JavaScript minification.** The estimated saving is only ~4 KiB; avoid broad refactors for this.
6. **Accessibility follow-up:** touch targets do not have sufficient size/spacing; document lacks a main landmark; heading levels are not sequential.
7. **Best Practices follow-up:** resolve browser console errors; assess CSP, HSTS, COOP, clickjacking protection and Trusted Types through a separate security review, not by weakening current policy.

## 4. Verification and completion evidence

- [ ] Exact LCP element and cause documented before code changes.
- [ ] Each image candidate traced to source file and all uses before any optimization.
- [ ] Before/after mobile and desktop Lighthouse reports captured under matching conditions.
- [ ] No regression to slide count/order, visual artwork, page content, SEO, accessibility or navigation.
- [ ] Browser console and network checked after each repair.
- [ ] Focused and full regression suites passed.
- [ ] Production status/settings unchanged; no manual deploy.
- [ ] Final report records measured improvement, remaining limitations and exact merged PRs.

**Current status:** baseline recorded. On 2026-12-20, all 19 homepage slideshow images were compressed on an authorized repair branch, reducing their combined size by 52.49% while preserving 1944×809 dimensions and manifest order. Details and quality checks are recorded in section 5 and master audit item #184. This is not a verified LCP fix: exact LCP element/resource evidence and a matching before/after Lighthouse run are still outstanding; issue #183 remains open. No Production deployment or settings change.


## 5. Completed owner-approved homepage slideshow asset reduction — 2026-12-20

- [x] All 19 paths in `images/slideshow-manifest.json` were reduced; no partial set.
- [x] Total: 10,657,716 → 5,063,488 bytes (5,594,228 bytes saved; 52.49%).
- [x] Every slide remains 1944×809; count, order, manifest and layout are unchanged.
- [x] Candidate selection used per-slide q92/q95 lossy WebP and required smaller output plus PSNR ≥39.5 dB, mean tilewise SSIM ≥0.994 and minimum tile score ≥0.850.
- [x] Five regression tests passed; site integrity check passed.
- [x] Side-by-side spot-check of the three largest slides showed no obvious visible change. This is not a full manual pixel inspection of all 19.
- [ ] Capture matching mobile and desktop Lighthouse reports and exact LCP resource evidence. Do not claim this asset reduction improved LCP until measured.
- Evidence: GitHub Actions run 50592280607; image commit `bfe199f232a7081b95e722bd0964681e3ae39a41`.

The one-off compressor, tests and branch-only workflow were removed after producing and verifying the assets; the merged PR retains the 19 optimized images and checklist evidence only. PR #122 was squash-merged to `main` on 2026-12-20 at 07:49:27 UTC as `a8ef27366dd51915f5c0614c55620134515986f9`; the working branch was retained. No manual/Production deployment or Production-setting change was made.


## 6. Production Lighthouse follow-up — 2026-12-21

Run against `https://www.niaznet.net/` using Lighthouse 13.4.0 at 2026-12-21 06:57 UTC. This is a new lab run, not a perfectly identical repeat of the 19 December PSI run (tool/version and run environment differ), so compare directionally and retain the original baseline.

| Metric | 19 Dec mobile baseline | 21 Dec mobile | 19 Dec desktop baseline | 21 Dec desktop |
|---|---:|---:|---:|---:|
| Performance | 74 | 75 | 89 | 92 |
| Accessibility | 92 | 92 | 92 | 92 |
| Best Practices | 96 | 100 | 96 | 100 |
| FCP | 1.1 s | 0.9 s | 0.2 s | 0.3 s |
| LCP | 12.1 s | 9.3 s | 2.2 s | 1.9 s |
| TBT | 0 ms | 0 ms | 0 ms | 0 ms |
| CLS | 0 | 0 | 0 | 0 |
| Speed Index | 3.7 s | 0.9 s | 0.4 s | 0.4 s |

### New evidence

- Mobile image-delivery insight: estimated savings 1,732 KiB; desktop: 1,677 KiB.
- Largest listed image candidate: shared header logo `/images/niaz-net-logo.png`, 1,061,447 bytes, intrinsic dimensions 2048×765. Source audit confirms it is used in the shared header; CSS renders it at 64px desktop and 52px mobile height.
- The homepage first hero image `/images/optimized-slides/00ALL.webp` is 391,406 bytes, 1944×809. Prerendered HTML emits it with `fetchpriority="high"` and a matching `rel=preload`.
- Lighthouse also flags 23 image candidates in total, one render-blocking stylesheet (`/rebuild/site.css`, 8,814 bytes), approximately 4.6 KiB unminified JS in `/rebuild/site.js`, and missing explicit dimensions on two logo instances.
- Accessibility findings remain: non-sequential heading level (`h3`), 19 undersized slideshow dot targets, and missing main landmark.

### Still required before implementation

- [ ] Obtain the exact LCP element breakdown and confirm whether the LCP is the hero slide, logo or another element. The current Lighthouse connector response omits this breakdown; do not infer LCP attribution from the image-delivery list.
- [ ] Map all 23 image-delivery candidates to their source files, intrinsic/displayed dimensions, transfer sizes and page/manifest usages.
- [ ] Inspect the treemap, network dependency tree, cache headers and exact browser console errors.
- [ ] Only after exact LCP attribution and source mapping, propose one small reversible repair with a regression test and matching before/after mobile+desktop measurements.

No source assets, code, CSS, JavaScript, Vercel settings or Production deployment were changed during this diagnostic update.
