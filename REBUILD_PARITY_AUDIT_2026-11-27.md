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
- The same shared contact-flow module is loaded by the legacy shell and unified renderer. Contact/partner CTAs route to the corresponding localized form without opening Outlook prematurely. Forms expose a separate, explicit Outlook fallback and a website submission path.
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
- Clicking a CTA only navigates to the relevant localized enquiry form. Outlook opens only if the visitor explicitly selects the Outlook fallback inside the form.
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

Latest GitHub Actions Playwright run `46400127250` completed successfully with **74/74 tests passed** (the prior runs `46395982561` and `46395098653` also passed). It verifies:
- All 103 indexable routes and the five-language Contact/Partner forms.
- Contact/partner CTAs route to localized forms without opening Outlook; the separate Outlook fallback uses the same entered fields.
- Persian-only duplicate navigation removal while EN/TR remain unchanged.
- Mobile navigation open/close behavior and localized accessible labels in EN/FA/TR/ES/FR.
- Sports Nutrition content, localization and four reserved brand placeholders.
- SEO title/description uniqueness and length, sitemap/canonical/hreflang/x-default coverage, structured data and heading hierarchy.
- Static and hydrated image alternative text across all 103 routes.
- The three Persian FCM/CMO 301 redirects.
- Static hero-showcase image references across all 103 indexable pages resolve to existing local image assets; the stale EN/TR Cosmoderma MASPORT hero paths were corrected to the canonical `/images/COSMO/` files.
- API catalogue search, seven category filters, sorting, counts and empty state.
- All ten slideshow families, slide order/dots, keyboard/touch operation, reduced-motion and missing-image fallback.
- FCM/CMO form selection, localized fields, editable HTML downloads, print and required-field validation.

The same run captures 14 representative routes at desktop (1440px), tablet (820px) and mobile (390px), and checks for horizontal overflow on the rebuild at every tested viewport. The latest visual artifact was manually inspected: homepage parity is pixel-identical at all three sizes; Contact/Partner controls, the FCM/CMO questionnaire plus its shared website-send/Outlook controls, and Sports Nutrition copy account for intentional content/height differences; hero slideshow imagery is rendered from the existing approved manifest without changing image files. The FCM/CMO mobile action buttons stack vertically and remain within the viewport. The 54 original slideshow PNGs remain unchanged and validate at 1944×809. The new static hero-image reference regression also passed in the latest run.

**Visual parity is now split by scope:**
- Homepage: complete. Live and rebuild full-page screenshots are pixel-identical at desktop, tablet and mobile.
- Other pages: all 14 desktop pairs have been reviewed. The layouts remain closely aligned except for approved content/function additions: Contact/Partner pages have the new explicit website-send and Outlook-fallback controls; Contract Manufacturing now includes the interactive FCM/CMO questionnaire and download options; Sports Nutrition contains the approved SEO/content revision. These changes intentionally alter page height/content.
- Tablet/mobile: screenshot evidence and overflow checks pass for all 14 routes; remaining detailed visual acceptance is still open for non-homepage pages, especially the long FCM/CMO questionnaire and updated Sports Nutrition content.

Do not remove legacy source or release the rebuild until the remaining non-homepage visual acceptance and external email dependency are resolved or explicitly accepted.

## Release decision

The working branch is a consolidated remediation candidate, not a Production release. Keep PR #67 unmerged until all available CI/browser checks pass, the visual parity comparison is accepted, and the Microsoft Graph configuration dependency is resolved or explicitly accepted as a remaining external blocker.

No merge, Production deployment, or legacy-source cleanup is authorized by this report.


## 30 November follow-up — latest consolidated verification

- Latest branch commit at the time of this check: `c0376db330fcb0595d208f41ef112df4705b7598`.
- Latest Playwright run `46405683093`: **74/74 tests passed**. This includes the 103 indexable routes checked at desktop (1440px), tablet (820px) and mobile (390px) for horizontal overflow and the five-language Contact/Partner flows.
- The previous all-route run exposed a horizontal-overflow regression on Persian Contact and Become Our Partner pages. The cause was the hidden honeypot input positioned at `left:-10000px`. The shared contact-flow module now clips the honeypot within a one-pixel visually-hidden treatment; the latest all-route viewport test passes.
- Localized CTA destinations now resolve through fixed EN/FA/TR/ES/FR route choices. The CodeQL PR check reports no new alerts in changed code.
- The latest 14-route visual artifact was captured at all three viewport sizes and manually inspected. Homepage and About remain pixel-identical to Production at all three sizes. Other sampled pages remain closely aligned; approved Contact/Partner controls, the FCM/CMO questionnaire and the Sports Nutrition content revision account for intentional content/height differences.
- Vercel Preview deployment `dpl_HZTYbMdpwLJMAXVcqjDCC36RAVR1` is READY. Its build log confirms 103 indexable pages and 3 redirect aliases. This is a Preview only; Production and `main` remain untouched.
- The 54 original slideshow PNG files remain unchanged and validate at 1944×809.

**Still open:** route-by-route visual acceptance for unsampled page families; real Graph email receipt pending Microsoft Entra Mail.Send consent and the required Vercel environment variables; approved separate Vitacosmetic slide artwork not yet supplied; PageSpeed Insights/Core Web Vitals measurements; safe branch cleanup (no deletion is authorized).
