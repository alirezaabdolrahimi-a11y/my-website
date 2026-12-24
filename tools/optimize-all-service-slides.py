#!/usr/bin/env python3
"""Build responsive WebP variants for the two ALL service slideshow source images."""
from pathlib import Path
from PIL import Image, ImageOps
import json

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "images/optimized-slides/all"
SOURCES = {
    "01All": ROOT / "images/ALL/01All.png",
    "01Global": ROOT / "images/ALL/01Global .png",
}
WIDTHS = (900, 1200)
QUALITY = 86
LIMITS = {900: 180_000, 1200: 300_000}
CANVAS = (1944, 809)


def optimize(source: Path, stem: str, width: int) -> dict:
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        if image.size != CANVAS:
            raise RuntimeError(f"{source.name}: expected {CANVAS}, got {image.size}")
        ratio = image.height / image.width
        height = round(width * ratio)
        has_alpha = "A" in image.getbands() or "transparency" in image.info
        image = image.convert("RGBA" if has_alpha else "RGB")
        image = image.resize((width, height), Image.Resampling.LANCZOS)
        destination = OUT / f"{stem}-{width}.webp"
        destination.parent.mkdir(parents=True, exist_ok=True)
        options = {"format": "WEBP", "quality": QUALITY, "method": 6, "exact": True}
        if has_alpha:
            options["alpha_quality"] = 100
        image.save(destination, **options)
    with Image.open(destination) as check:
        if check.format != "WEBP" or check.size != (width, round(width * CANVAS[1] / CANVAS[0])):
            raise RuntimeError(f"Invalid generated image: {destination}")
        check.verify()
    size = destination.stat().st_size
    if size > LIMITS[width]:
        raise RuntimeError(f"{destination.name} exceeds {LIMITS[width]} bytes: {size}")
    return {"source": str(source.relative_to(ROOT)), "output": str(destination.relative_to(ROOT)),
            "source_bytes": source.stat().st_size, "output_bytes": size,
            "dimensions": [width, round(width * CANVAS[1] / CANVAS[0])], "quality": QUALITY}


def main():
    report = []
    for stem, source in SOURCES.items():
        if not source.is_file():
            raise FileNotFoundError(source)
        for width in WIDTHS:
            report.append(optimize(source, stem, width))
    if len(report) != 4:
        raise RuntimeError(f"Expected 4 responsive variants, got {len(report)}")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
