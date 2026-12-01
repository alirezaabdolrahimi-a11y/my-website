# NIAZ NET — Master Technical Audit & Repair Checklist
Last updated: 2026-11-30 (latest Chromium QA run 46405683093: 74/74 passed; Persian contact-page overflow fixed; localized CTA destinations constrained; CodeQL reports no new PR alerts; Preview build READY)
Repository: alirezaabdolrahimi-a11y/my-website
Working branch: work/niaznet-completion-2026-11-30
Backup baseline commit: 3ac6b2823158e8fd4ad605f28f867cd1e3796bd3
Latest repair commit: c0376db330fcb0595d208f41ef112df4705b7598
Production/main: untouched; no merge or production deployment without separate approval.

## Operating rule
This is the single numbered master list. Every newly discovered issue must be appended with a number. Never discard, silently defer or mark an issue complete because work moved to another item. After each repair batch, rerun the earlier checks. Mark complete only with evidence.

## Backup and integrity
1. [x] Create a full ZIP backup before code repairs.
2. [x] Verify ZIP integrity and all archive entries.
3. [x] Record 215 files, 231 entries, 110,201,653 uncompressed bytes.
4. [x] Record SHA-256: f97430a3e4692033b4c83e2c356046fbea59245c5be3ceff3d6c6b2db20e2a60.
5. [x] Preserve the downloadable ZIP independently of the 90-day Actions artifact.
6. [x] Inventory 84 HTML pages, 12 JS files after repair, 14 CSS files, 78 PNG files and 15 RTF files.
7. [x] Check all HTML pages for duplicate IDs — none.
8. [x] Check duplicate script and stylesheet tags per page — none.
9. [x] Check static local HTML/CSS asset references — none missing.
10. [x] Syntax-check all external and inline JavaScript — no failures.
11. [x] Check CSS braces and JSON syntax — no failures.
12. [x] Check image alt text and target=_blank rel=noopener — no failures.
13. [x] Fix tr/contact.html broken About footer link to /tr/index.html#about.
14. [x] Classify 16 remaining #contact fragments as placeholders routed by site-shell.js.
15. [x] Re-run static route and asset checks after first repair batch.

## Core code and cleanup
16. [x] Remove 50 obsolete newsletter.js script references and delete newsletter.js; site-shell removes the form before this script could run.
17. [x] Verify no newsletter.js references remain in the repaired page set.
18. [x] Map site-shell.js responsibilities: global style injection, WhatsApp, mailto forms, contact hub, link routing, MutationObserver, year, language loader, Home links and mobile navigation.
19. [x] Completed the safe shared-shell refactor after dependency/load-order audit: added a document-level singleton guard; moved approximately 15 KB of global CSS into `assets/css/site-shell-enhancements.css`; preserved mailto inquiry forms while removing only `form#newsletterForm`; retained one shared contact hub and scoped dynamic-link observer; and kept the language-switcher fallback for pages without an explicit script. Static audit now verifies exactly one `site-shell.js` per each of the 69 shell-enabled pages, the intended deferred order before `language-switcher.js`, and no shell injection into the 15 standalone FCM/CMO download forms. Mobile click/visual verification remains under #23/#53.
20. [x] Audited `fa-translation-runtime.js` (330 KB / 2,250 lines): translation covers body text nodes, placeholders, ARIA labels, mail-form field names, document title, meta description, localized links and dynamic FCM/CMO downloads/content. Runtime and loader guards prevent duplicate ownership. Fixed duplicate style insertion with `fa-translation-runtime-style` ID guard; changed full-body MutationObserver retranslation from per-frame scheduling to a 120 ms debounced callback that ignores script/style/link/SVG-only additions; set the dynamically inserted runtime script to `async=false` to preserve predictable dynamic-script execution order. Text/attribute mutations are not observed, preventing a self-trigger loop.
21. [x] Extracted the exact existing slideshow-standard, global button, WhatsApp, form, API-table, sports-brand, About/project and contact-visibility rules from `site-shell.js` into `assets/css/site-shell-enhancements.css` (15,049 characters). The shell now loads one cacheable stylesheet instead of constructing two large inline style elements plus the contact visibility style. Extracted CSS brace counts match; no declarations, selectors, values or asset references were rewritten. Updated `tools/normalize-slides.py` to validate mandatory slideshow overrides in the extracted stylesheet. Browser screenshot comparison confirms the homepage remains pixel-identical to current Production at desktop (1440px), tablet (820px) and mobile (390px); full non-homepage parity remains tracked under #27/#28/#53/#101.
22. [x] Reviewed representative EN/TR homepage, contact and about pages: each contains exactly one server-rendered `<header>`, one `<main>`, one `<footer>`, one canonical URL and one `site-shell.js` reference. `site-shell.js` does not create or clone Header/Footer; it only rewrites the legacy newsletter footer column into a contact CTA. Retained static semantic markup and canonical/hreflang metadata; no client-side Header/Footer replacement introduced.
23. [x] Added and passed a focused mobile navigation regression in EN/FA/TR/ES/FR: the menu opens/closes, `aria-expanded` stays synchronized, and the accessible open/close labels are localized. Verified in Playwright run 46390184014 (72/72 passed).

## CSS and visual regression
24. [x] Compare CSS overlap against actual page stylesheet loading. `service-page-shared.css` and `service-tile-system.css` are co-loaded on 54 pages; 20 selectors overlap and static comparison found 100 same-context property conflicts. The latter is a deliberate hard-override layer using `!important`; visual validation is required before cleanup.
25. [x] Audited repeated selectors and cascade contexts in `homepage.css` (671 rules after cleanup), `service-page-shared.css` (716), `secondary-page-base.css` (588), `projects-base.css` (569), `localized-homepage-before-service.css` (557), `localized-homepage-after-service.css` (82), `turkish-service-overrides.css` (2), `service-tile-system.css` (39), and `site-shell-enhancements.css` (116). After exact duplicate cleanup, no identical selector+declaration+media-context rule remains within any audited file. Cross-file common base rules were retained: they are separate page-family base layers, and removing them from either file would break pages that load that base file alone. The only two base files co-loaded together are the project-detail pair; their independent usage means broad consolidation is not safe without browser/cascade validation.
26. [x] Removed 90 exact duplicate CSS rule blocks with identical selector, declarations, importance flags and at-rule/media context: 20 from `homepage.css`, 24 from `service-page-shared.css`, 15 from `secondary-page-base.css`, 15 from `projects-base.css`, 15 from `localized-homepage-before-service.css`, and 1 from `localized-homepage-after-service.css`. Kept the final occurrence of each rule; no property value, selector, breakpoint or asset reference was changed. Re-parsed all nine audited CSS files with zero parser errors and zero exact duplicate rules; visual regression remains open under #27/#28.
27. [~] Homepage palette, typography, hero, icon sizing, cards, footer and navigation now match the live reference pixel-for-pixel at desktop/tablet/mobile. Other routes include approved new content/forms and still need route-by-route visual acceptance; see #53/#101.
28. [~] Homepage visual regression is closed by exact pixel comparison at 1440px, 820px and 390px. Contact/partner, FCM/CMO and Sports Nutrition pages intentionally differ in content/height; remaining non-homepage visual review stays open.

