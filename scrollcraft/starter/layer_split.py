"""Split one photo into layers that line up to the pixel, for scenes whose planes move at their own speeds (rules 3at.1,
9 Dec 2026, after Nate Herk's Nano Banana 3 sites: every site our judges put at 4.5+ stacked layers of ONE photo).
Nano Banana 3 is not in the Higgsfield API we pay through, so the split is made from two plates of the same photo,
one of them edited by the API (alibaba/qwen-image-3/edit through scripts/hf.py, priced first), and the computer
finds the layer as the difference between them:

  remove: the API takes the front things out (a cup, a branch, the nearest roofs). Gives <name>-back.jpg (what was
          behind them) and <name>-front.png (the things themselves, cut from the ORIGINAL, see-through around them).
  luma(): soft things (mist, steam, light) are made as their own picture on pure black, and their brightness becomes
          how see-through they are. Tried first as an "add" edit of the photo (Boxed #far, 9 Dec 2026): the edit
          redrew the rooftops a few pixels off, so the difference caught roof edges, not mist.

Use from a build's gen script (the hook allows paid calls only from scrollcraft/builds/<site>/gen/):

    import layer_split
    layer_split.split(photo, "remove", "Remove the teacup and the olive branch...", out_dir, "table-wide", why=...)

Re-running is free: the edited plate is kept, so only the cut is redone (change thresh/grow and run again).
After each split, look at <name>-check.jpg: the original, the layer on a chequer, and the plate under it."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
import importlib.util  # noqa: E402  (by path: this folder has its own hf.py, an older one)
_spec = importlib.util.spec_from_file_location("hf_api", ROOT / "scripts" / "hf.py")
hf = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(hf)

MODEL = "alibaba/qwen-image-3/edit"


def _ratio(w: int, h: int) -> str:
    opts = {"16:9": 16 / 9, "9:16": 9 / 16, "1:1": 1.0, "4:3": 4 / 3, "3:4": 3 / 4, "3:2": 1.5, "2:3": 2 / 3}
    return min(opts, key=lambda k: abs(opts[k] - w / h))


def _cut(diff: np.ndarray, thresh: float, grow: int, feather: float, min_share: float) -> np.ndarray:
    """Hard layer: pixels that changed, closed, grown and feathered; specks under min_share of the frame dropped."""
    m = Image.fromarray(((diff > thresh) * 255).astype(np.uint8))
    m = m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))  # close small holes
    if min_share:  # drop specks: blur the mask, keep only areas dense enough to be a real object
        dense = np.asarray(m.filter(ImageFilter.BoxBlur(max(4, int(min_share ** .5 * m.width / 2)))), float)
        m = Image.fromarray(((np.asarray(m) > 0) & (dense > 90)).astype(np.uint8) * 255)
    for _ in range(grow):
        m = m.filter(ImageFilter.MaxFilter(3))
    return np.asarray(m.filter(ImageFilter.GaussianBlur(feather)), float) / 255


def split(photo, mode: str, prompt: str, out_dir, name: str, *, why: str, thresh: float = 38, grow: int = 2,
          feather: float = 2.5, min_share: float = 0.0004, over=(250, 248, 244), max_credits: float = 2) -> dict:
    photo, out_dir = Path(photo), Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    src = Image.open(photo).convert("RGB")
    w, h = src.size
    plate = out_dir / f"{name}-plate.png"
    if not plate.exists():
        c = hf._client()
        ref = c.upload_file(str(photo))
        hf.make(MODEL, {"prompt": prompt + " Keep everything else exactly as it is: the same framing, camera, light, "
                        "colours and every other detail, pixel for pixel.", "image_urls": [ref],
                        "aspect_ratio": _ratio(w, h)}, plate, why=why, max_credits=max_credits)
    ed = Image.open(plate).convert("RGB").resize((w, h), Image.LANCZOS)
    a = np.asarray(src, float)
    b = np.asarray(ed, float)
    # compare blurred copies, so the edit's fine re-drawing of grain does not read as change
    ab = np.asarray(src.filter(ImageFilter.GaussianBlur(2)), float)
    bb = np.asarray(ed.filter(ImageFilter.GaussianBlur(2)), float)
    diff = np.abs(ab - bb).max(axis=2)
    out = {}
    moved = float((diff > thresh).mean())
    if moved > .4:
        print(f"WARNING {name}: {moved:.0%} of the frame changed, so the edit moved the whole picture; the cut is not "
              "usable. Ask the edit again, or cut by hand.")
    if mode == "remove":
        alpha = _cut(diff, thresh, grow, feather, min_share)
        front = np.dstack([a, alpha * 255]).astype(np.uint8)
        back = ed
        out["back"] = out_dir / f"{name}-back.jpg"
        back.save(out["back"], quality=90)
    else:
        sys.exit("mode is remove (for soft things like mist, make them on black and use luma())")
    out["front"] = out_dir / f"{name}-front.png"
    Image.fromarray(front, "RGBA").save(out["front"])
    # the check sheet: original | layer on a chequer | layer over the plate behind it
    t = 640 / w
    sz = (640, int(h * t))
    chk = Image.new("RGB", sz, (200, 200, 200))
    sq = Image.new("RGB", (16, 16), (160, 160, 160))
    for y in range(0, sz[1], 32):
        for x in range(0, sz[0], 32):
            chk.paste(sq, (x, y)); chk.paste(sq, (x + 16, y + 16))
    fr = Image.open(out["front"]).resize(sz, Image.LANCZOS)
    on_chk = chk.copy(); on_chk.paste(fr, (0, 0), fr)
    on_back = back.resize(sz, Image.LANCZOS); on_back.paste(fr, (12, 8), fr)  # shifted, as the scroll will
    sheet = Image.new("RGB", (sz[0] * 3 + 20, sz[1]), "white")
    for i, im in enumerate([src.resize(sz, Image.LANCZOS), on_chk, on_back]):
        sheet.paste(im, (i * (sz[0] + 10), 0))
    out["check"] = out_dir / f"{name}-check.jpg"
    sheet.save(out["check"], quality=85)
    share = float((alpha > .5).mean())
    print(f"{name}: layer covers {share:.1%} of the frame; look at {out['check']}")
    return out


def luma(src, out, colour=(252, 249, 243), lift: float = 1.0):
    """A soft layer made on pure black (mist, steam, light) as a see-through PNG: alpha = brightness x lift, colour
    flat. Lay it over the scene with no blend mode."""
    g = np.asarray(Image.open(src).convert("L"), float) / 255
    al = np.clip(g * lift, 0, 1) * 255
    rgba = np.dstack([np.broadcast_to(np.array(colour, float), g.shape + (3,)), al]).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(out)
    print(f"{Path(out).name}: {float((al > 64).mean()):.0%} of the frame is more than a quarter covered")
    return Path(out)


if __name__ == "__main__":  # free self-check on a made-up photo: a red square removed from a grey ground
    import tempfile
    d = Path(tempfile.mkdtemp())
    g = np.full((200, 300, 3), 128, np.uint8)
    s = g.copy(); s[60:140, 100:200] = (200, 40, 40)
    Image.fromarray(s).save(d / "s.png"); Image.fromarray(g).save(d / "x-plate.png")
    r = split(d / "s.png", "remove", "", d, "x", why="self-check")
    al = np.asarray(Image.open(r["front"]))[..., 3]
    assert al[100, 150] > 250 and al[10, 10] == 0, "the cut missed the square"
    Image.fromarray(np.full((50, 50, 3), 200).astype(np.uint8)).save(d / "m.png")
    lm = luma(d / "m.png", d / "m-front.png")
    assert abs(int(np.asarray(Image.open(lm))[10, 10, 3]) - 200) < 3, "luma alpha wrong"
    print("self-check ok")
