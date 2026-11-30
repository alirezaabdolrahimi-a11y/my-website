# NIAZ NET — Live / Unified Rebuild Parity Audit

**Updated:** 30 November 2026  
**Working branch:** `work/niaznet-completion-2026-11-30`  
**Production baseline in repository:** `main` at `451fd43158a4468a5a61a910e631efac8c53b863`  
**Latest Production deployment observation retained from 27 November:** `dpl_82iPrspC4hKHU7y2HizuFqShYRYg` (READY; no deployment action taken)

## Scope and safety

This report now distinguishes repository/branch changes from verified Production behavior.

- All remediation work described below is on the isolated working branch and its draft PR #67.
- No push to `main`, PR merge, Production deployment, Vercel setting change, DNS change, billing action or secret modification has been performed.
- Image and slideshow binaries have not been edited, moved, renamed or deleted.
- The 27 November Production observations below have not been re-fetched in this update; they remain historical observations, not a claim about the current live response.

## Current working-branch inventory

- 106 page records: 103 indexable pages and 3 redirect aliases.
- Language records: EN 32, FA 34, TR 33, ES 3 and FR 4.
- Four localized contact/partner pages were added for ES/FR.
- Three Persian legacy FCM/CMO aliases are configured as HTTP 301 redirects to the shared Persian Contract Manufacturing page.
- SEO metadata has been merged for the 103 indexable records; the source inventory has unique titles up to 60 characters and descriptions up to 160 characters.
- The sitemap has been regenerated to 103 indexable URL entries with language alternates and x-default where an English counterpart exists.
- The prerender generator now emits Organization JSON-LD and homepage WebSite JSON-LD, preserves the homepage #home fragment, and checks sitemap count and structured data.
- The same shared contact-flow module is loaded by the legacy shell and unified renderer. Contact/partner CTAs route to the corresponding localized form and open Outlook Web compose. Forms expose a separate Outlook fallback and a website submission path.
- A server-side Microsoft Graph endpoint exists, but actual delivery is not enabled until Microsoft Entra application permissions and Vercel environment variables are configured.
- The Sports Nutrition content update is included in EN/TR/FA; four reserved brand-logo placeholders remain empty.
- Static and hydrated service tile titles now use the same semantic styling hook. The target remains 18 primary tiles plus 3 separate VIP tiles.
- The API catalogue source remains 239 unique records in 7 categories.
- The shared slideshow manifest remains the source of truth: 54 assets across 10 groups, including 19 Home slides. No image binaries were changed.
- The repository retains 30 FCM/CMO downloadable files (15 HTML and 15 RTF).

## Contact forms and CTA behavior

### Implemented on the working branch

- A single shared browser-side contact flow is used instead of duplicated submit handlers.
- Contact and partnership links route to the correct language-specific intake page.
- Clicking a CTA opens an Outlook Web compose window and navigates/scrolls to the relevant form.
- Each form has a website-send action and a prefilled Outlook fallback action.
- The same submitted fields are passed to the website API and Outlook compose path.
- The server endpoint validates fields, rejects unexpected origins, uses a honeypot, and returns explicit failure states instead of showing false success.

### External dependency still open

Real website-to-mailbox delivery requires:
- Microsoft Entra application registration with Graph application Mail.Send permission and admin consent.
- Vercel environment variables: MS_GRAPH_TENANT_ID, MS_GRAPH_CLIENT_ID and MS_GRAPH_CLIENT_SECRET; optional MS_GRAPH_SENDER.
- A real end-to-end submission test confirming receipt at info@niaznet.net.

No Vercel settings or secrets have been changed. Until that configuration is separately authorized and tested, the direct-send path must display an honest failure and the Outlook fallback remains available.

## Browser and visual verification status

A draft PR and GitHub Actions QA workflow are being used to verify:
- EN/FA/TR/ES/FR contact and partner form routes.
- Outlook Web compose navigation and website form submission handling.
- Persian-only duplicate navigation removal while EN/TR remain unchanged.
- Sports Nutrition content and reserved brand slots.
- SEO title/description uniqueness and length.
- One H1 and heading-level sequence.
- Static and hydrated image alternative text.
- FCM/CMO 301 redirects.
- Prerender sitemap, x-default, JSON-LD and homepage anchor validations.

These tests are not marked complete until the current workflow run succeeds and its artifacts are reviewed.

**Visual parity remains open.** The previous screenshot comparison identified differences in header, hero, slideshow size, service tile layout, cards, section hierarchy and footer. The current branch has not yet passed a complete fresh desktop/tablet/mobile screenshot comparison against Production. Do not remove legacy source or release the rebuild until that comparison is reviewed.

## Release decision

The working branch is a consolidated remediation candidate, not a Production release. Keep PR #67 unmerged until all available CI/browser checks pass, the visual parity comparison is accepted, and the Microsoft Graph configuration dependency is resolved or explicitly accepted as a remaining external blocker.

No merge, Production deployment, or legacy-source cleanup is authorized by this report.