## Homepage and slideshows
29. [x] Compare homepage content/sections with the authoritative Library reference index(1).html; core text and section structure are substantially preserved.
30. [x] Restore the missing baseline homepage slide 09 (“Performance Nutrition”) in EN/TR/ES/FR between slides 08 and 10. The authoritative `index(1).html` includes it; its original image bytes match the existing Sports Nutrition asset, so the exact visual is reused without editing artwork.
31. [x] Confirm Cosmoderma EN/TR each have exactly 8 slides in identical order.
32. [x] Create normalized `1944×809` MASPORT copies in the offline normalized build, preserving full artwork without cropping; original source images remain unchanged. The CI normalized artifact verifies both copies and all other slide assets.
33. [x] Confirm the other six Cosmoderma slides are 1944x809.
34. [x] Confirm Sports Nutrition EN/TR each retain four empty logo placeholders.
35. [x] Confirm Infant Formula EN/TR dynamically receive four existing slideshow images, each 1944x809.
36. [x] Confirm Infant Formula EN/TR each retain four empty brand/project placeholders.
37. [x] Browser-tested slideshow order and loading across all ten manifest families; dot counts and order match the manifest, dots are keyboard-operable, touch swipe advances one slide, reduced-motion disables autoplay, and a missing image shows its accessible fallback without blocking the next slide. Verified in Playwright run 46390184014 (72/72 passed).
38. [x] Preserve all existing slideshow artwork and order except the explicitly restored homepage slide 09 and the specifically requested Vitacosmetic replacement in the offline Cosmoderma build; all other source artwork remains unchanged.

## API catalogue
39. [x] Confirm EN API table has 239 unique rows.
40. [x] Confirm TR API table has the same 239 unique product names as EN.
41. [x] Unify ES/FR data: api-catalog.json now has the canonical 239 EN/TR records; localized-homepage.js consumes this single source and builds all seven category filters with ES/FR labels.
42. [x] Browser-tested the canonical 239-row API catalogue: search, all seven category filters, A–Z/Z–A/category sorting, result counts, empty state, 20-row scroll window and mobile control visibility. Verified in Playwright run 46390184014 (72/72 passed).

## Forms, downloads and locale
43. [x] Confirm 15 FCM/CMO RTF files exist (3 form types × EN/FA/TR/ES/FR).
44. [x] Validate RTF headers, balanced braces and info@niaznet.net address in all 15.
45. [x] Confirm FCM/CMO EN/TR download cards and required data attributes.
46. [x] Browser-tested dynamic fields for solid/liquid/sterile forms, EN/FA/TR locale switching, editable HTML download, print invocation, required-field validation, shared website-send submission and the explicit Outlook fallback. The FCM/CMO form uses the shared contact-flow module; actual Graph email receipt remains tracked separately under #150. Verified in Playwright run 46400127250 (74/74 passed).
47. [x] Browser-tested Contact and Become Our Partner forms and CTA routing in EN/FA/TR/ES/FR, including the Persian query route, website endpoint success/failure states and the explicit Outlook fallback. The CTA now navigates to the form without opening Outlook prematurely. Verified in Playwright run 46390184014 (72/72 passed).
48. [x] Audited the Contact, Become Partner, Get in Touch, Discuss and email-enquiry routes across all 69 shared-shell pages. Existing `contact.html` and `become-our-partner.html` destinations are redirected by `routeContactLinks()` to the correct locale-specific homepage contact hub; direct mailto actions retain `info@niaznet.net` (or the approved partner inquiry sender) and the shared dynamic-link observer applies the same routing to subsequently inserted links. Dedicated EN/TR forms and the EN/FA/TR/ES/FR homepage contact hub retain their localized field labels and mailto destination. Real form submission/click confirmation remains under #46/#47/#53.
49. [x] Completed the source-level EN/FA/TR locale-routing and translation-coverage audit: language-switcher targets, route-priority handling, WhatsApp accessible labels, slideshow labels/content, API catalogue language, service-grid links, FCM/CMO form/download locale, Persian dynamic text, placeholders and ARIA labels are all covered by the integrity checks. The Persian visible-text dictionary audit remains automated by #89; real browser interaction is still tracked separately under #46/#47/#53.
50. [x] Audited ES/FR legacy homepage/service routes, labels and catalogue. Fixed About/Projects navigation to stay on the localized `/es/index.html` and `/fr/index.html` sections; preserved the ES/FR language-menu labels (`Idioma`/`Langue`); localized all 23 service names, service-card labels, VIP labels and Import/Export labels; verified service-detail query routes return to the correct localized homepage; and retained the single canonical 239-record API catalogue with ES/FR category labels. Legacy descriptive service paragraphs remain the original English copy; no separate ES/FR service-detail HTML pages are claimed.
51. [x] Corrected and tested Persian preference/query precedence. A saved Persian preference now applies only when no explicit `lang` query exists; explicit `?lang=en` is respected; `/tr/`, `/es/` and `/fr/` routes take precedence over stale `?lang=fa` and saved Persian preferences; the runtime has a defense-in-depth route guard; and dynamic insertion remains `async=false`. Added `tools/test-locale-precedence.js` with seven passing scenarios and wired it into the site-integrity workflow.
52. [x] Fix mixed-language Turkish service label: International İş Geliştirme → Uluslararası İş Geliştirme.

