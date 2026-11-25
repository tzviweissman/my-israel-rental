"""Fill the padded part of her styled challah for the opening (20 Nov 2026, the styled-shot round). One billable API
picture per canvas (sunburst, 2k, medium: 1 credit by get_cost). Writes gen/ext-styled/fill-<shape>.png.
    <backend venv python> gen/extend_styled.py wide tall"""
import sys
import urllib.request
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path('C:/Users/tzviw/Documents/my-israel-rental/backend/.env.local'))
import higgsfield_client  # noqa: E402

PROMPT = ('Extend this photo. Fill ONLY the flat smeared areas with more of the same scene that is already at the edge of '
          'the photo: the same cream linen cloth, the same pale oak table, the same soft window light and blurred warm '
          'background. Keep the existing photo exactly where it is, at the same size, every piece unchanged. Add no new '
          'food, no extra challah, no objects, no hands and no text in the filled area.')
for shape in sys.argv[1:]:
    out = Path(f'gen/ext-styled/fill-{shape}.png')
    if out.exists():
        print(shape, 'already made'); continue
    r = higgsfield_client.subscribe('marketing-studio/image/sunburst',
                                    arguments={'prompt': PROMPT, 'image_urls': [higgsfield_client.upload_file(f'gen/ext-styled/canvas-{shape}.png')],
                                               'aspect_ratio': '16:9' if shape == 'wide' else '9:16', 'resolution': '2k',
                                               'quality': 'medium', 'enhance_prompt': False})
    url = (r.get('images') or [{}])[0].get('url') if isinstance(r, dict) else None
    if not url:
        print(shape, 'no picture:', str(r)[:300]); continue
    urllib.request.urlretrieve(url, out); print(shape, 'saved', flush=True)
