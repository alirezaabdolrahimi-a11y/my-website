# NIAZ NET — Technical SEO Audit and Remediation Status

**Audit baseline:** 2026-11-28  
**Remediation branch:** `work/niaznet-completion-2026-11-30`  
**Repository:** `alirezaabdolrahimi-a11y/my-website`  
**Status:** Source changes integrated in the working branch; CI/browser verification pending. Nothing in this report implies Production deployment.

## Current inventory on the remediation branch

- Page inventory: 106 records.
- Indexable pages: 103.
- Redirect aliases: 3.
- Four localized contact/partner pages have been added for Spanish and French.
- SEO metadata is unique across the 103 indexable records; titles are limited to 60 characters and descriptions to 160 characters in the inventory data.
- `vercel.json` contains nine redirects: six existing country-based redirects and three permanent Persian FCM/CMO legacy redirects.

## Findings and remediation

### 1. Sitemap coverage

**Baseline finding:** The committed sitemap contained 69 URLs while the original inventory had 99 indexable pages.

**Branch remediation:** The sitemap has been regenerated from the expanded inventory and now contains 103 URL entries. Redirect aliases are excluded. The sitemap includes language alternates and an `x-default` entry wherever an English counterpart exists.

**Verification still required:** Run the prerender validation and compare the generated sitemap URL set against all 103 indexable inventory records in CI.

### 2. x-default and reciprocal language alternates

**Baseline finding:** The page generator and sitemap writer did not preserve `x-default`.

**Branch remediation:** The generator now emits `x-default` for page groups with an English version. The new Spanish and French contact/partner pages participate in their respective alternate groups.

**Verification still required:** Confirm generated page alternates and sitemap alternates in the browser/build tests, including the five-language contact and partner groups.

### 3. Structured data

**Baseline finding:** Legacy homepage files contained Organization and WebSite JSON-LD, but the prerender generator did not preserve it.

**Branch remediation:** The generator now emits Organization structured data on indexable pages and WebSite structured data on homepages.

**Verification still required:** Validate the generated JSON-LD output and inspect the live deployed pages after separately authorized release.

### 4. Homepage fragment target

**Baseline finding:** Eighty internal links referenced `#home`, but the new hero renderer did not provide that target.

**Branch remediation:** Both the prerendered hero and the hydrated renderer now assign `id="home"` to the five localized homepage routes.

**Verification still required:** Run the static prerender checks and verify that hydration preserves exactly one homepage target and no non-homepage target.

### 5. Metadata uniqueness and length

**Branch remediation:** SEO titles and descriptions have been merged into the page inventory and checked for uniqueness and length across all 103 indexable records. A Playwright regression test now checks the generated HTML rather than trusting the source inventory alone.

**Verification still required:** CI must complete the full generated-page test.

### 6. Service tile semantics and image accessibility

**Branch remediation:** Service tile labels use the shared `.service-card-title` style hook in both static and hydrated rendering. Decorative service icons have empty alt text and are hidden from assistive technology. Image-alt regression tests have been added.

**Verification still required:** Review failures, if any, from the full final-DOM image audit.

## Other SEO checks not covered by repository-only verification

- Google Search Console indexing, crawl statistics, query performance and coverage.
- Backlink profile and referring-domain quality.
- Search-volume and keyword-difficulty metrics.
- Production response headers, canonical tags and rendered markup after release.
- Real-world search appearance after recrawl.

## Release boundary

The remediation is being prepared on a dedicated branch and draft PR. No `main` push, PR merge, Production deployment, or Vercel environment change has been made. The working branch contains source and test changes only; Production behavior must be checked after separate release approval.