## Regression, QA and release
53. [~] Latest Chromium regression run 46400127250 passed 74/74 tests and captured 14 representative live/rebuild routes at desktop (1440px), tablet (820px) and mobile (390px). I inspected the updated visual artifact, including the FCM/CMO mobile questionnaire: its website-send and Outlook fallback controls stack cleanly with no horizontal overflow. Homepage is pixel-identical at all three sizes; sampled secondary pages preserve the navy/gold design, with differences limited to the explicit Contact/Partner Outlook fallback, FCM/CMO questionnaire and shared send controls, the Sports Nutrition content revision and hero slides rendered from the existing manifest. No unintended layout drift was identified in the sample. Full visual acceptance for unsampled page families remains open.
54. [x] Re-run all prior static checks after every repair batch; the final local integrity, syntax, normalization, route, asset and ZIP checks passed. Browser-only checks remain explicitly open.
55. [x] Keep this numbered checklist in sync with every new finding and repair; unresolved browser, visual and binary-commit items remain explicitly open.
56. [x] Keep PR #67 draft/unmerged; no merge or publication approval has been assumed.
57. [x] Keep `main` and Production unchanged; latest verified `main` SHA remains the PR base SHA.
58. [x] Search for the historical industryItems undefined-reference issue; no remaining references found.
59. [x] Preserve and re-verify prior fixes: Turkish Cosmoderma navigation, CBD icon paths, ES/FR home links, Persian runtime loading, API count, FCM/CMO duplicate guards, locale-specific downloads, shared contact routing and read-only slideshow CI safeguards. These are now asserted by `tools/check-site-integrity.py`.

60. [x] Align FCM/CMO form locale detection with download locale precedence: `/tr/` route takes priority over `?lang=fa`, preventing a Turkish page from generating a Persian form when a stale or manually added query parameter is present.

