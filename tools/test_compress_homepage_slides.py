#!/usr/bin/env python3
"""Regression tests for pixel-identical homepage WebP recompression."""
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import compress_homepage_slides as compressor


class HomepageSlideCompressionTests(unittest.TestCase):
    def test_lossless_candidate_preserves_decoded_pixels_and_dimensions(self):
        with tempfile.TemporaryDirectory() as folder:
            source_path = Path(folder) / "source.webp"
            candidate_path = Path(folder) / "candidate.webp"
            image = Image.new("RGB", (128, 96))
            pixels = image.load()
            for y in range(image.height):
                for x in range(image.width):
                    pixels[x, y] = ((x * 17) % 256, (y * 29) % 256, ((x + y) * 11) % 256)
            image.save(source_path, format="WEBP", quality=68, method=0)

            with Image.open(source_path) as source:
                expected_pixels = source.convert("RGBA").tobytes()
                expected_size = source.size
                compressor.write_lossless_candidate(source, candidate_path)

            with Image.open(candidate_path) as candidate:
                self.assertEqual(candidate.format, "WEBP")
                self.assertEqual(candidate.size, expected_size)
                self.assertEqual(candidate.convert("RGBA").tobytes(), expected_pixels)

    def test_equal_or_larger_candidate_never_replaces_original(self):
        with tempfile.TemporaryDirectory() as folder:
            source_path = Path(folder) / "source.webp"
            image = Image.new("RGB", (128, 96), (12, 34, 56))
            image.save(source_path, format="WEBP", lossless=True, quality=100, method=6)
            original = source_path.read_bytes()

            result = compressor.process_slide(source_path, expected_size=(128, 96))

            self.assertFalse(result["changed"])
            self.assertEqual(source_path.read_bytes(), original)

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
