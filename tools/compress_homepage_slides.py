#!/usr/bin/env python3
"""Compress all 19 homepage WebP slides with guarded, measured lossy encoding."""
from pathlib import Path
import json
import math
import os
import tempfile

from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "images" / "slideshow-manifest.json"
ASSET_DIR = (ROOT / "images" / "optimized-slides").resolve()
EXPECTED_COUNT = 19
EXPECTED_SIZE = (1944, 809)
METADATA_KEYS = ("icc_profile", "exif", "xmp")
QUALITY_LEVELS = (95, 92, 90, 88, 86, 84, 82, 80, 78, 76, 74, 72, 70, 68, 65, 62, 60)
MIN_PSNR_DB = 40.0
MIN_SSIM = 0.990
MIN_TILE_SSIM = 0.970
TILE_SIZE = 128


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


def _ssim_channel(reference, candidate):
    stat_a = ImageStat.Stat(reference)
    stat_b = ImageStat.Stat(candidate)
    mean_a, mean_b = stat_a.mean[0], stat_b.mean[0]
    var_a, var_b = stat_a.stddev[0] ** 2, stat_b.stddev[0] ** 2
    difference_rms = ImageStat.Stat(ImageChops.difference(reference, candidate)).rms[0]
    mean_squared_difference = difference_rms * difference_rms
    covariance = (var_a + var_b + (mean_a - mean_b) ** 2 - mean_squared_difference) / 2
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    denominator = (mean_a * mean_a + mean_b * mean_b + c1) * (var_a + var_b + c2)
    if denominator == 0:
        return 1.0
    return ((2 * mean_a * mean_b + c1) * (2 * covariance + c2)) / denominator


def similarity_metrics(reference, candidate, tile_size=TILE_SIZE):
    if reference.size != candidate.size:
        raise ValueError("Cannot compare images with different dimensions")
    ref = reference.convert("RGBA")
    cand = candidate.convert("RGBA")
    diff_stats = ImageStat.Stat(ImageChops.difference(ref, cand))
    mse = sum(value * value for value in diff_stats.rms) / len(diff_stats.rms)
    psnr = float("inf") if mse == 0 else 20 * math.log10(255.0 / math.sqrt(mse))

    scores = []
    width, height = ref.size
    for top in range(0, height, tile_size):
        for left in range(0, width, tile_size):
            bounds = (left, top, min(left + tile_size, width), min(top + tile_size, height))
            a = ref.crop(bounds)
            b = cand.crop(bounds)
            for channel in range(4):
                scores.append(_ssim_channel(a.getchannel(channel), b.getchannel(channel)))
    return {"psnr_db": psnr, "ssim": sum(scores) / len(scores), "min_tile_ssim": min(scores)}


def quality_is_acceptable(metrics):
    return (
        metrics["psnr_db"] >= MIN_PSNR_DB
        and metrics["ssim"] >= MIN_SSIM
        and metrics["min_tile_ssim"] >= MIN_TILE_SSIM
    )


def candidate_is_acceptable(candidate_size, original_size, metrics):
    return candidate_size < original_size and quality_is_acceptable(metrics)


def write_candidate(source, destination, quality):
    mode = "RGBA" if "A" in source.getbands() else "RGB"
    image = source.convert(mode)
    options = {
        "format": "WEBP",
        "lossless": False,
        "quality": quality,
        "method": 4,
    }
    if mode == "RGBA":
        options["alpha_quality"] = 100
    for key in METADATA_KEYS:
        value = source.info.get(key)
        if value is not None:
            options[key] = value
    image.save(destination, **options)


def prepare_slide(path, expected_size=EXPECTED_SIZE):
    original_size = path.stat().st_size
    candidate_path = None
    last_attempt = None
    try:
        with Image.open(path) as source:
            if source.format != "WEBP" or getattr(source, "n_frames", 1) != 1:
                raise ValueError(f"{path.name}: expected a single-frame WebP")
            if source.size != expected_size:
                raise ValueError(f"{path.name}: expected {expected_size}, found {source.size}")
            source.load()
            original = source.copy()
            original_metadata = {key: source.info.get(key) for key in METADATA_KEYS}

            for quality in QUALITY_LEVELS:
                handle = tempfile.NamedTemporaryFile(
                    prefix=path.stem + f".q{quality}-", suffix=".webp", dir=path.parent, delete=False
                )
                candidate_path = Path(handle.name)
                handle.close()
                write_candidate(source, candidate_path, quality)

                with Image.open(candidate_path) as encoded:
                    encoded.load()
                    if encoded.format != "WEBP" or encoded.size != expected_size:
                        raise ValueError(f"{path.name}: candidate failed format/dimension validation")
                    for key, value in original_metadata.items():
                        if value is not None and encoded.info.get(key) != value:
                            raise ValueError(f"{path.name}: candidate did not preserve {key}")
                    metrics = similarity_metrics(original, encoded)

                candidate_size = candidate_path.stat().st_size
                last_attempt = {"quality": quality, "size": candidate_size, **metrics}
                print(
                    f"Trial {path.name}: q={quality}, {candidate_size:,} bytes, "
                    f"PSNR={metrics['psnr_db']:.2f} dB, SSIM={metrics['ssim']:.5f}, "
                    f"min-tile={metrics['min_tile_ssim']:.5f}",
                    flush=True,
                )
                if candidate_is_acceptable(candidate_size, original_size, metrics):
                    return {
                        "path": path,
                        "candidate": candidate_path,
                        "before": original_size,
                        "after": candidate_size,
                        "quality": quality,
                        **metrics,
                    }
                candidate_path.unlink(missing_ok=True)
                candidate_path = None

        raise ValueError(
            f"{path.name}: no smaller candidate met quality guards "
            f"(PSNR >= {MIN_PSNR_DB} dB, SSIM >= {MIN_SSIM}, tile SSIM >= {MIN_TILE_SSIM}); "
            f"last attempt={last_attempt}, original={original_size:,} bytes"
        )
    except Exception:
        if candidate_path is not None:
            candidate_path.unlink(missing_ok=True)
        raise


def process_slides(paths):
    prepared = []
    try:
        for path in paths:
            item = prepare_slide(path)
            prepared.append(item)
            print(
                f'Prepared {path.name}: q={item["quality"]}, '
                f'{item["before"]:,} -> {item["after"]:,} bytes',
                flush=True,
            )
        for item in prepared:
            os.replace(item["candidate"], item["path"])
        return prepared
    finally:
        for item in prepared:
            item["candidate"].unlink(missing_ok=True)


def main():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    paths = home_slide_paths(manifest)
    results = process_slides(paths)
    before = sum(item["before"] for item in results)
    after = sum(item["after"] for item in results)
    saved = before - after
    percent = saved / before * 100 if before else 0

    for item in results:
        print(
            f'{item["path"].name}: {item["before"]:,} -> {item["after"]:,} bytes; '
            f'q={item["quality"]}; PSNR={item["psnr_db"]:.2f} dB; '
            f'SSIM={item["ssim"]:.5f}; min-tile={item["min_tile_ssim"]:.5f}'
        )
    print(
        f"Homepage slides: {len(results)}; reduced: {sum(i['after'] < i['before'] for i in results)}; "
        f"total: {before:,} -> {after:,} bytes; saved: {saved:,} bytes ({percent:.2f}%)."
    )


if __name__ == "__main__":
    main()
