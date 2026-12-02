"""Measure a hand-made moving ad before anyone sees it (ad rules A10.2 to A10.5, Tzvi 16 Nov 2026).

    backend/.venv/Scripts/python scripts/check-moving-ad.py <ad.mp4> [<ad.mp4> ...]

Why: check-ad-designs measures the ad maker's own videos, but a hand-made one (L.A. Cholent's, 16 Nov 2026) was
timed by hand, and its first cut held still for 0.8 seconds against the 1.5 the rules ask. This reads every frame
and fails a video that is not H.264 at 1080 wide, runs outside 5 to 18 seconds, opens on an empty ground, hardly
moves, holds still under 1.5 or over 3.5 seconds at the end, or whose QR code is not found, does not open a link, or is still
for 3 seconds or less."""
import subprocess
import sys

import cv2
import numpy as np

from logo_check import logo_letters, verdict  # scripts/logo_check.py, the logo reads at phone size (A4.6)


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height",
                          "-of", "csv=p=0", path], capture_output=True, text=True, check=True).stdout.strip().split(",")
    return out[0], int(out[1]), int(out[2])


def frames(path):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    out = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        out.append(f)
    return out, fps


def worst_square(a, b, k=30):
    """The biggest mean difference in any k x k square: a wisp of steam or a small QR barely moves the whole mean."""
    d = np.abs(a.astype(np.int16) - b.astype(np.int16)).mean(axis=2)
    h, w = (d.shape[0] // k) * k, (d.shape[1] // k) * k
    return d[:h, :w].reshape(h // k, k, w // k, k).mean(axis=(1, 3)).max()


def still_run(fs, box=None, tol=3.0):
    """How many frames at the end look the same as the last one (the whole frame, or one box of it)."""
    x0, y0, x1, y1 = box or (0, 0, fs[0].shape[1], fs[0].shape[0])
    last = fs[-1][y0:y1, x0:x1]
    n = 0
    for f in reversed(fs):
        if worst_square(f[y0:y1, x0:x1], last) > tol:
            break
        n += 1
    return n


def check(path):
    bad = []
    codec, w, h = probe(path)
    if codec != "h264" or w != 1080:
        bad.append(f"{codec} {w}x{h}, not H.264 1080 wide (A10.4)")
    fs, fps = frames(path)
    dur = len(fs) / fps
    if not 5 <= dur <= 18:
        bad.append(f"{dur:.1f} seconds, not 5 to 18 (A10.4, M11)")
    first = fs[0].astype(np.int16)
    busy = (np.abs(first - first[0, 0]).sum(axis=2) > 30).mean()
    if busy < 0.04:
        bad.append(f"the first frame is an empty ground ({busy:.0%} has anything on it, A10.2)")
    moved = np.abs(fs[len(fs) // 3].astype(np.int16) - fs[-1].astype(np.int16)).mean()
    if moved < 0.4:
        bad.append(f"it hardly moves ({moved:.2f})")
    # Moving-ad rulebook M2 and M5 (docs/moving-ad-rules.md): something is already happening in the first second, and
    # nothing stalls before the end, because every 5 in the motion library opens mid-action and changes once a beat.
    opening = max(worst_square(fs[0], fs[i]) for i in range(1, min(len(fs), int(fps) + 1)))
    if opening < 8:
        bad.append(f"nothing happens in the first second (biggest change {opening:.1f}): open mid-action (M2)")
    # A living ending (M8, 18 Nov 2026): the product may go on moving in the page's window.LIVING box (steam, a spoon)
    # while the words and QR hold still; record-moving-ad.mjs writes that box into the MP4's comment. The end hold is
    # then measured outside the box, and the stall check stops where the words stop.
    tag = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format_tags=comment", "-of", "default=nw=1:nk=1", path],
                         capture_output=True, text=True).stdout.strip()
    parts = dict(p.split(":", 1) for p in tag.split(";") if ":" in p)
    living, words_still = None, still_run(fs)
    if "living" in parts:
        x0, y0, x1, y1 = (int(v) for v in parts["living"].split(","))
        living = (x0, y0, x1, y1)
        masked = [f.copy() for f in fs]
        for f in masked:
            f[max(0, y0):y1, max(0, x0):x1] = 0
        words_still = still_run(masked)
    words_hold = words_still / fps
    end = len(fs) - words_still
    run = longest = 0
    for i in range(1, end):
        run = run + 1 if worst_square(fs[i - 1], fs[i]) < 1.5 else 0
        longest = max(longest, run)
    if longest / fps > 1.0:
        bad.append(f"stalls for {longest / fps:.1f} seconds before the end: a change every beat, about a second (M5)")
    hold = still_run(fs) / fps
    if words_hold < 1.5:
        bad.append(f"{'the words and QR hold' if living else 'holds'} still {words_hold:.1f} seconds at the end, under 1.5 (A10.3)")
    # a long still ending is a still ad that moved once: American Crust held 5 of its 8 seconds (Tzvi 16 Nov 2026)
    if hold > 3.5:
        bad.append(f"holds still {hold:.1f} seconds at the end, over 3.5: it should move for most of its length (A10.3)")
    link, pts, _ = cv2.QRCodeDetector().detectAndDecode(fs[-1])
    qr = "none"
    if pts is None or not link:
        bad.append("no QR code read on the last frame (A10.1)")
    else:
        p = pts.reshape(-1, 2)
        box = (int(p[:, 0].min()) - 4, int(p[:, 1].min()) - 4, int(p[:, 0].max()) + 4, int(p[:, 1].max()) + 4)
        qhold = still_run(fs, box) / fps
        qr = f"{link} still {qhold:.1f}s"
        if not link.startswith("https://"):
            bad.append(f"the QR code reads {link!r}, not a link")
        if qhold <= 3:
            bad.append(f"the QR code is still for {qhold:.1f} seconds, not over 3 (A10.3)")
    # Words wait (M6, A10.13, 18 Nov 2026): the name, link and QR arrive on the last beat, so a QR that reads in the
    # first two seconds makes the ad a poster with an effect (L.A. Cholent, American Crust). Ads finished before then
    # are not checked again, so this does not hold them back (new-rules-spare-made-sites).
    early = next((i / fps for i in range(0, min(len(fs), int(2 * fps) + 1), max(1, int(fps) // 4))
                  if cv2.QRCodeDetector().detectAndDecode(fs[i])[0]), None)
    if early is not None:
        bad.append(f"the QR code is on screen at {early:.2f}s: name, link and QR wait for the last beat (K.footIn, M6)")
    # The logo reads at phone size (A4.6, 18 Nov 2026): L.A. Cholent's round badge, thin gold letters round a faded pot,
    # came out as mush at 120px. Its lettering must be as tall as any other text on the ad (30px at 1080, A8.2).
    logo_note = "no logo box (recorded before 18 Nov 2026 or no #logo)"
    if "logo" in parts:
        box, _, kind = parts["logo"].partition(":")
        if kind == "mark":
            logo_note = "logo is a mark, no lettering"
        else:
            b = tuple(int(v) for v in box.split(","))
            n, tall = logo_letters(fs[-1], b)
            logo_note = f"logo lettering {tall:.0f}px ({n} letters)"
            why = verdict(fs[-1], b)
            if why:
                bad.append(why + " (window.AD.logoText = false for a pure mark)")
    held = f"holds {hold:.1f}s" + (f", words {words_hold:.1f}s outside living {living}" if living else "")
    print(f"{path}: {w}x{h} {codec}, {dur:.1f}s, {held}, QR {qr}, {logo_note}")
    for b in bad:
        print(f"  FAIL {b}")
    return not bad


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    ok = all([check(p) for p in sys.argv[1:]])
    sys.exit(0 if ok else 1)
