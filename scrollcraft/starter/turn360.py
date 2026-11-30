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
    backend/.venv/Scripts/python scrollcraft/starter/turn360.py frames <clip.mp4> <out dir> [--size 640] [--once]
    prints the frame count and size (the canvas's width, height and data-frame-h) and any SHAPE lines, and writes
    <out dir>/box.json: the frames' box in the clip's own pixels (x0, y0, x1, y1, clip_w, clip_h) and the frames' count
    and size (n, w, h), which is how a page lays one clip's frames exactly on another's (a hand-over)
    --once: a movement that does not come back round (two halves closing into the loaf: Homespread's join, made with a
    first and a last picture of its own). Every frame that moves is kept, the last one too, and every large piece (two
    halves are two pieces). Played backwards it is the opposite movement for free: the closing is also the break
    (Homespread's loaf breaks open on the table with the opening's closing clip run backwards, 30 Nov 2026).

Frames are picked at even steps of the movement, never of the clip's time: Kling eases in and out, so the first and
last frames of a turn move a third as much as the middle ones and the loaf all but stopped once a turn (Tzvi, 30 Nov
2026: "its not turning smoothly"). How far it has moved is the change between frames; the step is the biggest single
one, so no frame is used twice (a repeated frame is a pause).
"""
import json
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


def _cut(im, multi=False):
    """RGBA cut of the object from its plain ground: far from the corners' colour is object; the largest piece is kept
    (with multi, every piece at least a fifth of the largest: two halves are two pieces, a crumb is not), its holes
    filled, its edge softened by a pixel."""
    import cv2
    h, w, _ = im.shape
    c = 40
    ground = np.median(np.concatenate([im[:c, :c].reshape(-1, 3), im[:c, -c:].reshape(-1, 3), im[-c:, :c].reshape(-1, 3), im[-c:, -c:].reshape(-1, 3)]), axis=0)
    d = np.sqrt(((im - ground) ** 2).sum(axis=2))
    a = np.clip((d - 14) / 14, 0, 1)   # the soft shadow is only a little darker than the ground, so it falls below 26
    n, lab, stats, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8), 8)
    if n > 1:
        areas = stats[1:, cv2.CC_STAT_AREA]
        keep = (np.isin(lab, 1 + np.where(areas > areas.max() * .2)[0]) if multi else lab == 1 + int(np.argmax(areas))).astype(np.uint8)
        flood = keep.copy(); m = np.zeros((h + 2, w + 2), np.uint8); cv2.floodFill(flood, m, (0, 0), 1)
        keep = keep | (1 - flood)
        inner = cv2.erode(keep, np.ones((5, 5), np.uint8), iterations=1).astype(np.float32)
        keep = cv2.dilate(keep, np.ones((3, 3), np.uint8), iterations=1)
        a = np.where(keep > 0, np.maximum(a, inner), 0)
    rgba = Image.fromarray(im.astype(np.uint8)).convert("RGBA")
    rgba.putalpha(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)))
    return rgba


def _steps(pngs):
    """How much each frame differs from the one before it (step k is between frames k and k + 1)."""
    small = [np.asarray(Image.open(p).convert("L").resize((128, 128)), np.float32) for p in pngs]
    return np.array([np.abs(small[i] - small[i - 1]).mean() for i in range(1, len(small))])


def turn_range(pngs, steps=None, edge=.15):
    """The frames where it moves: clips hold still for a moment at each end (Homespread's: 12 frames at the start)."""
    if len(pngs) < 3:
        sys.exit(f"turn360: the clip has {len(pngs)} frames; a turn needs a real clip")
    diff = _steps(pngs) if steps is None else steps
    moving = np.where(diff > diff.max() * edge)[0]
    if diff.max() < .5 or not len(moving):
        sys.exit("turn360: nothing moves in the clip; it is not a turn")
    return int(moving[0]), int(moving[-1]) + 1   # first moving frame, the frame where it has come back round (or stopped)


def even_picks(steps, closes=True):
    """Frame numbers (counted from the first frame of `steps`) at even steps of the movement. steps[k] is the change
    from frame k to k + 1; the step is the biggest one, so the count is total / biggest and no frame comes twice. A turn
    that closes leaves out its last frame (it is the first again); a movement that stops keeps it."""
    done = np.concatenate([[0], np.cumsum(steps)])
    n = max(1, int(done[-1] / max(1e-6, steps.max())))
    return [int(np.abs(done - k * done[-1] / n).argmin()) for k in range(n + (0 if closes else 1))]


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


def cut_frames(clip, outdir, size=640, once=False):
    """The movement at even steps, cut out and cropped to one box, as outdir/00.webp... and outdir/box.json. A turn
    (once=False) is checked for shape; a movement that stops (once=True) is not. Returns (count, width, height, lines)."""
    tmp = Path(tempfile.mkdtemp())
    subprocess.run(["ffmpeg", "-v", "error", "-i", str(clip), str(tmp / "%03d.png")], check=True)
    pngs = sorted(tmp.glob("*.png"))
    steps = _steps(pngs)
    first, last = turn_range(pngs, steps, .1 if once else .15)
    if once:   # it ends where the clip comes to rest, its last frame, not the last frame that moved a tenth as much
        last = len(pngs) - 1
    picks = [first + k for k in even_picks(steps[first:last], closes=not once)]
    cut = lambda i: _cut(np.asarray(Image.open(pngs[i]).convert("RGB")).astype(np.float32), multi=once)  # noqa: E731
    cuts = [cut(i) for i in picks]
    back = None if once else cut(last)   # the turn's last frame is the first view again: kept only to check that it closes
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
    cw, ch = cuts[0].size
    (out / "box.json").write_text(json.dumps({"x0": box[0], "y0": box[1], "x1": box[2], "y1": box[3], "clip_w": cw,
                                              "clip_h": ch, "n": len(cuts), "w": f.size[0], "h": f.size[1]}))
    shutil.rmtree(tmp, ignore_errors=True)
    return len(cuts), f.size[0], f.size[1], ([] if once else shape_check(cuts, back))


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
    # even steps: a clip that eases in and out (small steps at both ends) gets frames that each move about as much
    ease = np.sin(np.linspace(.05, np.pi - .05, 120)) + .05
    done, picks = np.concatenate([[0], np.cumsum(ease)]), even_picks(ease)
    ideal = np.arange(len(picks)) * done[-1] / len(picks)   # where each frame should sit along the movement
    even = np.abs(done[picks] - ideal).max() <= ease.max() / 2 + 1e-9 and len(set(picks)) == len(picks)
    naive = np.diff(done[np.linspace(0, 119, len(picks)).astype(int)])
    ok = not good and any("mirror" in x for x in bad) and even and naive.max() > 3 * naive.min()
    # a real cut (--once): two drawn halves easing together into one on the plain ground, then resting; the frames, their
    # count and box.json come out, both halves are kept while apart, and the last frame is the joined, resting one
    tmp = Path(tempfile.mkdtemp())
    try:
        F = 40
        for k in range(F + 8):
            u = min(1, k / F); g = (1 - np.cos(np.pi * u)) / 2
            im = Image.new("RGB", (320, 240), GROUND); d = ImageDraw.Draw(im); gap = 60 * (1 - g)
            d.ellipse((60 - gap, 70, 160 - gap, 170), fill=(190, 140, 80)); d.ellipse((160 + gap, 70, 260 + gap, 170), fill=(190, 140, 80))
            im.save(tmp / f"{k:03d}.png")
        subprocess.run(["ffmpeg", "-v", "error", "-framerate", "24", "-i", str(tmp / "%03d.png"), "-pix_fmt", "yuv420p", str(tmp / "c.mp4")], check=True)
        n, w, h, lines = cut_frames(tmp / "c.mp4", tmp / "out", 200, once=True)
        box = json.loads((tmp / "out" / "box.json").read_text())
        webps = sorted((tmp / "out").glob("*.webp"))
        pieces = lambda f: __import__("cv2").connectedComponents((np.asarray(Image.open(f).getchannel("A")) > 127).astype(np.uint8))[0] - 1  # noqa: E731
        cut_ok = (set(box) == {"x0", "y0", "x1", "y1", "clip_w", "clip_h", "n", "w", "h"} and box["n"] == n == len(webps) > 5
                  and not lines and pieces(webps[0]) == 2 and pieces(webps[-1]) == 1)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    ok = ok and cut_ok
    print("self-test: passes a turning egg, fails a swelling one; even steps through an eased clip; a closing clip cut with "
          "--once keeps both halves, ends joined and writes box.json" if ok
          else f"self-test FAILED: {good} / {bad} / even {even} / cut {cut_ok}")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a == ["--self-test"]:
        _self_test()
    if len(a) < 3 or a[0] != "frames":
        sys.exit(__doc__)
    size = int(a[a.index("--size") + 1]) if "--size" in a else 640
    n, w, h, lines = cut_frames(a[1], a[2], size, once="--once" in a)
    print(f"{n} frames, {w}x{h}: <canvas data-travel width=\"{w}\" height=\"{round(h * 1.15)}\" data-frame-h=\"{h}\">, count {n}")
    print("\n".join(lines) or ("shape: not checked (a movement that stops, --once)" if "--once" in a else "shape: it keeps its height and the turn closes"))
    sys.exit(1 if lines else 0)
