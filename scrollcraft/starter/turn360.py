"""A product turning a full 360 degrees: one generated clip from the owner's cut-out, cut into frames for travel.js.

Made for Homespread's travelling loaf (30 Nov 2026): Tzvi asked for "a full 360 view so generate it". The clip is Kling
3.0 with the cut-out on a plain ground as both its first and last frame, so the turn closes on itself; every frame of the
turn is then cut from that ground by colour and cropped to one shared box, so the object does not jump between frames.

Generated turns can cheat: a model may reshape the object to get back round instead of turning it, or let it pop
between frames. shape_check() measures that before the frames go on a page: a rigid object seen from the opposite side
shows the mirror of its outline, neighbouring frames nearly match, and the last frame is the first one again.

From a build's gen/ script (paid, the price is read from the API first):
    import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'starter'))
    import turn360
    turn360.make_clip(BUILD / 'assets/cut/loaf.webp', HERE / 'turn.mp4', what='sourdough loaf with a wheat-ear score',
                      why='<site>: 360 turn of the loaf for the travelling object', product='<business>/<item>')
Free, from the repo:
    backend/.venv/Scripts/python scrollcraft/starter/turn360.py frames <clip.mp4> <out dir> [--size 640]
    prints the frame count and size (the canvas's width, height and data-frame-h) and any SHAPE lines
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
MODEL = "kling-video/v3.0/pro/image-to-video"
GROUND = (232, 230, 226)


def start_image(cutout, out, size=1080):
    """The cut-out centred on a plain light ground, two thirds of a square frame."""
    im = Image.open(cutout).convert("RGBA")
    im.thumbnail((int(size * .66), int(size * .66)), Image.LANCZOS)
    bg = Image.new("RGBA", (size, size), GROUND + (255,))
    bg.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    bg.convert("RGB").save(out)
    return out


def make_clip(cutout, out, *, what, why, product=None, seconds=5, max_credits=20):
    """One paid clip (scripts/hf.py reads the API's price first and logs the request). `what` describes the object in a
    few words, so the prompt can say to keep it unchanged."""
    sys.path.insert(0, str(ROOT / "scripts"))
    import hf  # noqa: E402
    out = Path(out)
    start = start_image(cutout, out.with_name(out.stem + "-start.png"))
    prompt = (f"This exact {what}, unchanged: the same shape, colours, markings and size in every frame. It turns slowly on "
              "the spot, as if on an invisible turntable, one full 360 degree rotation around its upright axis at a "
              "perfectly even speed, so every side is seen in turn, ending exactly where it began. Its shape never "
              "changes, only the side facing the camera. Static locked-off camera at a slight angle above, the object "
              "centred and whole in frame the whole time. Plain even light grey background, soft even studio light from "
              "the upper left, a soft shadow under it. Nothing else moves, nothing is added: no hands, no table, no text.")
    url = hf._client().upload_file(str(start))
    return hf.make(MODEL, {"prompt": prompt, "duration": seconds, "sound": "off", "image_url": url, "last_image_url": url},
                   out, why=why, product=product, max_credits=max_credits)


def _cut(im):
    """RGBA cut of the object from its plain ground: far from the corners' colour is object; the largest piece is kept,
    its holes filled, its edge softened by a pixel."""
    import cv2
    h, w, _ = im.shape
    c = 40
    ground = np.median(np.concatenate([im[:c, :c].reshape(-1, 3), im[:c, -c:].reshape(-1, 3), im[-c:, :c].reshape(-1, 3), im[-c:, -c:].reshape(-1, 3)]), axis=0)
    d = np.sqrt(((im - ground) ** 2).sum(axis=2))
    a = np.clip((d - 14) / 14, 0, 1)   # the soft shadow is only a little darker than the ground, so it falls below 26
    n, lab, stats, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8), 8)
    if n > 1:
        keep = (lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
        flood = keep.copy(); m = np.zeros((h + 2, w + 2), np.uint8); cv2.floodFill(flood, m, (0, 0), 1)
        keep = keep | (1 - flood)
        inner = cv2.erode(keep, np.ones((5, 5), np.uint8), iterations=1).astype(np.float32)
        keep = cv2.dilate(keep, np.ones((3, 3), np.uint8), iterations=1)
        a = np.where(keep > 0, np.maximum(a, inner), 0)
    rgba = Image.fromarray(im.astype(np.uint8)).convert("RGBA")
    rgba.putalpha(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)))
    return rgba


def turn_range(pngs):
    """The frames where it turns: clips hold still for a moment at each end (Homespread's: 12 frames at the start)."""
    if len(pngs) < 3:
        sys.exit(f"turn360: the clip has {len(pngs)} frames; a turn needs a real clip")
    small = [np.asarray(Image.open(p).convert("L").resize((96, 96)), np.float32) for p in pngs]
    diff = np.array([np.abs(small[i] - small[i - 1]).mean() for i in range(1, len(small))])
    moving = np.where(diff > diff.max() * .15)[0]
    if diff.max() < .5 or not len(moving):
        sys.exit("turn360: nothing moves in the clip; it is not a turn")
    return int(moving[0]), int(moving[-1]) + 1   # first moving frame, the frame where it has come back round


def _overlap(a, b):
    """How much two outlines cover each other (0 to 1), each cut to its own box and centred."""
    crop = lambda m: m[np.ix_(m.any(axis=1), m.any(axis=0))]  # noqa: E731
    a, b = crop(a), crop(b)
    H, W = max(a.shape[0], b.shape[0]), max(a.shape[1], b.shape[1])
    pad = lambda m: np.pad(m, (((H - m.shape[0]) // 2, (H - m.shape[0] + 1) // 2), ((W - m.shape[1]) // 2, (W - m.shape[1] + 1) // 2)))  # noqa: E731
    a, b = pad(a), pad(b)
    return (a & b).sum() / max(1, (a | b).sum())


def shape_check(cuts, last):
    """SHAPE lines, measured on outlines. Homespread's loaf, a clean turn, scored at worst 0.97 between neighbouring
    frames and 0.79 against the mirrored opposite side (the camera looks down a little, so the sides are not exact
    mirrors); the limits sit below those. ponytail: calibrated on one clip; move them when a second clip shows where a
    bad one lands."""
    masks = [np.asarray(c.getchannel("A")) > 127 for c in cuts]
    n, lines = len(masks), []
    pops = [k for k in range(n) if _overlap(masks[k], masks[(k + 1) % n]) < .9]
    if pops:
        lines.append(f"SHAPE: the outline jumps between {len(pops)} pairs of neighbouring frames (first at frame {pops[0]}): it "
                     "will flicker as it turns; drop those frames or remake the clip")
    half = n // 2
    off = [k for k in range(half) if _overlap(masks[k], masks[k + half][:, ::-1]) < .7]
    if off:
        lines.append(f"SHAPE: {len(off)} frames do not mirror the frame opposite them (first at frame {off[0]}): the clip reshapes "
                     "the object instead of turning it; look at them, then remake or keep only the frames that turn")
    back = _overlap(np.asarray(last.getchannel("A")) > 127, masks[0])
    if back < .85:
        lines.append(f"SHAPE: the last frame covers {back:.0%} of the first one's outline (want 85%): the turn does not close")
    return lines


def cut_frames(clip, outdir, size=640):
    """Every frame of the turn, cut out and cropped to one box, as outdir/00.webp... Returns (count, width, height, lines)."""
    tmp = Path(tempfile.mkdtemp())
    subprocess.run(["ffmpeg", "-v", "error", "-i", str(clip), str(tmp / "%03d.png")], check=True)
    pngs = sorted(tmp.glob("*.png"))
    first, last = turn_range(pngs)
    cuts = [_cut(np.asarray(Image.open(p).convert("RGB")).astype(np.float32)) for p in pngs[first:last + 1]]
    cuts, back = cuts[:-1], cuts[-1]   # the last is the first view again: kept only to check that the turn closes
    boxes = [c.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox() for c in cuts]
    if None in boxes:
        sys.exit(f"turn360: frame {boxes.index(None)} of the turn has no object on it (a fade or a flash?); trim the clip")
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    out = Path(outdir); out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.webp"):
        old.unlink()
    for k, c in enumerate(cuts):
        f = c.crop(box); f.thumbnail((size, size), Image.LANCZOS)
        f.save(out / f"{k:02d}.webp", quality=82, method=6)
    shutil.rmtree(tmp, ignore_errors=True)
    return len(cuts), f.size[0], f.size[1], shape_check(cuts, back)


def _self_test():
    """A drawn egg turning (its outline narrows and mirrors) passes; one that swells into a ball half way fails."""
    from PIL import ImageDraw
    def egg(k, n, morph=False):
        im = Image.new("RGBA", (300, 200), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        w = 90 + 50 * abs(np.cos(2 * np.pi * k / n)); lean = 25 * np.sin(2 * np.pi * k / n)
        h = 100 + (80 * np.sin(np.pi * k / n) if morph else 0)
        d.ellipse((150 - w, 100 - h / 2, 150 + w, 100 + h / 2), fill=(200, 150, 90, 255))
        d.ellipse((150 - w / 2 + lean, 70, 150 + w / 2 + lean, 100), fill=(200, 150, 90, 255))   # a bump that swaps sides
        return im
    n = 100
    good = shape_check([egg(k, n) for k in range(n)], egg(n, n))
    bad = shape_check([egg(k, n, True) for k in range(n)], egg(n, n, True))
    ok = not good and any("mirror" in x for x in bad)
    print("self-test: passes a turning egg, fails a swelling one" if ok else f"self-test FAILED: {good} / {bad}")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a == ["--self-test"]:
        _self_test()
    if len(a) < 3 or a[0] != "frames":
        sys.exit(__doc__)
    size = int(a[a.index("--size") + 1]) if "--size" in a else 640
    n, w, h, lines = cut_frames(a[1], a[2], size)
    print(f"{n} frames, {w}x{h}: <canvas data-travel width=\"{w}\" height=\"{round(h * 1.15)}\" data-frame-h=\"{h}\">, count {n}")
    print("\n".join(lines) or "shape: it keeps its height and the turn closes")
    sys.exit(1 if lines else 0)
