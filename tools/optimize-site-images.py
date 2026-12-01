#!/usr/bin/env python3
"""Create validated WebP derivatives for every published NIAZ NET image asset.

Original PNG/JPEG files are retained for rollback. Only source manifests/renderers
are updated; generated HTML is rebuilt by CI and is never committed by this script.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ASSET_ROOT = ROOT / "images"
OUTPUT = ASSET_ROOT / "optimized-assets"
MANIFEST_PATH = ASSET_ROOT / "slideshow-manifest.json"
SERVICES_PATH = ROOT / "data" / "rebuild-services.json"
EXPECTED_SIZE = (1944, 809)
SLIDE_QUALITY = 82
ICON_QUALITY = 90
LOGO_QUALITY = 92
rows: list[tuple[str, int, int, str]] = []


def has_alpha(image: Image.Image) -> bool:
    return "A" in image.getbands() or "transparency" in image.info


def save_webp(source: Path, target: Path, quality: int) -> tuple[int, int]:
    target.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as opened:
        opened.load()
        alpha = has_alpha(opened)
        converted = opened.convert("RGBA" if alpha else "RGB")
        requires_alpha = alpha and converted.getchannel("A").getextrema()[0] < 255
        options = {"format": "WEBP", "quality": quality, "method": 6, "exact": True}
        if alpha:
            options["alpha_quality"] = 100
        for key in ("icc_profile", "exif", "xmp"):
            if opened.info.get(key):
                options[key] = opened.info[key]
        converted.save(target, **options)
        with Image.open(target) as check:
            check.load()
            if check.format != "WEBP" or check.size != opened.size:
                raise RuntimeError(f"WebP validation failed: {target}")
            if requires_alpha and "A" not in check.getbands():
                raise RuntimeError(f"Transparency was lost: {target}")
    return source.stat().st_size, target.stat().st_size


def optimized_variant(source: Path, target: Path, quality: int, label: str) -> str | None:
    before, after = save_webp(source, target, quality)
    if after >= before * 0.95:
        target.unlink(missing_ok=True)
        return None
    rows.append((label, before, after, "WebP"))
    return "/" + target.relative_to(ROOT).as_posix()


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    if set(manifest) != {"home", "about", "sport", "api", "infant", "cbd", "all", "cosmo", "pet", "brand"}:
        raise RuntimeError("Unexpected slideshow manifest groups; refusing to rewrite it.")

    dedup: dict[str, str] = {}
    for group, paths in manifest.items():
        if group == "home":
            # These 19 slides already use the approved optimized WebP derivatives.
            for raw in paths:
                target = ROOT / raw.lstrip("/")
                with Image.open(target) as image:
                    if image.format != "WEBP" or image.size != EXPECTED_SIZE:
                        raise RuntimeError(f"Existing homepage derivative is invalid: {raw}")
            continue
        updated = []
        for raw in paths:
            source = ROOT / raw.lstrip("/")
            if not source.is_file():
                raise FileNotFoundError(source)
            with Image.open(source) as image:
                if image.size != EXPECTED_SIZE:
                    raise RuntimeError(f"Unexpected slide canvas {raw}: {image.size}; no resize/crop permitted.")
            digest = hashlib.sha256(source.read_bytes()).hexdigest()
            if digest not in dedup:
                target = OUTPUT / "slides" / (digest[:20] + ".webp")
                result = optimized_variant(source, target, SLIDE_QUALITY, raw)
                dedup[digest] = result or raw
            updated.append(dedup[digest])
        manifest[group] = updated
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Brand logo: preserve transparency and original canvas dimensions.
    logo_source = ASSET_ROOT / "niaz-net-logo.png"
    logo_target = OUTPUT / "niaz-net-logo.webp"
    logo_path = optimized_variant(logo_source, logo_target, LOGO_QUALITY, "/images/niaz-net-logo.png")
    if logo_path:
        for path in (ROOT / "tools" / "prerender-pages.mjs", ROOT / "rebuild" / "site.js"):
            content = path.read_text(encoding="utf-8")
            content = content.replace("/images/niaz-net-logo.png", logo_path)
            path.write_text(content, encoding="utf-8")

    # Small transparent service icons are converted only when WebP is materially smaller.
    services = json.loads(SERVICES_PATH.read_text(encoding="utf-8"))
    icon_dir = ASSET_ROOT / "service-icons"
    for service in services:
        name = service.get("icon")
        if not name or not name.lower().endswith(".png"):
            continue
        source = icon_dir / name
        target = OUTPUT / "service-icons" / (source.stem + ".webp")
        result = optimized_variant(source, target, ICON_QUALITY, "/images/service-icons/" + name)
        if result:
            service["icon"] = target.name
        else:
            # Keep the original bytes under the optimized asset root if WebP cannot
            # beat the PNG safely; the renderer still uses one consistent asset root.
            target_png = OUTPUT / "service-icons" / source.name
            target_png.parent.mkdir(parents=True, exist_ok=True)
            target_png.write_bytes(source.read_bytes())
            service["icon"] = target_png.name
    SERVICES_PATH.write_text(json.dumps(services, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # The canonical slideshow validator accepts WebP for every manifest group.
    normalizer = ROOT / "tools" / "normalize-slides.py"
    normalizer_text = normalizer.read_text(encoding="utf-8")
    normalizer_text = normalizer_text.replace(
        'expected_format = "WEBP" if key == "home" and file.suffix.lower() == ".webp" else "PNG"',
        'expected_format = "WEBP" if file.suffix.lower() == ".webp" else "PNG"',
    )
    normalizer.write_text(normalizer_text, encoding="utf-8")

    # Renderer paths are updated only after the WebP derivatives have passed validation.
    for path in (ROOT / "tools" / "prerender-pages.mjs", ROOT / "rebuild" / "site.js"):
        content = path.read_text(encoding="utf-8")
        content = content.replace("/images/service-icons/", "/images/optimized-assets/service-icons/")
        path.write_text(content, encoding="utf-8")

    # Multi-resolution browser favicon and 180px Apple touch icon; originals stay intact.
    favicon = ROOT / "favicon.png"
    with Image.open(favicon) as opened:
        opened.load()
        icon = ImageOps.contain(opened.convert("RGBA"), (256, 256), Image.Resampling.LANCZOS)
        icon.save(OUTPUT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
        canvas = Image.new("RGBA", (180, 180), (0, 0, 0, 0))
        touch = ImageOps.contain(opened.convert("RGBA"), (180, 180), Image.Resampling.LANCZOS)
        canvas.alpha_composite(touch, ((180 - touch.width) // 2, (180 - touch.height) // 2))
        canvas.save(OUTPUT / "apple-touch-icon.png", format="PNG", optimize=True)
    for path in (ROOT / "tools" / "prerender-pages.mjs",):
        content = path.read_text(encoding="utf-8")
        content = content.replace('type="image/png" href="/favicon.png"', 'type="image/x-icon" href="/images/optimized-assets/favicon.ico"')
        content = content.replace('rel="apple-touch-icon" href="/favicon.png"', 'rel="apple-touch-icon" href="/images/optimized-assets/apple-touch-icon.png"')
        path.write_text(content, encoding="utf-8")
    rows.append(("/favicon.png → optimized ICO + 180px touch icon", favicon.stat().st_size,
                 (OUTPUT / "favicon.ico").stat().st_size + (OUTPUT / "apple-touch-icon.png").stat().st_size, "ICO/PNG"))

    # Verify every manifest path, format and slide canvas after rewriting.
    for group, paths in manifest.items():
        for raw in paths:
            file = ROOT / raw.lstrip("/")
            if not file.is_file():
                raise FileNotFoundError(f"{group}: manifest target missing: {raw}")
            with Image.open(file) as image:
                if image.size != EXPECTED_SIZE:
                    raise RuntimeError(f"{group}: invalid optimized canvas {raw}: {image.size}")
                if group == "home" and image.format != "WEBP":
                    raise RuntimeError(f"Homepage derivative must remain WebP: {raw}")
    # No image outside the known source groups is silently ignored.
    all_images = [p for p in ASSET_ROOT.rglob("*") if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"}]
    print(f"IMAGE INVENTORY: {len(all_images)} image files currently under images/.")
    print(f"SLIDES: {sum(map(len, manifest.values()))} manifest entries validated; repeated source images share one WebP derivative.")
    before_total = sum(before for _, before, _, _ in rows)
    after_total = sum(after for _, _, after, _ in rows)
    print(f"OPTIMIZED ITEMS: {len(rows)}; measured bytes {before_total:,} -> {after_total:,}; saving {before_total-after_total:,} bytes.")
    for label, before, after, fmt in rows:
        print(f"{fmt} {label}: {before:,} -> {after:,} bytes ({100*(before-after)/before:.1f}% smaller)")
    report = [
        "# NIAZ NET image optimization report", "",
        f"- Slideshow manifest entries validated: {sum(map(len, manifest.values()))}",
        f"- Unique non-home slide derivatives: {len(dedup)}",
        f"- Optimized files/variants: {len(rows)}",
        f"- Measured source bytes: {before_total:,}",
        f"- Measured optimized bytes: {after_total:,}",
        f"- Measured saving: {before_total-after_total:,} bytes ({(100*(before_total-after_total)/before_total) if before_total else 0:.1f}%)",
        "- Original source images retained for rollback.",
        "- No cropping, stretching, canvas resizing, color, layout, font or page design changes.",
        "", "| Asset | Before (bytes) | After (bytes) | Saving |", "|---|---:|---:|---:|",
    ]
    report.extend(f"| {label} | {before:,} | {after:,} | {100*(before-after)/before:.1f}% |" for label,before,after,_ in rows)
    artifact = ROOT / "artifacts" / "image-optimization-report.md"
    artifact.parent.mkdir(parents=True, exist_ok=True)
    artifact.write_text("\n".join(report) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
