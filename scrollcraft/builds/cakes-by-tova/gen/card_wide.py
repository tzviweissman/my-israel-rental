"""Card pictures for the home page's menu cards (23 Nov 2026, reviewer: the dark 3:4 photos sat as narrow strips on
the light cards). Each styled photo is put in the middle of a 3:1 picture and its own plain dark ground is carried
out to both sides (its edge colours, blurred, with a feathered seam): never cropped, nothing generated. Writes
assets/card/<name>.webp; the cards show them with object-fit: cover, so the whole bake stays in view."""
import os
import numpy as np
from PIL import Image, ImageFilter
SRC = {i: f'gen/styled-dark/{i}.png' for i in ['830b8adb4622', '1efa433907d9', 'a2cac588fe74', 'f6b83e345bc3', '4cfa53bf4b43', 'special']}
os.makedirs('assets/card', exist_ok=True)
H, W, PW = 800, 2400, 600
for name, src in SRC.items():
    ph = Image.open(src).convert('RGB').resize((PW, H), Image.LANCZOS)
    a = np.asarray(ph, dtype=np.float32)
    left = np.repeat(np.full((H, 1, 3), np.r_[a[:40, :40], a[-40:, :40]].reshape(-1, 3).mean(0)), (W - PW) // 2, 1)
    right = np.repeat(np.full((H, 1, 3), np.r_[a[:40, -40:], a[-40:, -40:]].reshape(-1, 3).mean(0)), (W - PW) // 2, 1)
    canvas = Image.fromarray(np.concatenate([left, a, right], 1).clip(0, 255).astype('uint8'))
    canvas = canvas.filter(ImageFilter.GaussianBlur(160))   # wide blur: the board's edge would streak sideways
    mask = Image.new('L', (PW, H), 255)
    m = np.asarray(mask, dtype=np.float32); f = 110
    ramp = np.linspace(0, 255, f) ** 1.6 / 255 ** .6
    m[:, :f] = np.minimum(m[:, :f], ramp); m[:, -f:] = np.minimum(m[:, -f:], ramp[::-1])
    lum = a.mean(2); m = np.maximum(m, np.clip((lum - 75) * 6, 0, 255))   # a bake (lighter than the ground) is never faded
    canvas.paste(ph, ((W - PW) // 2, 0), Image.fromarray(m.astype('uint8')))
    noise = np.random.default_rng(1).normal(0, 2.2, (H, W, 1))
    out = (np.asarray(canvas, dtype=np.float32) + noise).clip(0, 255).astype('uint8')
    Image.fromarray(out).resize((1200, 400), Image.LANCZOS).save(f'assets/card/{name}.webp', 'WEBP', quality=82)  # shown at 1200 wide: 2400 took seconds to appear
    print(name)
