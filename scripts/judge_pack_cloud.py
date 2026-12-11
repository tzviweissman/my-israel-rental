#!/usr/bin/env python3
"""
The judge pack from saved screenshots, for runs with no browser of their own (Tzvi, 11 Dec 2026: "Can we move
everything to work also off the computer?"). judge-pack.mjs opens the site in Playwright's Chromium; the cloud run
may not launch a browser from the shell, so it takes the pictures with its own cloud browser tools instead
(docs/judge-pack-cloud.md says which, and how to name them) and this script turns them into the same pack.

    python3 -I scripts/judge_pack_cloud.py <build folder>

Reads <build>/judge/shots/manifest.json (see docs/judge-pack-cloud.md) and writes into <build>/judge/ the same names
judge-pack.mjs writes, so judges.mjs and the judges read it unchanged:
  <page>-screens.jpg (index also to <build>/screens.jpg), compare.jpg (via compare-sheet.mjs, ffmpeg only),
  opening-1366x800.jpg, opening-390x844.jpg, flow-laptop.jpg, flow-phone.jpg, section-<name>-<size>.jpg,
  scroll-<a>-to-<b>.jpg, closeup-<n>-real-size.jpg, the anchors, and BRIEF.md.
What a still cannot show here: check-feel.mjs needs a browser, so BRIEF.md says "Feel: UNMEASURED (cloud pack)" and
judges.mjs treats motion as unmeasured. Needs Pillow and ffmpeg (both in the cloud environment). Never launches a browser.
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BG = (17, 17, 17)


def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "C:/Windows/Fonts/arialbd.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def sheet(files, out, tile_w, cols, labels=None, label_color=(255, 60, 60)):
    """Tiles in rows of `cols`, each `tile_w` wide at its own aspect, labelled top-left like judge-pack's sheets."""
    ims = [Image.open(f).convert("RGB") for f in files]
    th = max(round(tile_w * im.height / im.width) for im in ims)
    rows = -(-len(ims) // cols)
    canvas = Image.new("RGB", (cols * (tile_w + 8) + 8, rows * (th + 8) + 8), BG)
    draw, fnt = ImageDraw.Draw(canvas), font(18 if tile_w > 300 else 13)
    for i, im in enumerate(ims):
        x, y = 8 + (i % cols) * (tile_w + 8), 8 + (i // cols) * (th + 8)
        canvas.paste(im.resize((tile_w, round(tile_w * im.height / im.width)), Image.LANCZOS), (x, y))
        if labels:
            box = draw.textbbox((x + 6, y + 4), labels[i], font=fnt)
            draw.rectangle((box[0] - 4, box[1] - 2, box[2] + 4, box[3] + 2), fill=(0, 0, 0))
            draw.text((x + 6, y + 4), labels[i], fill=label_color, font=fnt)
    canvas.save(out, quality=82)
    return out


def main():
    if len(sys.argv) < 2 or not Path(sys.argv[1]).is_dir():
        sys.exit("usage: python3 -I scripts/judge_pack_cloud.py <build folder>")
    build = Path(sys.argv[1]).resolve()
    out, shots = build / "judge", build / "judge" / "shots"
    man_path = shots / "manifest.json"
    if not man_path.exists():
        sys.exit(f"no {man_path}: take the pictures first (docs/judge-pack-cloud.md)")
    man = json.loads(man_path.read_text(encoding="utf-8"))
    cfg = json.loads((build / "judge.json").read_text(encoding="utf-8")) if (build / "judge.json").exists() else {}
    pic = lambda name: shots / name
    made, faults = [], []

    def need(names, what):
        missing = [n for n in names if not pic(n).exists()]
        if missing:
            faults.append(f"{what}: missing {', '.join(missing[:5])}")
        return not missing

    # every page screen by screen at 1280x800, rows of four, like screen-strip.mjs
    for page, names in (man.get("pages") or {}).items():
        if need(names, f"{page} screens"):
            made.append(sheet([pic(n) for n in names], out / f"{page}-screens.jpg", 480, 4))
            if page == "index":
                shutil.copyfile(out / "index-screens.jpg", build / "screens.jpg")
    if not (man.get("pages") or {}).get("index"):
        faults.append('no home page screens (manifest "pages": {"index": [...]})')

    # the opening at its moments, each labelled with its time in seconds
    for size, frames in (man.get("opening") or {}).items():
        if need([f["file"] for f in frames], f"opening {size}"):
            w = int(size.split("x")[0])
            made.append(sheet([pic(f["file"]) for f in frames], out / f"opening-{size}.jpg", 480 if w > 800 else 195,
                              4 if w > 800 else 8, [f"{f['t'] / 1000:.2f} s" for f in frames]))

    # the home page every half screen, labelled with how far down it is
    for size, tiles in (man.get("flow") or {}).items():
        name = "flow-laptop.jpg" if int(size.split("x")[0]) > 800 else "flow-phone.jpg"
        if need([t["file"] for t in tiles], f"flow {size}"):
            w = int(size.split("x")[0])
            made.append(sheet([pic(t["file"]) for t in tiles], out / name, 320 if w > 800 else 160, 5 if w > 800 else 8,
                              [f"{t['y']} px" for t in tiles], (255, 220, 0)))

    # single sections at real size, copied as they are
    for sec, sizes in (man.get("sections") or {}).items():
        for size, f in sizes.items():
            if need([f], f"section {sec} {size}"):
                o = out / f"section-{re.sub(r'[^\w-]', '_', sec)}-{size}.jpg"
                Image.open(pic(f)).convert("RGB").save(o, quality=85)
                made.append(o)

    # what moves between two sections, frames in order
    for pair, files in (man.get("scroll") or {}).items():
        if need(files, f"scroll {pair}"):
            made.append(sheet([pic(f) for f in files], out / re.sub(r"[^\w.-]", "_", f"scroll-{pair}.jpg"), 480, 3,
                              [str(i + 1) for i in range(len(files))]))

    # reading text at real size
    for i, f in enumerate(man.get("closeups") or [], 1):
        if need([f], "close-up"):
            o = out / f"closeup-{i}-real-size.jpg"
            Image.open(pic(f)).convert("RGB").save(o, quality=85)
            made.append(o)

    # beside the two best of its kind: the same pictures judge-pack finds, then compare-sheet.mjs (ffmpeg only)
    ref = (build / "REFERENCES.md").read_text(encoding="utf-8") if (build / "REFERENCES.md").exists() else ""
    block = (re.search(r"^## Compared\b[\s\S]*?(?=^## |\Z)", ref, re.M) or [""])[0]
    names = [n for n in dict.fromkeys(re.findall(r"[\w./-]+\.(?:jpe?g|png|webp)", block))
             if Path(n).name not in ("screens.jpg", "compare.jpg")]
    found = []
    for n in names:
        p = build / n if (build / n).exists() else next((x for x in (ROOT / "docs" / "inspo").rglob(Path(n).name)), None)
        if p and p not in found:
            found.append(p)
    if len(found) >= 2 and (build / "screens.jpg").exists():
        subprocess.run(["node", str(ROOT / "scripts" / "compare-sheet.mjs"), str(build), str(found[0]), str(found[1])], check=True)
        shutil.copyfile(build / "compare.jpg", out / "compare.jpg")
        made.append(out / "compare.jpg")
    else:
        faults.append('no compare sheet: REFERENCES.md "## Compared" names fewer than two pictures found')

    # the scored sites that set the scale
    for a in json.loads((ROOT / "docs" / "judge-anchors" / "anchors.json").read_text(encoding="utf-8")):
        shutil.copyfile(ROOT / "docs" / "judge-anchors" / a["file"], out / a["file"])
        made.append(out / a["file"])

    if faults:
        sys.exit("NOT READY for the judges:\n  " + "\n  ".join(faults))

    # the same brief judge-pack writes, with main's scoring words
    jb = subprocess.run(["node", "--input-type=module", "-e",
                         f"const m = await import({json.dumps((ROOT / 'scripts' / 'judges.mjs').as_uri())}); process.stdout.write(m.JUDGE_BRIEF)"],
                        capture_output=True, text=True, check=True).stdout
    brief = (ROOT / "docs" / "judge-brief.md").read_text(encoding="utf-8").replace("{brief}", jb) \
        .replace("{about}", cfg.get("about") or build.name).replace("{folder}", str(out))
    lst = lambda xs: "\n".join(f"- {x}" for x in xs) if xs else "- none"
    feel = "Feel: UNMEASURED (cloud pack: check-feel.mjs needs a browser)"
    (out / "BRIEF.md").write_text(
        f"{brief.rstrip()}\n\nTaken in a cloud browser, not this computer: some motion may be missing from the frames.\n\n"
        f"Already built (a still cannot show these, see the burst sheets; never ask for them):\n{lst(cfg.get('built'))}\n\n"
        f"Declined by the owner (never ask for these, in a Gap or anywhere else):\n{lst(cfg.get('declined'))}\n\n"
        f"Measured, not a picture (copy this line into your answer, word for word):\n{feel}\n", encoding="utf-8")
    print(f"judge pack (cloud) for {build.name}:")
    for f in made:
        print(f"  {Path(f).relative_to(build)}")
    print(f"give each judge (a fresh Sonnet subagent) exactly: {out / 'BRIEF.md'}")


if __name__ == "__main__":
    main()
