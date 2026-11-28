"""Her letter cake cut out of the opening photo, as the E of her name (Tzvi, 28 Nov 2026: "build 1 and 4", the E is the
cake). Free: OpenCV's GrabCut from a rough E outline, no paid picture. Writes assets/e-cake.webp (the cut-out, its
alpha) and prints where it sits in hero-drama-wide.webp, so the opening can grow it into the photo exactly.

    backend/.venv/Scripts/python gen/cut_e.py      (from the build folder)
"""
import cv2
import numpy as np
from PIL import Image

SRC = 'gen/styled/hero-drama.png'          # 2688x1520, the source of assets/hero-drama-wide.webp
k = 2688 / 1200                             # the boxes were read off a 1200 px preview
# the E's outline, clockwise, read off a gridded 2x close-up of the 1200 px preview (the cake sits a little skewed)
E = [(165, 60), (725, 78), (728, 372), (435, 370), (432, 398), (680, 405), (685, 690), (412, 688), (412, 702),
     (720, 705), (718, 990), (65, 950), (100, 420), (130, 200)]
# stone board that shows between the bars and at the top-left corner: never the cake
STONE = [[(440, 374), (740, 374), (740, 394), (440, 394)], [(420, 691), (730, 693), (730, 700), (420, 699)],
         [(90, 20), (200, 20), (170, 88), (150, 140), (90, 140)], [(150, 20), (270, 20), (270, 62), (165, 66)]]
px = lambda pts: np.array([(int((640 + X / 2) * k), int((40 + Y / 2) * k)) for X, Y in pts], np.int32)
E = [(640 + X / 2, 40 + Y / 2) for X, Y in E]

img = cv2.imread(SRC)
h, w = img.shape[:2]
rough = np.zeros((h, w), np.uint8)
cv2.fillPoly(rough, [np.array([(int(x * k), int(y * k)) for x, y in E], np.int32)], 255)
band = 36
mask = np.full((h, w), cv2.GC_BGD, np.uint8)
mask[cv2.dilate(rough, np.ones((band, band), np.uint8)) > 0] = cv2.GC_PR_BGD
mask[rough > 0] = cv2.GC_PR_FGD
mask[cv2.erode(rough, np.ones((band * 2, band * 2), np.uint8)) > 0] = cv2.GC_FGD
for st in STONE:
    cv2.fillPoly(mask, [px(st)], int(cv2.GC_BGD))
bg, fg = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(img, mask, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
a = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
# the largest piece only, holes filled, a soft 2 px edge
n, lab, st, _ = cv2.connectedComponentsWithStats(a)
a = np.where(lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])), 255, 0).astype(np.uint8)
cnts, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
a = cv2.drawContours(np.zeros_like(a), cnts, -1, 255, -1)
a = cv2.GaussianBlur(a, (5, 5), 0)
x, y, bw, bh = cv2.boundingRect(a)
rgba = np.dstack([cv2.cvtColor(img, cv2.COLOR_BGR2RGB), a])[y:y + bh, x:x + bw]
out = Image.fromarray(rgba, 'RGBA')
out.thumbnail((900, 900))
out.save('assets/e-cake.webp', quality=88)
# where the cut-out sits in the wide photo, as fractions of its width and height (the opening reads these)
print(f'box in photo: left {x / w:.4f} top {y / h:.4f} width {bw / w:.4f} height {bh / h:.4f}; saved {out.size}')
