#!/usr/bin/env python3
"""Losslessly recompress only the 19 homepage slideshow WebP assets."""
from pathlib import Path
import json
import os
import tempfile

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "images" / "slideshow-manifest.json"
ASSET_DIR = (ROOT / "images" / "optimized-slides").resolve()
EXPECTED_COUNT = 19
EXPECTED_SIZE = (1944, 809)
METADATA_KEYS = ("icc_profile", "exif", "xmp")


def home_slide_paths(manifest):
    paths = manifest.get("home")
    if not isinstance(paths, list) or len(paths) != EXPECTED_COUNT:
        raise ValueError(f"Homepage manifest must contain exactly {EXPECTED_COUNT} slides")
    if len(set(paths)) != EXPECTED_COUNT:
        raise ValueError("Homepage manifest contains duplicate slide paths")

    resolved = []
    for raw in paths:
        if not isinstance(raw, str) or not raw.startswith("/images/optimized-slides/"):
            raise ValueError(f"Unexpected homepage slide path: {raw!r}")
        path = (ROOT / raw.lstrip("/")).resolve()
        if path.parent != ASSET_DIR or path.suffix.lower() != ".webp":
            raise ValueError(f"Homepage slide is outside the approved WebP folder: {raw}")
        resolved.append(path)
    return resolved


def write_lossless_candidate(source, destination):
    mode = "RGBA" if "A" in source.getbands() else "RGB"
    image = source.convert(mode)
    options = {
        "format": "WEBP",
        "lossless": True,
        "quality": 100,
        "method": 6,
        "exact": True,
    }
    for key in METADATA_KEYS:
        value = source.info.get(key)
        if value is not None:
            options[key] = value
    image.save(destination, **options)


def process_slide(path, expected_size=EXPECTED_SIZE):
    original_size = path.stat().st_size
    candidate = None
    try:
        with Image.open(path) as source:
            if source.format != "WEBP" or getattr(source, "n_frames", 1) != 1:
                raise ValueError(f"{path.name}: expected a single-frame WebP")
            if source.size != expected_size:
                raise ValueError(f"{path.name}: expected {expected_size}, found {source.size}")
            source.load()
            original_pixels = source.convert("RGBA").tobytes()
            original_metadata = {key: source.info.get(key) for key in METADATA_KEYS}

            handle = tempfile.NamedTemporaryFile(
                prefix=path.stem + ".lossless-",
                suffix=".webp",
                dir=path.parent,
                delete=False,
            )
            candidate = Path(handle.name)
            handle.close()
            write_lossless_candidate(source, candidate)

        with Image.open(candidate) as encoded:
            encoded.load()
            if encoded.format != "WEBP" or encoded.size != expected_size:
                raise ValueError(f"{path.name}: encoded candidate failed format/dimension validation")
            if encoded.convert("RGBA").tobytes() != original_pixels:
                raise ValueError(f"{path.name}: lossless candidate changed decoded pixels")
            for key, value in original_metadata.items():
                if value is not None and encoded.info.get(key) != value:
                    raise ValueError(f"{path.name}: lossless candidate did not preserve {key}")

        candidate_size = candidate.stat().st_size
        if candidate_size < original_size:
            os.replace(candidate, path)
            candidate = None
            return {"path": path.name, "before": original_size, "after": candidate_size, "changed": True}
        return {"path": path.name, "before": original_size, "after": original_size, "changed": False}
    finally:
        if candidate is not None:
            candidate.unlink(missing_ok=True)


def main():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    paths = home_slide_paths(manifest)
    results = [process_slide(path) for path in paths]
    before = sum(item["before"] for item in results)
    after = sum(item["after"] for item in results)
    changed = sum(item["changed"] for item in results)

    for item in results:
        status = "compressed" if item["changed"] else "unchanged (no lossless saving)"
        print(f'{item["path"]}: {item["before"]:,} -> {item["after"]:,} bytes; {status}')
    saved = before - after
    percent = (saved / before * 100) if before else 0
    print(
        f"Homepage slides: {len(results)}; changed: {changed}; "
        f"total: {before:,} -> {after:,} bytes; saved: {saved:,} bytes ({percent:.2f}%)."
    )


if __name__ == "__main__":
    main()
