# NIAZ NET image optimization report

## Verified scope and corrected measurements

- Slideshow manifest entries validated: 54 (19 existing homepage WebP slides retained; 35 non-homepage entries map to 34 unique WebP derivatives).
- Unique files in `images/optimized-assets/`: 58 (56 WebP, one ICO, one PNG); directory total: 5,168,205 bytes.
- Service icon files: 21 unique optimized WebP files. All 60 project-image references across the five localized homepages now point to those WebP files; the nine unique legacy PNG references have been removed from the active inventory.
- Logo derivative: 148,642 bytes. Favicon ICO: 64,312 bytes. Apple touch icon: 22,425 bytes.
- Corrected active local image-set comparison, counting unique local referenced paths and excluding external CSS URLs: 74,371,554 bytes before → 7,878,923 bytes after optimization and project-image reference correction; 66,492,631 bytes saved (89.4%).
- Original source images remain in the repository for rollback. No image files were deleted.
- All slide entries retain the exact 1944×809 canvas. No cropping, stretching, canvas resizing, color, layout, font or page design changes were made.
- Quality settings were lossy WebP (slides 82, icons 90, logo 92). Format, dimensions and alpha-channel retention were validated where applicable; no independent perceptual/pixel comparison was performed, so this report does not claim visually identical pixels or the mathematically smallest possible file size.
- All rendered local raster image references are now covered by the integrity checker and must use WebP/AVIF; SVG vector assets remain allowed.
- Two external CSS image URLs remain remotely hosted: an Unsplash hero photo and a Wikimedia SVG map. The Unsplash URL already requests dynamic `auto=format`, 1800px width and quality 85; external transfer sizes are excluded from local byte totals. The Wikimedia map is a vector SVG and remains externally hosted.
- Lighthouse lab audit against the exact Preview deployment `https://niaz-net-tehran-n08bghufy-niaznet.vercel.app` (site-code commit `eda2256d62702e88d6345c1f045e367c2f9d852e`) completed 6/6 runs in workflow run `46597397870`. Performance scores: Homepage 84 mobile / 99 desktop; Contact 84 / 98; Sports Nutrition 84 / 99. Mobile LCP ranged 2,828–2,959 ms; desktop LCP 710–831 ms. CLS was 0 on all six runs; TBT was 252–306 ms mobile and 0 ms desktop. INP was not reported, and no CrUX field data was available. PageSpeed Insights API was not run in this branch workflow. These are Lighthouse lab results, not field-data scores; results can vary between runs.
- Final Playwright run: 73/73 passed. Static site integrity audit passed, and desktop/tablet/mobile visual-comparison screenshots were captured.
- The detailed conversion table below is a source-by-source ledger; repeated rows can represent identical content reused by more than one source entry. The unique output-file count above is authoritative.