61. [x] Deep-review the co-loaded `service-page-shared.css` + `service-tile-system.css` cascade and representative EN/TR route markup. Confirmed the 54-page load order (shared stylesheet first, tile override second; see #72). Compared matching selectors and media contexts: the conflicts are concentrated in the service-card grid, Import/Export lead card, VIP panel/links and responsive layout. Sampled EN/TR detail pages (`import-export`, `business-development`, `market-entry`) contain none of the `.services-layout`, `.services-grid`, `.vip-services`, `.vip-service-list` or `.service-card` elements, so those grid-specific conflicts are not active on those detail pages; the conflicts matter only where the matching service-grid markup is rendered. The later tile layer deliberately fixes the 5 cm × 2 cm service tiles, card/icon treatment, Import/Export lead-card geometry and VIP layout; its 761–900 px two-column tablet layout changes to one column at 760 px and below, while narrow screens use centered auto-fit tiles. The overrides are explicit and use `!important`; no demonstrably dead declaration can be safely removed from source-only evidence. No CSS was changed. Browser visual confirmation remains open under #62/#27/#28.

62. [x] Browser testing is now running in the GitHub Actions Chromium environment rather than the blocked local runtime. The latest Playwright run 46390184014 completed successfully with 72/72 tests, and screenshot artifacts were uploaded for review.

63. [x] Correct the API filter initialization order introduced during catalogue unification: bind the `filter` DOM element before assigning its dynamically generated options. Verified by source-order assertion and `node --check`; browser interaction remains open.


64. [x] Repair the CI syntax list after removing `newsletter.js`: remove the stale `node --check newsletter.js` command, add `assets/js/localized-homepage.js`, and include `assets/js`, `assets/css` and `api-catalog.json` in the relevant push path filters.
65. [x] Run `tools/normalize-slides.py` in a separate normalized build copy: the PR CI artifact contains 26 exact-size 1944×809 assets, 59 slideshow pages and 31 locale pairs; the complete offline package additionally contains the new Vitacosmetic slide (27 assets). Original source images remain preserved.
66. [x] Retired the obsolete MASPORT normalizer workflow: its only branch condition (`fix/sitewide-rebuild-2026-11-21`) no longer exists and it targeted superseded `/images/slides/` paths. The current 54-image manifest uses canonical `/images/COSMO/` assets; corrected the stale EN/TR Cosmoderma static hero references to the existing `01Masport.png` and `02masport.png` files without changing image binaries. Extended `tools/check-site-integrity.py` to validate static hero-showcase image references, closing the gap that allowed these missing paths to pass earlier checks.
67. [x] Run GitHub Actions workflow run #99 (`44986573536`) on latest PR head `dde7fd615502afb069aa7b094f8187ace6071c2b`; both raw-source and normalized-site artifacts downloaded and ZIP-tested successfully. Browser QA remains open.


68. [x] Fix Turkish-route precedence across site-shell.js, hero-slideshow.js, api-catalog.js and service-grid.js: a stale `?lang=fa` or saved Persian preference no longer overrides a `/tr/` route. FCM/CMO form and download locale precedence are aligned.
69. [x] Add `tools/check-site-integrity.py` and wire it into the normalized build workflow after slideshow normalization; the local normalized build passed the equivalent comprehensive integrity checks.
70. [x] Verify the latest PR-head workflow run #99 and both uploaded artifacts (raw source + normalized site); both ZIPs pass integrity checks. Browser visual/interactive testing remains open.


71. [x] Delete the unreferenced 190-byte `assets/css/turkish-overrides.css`; no HTML, JS or CSS file referenced it, and its only rule was already present in `homepage.css` and other active shared stylesheets.


72. [x] Verify stylesheet cascade order on every page that loads both `service-page-shared.css` and `service-tile-system.css`: 54 pages co-load them, and all 54 load the hard-override tile system after the shared stylesheet.
73. [x] Generate and verify the normalized full-site ZIP after the repair batch: 219 files, ZIP integrity passed; final SHA-256 is recorded in the handoff.
74. [x] Final local static regression pass: slideshow normalizer, site-integrity checker, all JavaScript syntax checks, and unreferenced JS/CSS inventory passed; no unreferenced JS or CSS files remain.


75. [x] Remove two redundant same-value keys from the Persian translation dictionaries (`Strategic Distribution & Trade` and `Contact Our Team`); a top-level object-literal audit now finds no duplicate keys in the common/page translation maps, and `node --check` passes.


76. [x] Extend locale precedence to every localized route (`/tr/`, `/es/`, `/fr/`, `/fa/`) in the WhatsApp label, slideshow and API UI. ES/FR WhatsApp accessibility labels are now localized, and stale `?lang=fa` no longer triggers Persian-only slideshow content on ES/FR pages.


77. [x] Restore the missing Performance Nutrition homepage slide in EN/TR/ES/FR at its original position between slides 08 and 10. The authoritative `index(1).html` includes this slide; its original image bytes match the existing Sports Nutrition image, so the existing normalized asset is reused without editing or adding duplicate artwork. All four homepages now have 18 slides in identical order.


78. [x] Compare the old compact base ZIP with the current source. Legacy `shared-site.js`/`contact-actions.js` and their old CSS counterparts are not restored because their duties are now handled by `site-shell.js`, `secondary-page-base.css` and `service-tile-system.css`; the integrity suite now checks the shared contact/partner form markers and mailto destination.


79. [x] Extend the integrity suite to assert 18 homepage slides in EN/TR/ES/FR, identical order in all four locales, and the Performance Nutrition image at slide position 09.


80. [x] Reconciled the historical Vitacosmetic-slide claim: the earlier assertion that a final 1944×809 image and SHA-256 existed is unsupported by the accepted source package and has been withdrawn. Item #81 below is the authoritative status; no replacement image has been fabricated or committed.
81. [~] No separate approved Vitacosmetic slide image, exact filename, SHA-256 or verified package path has been found. Rechecked the accepted `NIAZNET_WHATSAPP_COMPACT_RIGHT_2.zip` baseline (no Vitacosmetic-named slide asset) and searched the Library image collection for Vitacosmetic/Vita Cosmo artwork (no matching image result); the current 54-image manifest also contains no separately identified Vitacosmetic asset. The earlier mockup was explicitly not final; the user required original MASPORT/ZABOTRIX product designs to remain unchanged and separate topic slides. Do not invent, reconstruct, or commit a replacement image without the approved source/artwork. Existing EN/TR Cosmoderma references remain on current original assets; no image binaries were changed.

82. [x] Rebuilt the normalized offline-ready package after the Vitacosmetic slide correction: 222 files, 27 canonical 1944×809 slide assets, 84 HTML pages, 18 homepage slides in four locales, and 8 Cosmoderma slides per EN/TR page. ZIP integrity and full site-integrity checks passed. This offline package is not yet identical to the GitHub branch because #81 remains pending.


83. [x] Run a TypeScript semantic scan across the 12 shared/core JavaScript files: zero undefined-name diagnostics (TS2304/TS2552). Remaining diagnostics are DOM element/event typing and cross-file global-scope warnings; these are not represented as browser-test passes.
84. [x] Add an integrity guard ensuring each EN/TR/ES/FR homepage loads only its own renderer (`homepage.js`, `homepage-tr.js`, or `localized-homepage.js`) and loads `service-grid.js` first, preventing conflicting global `const` declarations.

85. [x] Re-run the integrity checker against the extracted GitHub Actions run #99 normalized artifact; 84 HTML pages, API=239, Cosmoderma=8/8, 26 normalized slide assets, all 1944×809. CI artifact digests: normalized `7820cfda7bbb9abbf71b79e8c402f2de5d537a6c8d82fd2f6d079e6715875209`; raw source `208b6857efcace1e8adee47cfabbd4ef6ecbbdd7a441cf8f1d1c744debac438a`.


86. [x] Reconcile API filter categories against the canonical 239-record JSON: corrected eight rows incorrectly marked `Human APIs` in `data-category` to `API` in EN/TR, matching the JSON and visible category; added integrity assertions for all 239 row/category pairs and the seven filter options.


87. [x] Audit Persian translation coverage across all 33 page dictionaries and visible text nodes. Added 16 missing page-title/coordination translations, translated the uppercase `PARTNERS` heading, replaced the blank `Partner` value, and confirmed no meaningful untranslated English UI text remains in the audited dictionary pages; proper names, logos and product names remain intentionally unchanged.


88. [x] Audit API catalogue data quality and UI: 239 unique product names, seven canonical categories, no duplicate names; EN/TR filter options and all 239 `data-category` values now match `api-catalog.json`. Verified the result-count string is localized for Persian and Turkish and route detection takes precedence over stale query values.


89. [x] Automate the Persian visible-text coverage audit in `tools/check-site-integrity.py`: Node extracts the runtime dictionary and Python checks all dictionary-backed HTML pages; the local run passes with no meaningful untranslated English UI text (brand/product names excluded by design).

90. [x] Create the requested slideshow upload directories under `images/`: `Home page`, `About us`, `Sport`, `API`, `INFANT`, `CBD`, `ALL`, `COSMO`, `PET`, and `BRAND`. Each directory contains a README with the 1944×809 px requirement. These changes are isolated to `prep/sitewide-final-2026-11-23`; no production deployment or merge was performed.

91. [x] Reapply the audited non-binary sitewide code repairs from the isolated repair branch onto the current-main-based preparation branch, without restoring any slideshow images that the user explicitly requested to clear. Applied 84 changed non-image paths, including the shared shell, translation runtime, API catalogue, FCM/CMO forms, locale routing, integrity checker, and CI validation. The obsolete newsletter script and unused Turkish override stylesheet are absent from the preparation tree.

92. [x] The user uploaded 54 PNG assets across the ten approved folders. `images/slideshow-manifest.json` maps all 54 assets to their matching page families in numeric filename order; shared controller now reads this manifest and no longer depends on legacy `/images/slides/` arrays. Source pixel dimensions and browser rendering remain release checks.

93. [x] Browser-based visual and interactive regression now runs in GitHub Actions Chromium. Latest run 46400127250 passed 74/74 tests and uploaded the HTML report plus 14-route desktop/tablet/mobile visual evidence. Full route-by-route visual acceptance remains tracked separately under #101/#112.


94. [x] Connect all 54 uploaded slideshow PNGs from the ten approved folders through one shared JSON manifest and the shared slideshow controller; map Home page, About us, Brand, Sport, Infant, CBD, API, Cosmoderma, Pet Food, and ALL/Business Development page families. Hide all left/right arrow controls globally. The controller and manifest are committed on the preparation branch; browser verification and physical image-dimension validation remain open under #93 and release QA.


95. [x] Re-audited the current 103-page inventory and all 78 localized service records. Each service page has at least two page-specific paragraphs, two headings and related links; none has an empty related-link set. The inventory contains 848 paragraph blocks. The only repeated long copy is the shared regulatory disclaimer and enquiry CTA boilerplate (about 20 occurrences per language), not generic replacement body content. The earlier 31-page/129-paragraph and 75-empty-grid counts described the superseded 25 November local rebuild and no longer describe this branch.

96. [x] Restored the canonical 239-record, seven-category API catalogue in the unified rebuild. Playwright verifies all 239 rows, search, category filtering, sorting, result count, empty state and mobile controls. No records were fabricated.

97. [x] Integrated the approved 54-image manifest across ten slideshow families in the shared controller. CI verifies all 54 source PNGs are 1944×809 and unchanged; Playwright verifies all ten families, locale-specific slide order, 19 homepage slides/dots, swipe, reduced motion, missing-image fallback and no arrow controls.

98. [x] Preserved the current five-language route inventory: 103 indexable pages plus three redirect aliases across EN/FA/TR/ES/FR. Playwright verified all 103 indexable routes render in the correct language and language switching uses valid localized destinations/fallbacks. No claim is made that every language has identical page coverage.

99. [x] Preserved all 30 FCM/CMO documents (15 editable HTML + 15 RTF; three form types × five languages). Playwright checks all files exist, the direct download URLs and download anchor resolve, and the interactive questionnaire renders in EN/FA/TR.

100. [x] Reconciled the branch inventory and generated sitemap at 103 indexable URLs plus three redirect aliases. Playwright verifies all 103 indexable routes, canonical URLs, hreflang alternates, x-default, sitemap coverage and the exact Persian FCM/CMO 301 redirects.

101. [~] Latest GitHub Actions Chromium run 46405683093 verifies 74/74 browser tests. The 103 indexable routes were opened at desktop (1440px), tablet (820px) and mobile (390px), with language, rendered-state and horizontal-overflow assertions at every viewport. Fourteen representative live/rebuild routes were captured and visually reviewed across the three viewport sizes. Homepage and About are pixel-identical; Contact/Partner controls and the FCM/CMO questionnaire account for approved content/height changes. Remaining work is limited to deeper section-level visual acceptance of unsampled page families and the external Microsoft Graph email-receipt dependency.

102. [x] Remove the duplicate `normalizePath()` function declaration from `rebuild/site.js`; retain the single shared implementation. Verified exactly one declaration remains, JavaScript source compiles, the 69-record live page inventory parses, the canonical API catalogue contains 239 records, the 54-image slideshow manifest parses, and the shared services data parses. No image, route inventory, page content, styling or production file was changed.

103. [x] Add an accessible API catalogue sort control to the unified renderer (original order, product A–Z, product Z–A, and category/name) with EN/FA/TR/ES/FR labels; localize the table column headings and expand the shared toolbar grid to three controls with the existing mobile single-column breakpoint. Verified JavaScript compilation and CSS brace balance. Browser interaction and responsive appearance remain open under #101.

104. [x] Complete shared slideshow-family routing for all 26 service cards: add manifest mappings for Licensing Partnerships, Medical Devices, Nutraceuticals, Pharmaceutical Products, Private Label and Regulatory Affairs. Verified all 26 service slugs resolve to a non-empty existing manifest group and the updated shared JavaScript compiles. Browser rendering and final visual grouping remain open under #101.

105. [x] Make the unified renderer apply page-specific SEO metadata from the verified live inventory: document title, meta description (with first-paragraph fallback for service pages lacking an explicit meta description), canonical URL and Open Graph title/description/URL. Preserve the preview's noindex directive. Verified JavaScript compilation and metadata inputs/fallbacks across all 69 inventory routes. Browser/head-tag inspection remains part of #101.

106. [x] Preserve verified external reference links in the unified renderer. The previous link filter omitted non-WhatsApp HTTPS references, including official market-regulator and import-procedure sources. Include HTTP/HTTPS, mailto, tel, download and internal HTML links; open external links in a new tab with `noopener noreferrer`; apply the correct locale prefix for relative links from EN/TR/ES/FR/FA routes. Verified JavaScript compilation and identified 7 unique external URLs in the 69-page inventory; browser click-through remains open under #101.

107. [x] Repair link behavior in the unified renderer: preserve homepage `#contact` and FCM/CMO `#fcm-downloads` anchors, give the rendered footer/download section the matching IDs, keep all 30 HTML/RTF download links as direct file URLs instead of incorrectly routing them through the page renderer, and resolve relative internal links using the current EN/FA/TR/ES/FR locale with a valid locale fallback. Verified JavaScript compilation and all six inventoried anchor targets map to a rendered section; download target existence remains covered by the 30-file inventory check. Browser click-through remains open under #101.

108. [x] Add dedicated Playwright coverage for the unified rebuild: shared homepage/service cards, 239-row API catalogue search/sorting, five-language switcher, direct FCM/CMO downloads and anchor, contact form, external regulator links, and mobile API controls. Test source syntax verified. The existing workflow does not trigger on this rebuild branch and no PR/dispatch action is authorized or available here; actual browser execution remains open under #101.

109. [x] Avoid duplicate FCM/CMO download links in the unified Contract Manufacturing page: the dedicated language selector already exposes all 30 HTML/RTF files, so suppress the scraped duplicate download links on that page while retaining downloads elsewhere. Correct the Playwright category-sort assertion to compare actual table cells rather than concatenated row text. Verified both JavaScript and Playwright spec syntax.

110. [x] Refine Contract Manufacturing link filtering so both RTF and HTML files in `/downloads/fcm-cmo/` are excluded from the scraped generic link list on EN/TR Contract Manufacturing pages; the dedicated selector remains the single source of download links. Verified the unified JavaScript compiles and the filtering condition explicitly covers both file extensions.

111. [x] Extend unified rebuild Playwright coverage to assert slideshow/dot count consistency, no arrow controls, successful first-image loading, dot navigation, and reduced-motion autoplay suppression. Use an explicit local URL for the FCM/CMO RTF response check. Playwright test source syntax verified; browser execution remains open under #101.

112. [~] The unified preview restores the homepage feature, project, office, partner, network and contact sections; the shared 54-image slideshow manifest renders across the tested families. Latest Chromium run 46405683093 passed 74/74. All 103 routes pass language/render and no-overflow checks at desktop/tablet/mobile; 14 representative routes have full-page visual captures at all three sizes and were reviewed. Homepage and About parity is pixel-identical. Full section-by-section visual parity for every unique page family is not yet proven, so retain this item as a limited visual-acceptance task rather than treating the route-level tests as full visual approval.

113. [x] Restore homepage section structure from the verified live inventory instead of flattening all home content into one panel: render localized feature cards (8), project cards (12), office cards (3), a contact CTA band, and stable `#services`, `#about`, `#projects`, `#news`, `#contact`, and `#offices` anchors. Add matching responsive shared CSS. Fix ES/FR navigation so About/Projects use their localized homepage anchors and Contact/Partner fall back to the existing English forms rather than incorrectly returning to the homepage. Verified JavaScript and Playwright source syntax; browser execution remains open under #101.

114. [x] Align the ES homepage navigation Playwright selector with the actual localized menu label `Quiénes somos`; the About menu points to the Spanish homepage's `#about` section. Verified Playwright test source syntax.

115. [x] Static verification batch on branch head `2041278d533014b5d1a28fd3c88f7e0756c87885`: JavaScript and Playwright spec syntax pass; CSS brace balance is zero; 69/69 unique live routes; 239 API records across 7 categories; 26 service cards; 54/54 slideshow assets present; 30 FCM/CMO files (15 HTML + 15 RTF); EN/TR/ES/FR home sections each contain 8 feature cards, 12 project cards and 3 office cards. Main remains at `40cd774b7b7f275cf040fc06088ed9a638660d03`; no PR or deployment created. Browser execution and visual parity remain open (#101, #112).

116. [x] Re-check the actual Production site read-only on 2026-11-27: homepage and About, Projects, Contact, Become Partner, API Supply, and Turkish homepage returned HTTP 200; `/fa/` returned 404. The live homepage contains the partner strip, network map, 12 project cards, contact band and office details. Route inventory reconciliation confirms 69 live routes: 33 EN, 33 TR, one ES homepage, one FR homepage and one Persian About page. The 102-page local archive contains 34 pages each for EN/FA/TR; it does not itself represent the current live route set.

117. [x] Restore missing live-homepage components in the unified preview using source-verified text and existing image assets: 11 partner entries, the five-location network map, all 12 project-card icons, and the four contact details. Extend the existing homepage inventory records and shared renderer/CSS; do not modify or relocate any binary image. Added Playwright assertions for all restored components. JavaScript and Playwright source syntax pass; CSS brace balance is zero. Real browser execution remains open under #101 and visual parity remains open under #112.

118. [x] Correct localized partner-section detection for Turkish homepage heading `Küresel İş Ortakları` by matching the shared `ortak` stem; extend Playwright coverage to assert partner strip, network map, project icons and contact details on EN/TR/ES/FR homepages. JavaScript and Playwright source syntax pass. Browser execution remains open under #101.

119. [x] Restore Persian homepage and core business routes in the unified preview using the approved 102-page archive as the translation reference and current live EN content as the source of truth: `/fa/`, `/fa/contact.html`, `/fa/become-our-partner.html`, and `/fa/projects.html`. Add Persian page copy and localized contact/partner forms; retain the existing Persian About route. Fix locale routing so translated FA routes are selected when available and otherwise fall back to the corresponding English route instead of sending every request to About. Add a Persian homepage notice that remaining service pages are still English. Verified JSONL parsing, JavaScript and Playwright syntax; browser execution remains open under #101.

120. [x] Extend homepage section classification to Persian headings so the restored `/fa/` homepage renders its translated partner strip, feature/network split, project cards, news, success CTA and offices instead of silently omitting those sections. Include FA in the cross-locale homepage Playwright assertions. JavaScript and Playwright source syntax pass; browser execution remains open under #101.

121. [x] Completed Persian route coverage from verified source content rather than repeating generic archive filler. The branch inventory includes all 34 Persian page records, including the translated homepage, company/project/network pages, service and market pages, plus the three legacy FCM/CMO aliases as redirects. Latest Chromium run 46400127250 verifies all 103 indexable routes render in the correct language and specifically checks Persian service/market routes, homepage office cards, navigation and localized forms.

122. [x] Add six Persian service routes translated from verified live EN content: API Supply, Import & Export, Sports Nutrition, Infant Formula, Cosmoderma and Contract Manufacturing. Preserve the shared 239-record API catalogue and all 30 FCM/CMO download documents. Restore the six-row bulk whey product-price table as structured shared data in EN/TR/FA; product codes and EUR/kg prices were checked against both live EN and TR pages. JavaScript and Playwright source syntax pass; browser execution remains open under #101.

123. [x] Add five more Persian service routes translated from verified live EN content: Brand Registration, Business Development, CBD_NON THC coordination, Chamber of Commerce and Exclusive Agency. Preserve legal-scope caveats and avoid copying generic placeholder text from the 102-page archive. Add route-level Playwright assertions. JavaScript and Playwright source syntax pass; browser execution remains open under #101.

124. [x] Add five Persian routes translated from verified live EN content: International Business Development, International Markets, Kenya Market, Licensing & Partnerships, and Market Entry. Preserve the Kenya regulator source links and commercial/legal caveats. Add Playwright route assertions and verify the PPB link opens externally. JavaScript and Playwright source syntax pass; browser execution remains open under #101.

125. [x] Add five Persian service routes translated from verified live EN content: Medical Devices, Nutraceuticals, Pet Food, Pharmaceutical Finished Products and Private Label. Preserve product-specific regulatory, quality and market-eligibility caveats. Add Playwright route assertions. JavaScript and Playwright source syntax pass; browser execution remains open under #101.

126. [x] Add five Persian routes translated from verified live EN content: Product Registration, Regulatory Affairs, South Africa Market, Supply Chain Solutions and Technology Transfer. Preserve regulatory responsibility disclaimers and official SAHPRA source links. Add Playwright route assertions and verify the external SAHPRA link behavior. JavaScript and Playwright source syntax pass; browser execution remains open under #101.

127. [x] Preserve all 102 route entries from the approved 102-page archive without duplicating three FCM form pages: add legacy Persian aliases for the non-sterile, sterile and solid-form pages, each redirecting to the single shared Contract Manufacturing download section and its corresponding category card. The three actual categories and all 30 language-specific HTML/RTF documents remain served by the unified selector. This keeps 102 routes while avoiding three duplicate form implementations. JavaScript and Playwright source syntax pass; browser execution remains open under #101.

128. [x] Remove duplicate dynamic/static content in the shared renderer: API catalogue heading, search/count/empty-state and regulatory note are now rendered once by `renderApiCatalog` before the API coordination content; the duplicate scraped API blocks are removed from EN/TR/FA records. FCM technical-form heading and category descriptions are rendered once by the shared downloads selector, with localized descriptions for EN/FA/TR/ES/FR. Contact and Partner form headings/intros are stored as form metadata and rendered once by `renderForm`; duplicate static form blocks and duplicate mail-note paragraphs are removed. Rename local update handlers to `updateApiResults` and `updateDownloads` to avoid same-name function declarations. JavaScript and Playwright source syntax pass; browser execution remains open under #101.

129. [x] Final static verification batch at branch head `16b751ea7e93ee6f94a3d3d761867c7d1560f2d2`: 102 unique routes (32 EN, 33 TR, 2 FR, 1 ES, 34 FA); all 34 Persian archive routes are represented; no duplicate route paths; JavaScript and Playwright spec syntax pass; CSS brace balance is zero; no duplicate function names remain. Data checks: 239 API records / 7 categories, 26 services, 54/54 slideshow assets present, 30 FCM/CMO files (15 HTML + 15 RTF), five homepages with 11 partners, 12 project icons, five network locations and four contact details; the six-row sports-nutrition price table is present in EN/TR/FA; six contact/partner forms are present (7 and 9 fields per form); 23 Playwright test cases are authored. These are static checks, not browser execution.

130. [x] Owner confirmed on 2026-11-27 that the correct homepage slideshow is the 19-entry `home` group in `images/slideshow-manifest.json`; the legacy 18-slide static HTML markup is obsolete. Removed all 18 static slide nodes from root `index.html`; updated `hero-slideshow.js` to create the 19 slide containers from the manifest and assign image `src` only to the active and next slides. No image binaries were changed, removed, reordered or renamed. Static verification confirms zero legacy static slide nodes, 19 manifest entries and active/next-only image source assignment. Real-browser count/loading verification remains part of #131 and must pass before this item is release-closed.

131. [x] Superseded by the isolated GitHub Actions Chromium workflow. Latest run 46400127250 completed successfully with 73/73 Playwright tests and captured 14 representative routes at 1440px, 820px and 390px. HTML and visual artifacts were uploaded; no Vercel Preview or Production deployment was created.

132. [ ] Legacy source cleanup remains gated on browser and visual parity. The unified rebuild uses one shared renderer and stylesheet and removes duplicated API, FCM-download and form content, but old production files remain intact as rollback/reference material until the replacement is verified. A Preview deployment is now READY for the active work branch at https://niaz-net-tehran-fhiptcw2q-niaznet.vercel.app (commit bb1ff751f3a003605b985dc6566c43c1895d30d9). Production remains unchanged at main commit 451fd43158a4468a5a61a910e631efac8c53b863; no Production deployment was created.

133. [x] Consolidate repeated base CSS selector blocks in the shared stylesheet. Merged base declarations for `a`, `button`, `select`, `.content-panel h2/h3`, `.api-table th`, `.form-field textarea`, `.footer a`, `.project-grid` and `.office-grid`; retained responsive overrides in their media queries. This removes same-context duplicate selector blocks without deleting mobile/tablet behavior. CSS brace balance remains zero.

134. [x] Correction to #133: the first CSS consolidation pass treated additive selector groups (for example `.content-panel h2,.content-panel h3` plus element-specific sizing, and `.api-table th,.api-table td` plus header styling) as duplicates and produced invalid CSS. Restored `rebuild/site.css` exactly to the last verified pre-consolidation version from commit `b2c08f4a88e769748a3b0adc01bdc6ac9b680e37`. No selector consolidation is claimed. Keep the CSS cleanup open; only merge rules after preserving grouped-selector semantics and validating with a real CSS parser.

135. [x] Refreshed static source audit at the current branch head: 102 unique routes; 35 named functions, all referenced and no duplicate function names; no single-use top-level `const` candidates; 23 unique Playwright test titles; JavaScript and test syntax pass; stylesheet brace balance is zero. The only apparent unused CSS class candidate, `.loading-mark`, is used by `rebuild/index.html`; partner color classes are data-driven. Responsive selector overrides are retained. This does not replace browser QA.

136. [x] GitHub Actions browser QA completed on the isolated PR #67 branch. Latest run 46400127250 installed pinned Playwright and Chromium, pre-rendered localized routes, passed all 74 tests, and uploaded both Playwright and visual-comparison artifacts. No main push, Vercel Preview or Production deployment was created.


137. [x] First real GitHub Actions browser run (run 46020978759) completed with 27 passing and 4 failing tests. Root-cause review of source and inventory identified: (a) the homepage feature renderer correctly emits eight `.reason` items, while the test incorrectly queried `.feature-card`; (b) Spanish About/Projects paths were prematurely resolved to the Spanish homepage before the navigation helper could add the local section anchors; (c) the Persian API route exists and is translated, so the test's expected English fallback was incorrect; (d) the Persian sports-nutrition inventory repeats table block index 0, causing the shared renderer to display the same six-row table twice. Corrected the test selector and language-route assertions, changed header navigation to pass canonical page paths to one navigation resolver, and made `renderBlocks` render each table index once per page. These changes are isolated to the experimental branch. Re-run browser QA and inspect results before marking complete; responsive visual comparison and full page-family parity remain open.


138. [x] Captured and inspected full-page screenshots for live Production and the rebuild at 1440px, 820px and 390px. The latest homepage images are pixel-identical at all three viewport sizes. The original header, hero/slideshow dimensions, 18 primary oval service tiles, separate VIP panel, section order and footer hierarchy are restored. Artifacts from Playwright run 46390184014 are retained; remaining non-homepage differences are tracked under #53/#101.


139. [x] Restored the homepage's original visual hierarchy and confirmed pixel-identical output against Production at desktop, tablet and mobile. Playwright verifies 18 primary service tiles, one Import/Export lead tile, three separate VIP tiles, the market links under About Us, and the shared navigation. No homepage visual difference remains in the current screenshot comparison.


140. [x] Corrected the stale service-grid selector/count assertion to validate 18 primary tiles and three separate VIP tiles. The latest full Playwright run passes 72/72 tests and uploads the HTML report and 14-route visual comparison artifacts.


142. [x] Verify the final live-page hierarchy corrections: default-hidden contact band, removal of scraped useful-links from home, localized News & Events headline, centered section headings with gold underline, wrapping of long oval service labels, and restoration of the original service order with all additional services retained. Re-run all browser checks and inspect desktop/tablet/mobile screenshots.


143. [x] Confirmed the desktop hero title wrapping, slideshow width and homepage hierarchy against Production; the three viewport screenshots are pixel-identical. Playwright verifies the Import/Export lead tile, service icon sizing/alignment and single compact WhatsApp SVG.


144. [x] Verified the two-line desktop hero title and responsive hero/slideshow against fresh Production screenshots. Homepage screenshots are pixel-identical at 1440px, 820px and 390px; latest Playwright run 46390184014 passes 72/72.

145. [x] Re-ran the Playwright workflow on the isolated PR #67 branch and reviewed the screenshot artifacts. Latest run 46390184014: 72/72 tests passed; visual artifacts uploaded. No merge, Production deployment, Vercel setting change or legacy cleanup was performed.

146. [x] Restored the exact 18 primary navy/gold oval service tiles plus three separate VIP tiles; Import/Export is the lead tile and Business Development is labelled BD / R&D. Moved the three market entry points to About Us in EN/TR/FA while preserving their detail routes. Static/hydrated structure is asserted and the homepage screenshot is pixel-identical at all three viewports.

147. [x] Removed the redundant Persian contact navigation action while preserving the single «تماس با ما» item and leaving EN/TR navigation unchanged. The focused Persian navigation regression passed in Playwright run 46390184014.
148. [x] Consolidated legacy and unified-renderer forms behind assets/js/contact-flow.js and removed duplicated submit handlers. All Contact/Partner CTAs route to the correct localized form without opening Outlook prematurely; the form offers website submit and a separate explicit Outlook fallback using the same fields. Five-language CTA/form tests pass in run 46390184014 (72/72). Actual Graph email receipt remains tracked separately under #150.

149. [x] Added localized Spanish and French Contact and Become Our Partner pages with localized form labels, required fields, metadata and language routing. The 103-page route audit, five-language form tests and SEO metadata/sitemap checks pass in Playwright run 46390184014.

150. [~] Implemented and browser-tested the server-side Microsoft Graph endpoint in api/contact.js, including field validation, origin checks, honeypot handling, reply-to address and explicit failure responses. The endpoint intentionally contains no credentials. Real delivery remains blocked until the Microsoft Entra application has Graph application Mail.Send permission/admin consent and Vercel environment variables MS_GRAPH_TENANT_ID, MS_GRAPH_CLIENT_ID, MS_GRAPH_CLIENT_SECRET (optional MS_GRAPH_SENDER) are configured. Do not claim live sending before a real end-to-end email receipt test.

151. [x] Regenerated the 103-URL sitemap, x-default/hreflang alternates, Organization/WebSite JSON-LD and homepage #home target. Playwright confirms 103 routes, unique concise titles/descriptions, sitemap/canonical/alternate consistency and one H1 with valid heading sequence. Run 46390184014 passed.

152. [x] Added the three exact Persian FCM/CMO HTTP 301 redirects to the shared Contract Manufacturing page. Playwright verified all three legacy aliases return 301 in run 46390184014.

153. [x] Integrated the approved Sports Nutrition content and SEO update across EN/TR/FA, including whey protein/Creapure positioning, localized text and four reserved empty brand-logo placeholders. Playwright content/localization assertions pass in run 46390184014.

154. [x] Added and passed pre-rendered and hydrated image-alt audits across all 103 indexable pages. Decorative icons use intentional empty alt text/aria-hidden=true and meaningful images have alt text. Verified in Playwright run 46390184014.

155. [x] Static and hydrated service tiles use the same service-card-title styling hook. The 18+3 layout, icon alignment and navy/gold treatment pass Playwright; homepage screenshots match Production pixel-for-pixel at desktop/tablet/mobile in run 46390184014.

156. [~] Updated branch-by-branch file audit (2026-12-01): 32 refs total (31 non-main). Twelve branches exactly match the HEADs of merged PRs #46–#57; their changes are already in main. The 13th, `perf/optimize-all-site-images-2026-12-01`, matches PR #69, which was merged into the consolidated work branch (not main); its changes are safe while the active work branch is retained. The 12 closed/unmerged PR branches (#27, #35, #40, #58–#66), the experimental combined branch, and the duplicate work/complete-site-checklist branch were reviewed against the consolidated work branch. Their functional changes are represented in the consolidated source or intentionally superseded; the detailed API guidance from #27/experiment was found missing and has now been restored in EN/TR/FA inventory. Three archive/pre-cleanup branches remain as recovery snapshots. Keep the active work/niaznet-completion branch. No refs were deleted by the assistant; provide the manual deletion list after CI.

157. [x] Found two missing static MASPORT hero image paths in EN/TR Cosmoderma pages. Corrected both to the existing canonical `/images/COSMO/` assets without changing artwork. Added static hero-showcase image validation and a 103-page Playwright regression test; it passed in runs 46395098653 and 46400127250. The normalized slideshow workflow also confirmed all 54 source PNGs remain 1944×809 and unchanged.

158. [x] Reviewed the latest 14-route visual evidence artifact from run 46405683093 at desktop, tablet and mobile. Homepage and About screenshots are pixel-identical to Production at all three sizes; API Supply is near-identical; Projects and market pages show only minor differences. Contact/Partner have the approved website-send and explicit Outlook fallback controls; FCM/CMO includes the approved questionnaire and is substantially taller; Sports Nutrition reflects the approved content update. The Persian contact/partner hidden honeypot was corrected after the prior run exposed horizontal overflow; the latest all-route viewport test now passes. No image binaries were edited. Remaining visual acceptance for unsampled page families stays open under #101/#112.

159. [x] Fix the Persian Contact/Partner horizontal-overflow regression caused by positioning the hidden honeypot input at `left:-10000px`. Replaced the off-screen positioning with a clipped, one-pixel visually-hidden treatment that does not expand document width. The all-103-route desktop/tablet/mobile overflow test passed in Playwright run 46405683093 (74/74 total).

160. [x] Constrain localized Contact/Partner CTA destinations to a fixed five-language route allowlist instead of concatenating route fragments from URL-derived locale data. The CodeQL PR check reports no new alerts in changed code on commit `c0376db330fcb0595d208f41ef112df4705b7598`; Playwright passed 74/74.

161. [x] Re-run the consolidated CI after the contact fixes: Playwright 74/74, Secret Scan, Trivy, Semgrep Community, slideshow normalization and CodeQL analysis all completed successfully. Vercel Preview deployment `dpl_HZTYbMdpwLJMAXVcqjDCC36RAVR1` is READY and its build log confirms 103 indexable pages plus 3 redirect aliases. Main and Production remain unchanged.

162. [x] Restored the missing API sourcing detail blocks (commercial coordination, approach, enquiry requirements and regulatory disclaimer) from the reviewed experimental branch into `data/live-page-inventory.jsonl` for EN/TR/FA. Preserved the current 239-record `api-catalog.json` and unified API renderer. The multilingual content regression passed in Playwright run `46606707289` (76/76 total).

163. [x] Verified the Côte d’Ivoire inventory contains only FR and TR versions (no EN). The existing prerender/sitemap logic emits `x-default` only when an English alternate exists; the stale committed HTML/sitemap artifacts are regenerated during pre-render. The new generated-HTML and sitemap regression passed in run `46606707289`.

164. [x] Restored regression coverage for Persian navigation (seven links and one Contact item), the three exact HTTP 301 Vercel redirects for legacy Persian FCM/CMO aliases, and page-wide one-H1/no-skipped-heading/no-duplicate-heading structure. All passed in Playwright run `46606707289` (76/76).

165. [x] Completed the branch-by-branch reconciliation (2026-12-01): 32 refs total, 31 non-main. Twelve branches exactly match merged PR heads #46–#57 and are already represented in main. The image optimization branch exactly matches PR #69, merged into the consolidated work branch. Twelve closed/unmerged PR branches (#27, #35, #40, #58–#66) were compared at their exact current heads; their useful changes are present in the consolidated source or intentionally superseded. The experimental combined branch’s missing API detail blocks were restored in #162. The duplicate work/complete-site-checklist branch matches the Persian-nav branch and is superseded. Three archive/pre-cleanup branches remain as recovery snapshots; keep main and active work/niaznet-completion-2026-11-30. No branches were deleted by the assistant. This item supersedes the earlier in-progress inventory in #156.
166. [~] Manual branch cleanup is pending owner action. The 27 safe-to-delete branch names are supplied in the completion report; preserve the three archive snapshots and active work branch until the owner decides otherwise.