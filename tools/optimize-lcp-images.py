#!/usr/bin/env python3
"""Build quality-preserving responsive WebP variants for the homepage LCP images."""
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

def main():
    logo = ROOT / "images/niaz-net-logo.png"
    hero = ROOT / "images/optimized-slides/00ALL.webp"
    for source in (logo, hero):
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
        "hero_mobile": save_variant(hero, OUT / "images/optimized-slides/00ALL-900.webp", 900, 86),
        "hero_desktop": save_variant(hero, OUT / "images/optimized-slides/00ALL-1200.webp", 1200, 86),
    }
    all_sources = {
        "all_slide_1": ROOT / "images/ALL/01All.png",
        "all_slide_2": ROOT / "images/ALL/01Global .png",
    }
    for key, source in all_sources.items():
        if not source.is_file():
            raise FileNotFoundError(source)
        stem = source.stem.strip().replace(" ", "")
        report[f"{key}_mobile"] = save_variant(source, OUT / f"images/optimized-slides/all/{stem}-900.webp", 900, 86)
        report[f"{key}_tablet"] = save_variant(source, OUT / f"images/optimized-slides/all/{stem}-1200.webp", 1200, 86)
    (OUT / "optimization-report.json").write_text(json.dumps(report, indent=2) + "\\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    limits = {
        "logo": 100_000, "hero_mobile": 140_000, "hero_desktop": 260_000,
        "all_slide_1_mobile": 180_000, "all_slide_1_tablet": 300_000,
        "all_slide_2_mobile": 180_000, "all_slide_2_tablet": 300_000,
    }
    for key, limit in limits.items():
        if report[key]["output_bytes"] > limit:
            raise RuntimeError(f"{key} output exceeds its byte budget: {report[key]['output_bytes']} > {limit}")

if __name__ == "__main__":
    main()