| Asset | Before (bytes) | After (bytes) | Saving |
|---|---:|---:|---:|
| /images/About us/01About us.png | 1,742,378 | 159,058 | 90.9% |
| /images/About us/02All.png | 1,739,063 | 130,394 | 92.5% |
| /images/About us/02brand.png | 2,036,089 | 146,112 | 92.8% |
| /images/About us/03sport.png | 2,045,298 | 147,124 | 92.8% |
| /images/About us/FA01_About us.png | 1,802,610 | 165,612 | 90.8% |
| /images/About us/FA02_About us.png | 1,539,193 | 159,058 | 89.7% |
| /images/Sport/01sports.png | 2,185,317 | 174,074 | 92.0% |
| /images/Sport/02Sport.png | 1,813,948 | 147,124 | 91.9% |
| /images/Sport/03Sport.png | 2,096,209 | 134,336 | 93.6% |
| /images/API/01API.png | 927,006 | 68,254 | 92.6% |
| /images/API/02API.png | 2,217,217 | 150,732 | 93.2% |
| /images/INFANT/01Infant.png | 1,563,143 | 101,978 | 93.5% |
| /images/INFANT/02infant.png | 2,321,683 | 195,888 | 91.6% |
| /images/INFANT/03Infant.png | 1,670,874 | 109,492 | 93.4% |
| /images/INFANT/04Infant .png | 1,392,633 | 101,678 | 92.7% |
| /images/CBD/01CBD.png | 1,767,814 | 125,268 | 92.9% |
| /images/CBD/02CBD.png | 2,784,486 | 125,268 | 95.5% |
| /images/ALL/01All.png | 3,044,700 | 183,536 | 94.0% |
| /images/ALL/01Global .png | 1,761,382 | 145,192 | 91.8% |
| /images/COSMO/01Masport.png | 1,407,075 | 122,158 | 91.3% |
| /images/COSMO/02masport.png | 2,145,841 | 141,352 | 93.4% |
| /images/COSMO/03Cosmo.png | 2,953,021 | 158,454 | 94.6% |
| /images/COSMO/04cosmoy.png | 1,733,658 | 137,376 | 92.1% |
| /images/COSMO/05 masport.png | 2,173,838 | 150,358 | 93.1% |
| /images/COSMO/05Noncolor.png | 1,471,023 | 118,782 | 91.9% |
| /images/COSMO/06cosmo.png | 1,525,694 | 130,394 | 91.5% |
| /images/COSMO/07Cosmo.png | 2,980,591 | 176,080 | 94.1% |
| /images/COSMO/08Cosmo.png | 2,963,820 | 160,118 | 94.6% |
| /images/COSMO/09filler.png | 1,862,397 | 114,370 | 93.9% |
| /images/COSMO/10Cosmo.png | 1,604,604 | 122,158 | 92.4% |
| /images/PET/01PET.png | 3,130,744 | 194,854 | 93.8% |
| /images/PET/02pet .png | 2,304,346 | 255,176 | 88.9% |
| /images/BRAND/01brand.png | 1,812,949 | 116,074 | 93.6% |
| /images/BRAND/FA_About Sample.png | 1,624,920 | 98,208 | 94.0% |
| /images/niaz-net-logo.png | 1,061,447 | 148,642 | 86.0% |
| /images/service-icons/import-export-globe.png | 30,188 | 5,982 | 80.2% |
| /images/service-icons/brand.png | 12,811 | 2,074 | 83.8% |
| /images/service-icons/api.png | 14,431 | 3,144 | 78.2% |
| /images/service-icons/sports-nutrition.png | 23,289 | 4,474 | 80.8% |
| /images/service-icons/infant-formula.png | 10,139 | 1,834 | 81.9% |
| /images/service-icons/cbd.png | 23,617 | 3,934 | 83.3% |
| /images/service-icons/business-development.png | 16,973 | 3,608 | 78.7% |
| /images/service-icons/pharmaceutical-products.png | 15,166 | 2,474 | 83.7% |
| /images/service-icons/nutraceuticals.png | 12,788 | 2,076 | 83.8% |
| /images/service-icons/pet-food.png | 13,856 | 2,672 | 80.7% |
| /images/service-icons/medical-devices.png | 18,450 | 3,404 | 81.6% |
| /images/service-icons/technology-transfer.png | 14,437 | 3,040 | 78.9% |
| /images/service-icons/private-label.png | 12,993 | 2,410 | 81.5% |
| /images/service-icons/contract-manufacturing.png | 13,682 | 2,722 | 80.1% |
| /images/service-icons/cosmoderma.png | 18,318 | 3,822 | 79.1% |
| /images/service-icons/regulatory-affairs.png | 12,858 | 2,770 | 78.5% |
| /images/service-icons/licensing-partnerships.png | 10,594 | 2,382 | 77.5% |
| /images/service-icons/supply-chain-solutions.png | 11,921 | 2,206 | 81.5% |
| /images/service-icons/chamber-of-commerce.png | 19,340 | 3,534 | 81.7% |
| /images/service-icons/exclusive-agency.png | 12,938 | 3,026 | 76.6% |
| /images/service-icons/market-entry.png | 20,489 | 5,148 | 74.9% |
| /images/service-icons/business-development.png | 16,973 | 3,608 | 78.7% |
| /images/service-icons/brand.png | 12,811 | 2,074 | 83.8% |
| /images/service-icons/import-export-globe.png | 30,188 | 5,982 | 80.2% |
| /images/service-icons/import-export-globe.png | 30,188 | 5,982 | 80.2% |
| /images/service-icons/import-export-globe.png | 30,188 | 5,982 | 80.2% |
| /favicon.png → optimized ICO + 180px touch icon | 353,165 | 86,737 | 75.4% |
