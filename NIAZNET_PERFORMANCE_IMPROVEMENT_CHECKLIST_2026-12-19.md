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

## 2. Investigation sequence — no code changes yet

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

**Current status:** baseline recorded; diagnostic evidence (LCP breakdown, image candidates and treemap) still required. No performance code or image changes authorized or made.
