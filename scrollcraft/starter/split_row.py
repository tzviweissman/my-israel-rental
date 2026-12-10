"""Several separate things in one photo, each cut out on its own (mir-meat, 10 Dec 2026: five entrecote slices standing
apart on grey took four tries; backend/utils/cutout.py keeps only the largest part, and a colour key fails on a
vignetted ground). Free, no paid picture: the same ISNet model as cutout.py finds every thing in the photo, then runs
again on each thing's own crop, so each edge is as clean as a single-product cut-out.

    backend/.venv/Scripts/python scrollcraft/starter/split_row.py photo.png out_dir [--name s] [--min 0.004] [--max 560]
        [--boxes "x0,y0,x1,y1 x0,y0,x1,y1 ..."]

Writes out_dir/<name>0.webp, <name>1.webp ... left to right, then top to bottom, and out_dir/<name>-check.jpg (every
cut-out on a dark and a light ground with its number). --min drops specks smaller than that share of the photo;
--max is the longest side of each cut-out in pixels. When two things touch and come out as one, give --boxes in
pixels of the photo (read off the check sheet or the photo) instead. Needs CUTOUT_MODEL_DIR like cutout.py.
"""
import argparse
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
from utils.cutout import _model  # noqa: E402


def mask(im):
    """ISNet's mask of the photo at its own size, 0..255."""
    x = np.asarray(im.convert("RGB").resize((1024, 1024), Image.BILINEAR), dtype=np.float32) / 255 - .5
    s = _model()
    p = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
    p = (p - p.min()) / max(float(p.max() - p.min()), 1e-6)
    m = np.asarray(Image.fromarray((p * 255).astype(np.uint8)).resize(im.size, Image.BILINEAR))
    return np.where(m >= 128, m, 0).astype(np.uint8)


def boxes(im, least):
    """One box per separate thing ISNet sees, ordered in rows from the top, left to right."""
    n, _, st, _ = cv2.connectedComponentsWithStats((mask(im) > 0).astype(np.uint8), 8)
    out = [tuple(st[i][:4]) for i in range(1, n) if st[i][4] >= least * im.width * im.height]
    out.sort(key=lambda b: (round((b[1] + b[3] / 2) / (im.height / 4)), b[0]))
    return [(int(x), int(y), int(x + w), int(y + h)) for x, y, w, h in out]


def main():
    a = argparse.ArgumentParser()
    a.add_argument("photo"); a.add_argument("out")
    a.add_argument("--name", default="s"); a.add_argument("--min", type=float, default=.004); a.add_argument("--max", type=int, default=560)
    a.add_argument("--boxes")
    o = a.parse_args()
    im = Image.open(o.photo).convert("RGB"); W, H = im.size
    out = Path(o.out); out.mkdir(parents=True, exist_ok=True)
    bs = [tuple(int(v) for v in b.split(",")) for b in o.boxes.split()] if o.boxes else boxes(im, o.min)
    cuts = []
    for i, (x0, y0, x1, y1) in enumerate(bs):
        pad = max(12, round(.12 * max(x1 - x0, y1 - y0)))
        crop = im.crop((max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)))
        m = Image.fromarray(mask(crop)).filter(ImageFilter.MinFilter(3))       # no light rim
        c = crop.convert("RGBA"); c.putalpha(m)
        if not c.getbbox():
            print(i, "empty, skipped"); continue
        c = c.crop(c.getbbox()); c.thumbnail((o.max, o.max), Image.LANCZOS)
        c.save(out / f"{o.name}{len(cuts)}.webp", quality=88, method=6); cuts.append(c)
        print(f"{o.name}{len(cuts) - 1}", c.size, "from", (x0, y0, x1, y1))
    if not cuts:
        sys.exit("nothing found: try --min smaller, or --boxes")
    cw = max(c.width for c in cuts) + 16; ch = max(c.height for c in cuts) + 30
    sheet = Image.new("RGB", (cw * len(cuts), ch * 2), (34, 12, 14)); sheet.paste((236, 236, 232), (0, ch, sheet.width, ch * 2))
    d = ImageDraw.Draw(sheet)
    for i, c in enumerate(cuts):
        for row in (0, 1):
            sheet.paste(c, (i * cw + 8, row * ch + 8), c)
        d.text((i * cw + 8, ch - 18), f"{o.name}{i}", fill=(255, 255, 255))
    sheet.save(out / f"{o.name}-check.jpg", quality=86)
    print("look at", out / f"{o.name}-check.jpg")


if __name__ == "__main__":
    main()
