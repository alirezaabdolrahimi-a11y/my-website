#!/usr/bin/env python3
"""Rebuild only the 19 approved homepage WebP slide derivatives from original PNGs.

Original PNG artwork and all non-homepage assets remain untouched.
"""
from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "images" / "slideshow-manifest.json"
SOURCE_DIR = ROOT / "images" / "Home page"
TARGET_DIR = ROOT / "images" / "optimized-slides"
EXPECTED_COUNT = 19
EXPECTED_SIZE = (1944, 809)
QUALITY = 82
MINIMUM_SAVING_RATIO = 0.05


def normalized_stem(value: str) -> str:
    return "".join(character.lower() for character in value if character.isalnum())


def main() -> None:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    home = manifest.get("home", [])
    if len(home) != EXPECTED_COUNT:
        raise SystemExit(f"Expected {EXPECTED_COUNT} homepage slides; found {len(home)}.")

    sources = {}
    for source in SOURCE_DIR.glob("*.png"):
        key = normalized_stem(source.stem)
        if key in sources:
            raise SystemExit(f"Duplicate homepage source name after normalization: {source.name}")
        sources[key] = source
    if len(sources) != EXPECTED_COUNT:
        raise SystemExit(f"Expected {EXPECTED_COUNT} original homepage PNGs; found {len(sources)}.")

    changed = []
    skipped = []
    before_total = 0
    after_total = 0

    for entry in home:
        target = (ROOT / str(entry).lstrip("/")).resolve()
        if target.parent != TARGET_DIR.resolve() or target.suffix.lower() != ".webp":
            raise SystemExit(f"Homepage manifest points outside optimized-slides WebP assets: {entry}")
        if not target.is_file():
            raise SystemExit(f"Missing optimized homepage slide: {target}")

        source = sources.get(normalized_stem(target.stem))
        if source is None:
            raise SystemExit(f"No original PNG source matches homepage slide: {target.name}")

        with Image.open(source) as original:
            if original.size != EXPECTED_SIZE:
                raise SystemExit(f"Unexpected source dimensions for {source.name}: {original.size}")
            has_alpha = "A" in original.getbands() or "transparency" in original.info
            converted = original.convert("RGBA" if has_alpha else "RGB")
            save_options = {
                "format": "WEBP",
                "quality": QUALITY,
                "method": 6,
                "exact": True,
            }
            if has_alpha:
                save_options["alpha_quality"] = 100
            for metadata_key in ("icc_profile", "exif", "xmp"):
                metadata = original.info.get(metadata_key)
                if metadata:
                    save_options[metadata_key] = metadata

            with tempfile.NamedTemporaryFile(
                prefix=target.stem + ".",
                suffix=".tmp.webp",
                dir=target.parent,
                delete=False,
            ) as temporary:
                temporary_path = Path(temporary.name)

            try:
                converted.save(temporary_path, **save_options)
                with Image.open(temporary_path) as optimized:
                    if optimized.format != "WEBP" or optimized.size != EXPECTED_SIZE:
                        raise SystemExit(f"Optimized image failed validation: {target.name}")
                old_size = target.stat().st_size
                new_size = temporary_path.stat().st_size
                before_total += old_size
                if new_size <= old_size * (1 - MINIMUM_SAVING_RATIO):
                    os.replace(temporary_path, target)
                    after_total += new_size
                    changed.append((target.name, old_size, new_size))
                else:
                    temporary_path.unlink(missing_ok=True)
                    after_total += old_size
                    skipped.append((target.name, old_size, new_size))
            finally:
                temporary_path.unlink(missing_ok=True)

    print(f"Checked {len(home)} homepage slide derivatives at {EXPECTED_SIZE[0]}x{EXPECTED_SIZE[1]}.")
    for name, old_size, new_size in changed:
        saving = 100 * (old_size - new_size) / old_size
        print(f"OPTIMIZED {name}: {old_size:,} -> {new_size:,} bytes ({saving:.1f}% smaller)")
    for name, old_size, new_size in skipped:
        print(f"KEPT {name}: candidate {new_size:,} bytes did not meet the 5% saving threshold.")
    saving = before_total - after_total
    print(
        f"Homepage WebP total: {before_total:,} -> {after_total:,} bytes; "
        f"saved {saving:,} bytes ({(100 * saving / before_total) if before_total else 0:.1f}%)."
    )
    print("Original PNGs, Sport assets, logo files, dimensions and slide order were not changed.")


if __name__ == "__main__":
    main()
