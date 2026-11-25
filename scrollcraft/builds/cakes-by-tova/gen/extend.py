"""Fill the padded part of her three tray photos (gen/extend-brief.md). One billable API picture per canvas.
    <backend venv python> gen/extend.py p03 wide     (or: all)
HF_KEY from the main checkout's backend/.env.local, never printed. Writes gen/ext-<photo>/fill-<shape>.png."""
import sys
import urllib.request
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path('C:/Users/tzviw/Documents/my-israel-rental/backend/.env.local'))
import higgsfield_client  # noqa: E402

PROMPT = ('Extend this photo. Fill ONLY the flat smeared areas with more of the same plain surface that is already at the '
          'edge of the photo (the same counter, tray, parchment or table, the same light). Keep the existing photo exactly '
          'where it is, at the same size, every piece unchanged. Add no new food, no extra challah, doughnuts, cookies or '
          'cakes, no boxes, no hands, no objects and no text in the filled area.')
jobs = [(p, s) for p in ('p03', 'p10', 'p24') for s in ('wide', 'tall')] if sys.argv[1] == 'all' else [(sys.argv[1], sys.argv[2])]
for photo, shape in jobs:
    canvas = Path(f'gen/ext-{photo}/canvas-{shape}.png')
    r = higgsfield_client.subscribe('marketing-studio/image/sunburst',
                                    arguments={'prompt': PROMPT, 'image_urls': [higgsfield_client.upload_file(str(canvas))],
                                               'aspect_ratio': '16:9' if shape == 'wide' else ('3:4' if photo == 'p19' else '9:16'), 'resolution': '2k',
                                               'quality': 'medium', 'enhance_prompt': False})
    url = (r.get('images') or [{}])[0].get('url') if isinstance(r, dict) else None
    if not url:
        print(photo, shape, 'no picture:', str(r)[:300]); continue
    urllib.request.urlretrieve(url, canvas.with_name(f'fill-{shape}.png'))
    print(photo, shape, 'saved')
