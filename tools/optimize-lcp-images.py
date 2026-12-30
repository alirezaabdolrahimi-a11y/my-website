#!/usr/bin/env python3
"""Build quality-preserving responsive WebP variants for approved NIAZ NET assets."""
from pathlib import Path
from PIL import Image, ImageOps
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "optimized-lcp-output"

def save_variant(source: Path, destination: Path, width: int, quality: int, lossless: bool = False) -> dict:
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        ratio = image.height / image.width
        height = round(width * ratio)
        has_alpha = "A" in image.getbands() or "transparency" in image.info
        image = image.convert("RGBA" if has_alpha else "RGB")
        image = image.resize((width, height), Image.Resampling.LANCZOS)
        destination.parent.mkdir(parents=True, exist_ok=True)
        options = {"format": "WEBP", "quality": quality, "method": 6, "exact": True, "lossless": lossless}
        if has_alpha:
            options["alpha_quality"] = 100
        image.save(destination, **options)
    with Image.open(destination) as check:
        check.verify()
    return {
        "source": str(source.relative_to(ROOT)),
        "output": str(destination.relative_to(OUT)),
        "source_bytes": source.stat().st_size,
        "output_bytes": destination.stat().st_size,
        "width": width,
        "height": height,
        "quality": quality,
        "alpha_preserved": has_alpha,
    }

def save_lossless_icon(source: Path, destination: Path) -> dict:
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        has_alpha = "A" in image.getbands() or "transparency" in image.info
        mode = "RGBA" if has_alpha else "RGB"
        image = image.convert(mode)
        original_pixels = image.tobytes()
        width, height = image.size
        destination.parent.mkdir(parents=True, exist_ok=True)
        image.save(destination, format="WEBP", lossless=True, quality=100, method=6, exact=True)
    with Image.open(destination) as check:
        check.load()
        if check.size != (width, height):
            raise RuntimeError(f"{source.name}: dimensions changed during WebP conversion")
        if check.convert(mode).tobytes() != original_pixels:
            raise RuntimeError(f"{source.name}: lossless WebP pixel comparison failed")
    source_bytes = source.stat().st_size
    output_bytes = destination.stat().st_size
    if output_bytes >= source_bytes:
        raise RuntimeError(f"{source.name}: lossless WebP is not smaller ({output_bytes} >= {source_bytes} bytes)")
    return {
        "source": str(source.relative_to(ROOT)),
        "output": str(destination.relative_to(OUT)),
        "source_bytes": source_bytes,
        "output_bytes": output_bytes,
        "width": width,
        "height": height,
        "lossless": True,
        "pixel_identical": True,
        "alpha_preserved": has_alpha,
    }

def main():
    logo = ROOT / "images/niaz-net-logo.png"
    hero = ROOT / "images/optimized-slides/00ALL.webp"
    icons = (
        "import-export-globe.png",
        "sports-nutrition.png",
        "cbd.png",
    )
    for source in (logo, hero, *(ROOT / "images/service-icons" / name for name in icons)):
        if not source.is_file():
            raise FileNotFoundError(source)
    with Image.open(logo) as im:
        if im.size != (2048, 682):
            raise RuntimeError(f"Unexpected logo dimensions: {im.size}")
    with Image.open(hero) as im:
        if im.size != (1944, 809):
            raise RuntimeError(f"Unexpected homepage slide dimensions: {im.size}")
    report = {
        "logo": save_variant(logo, OUT / "images/optimized-assets/niaz-net-logo.webp", 512, 100, lossless=True),
        "hero_small_mobile": save_variant(hero, OUT / "images/optimized-slides/00ALL-480.webp", 480, 86),
        "hero_mobile": save_variant(hero, OUT / "images/optimized-slides/00ALL-900.webp", 900, 86),
        "hero_desktop": save_variant(hero, OUT / "images/optimized-slides/00ALL-1200.webp", 1200, 86),
        "service_icons": {
            Path(name).stem: save_lossless_icon(
                ROOT / "images/service-icons" / name,
                OUT / "images/service-icons" / (Path(name).stem + ".webp"),
            )
            for name in icons
        },
    }
    (OUT / "optimization-report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    limits = {"logo": 100_000, "hero_small_mobile": 65_000, "hero_mobile": 140_000, "hero_desktop": 260_000}
    for key, limit in limits.items():
        if report[key]["output_bytes"] > limit:
            raise RuntimeError(f"{key} output exceeds its byte budget: {report[key]['output_bytes']} > {limit}")

if __name__ == "__main__":
    main()
