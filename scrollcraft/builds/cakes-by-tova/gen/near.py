"""The laptop opening photo framed nearer the cake (29 Nov 2026, "do all 3": the judges asked for the cake large, past
the frame). The same view the page first got with a 1.3x CSS scale, which made the photo's box taller than the screen
(check-fits): cropped from the source instead, so the box fits the screen and the cake runs off its right edge.
The crop is the 1.3x zoom about 24% across, 35% down of a 1366x732 hero, taken from the full-size source.

    backend/.venv/Scripts/python gen/near.py      (from the build folder; then cut_part.py --find for data-wide)
"""
from PIL import Image
im = Image.open('gen/styled/hero-drama.png')          # 2688x1520
im.crop((149, 156, 2217, 1263)).save('assets/hero-drama-near.webp', quality=88)
print(Image.open('assets/hero-drama-near.webp').size)
