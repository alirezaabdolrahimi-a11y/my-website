#!/usr/bin/env python3
"""Regression checks for NIAZ NET shared core and repaired site data."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import json
import re
import sys
import struct

ROOT = Path(__file__).resolve().parents[1]
ERRORS = []

def check(ok, message):
    if not ok:
        ERRORS.append(message)

class PageAudit(HTMLParser):
    VOID = {"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.scripts, self.styles = [], [], []
        self.refs, self.fragments, self.classes = [], [], []
        self.image_sources = []
        self.slide_sources = []
        self.stack, self.showcase_depth = [], 0
    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if d.get("id"): self.ids.append(d["id"])
        if tag == "script" and d.get("src"): self.scripts.append(d["src"])
        if tag == "link" and "stylesheet" in (d.get("rel") or ""):
            self.styles.append(d.get("href", ""))
            if d.get("href"): self.refs.append(d["href"])
        if d.get("class"): self.classes.extend(d["class"].split())
        if tag in {"img", "source"}:
            for key in ("src", "data-src"):
                if d.get(key): self.image_sources.append(d[key])
            if d.get("srcset"):
                self.image_sources.extend(candidate.strip().split()[0] for candidate in d["srcset"].split(",") if candidate.strip())
        for key in ("src","poster","data-src","action"):
            if d.get(key) and not (self.showcase_depth and key == "src"): self.refs.append(d[key])
        if tag == "a" and d.get("href"):
            self.refs.append(d["href"])
            if d["href"].startswith("#"): self.fragments.append(d["href"][1:])
        is_showcase = tag in {"div","section"} and "hero-showcase" in (d.get("class") or "").split()
        if is_showcase: self.showcase_depth += 1
        if self.showcase_depth and tag == "img" and d.get("src"): self.slide_sources.append(d["src"])
        if tag not in self.VOID: self.stack.append((tag,is_showcase))
    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0] == tag:
                removed = self.stack[i:]
                del self.stack[i:]
                self.showcase_depth -= sum(1 for _,root in removed if root)
                return

def local_target(page, raw):
    raw = raw.strip()
    if not raw or raw.startswith(("#","mailto:","tel:","javascript:","data:","blob:")): return None
    joined = urljoin("https://www.niaznet.net/" + page.relative_to(ROOT).as_posix(), raw)
    parsed = urlsplit(joined)
    if parsed.scheme not in ("http","https") or parsed.netloc not in ("www.niaznet.net","niaznet.net"): return None
    return ROOT / (unquote(parsed.path).lstrip("/") or "index.html")
def image_dimensions(path):
    header = path.read_bytes()[:64]
    if len(header) >= 24 and header[:8] == b"\x89PNG\r\n\x1a\n" and header[12:16] == b"IHDR":
        return struct.unpack(">II", header[16:24])
    if len(header) >= 30 and header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        chunk, payload = header[12:16], header[20:]
        if chunk == b"VP8X":
            return (1 + int.from_bytes(payload[4:7], "little"),
                    1 + int.from_bytes(payload[7:10], "little"))
        if chunk == b"VP8L" and payload[0:1] == b"\x2f":
            bits = int.from_bytes(payload[1:5], "little")
            return (1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff))
        if chunk == b"VP8 " and payload[3:6] == b"\x9d\x01\x2a":
            return (int.from_bytes(payload[6:8], "little") & 0x3fff,
                    int.from_bytes(payload[8:10], "little") & 0x3fff)
    return None

excluded_dirs = {".git", "node_modules", "test-results", "playwright-report", "coverage", ".vercel", ".next"}
pages = sorted(page for page in ROOT.rglob("*.html")
               if not (set(page.relative_to(ROOT).parts) & excluded_dirs))
check(len(pages) >= 84, f"Expected at least 84 site HTML pages; found {len(pages)}")
inventory_records = [json.loads(line) for line in (ROOT/"data/live-page-inventory.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]
indexable_records = [record for record in inventory_records if not record.get("redirectTo")]
# Project-card images are independent of the slideshow and service-icon renderer.
# Validate every declared project image so legacy PNG references cannot escape the
# shared image-optimization checks.
for record in inventory_records:
    for raw in record.get("projectImages", []):
        target = ROOT / unquote(urlsplit(raw).path).lstrip("/")
        check(raw.startswith("/images/optimized-assets/service-icons/") and raw.lower().endswith(".webp"),
              f"Project image must use an optimized WebP service icon in {record.get('path')}: {raw}")
        check(target.is_file(), f"Missing project image in {record.get('path')}: {raw}")
        if target.is_file():
            check(target.read_bytes()[:4] == b"RIFF" and target.read_bytes()[8:12] == b"WEBP",
                  f"Project image is not a valid WebP asset in {record.get('path')}: {raw}")
check(len(indexable_records) == 103, f"Expected 103 indexable inventory records; found {len(indexable_records)}")
check(not any(record.get("forms") for record in inventory_records), "Per-page enquiry forms reintroduced; the site must use one central enquiry form")
page_data = {}
active_stylesheets = set()
for page in pages:
    parser = PageAudit()
    try: parser.feed(page.read_text(encoding="utf-8"))
    except Exception as exc:
        ERRORS.append(f"HTML parse failed: {page.relative_to(ROOT)}: {exc}")
        continue
    rel = page.relative_to(ROOT).as_posix()
    page_data[rel] = parser
    for label, values in (("ID",parser.ids),("script",parser.scripts),("stylesheet",parser.styles)):
        normalized = values
        if label in ("script","stylesheet"):
            normalized = [urljoin("https://www.niaznet.net/"+rel,x) for x in values]
        duplicates = [x for x,n in Counter(normalized).items() if n > 1]
        check(not duplicates, f"Duplicate {label} in {rel}: {duplicates}")
    for raw in parser.styles:
        target = local_target(page, raw)
        if target is not None and target.suffix.lower() == ".css":
            active_stylesheets.add(target)
    for raw in parser.refs:
        target = local_target(page,raw)
        if target is not None: check(target.exists(),f"Missing local reference in {rel}: {raw}")
    for raw in parser.image_sources:
        target = local_target(page, raw)
        if target is not None:
            check(target.exists(), f"Missing local image in {rel}: {raw}")
            check(target.suffix.lower() in {".webp", ".avif", ".svg"},
                  f"Active local image must use WebP/AVIF/SVG rather than a legacy raster format in {rel}: {raw}")
    # Static hero-showcase images are intentionally excluded from generic references
    # because they may be replaced by the shared slideshow controller; validate them separately.
    for raw in parser.slide_sources:
        target = local_target(page,raw)
        if target is not None: check(target.exists(),f"Missing static hero showcase image in {rel}: {raw}")
    for fragment in parser.fragments:
        if fragment not in ("contact","home","niaz-contact-hub"):
            check(fragment in parser.ids,f"Broken same-page fragment in {rel}: #{fragment}")

# Audit image URLs in every locally linked stylesheet. External and data URLs are
# intentionally excluded; local raster images must use a modern web format.
for stylesheet in sorted(active_stylesheets):
    if not stylesheet.is_file():
        continue
    css = stylesheet.read_text(encoding="utf-8", errors="replace")
    for match in re.finditer(r"url\(\s*([^)]*)\)", css, re.I):
        raw = match.group(1).strip().strip("'\"")
        target = local_target(stylesheet, raw)
        if target is None:
            continue
        if target.suffix.lower() in {".png", ".jpg", ".jpeg", ".gif", ".bmp", ".tif", ".tiff"}:
            check(target.is_file(), f"Missing local CSS image in {stylesheet.relative_to(ROOT)}: {raw}")
            check(False, f"Active local CSS image must use WebP/AVIF/SVG rather than a legacy raster format in {stylesheet.relative_to(ROOT)}: {raw}")
        elif target.suffix.lower() in {".webp", ".avif", ".svg"}:
            check(target.is_file(), f"Missing local CSS image in {stylesheet.relative_to(ROOT)}: {raw}")

check(not (ROOT/"newsletter.js").exists(),"Obsolete newsletter.js file still exists")
for page in pages:
    check("newsletter.js" not in page.read_text(encoding="utf-8"),f"Obsolete newsletter.js reference in {page.relative_to(ROOT)}")

api = json.loads((ROOT/"api-catalog.json").read_text(encoding="utf-8"))
rebuild_site = (ROOT/"rebuild/site.js").read_text(encoding="utf-8")
api_names = {str(x["name"]).strip().lower() for x in api}
check(len(api)==239 and len(api_names)==239,f"Canonical API catalogue must contain 239 unique rows; got {len(api)}")
category_set = {x["category"] for x in api}
check(len(category_set)==7,"Canonical API catalogue must contain seven distinct categories")
check("api: '/api-catalog.json'" in rebuild_site and "fetch(DATA.api)" in rebuild_site,
      "Unified renderer must load the single canonical API catalogue")
check("es: {" in rebuild_site and "fr: {" in rebuild_site,
      "Unified renderer must include Spanish and French localized copy")

shell = (ROOT/"site-shell.js").read_text(encoding="utf-8")
contact_flow = (ROOT/"assets/js/contact-flow.js").read_text(encoding="utf-8")
rebuild_css = (ROOT/"rebuild/site.css").read_text(encoding="utf-8")
forms = (ROOT/"assets/js/fcm-cmo-forms.js").read_text(encoding="utf-8")
downloads = (ROOT/"assets/js/fcm-cmo-downloads.js").read_text(encoding="utf-8")
prerender = (ROOT/"tools/prerender-pages.mjs").read_text(encoding="utf-8")
check("var requestedPath = previewPage ||" in shell and "params.get('lang')" in shell and "localeMatch ? localeMatch[1]" in shell,"Legacy shell must prioritize localized route and explicit query language")
check("niazSiteShellInitialized" in shell,"site-shell duplicate initialization guard is missing")
check("document.querySelectorAll('form#newsletterForm')" in shell and "document.querySelectorAll('form').forEach" not in shell,"site-shell must remove only the obsolete newsletter form, not all forms")
check("contactFlowScript.src = '/assets/js/contact-flow.js';" in shell and "contactFlowScript.async = false;" in shell,"Legacy shell must load the shared contact-flow module in order")
check("if (window.NiazContactFlow) return;" in contact_flow and "window.NiazContactFlow = { init: init, contactHubHref: contactHubHref };" in contact_flow,"Shared contact-flow duplicate initialization guard or export is missing")
check("function isContactAction(link)" in contact_flow and "function routeAction(link)" in contact_flow and "function bindLinks(root)" in contact_flow,"Contact/partner CTA routing is not centralized in contact-flow.js")
check("observer.observe(document.documentElement" in contact_flow and "bindLinks(scope)" in contact_flow,"Dynamic contact-link observer is missing from contact-flow.js")
check("function bindForm(form)" in contact_flow and "form#niazContactHubForm, form#fcmForm" in contact_flow,"Only the central enquiry form and FCM questionnaire should be bound")
check("https://outlook.office.com/mail/deeplink/compose?" in contact_flow and "fetch('/api/contact'" in contact_flow,"Website send and Outlook fallback actions are missing")
check("function outlookCtaUrl(link)" in contact_flow and "window.open(outlookCtaUrl(link), '_blank', 'noopener,noreferrer')" in contact_flow,"Contact and Partner CTAs must open Outlook compose directly from the click")
check("nav.classList.toggle('open')" in shell and "toggle.setAttribute('aria-expanded', String(open))" in shell,"Mobile navigation state/ARIA handler is missing")
check("function renderForm(record)" not in prerender and "renderForm(record)" not in prerender,"Unused per-page form renderer must not reintroduce duplicate enquiry forms")
# Generated indexable pages must use the unified renderer and the shared contact flow exactly once.
def output_rel(record):
    page_path = str(record["path"])
    if page_path == "/": return "index.html"
    if page_path.endswith("/"): return page_path.lstrip("/") + "index.html"
    return page_path.lstrip("/")
for record in indexable_records:
    rel = output_rel(record)
    audit = page_data.get(rel)
    check(audit is not None, f"Missing generated indexable page: {rel}")
    if not audit: continue
    contact_refs = [i for i,x in enumerate(audit.scripts) if x.rstrip('/').endswith('assets/js/contact-flow.js')]
    rebuild_refs = [i for i,x in enumerate(audit.scripts) if x.rstrip('/').endswith('rebuild/site.js')]
    legacy_refs = [x for x in audit.scripts if x.rstrip('/').endswith('site-shell.js')]
    check(len(contact_refs) == 1, f"contact-flow.js must load exactly once in {rel}")
    check(len(rebuild_refs) == 1, f"rebuild/site.js must load exactly once in {rel}")
    check(not legacy_refs, f"Legacy site-shell.js must not duplicate the unified renderer in {rel}")
    if contact_refs and rebuild_refs:
        check(contact_refs[0] < rebuild_refs[0], f"Contact flow must load before unified renderer in {rel}")
check("niazContactHubForm" in contact_flow and "niaz-contact-hub" in contact_flow and "function ensureContactHub(root)" in contact_flow,"Homepage central enquiry hub is missing")
check("form.id = 'niazContactHubForm';" in contact_flow and 'id="fcmForm"' in forms,"Central enquiry and specialized FCM forms are not distinct")
for name in ("contact.html","become-our-partner.html","tr/contact.html","tr/become-our-partner.html","fa/contact.html","fa/become-our-partner.html","es/contact.html","es/become-our-partner.html","fr/contact.html","fr/become-our-partner.html"):
    source = (ROOT/name).read_text(encoding="utf-8")
    check("data-mailto-form" not in source and "form.form-grid" not in source and "id=\"enquiry-form\"" not in source,
          f"Duplicate per-page contact form found in {name}")
check("var whatsappRouteMatch = whatsappPath.match(" in shell and "(tr|es|fr|fa)" in shell and "es:" in shell and "fr:" in shell,"WhatsApp labels do not cover all localized routes")
check("function slideGroup(path)" in rebuild_site and "function slideMarkup(group, lang, label)" in rebuild_site and "manifest[group]" in rebuild_site,"Unified renderer slideshow grouping or localization is missing")
check("const rawHeroSlides = sportSlides.length ? sportSlides : isHome ? (slideManifest.home || []) : [];" in prerender,
      "Homepage and Sports slides must be present in pre-rendered HTML")
check('fetchpriority="high"' in prerender and "loading=\"' + (index === 0 ? 'eager' : 'lazy')" in prerender and "index === 0 ? \'src=\"" in prerender and "'data-src=\"" in prerender and 'width="1944" height="809"' in prerender,
      "Pre-rendered hero slides must prioritize the first image, lazy-load the rest and reserve canonical dimensions")
# Historical regressions retained from the prior audit report.
tr_cos = (ROOT/"tr/cosmoderma.html").read_text(encoding="utf-8")
check('href="/tr/"' in tr_cos and 'href="/tr/#services"' in tr_cos,"Turkish Cosmoderma navigation routes to the wrong locale")
for name in ("es/index.html","fr/index.html"):
    source=(ROOT/name).read_text(encoding="utf-8")
    prefix = "/es/" if name.startswith("es/") else "/fr/"
    nav_match = re.search(r'<nav\b[^>]*>(.*?)</nav>', source, re.S)
    nav_hrefs = set(re.findall(r'href="([^"]+)"', nav_match.group(1))) if nav_match else set()
    check(f'{prefix}#about' in nav_hrefs and f'{prefix}#projects' in nav_hrefs,
          f"ES/FR homepage navigation must remain on its localized page in {name}")
    check(not any(href.endswith('/about.html') or href.endswith('/projects.html') for href in nav_hrefs),
          f"ES/FR homepage navigation must not point to EN-only pages in {name}")
    check(prefix in nav_hrefs,f"Localized homepage route is missing in {name}")
for record in indexable_records:
    rel = output_rel(record)
    source = (ROOT/rel).read_text(encoding="utf-8")
    lang_match = re.search(r'<html\b[^>]*\blang=["\']([^"\']+)', source, re.I)
    actual_lang = lang_match.group(1).lower() if lang_match else ""
    expected_lang = str(record.get("lang") or "en").lower()
    check(actual_lang == expected_lang, f"HTML language mismatch in {rel}: expected {expected_lang}, got {actual_lang}")
    if expected_lang == "fa":
        h1_match = re.search(r'<h1\b[^>]*>(.*?)</h1>', source, re.S | re.I)
        h1_text = re.sub(r'<[^>]+>', ' ', h1_match.group(1)) if h1_match else ""
        check(bool(re.search(r'[\u0600-\u06FF]', h1_text)), f"Persian page H1 is not localized in {rel}")
check("if(document.getElementById('fcm-cmo-forms'))return;" in forms,"FCM/CMO form duplicate-insertion guard missing")
check("root.dataset.fcmReady='true';" in downloads,"FCM/CMO download locale-ready guard missing")
workflow=(ROOT/".github/workflows/normalize-slides.yml").read_text(encoding="utf-8")
check("contents: read" in workflow and "persist-credentials: false" in workflow and "git status --porcelain" in workflow,"Slideshow CI lost read-only/no-write safeguards")
check("const routePath=new URLSearchParams(location.search).get('page')||location.pathname;" in forms and "const routeLanguage=(routePath.match(/^\\/(tr|fa)\\//)||[])[1];" in forms and "const lang=routeLanguage||(queryLanguage==='fa'?'fa':'en');" in forms,"FCM/CMO form locale precedence mismatch")
check("path.startsWith('/tr/')?'tr':query==='fa'?'fa'" in downloads,"FCM/CMO download locale precedence mismatch")

for page_name in ("index.html","tr/index.html","es/index.html","fr/index.html"):
    sources = [Path(urlsplit(urljoin("https://www.niaznet.net/"+page_name,x)).path).name for x in page_data[page_name].scripts]
    check(sources.count("site.js") == 1 and sources.count("contact-flow.js") == 1,
          f"Unified renderer and shared contact flow must load exactly once in {page_name}")
    check(not ({"homepage.js","homepage-tr.js","localized-homepage.js"} & set(sources)),
          f"Legacy homepage renderer must not be layered onto unified page {page_name}")

manifest_path = ROOT/"images/slideshow-manifest.json"
try:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
except Exception as exc:
    manifest = {}
    ERRORS.append(f"Cannot read slideshow manifest: {exc}")
expected_slides = {"home":19,"about":6,"sport":3,"api":2,"infant":4,"cbd":2,"all":2,"cosmo":11,"pet":2,"brand":3}
check(set(manifest)==set(expected_slides),f"Slideshow manifest keys mismatch: {sorted(manifest)}")
for key,count in expected_slides.items():
    paths=manifest.get(key,[])
    check(len(paths)==count,f"Slideshow {key} expected {count} images, found {len(paths)}")
    check(len(paths)==len(set(paths)),f"Slideshow {key} contains duplicate image paths")
    for raw in paths:
        target=ROOT/unquote(urlsplit(raw).path).lstrip("/")
        check(raw.startswith("/images/") and target.is_file(),f"Missing or invalid slideshow asset for {key}: {raw}")
        if target.is_file():
            try:
                dimensions = image_dimensions(target)
                check(dimensions == (1944,809), f"Slideshow image must be 1944x809 PNG/WebP: {raw} is {dimensions}")
            except Exception as exc: ERRORS.append(f"Cannot read slideshow image {raw}: {exc}")
check(sum(len(manifest.get(k,[])) for k in expected_slides)==54,"The ten uploaded folders must map exactly 54 slides")
check("slides: '/images/slideshow-manifest.json'" in rebuild_site and "fetch(DATA.slides)" in rebuild_site,"Unified renderer does not load the slideshow manifest")
check(".slide img{display:block;width:100%;height:100%;object-fit:contain;" in rebuild_css,"Unified slideshow must preserve complete artwork without cropping")
check("showcase-arrow" not in rebuild_site and "showcase-arrow" not in rebuild_css,"Unified slideshow must not render left/right arrows")
for slug in ("about","brand-registration","sports-nutrition","api-supply","infant-formula","cbd-products","cosmoderma","pet-food","international-markets","import-export","business-development","international-business-development","cote-divoire-market","kenya-market","south-africa-market","contract-manufacturing","market-entry","chamber-of-commerce","exclusive-agency","licensing-partnerships","medical-devices","nutraceuticals","pharmaceutical-products","private-label","regulatory-affairs","supply-chain-solutions","technology-transfer"):
    check(slug in rebuild_site, f"Unified slideshow group mapping is missing {slug}")
check("for (let i = 1; i <= 4; i++)" in rebuild_site and "sports-brand-placeholder" in rebuild_site and "infant-brand-grid" in rebuild_site,
      "Unified renderer must provide four empty brand/project placeholders for Sports Nutrition and Infant Formula")
check("brandTitleIndex = blocks.findIndex" in rebuild_site and "(isSportsPage || isInfantPage)" in rebuild_site and "blocks[brandTitleIndex + 1]?.text" in rebuild_site,
      "Infant brand heading and description must be reused once from localized inventory blocks")
check("fa: { label: 'برند / پروژه '" in rebuild_site and "tr: { label: 'MARKA / PROJE '" in rebuild_site,
      "Infant Formula placeholder labels must be localized in Persian and Turkish")
check(len(manifest.get("infant",[]))==4,"Infant Formula slideshow must contain exactly four manifest images")

rtfs = sorted((ROOT/"downloads/fcm-cmo").glob("*.rtf"))
check(len(rtfs)==15,f"Expected 15 FCM/CMO RTF files; found {len(rtfs)}")
for file in rtfs:
    data = file.read_text(encoding="latin1",errors="replace")
    check(data.startswith("{") and "rtf1" in data[:10],f"Invalid RTF header: {file.name}")
    check(data.count("{")==data.count("}"),f"Unbalanced RTF braces: {file.name}")
    check("info@niaznet.net" in data,f"Missing enquiry mailbox in {file.name}")

if ERRORS:
    print(f"SITE INTEGRITY FAILED: {len(ERRORS)} issue(s)")
    for error in ERRORS: print(" - "+error)
    sys.exit(1)
slide_count = sum(len(manifest.get(key, [])) for key in expected_slides)
print(f"SITE INTEGRITY PASSED: {len(pages)} HTML pages; API=239; uploaded slides={slide_count}/54 at 1944x809; FCM/CMO RTF={len(rtfs)}.")
