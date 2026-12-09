"""A layout drawn in code, for an image-edit model to turn into one real photograph, wide and tall (Tzvi, 9 Dec 2026: "do both
improvements"; first used on the meat site's overhead counter, gen/film_stills.py, where both the 16:9 and the 9:16 still
came out right the first time). The model gets this layout as Image 1 and a real photo of the set or product as Image 2, and
is told: "Image 1 is a rough layout seen from <angle>. Make one real photograph ... each <item> in the layout's place, its
exact colour ...". Phones get their own tall layout (rule 3aa.26), never a crop of the wide one.

    python layout_still.py <spec.json> <out folder>       -> _layout-wide.png and _layout-tall.png

spec.json: {"ground": [22,16,17], "grain": true,
            "items": [{"colour": [155,29,39], "picture": "assets/g/steak.webp"}, ...]}
Each item is a coloured sheet (a card, a plate, a box lid: say which in the prompt) with its cut-out picture (transparent
PNG or WebP) in the middle. Wide lays them 3 across, tall 2 across; `"cols": {"wide": 4, "tall": 2}` changes that.
"""
import json
import math
import random
import sys
from pathlib import Path
from PIL import Image, ImageDraw


def layout(items, kind, ground=(22, 16, 17), grain=True, cols=None, base=Path('.')):
    W, H = (2048, 1152) if kind == 'wide' else (1152, 2048)
    cols = cols or (3 if kind == 'wide' else 2)
    rows = math.ceil(len(items) / cols)
    g = Image.new('RGB', (W, H), tuple(ground)); d = ImageDraw.Draw(g)
    if grain:   # a little grain so the model reads a surface, not a void
        random.seed(7)
        for _ in range(W * H // 260):
            v = random.randint(-8, 8); d.point((random.randrange(W), random.randrange(H)), tuple(max(0, c + v) for c in ground))
    gx, gy = W * .05, H * .06
    cw, ch = (W - 2 * gx) / cols, (H - 2 * gy) / rows
    for i, it in enumerate(items):
        r, c = divmod(i, cols)
        x0, y0 = gx + c * cw + cw * .06, gy + r * ch + ch * .06
        x1, y1 = x0 + cw * .88, y0 + ch * .88
        if it.get('colour'):
            d.rectangle([x0, y0, x1, y1], fill=tuple(it['colour']))
        im = Image.open(base / it['picture']).convert('RGBA'); im = im.crop(im.getchannel('A').getbbox())
        im.thumbnail((int((x1 - x0) * .7), int((y1 - y0) * .7)), Image.LANCZOS)
        g.paste(im, (int((x0 + x1 - im.width) / 2), int((y0 + y1 - im.height) / 2)), im)
    return g


if __name__ == '__main__':
    if sys.argv[1:] == ['selftest']:
        dot = Image.new('RGBA', (100, 100)); ImageDraw.Draw(dot).ellipse([10, 10, 90, 90], fill=(200, 0, 0, 255))
        import tempfile; t = Path(tempfile.mkdtemp()); dot.save(t / 'd.png')
        for k, size in (('wide', (2048, 1152)), ('tall', (1152, 2048))):
            im = layout([{'colour': [0, 0, 255], 'picture': 'd.png'}] * 6, k, base=t)
            assert im.size == size, im.size
            assert im.getpixel((int(size[0] * .05) + 40, int(size[1] * .06) + 40)) == (0, 0, 255)   # the first sheet's corner
        print('selftest ok'); sys.exit()
    spec = json.loads(Path(sys.argv[1]).read_text(encoding='utf8')); out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    for kind in ('wide', 'tall'):
        p = out / f'_layout-{kind}.png'
        layout(spec['items'], kind, spec.get('ground', [22, 16, 17]), spec.get('grain', True),
               (spec.get('cols') or {}).get(kind), Path(sys.argv[1]).parent).save(p)
        print(p)
