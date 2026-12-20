#!/usr/bin/env python3
"""Regression tests for quality-guarded homepage WebP compression."""
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import compress_homepage_slides as compressor


class HomepageSlideCompressionTests(unittest.TestCase):
    def test_quality_metrics_accept_small_loss_and_reject_material_degradation(self):
        reference = Image.new("RGB", (128, 96))
        pixels = reference.load()
        for y in range(reference.height):
            for x in range(reference.width):
                pixels[x, y] = (x * 255 // (reference.width - 1), y * 255 // (reference.height - 1), (x + y) * 255 // (reference.width + reference.height - 2))
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "candidate.webp"
            reference.save(path, format="WEBP", quality=96, method=4)
            with Image.open(path) as candidate:
                acceptable = compressor.similarity_metrics(reference, candidate)
            self.assertTrue(compressor.quality_is_acceptable(acceptable), acceptable)

        degraded = Image.new("RGB", reference.size, (255, 255, 255))
        rejected = compressor.similarity_metrics(reference, degraded)
        self.assertFalse(compressor.quality_is_acceptable(rejected), rejected)

    def test_lossy_candidate_preserves_dimensions_and_metadata(self):
        with tempfile.TemporaryDirectory() as folder:
            source_path = Path(folder) / "source.webp"
            candidate_path = Path(folder) / "candidate.webp"
            image = Image.new("RGB", (128, 96))
            pixels = image.load()
            for y in range(image.height):
                for x in range(image.width):
                    pixels[x, y] = (x * 255 // (image.width - 1), y * 255 // (image.height - 1), (x + y) * 255 // (image.width + image.height - 2))
            image.save(source_path, format="WEBP", lossless=True, method=4)

            with Image.open(source_path) as source:
                compressor.write_candidate(source, candidate_path, 95)
                expected_size = source.size
            with Image.open(candidate_path) as candidate:
                self.assertEqual(candidate.format, "WEBP")
                self.assertEqual(candidate.size, expected_size)
                with Image.open(source_path) as source:
                    metrics = compressor.similarity_metrics(source, candidate)
                self.assertTrue(compressor.quality_is_acceptable(metrics), metrics)

    def test_equal_or_larger_candidates_are_not_accepted(self):
        metrics = {"psnr_db": 50.0, "ssim": 0.999, "min_tile_ssim": 0.999}
        self.assertTrue(compressor.quality_is_acceptable(metrics))
        self.assertTrue(compressor.candidate_is_acceptable(90, 100, metrics))
        self.assertFalse(compressor.candidate_is_acceptable(100, 100, metrics))
        self.assertFalse(compressor.candidate_is_acceptable(110, 100, metrics))
        self.assertFalse(compressor.quality_is_acceptable(
            {"psnr_db": 39.9, "ssim": 0.999, "min_tile_ssim": 0.999}
        ))

    def test_failed_slide_keeps_every_original_unchanged(self):
        with tempfile.TemporaryDirectory() as folder:
            first = Path(folder) / "first.webp"
            second = Path(folder) / "wrong-dimensions.webp"
            gradient = Image.linear_gradient("L").resize((1944, 809))
            image = Image.merge("RGB", (gradient, gradient.transpose(Image.Transpose.FLIP_TOP_BOTTOM), gradient))
            image.save(first, format="WEBP", lossless=True, method=4)
            Image.new("RGB", (100, 100), (20, 40, 60)).save(second, format="WEBP", lossless=True)
            original = first.read_bytes()

            with self.assertRaises(ValueError):
                compressor.process_slides([first, second])

            self.assertEqual(first.read_bytes(), original)
            self.assertEqual(list(Path(folder).glob("*.q*.webp")), [])

    def test_home_manifest_scope_is_exactly_nineteen_unique_webp_assets(self):
        paths = [f"/images/optimized-slides/{index:02d}.webp" for index in range(19)]
        resolved = compressor.home_slide_paths({"home": paths})
        self.assertEqual(len(resolved), 19)
        self.assertEqual(len(set(resolved)), 19)
        with self.assertRaises(ValueError):
            compressor.home_slide_paths({"home": paths[:-1]})
        with self.assertRaises(ValueError):
            compressor.home_slide_paths({"home": paths + [paths[0]]})
        with self.assertRaises(ValueError):
            compressor.home_slide_paths({"home": paths[:-1] + ["/images/ALL/extra.png"]})


if __name__ == "__main__":
    unittest.main(verbosity=2)
