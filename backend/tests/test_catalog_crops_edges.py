"""flat_edges: the plain band and white line under a WhatsApp catalog photo are cut away (The TX Spread, 1 Dec 2026)."""
import numpy as np
from PIL import Image

from utils.catalog_crops import flat_edges


def test_band_and_line_under_photo_are_cut():
    rng = np.random.default_rng(0)
    a = np.full((500, 400, 3), 200, dtype=np.uint8)              # the grey screen band
    a[:380] = rng.integers(0, 255, (380, 400, 3))                 # the photo
    a[420:424, :200] = 255                                        # WhatsApp's white "more photos" line
    out = flat_edges(Image.fromarray(a))
    assert out.size == (400, 380)


def test_photo_without_edges_is_kept_whole():
    a = np.random.default_rng(1).integers(0, 255, (300, 300, 3)).astype(np.uint8)
    assert flat_edges(Image.fromarray(a)).size == (300, 300)
