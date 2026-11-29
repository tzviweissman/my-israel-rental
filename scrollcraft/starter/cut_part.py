"""One part of a photo cut out free, from a rough outline (Cakes by Tova, 28 Nov 2026: her letter cake cut from the
opening photo as the E of her name took four hand-traced tries, each with its own scaling sums and stone left between
the bars). OpenCV GrabCut, no paid picture. For a photo of one product on a plain ground, backend/utils/cutout.py
(ISNet) is simpler; this is for a part of a busy scene.

  1. backend/.venv/Scripts/python scrollcraft/starter/cut_part.py photo.png --grid
     writes photo-grid.jpg: the photo with a labelled grid every 5%, to read the outline off.
  2. ... cut_part.py photo.png --outline "12,4 40,5 40,25 ..." [--not "x,y x,y x,y"]... --out assets/part.webp
                                [--find assets/hero-wide.webp --find assets/hero-tall.webp]
     outline and --not are points in PERCENT of the photo's width and height, clockwise, so they read the same off any
     size of preview. --not marks ground that shows inside the outline (between bars, a corner): never the part.
     Writes the cut-out, <out>-check.jpg (the cut-out on a checkerboard and on a strong pink, where leftover ground
     shows at once) and prints where it sits, as fractions left,top,width,height, in the photo and in every --find
     picture (a crop or resize of the same photo, found by matching), ready for data-* attributes.
"""
import argparse
import cv2
import numpy as np
from PIL import Image


def pts(s, w, h):
    return np.array([(round(float(x) / 100 * w), round(float(y) / 100 * h)) for x, y in (p.split(',') for p in s.split())], np.int32)


def grid(src, img):
    h, w = img.shape[:2]
    g = img.copy()
    for i in range(1, 20):
        x, y = w * i // 20, h * i // 20
        c = (0, 0, 255) if i % 2 == 0 else (0, 200, 255)
        cv2.line(g, (x, 0), (x, h), c, max(1, w // 1200))
        cv2.line(g, (0, y), (w, y), c, max(1, w // 1200))
        if i % 2 == 0:
            for (tx, ty) in [(x + 4, 30 * w // 1200), (4, y - 6)]:
                cv2.putText(g, str(i * 5), (tx, ty), cv2.FONT_HERSHEY_SIMPLEX, w / 1500, (255, 255, 255), max(2, w // 600))
    out = src.rsplit('.', 1)[0] + '-grid.jpg'
    cv2.imwrite(out, g, [cv2.IMWRITE_JPEG_QUALITY, 85])
    print(f'grid every 5% (labels every 10%): {out}')


def cut(img, outline, nots, band):
    h, w = img.shape[:2]
    rough = cv2.fillPoly(np.zeros((h, w), np.uint8), [outline], 255)
    mask = np.full((h, w), cv2.GC_BGD, np.uint8)
    mask[cv2.dilate(rough, np.ones((band, band), np.uint8)) > 0] = cv2.GC_PR_BGD
    mask[rough > 0] = cv2.GC_PR_FGD
    mask[cv2.erode(rough, np.ones((band * 2, band * 2), np.uint8)) > 0] = cv2.GC_FGD
    for n in nots:
        cv2.fillPoly(mask, [n], int(cv2.GC_BGD))
    bg, fg = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(img, mask, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
    a = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # the largest piece, its holes filled (holes marked --not stay open), a soft edge
    n, lab, st, _ = cv2.connectedComponentsWithStats(a)
    a = np.where(lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])), 255, 0).astype(np.uint8)
    cnts, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    a = cv2.drawContours(np.zeros_like(a), cnts, -1, 255, -1)
    for n in nots:
        cv2.fillPoly(a, [n], 0)
    return cv2.GaussianBlur(a, (5, 5), 0)


def find(part_bgr, alpha, path):
    """Where the cut part sits in another picture of the same photo (resized, cropped): multi-scale masked matching."""
    pic = cv2.imread(path)
    if pic is None:  # webp through PIL when OpenCV lacks it
        pic = cv2.cvtColor(np.array(Image.open(path).convert('RGB')), cv2.COLOR_RGB2BGR)
    H, W = pic.shape[:2]
    best = None
    for s in np.geomspace(0.15, 1.5, 60):
        tw, th = int(part_bgr.shape[1] * s), int(part_bgr.shape[0] * s)
        if tw < 12 or th < 12 or tw > W or th > H:
            continue
        t, m = cv2.resize(part_bgr, (tw, th)), cv2.resize(alpha, (tw, th))
        r = cv2.matchTemplate(pic, t, cv2.TM_CCORR_NORMED, mask=cv2.merge([m] * 3))
        r[~np.isfinite(r)] = 0
        _, v, _, loc = cv2.minMaxLoc(r)
        if best is None or v > best[0]:
            best = (v, loc, tw, th)
    v, (x, y), tw, th = best
    # good matches score 0.985 or more; a part running past the picture's edge (a tighter crop) scores lower and its
    # numbers are off: work them out from the crop instead (Cakes by Tova, 29 Nov 2026: 0.949, about 10% wrong)
    warn = '' if v > 0.975 else '  (weak match: the part may run past the edge of this picture; work its place out from the crop)'
    print(f'in {path}: {x / W:.4f},{y / H:.4f},{tw / W:.4f},{th / H:.4f}  match {v:.3f}{warn}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('photo')
    ap.add_argument('--grid', action='store_true')
    ap.add_argument('--outline')
    ap.add_argument('--not', dest='nots', action='append', default=[])
    ap.add_argument('--out')
    ap.add_argument('--find', action='append', default=[])
    ap.add_argument('--band', type=float, default=1.3, help='unsure edge either side of the outline, %% of the photo width')
    ap.add_argument('--max', type=int, default=900, help='longest side of the saved cut-out')
    a = ap.parse_args()
    img = cv2.imread(a.photo)
    h, w = img.shape[:2]
    if a.grid:
        return grid(a.photo, img)
    if not (a.outline and a.out):
        ap.error('--outline and --out are needed (or --grid first)')
    alpha = cut(img, pts(a.outline, w, h), [pts(n, w, h) for n in a.nots], max(4, round(a.band / 100 * w)))
    x, y, bw, bh = cv2.boundingRect(alpha)
    part, al = img[y:y + bh, x:x + bw], alpha[y:y + bh, x:x + bw]
    out = Image.fromarray(np.dstack([cv2.cvtColor(part, cv2.COLOR_BGR2RGB), al]), 'RGBA')
    out.thumbnail((a.max, a.max))
    out.save(a.out, quality=88)
    # check sheet: leftover ground shows at once on a checkerboard and on pink
    cb = np.indices((bh, bw)).sum(0) // 24 % 2 * 80 + 140
    sheet = []
    for ground in (np.dstack([cb] * 3).astype(np.uint8), np.full((bh, bw, 3), (180, 40, 255), np.uint8)):
        f = al[..., None] / 255.0
        sheet.append((part * f + ground * (1 - f)).astype(np.uint8))
    chk = cv2.hconcat(sheet)
    chk = cv2.resize(chk, (1600, round(1600 * chk.shape[0] / chk.shape[1])))
    cv2.imwrite(a.out.rsplit('.', 1)[0] + '-check.jpg', chk, [cv2.IMWRITE_JPEG_QUALITY, 85])
    print(f'saved {a.out} {out.size}; look at {a.out.rsplit(".", 1)[0]}-check.jpg for leftover ground')
    print(f'in {a.photo}: {x / w:.4f},{y / h:.4f},{bw / w:.4f},{bh / h:.4f}')
    for f in a.find:
        find(part, al, f)


if __name__ == '__main__':
    main()
