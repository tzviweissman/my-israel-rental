"""Her bakes as styled shots (Tzvi, 20 Nov 2026: "Yes, medium quality", after two judges rated her re-lit phone photos
3 of 5 and the whole site 3.5; rules 3ag.1 "styled shot"). Each is her own bake, the same pieces, toppings and
writing, placed in one styled bakery scene, so all of them read as one shoot. One billable API picture each
(marketing-studio/image/sunburst, 2k, medium: 1 credit, read with get_cost on 20 Nov 2026).
    <backend venv python> gen/styled.py 830b8adb4622 special ...      (ids in gen/clean, the re-lit photos)
HF_KEY from the main checkout's backend/.env.local, never printed. Writes gen/styled/<id>.png and skips one already
made. Nothing goes on the site until it passes the piece-by-piece check beside her photo (product-match-sheet.py)."""
import sys
import urllib.request
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path('C:/Users/tzviw/Documents/my-israel-rental/backend/.env.local'))
import higgsfield_client  # noqa: E402

PROMPT = ('A premium bakery editorial photograph of exactly these bakes. Keep every single piece exactly as it is: the same '
          'number of pieces, the same shapes, sizes, colours, toppings, sprinkles, icing, writing, wrapping, tray or box, and '
          'the same arrangement. Place them on a warm cream linen cloth over a pale oak table, seen from a gentle three-quarter '
          'angle, with soft window daylight from the left, a soft natural shadow, and a softly blurred warm cream background '
          'with gentle depth. Calm, airy, generous space around them, the bakes whole and centred, nothing cut off. No new food, '
          'no extra pieces, no garnish, no flowers, no hands, no people, no text, no logos. Photographic, natural colours, '
          'not glossy, not illustrated.')
# her own photo, not the re-lit one, where re-lighting moved her decorations (19 Nov 2026)
OWN = {'5efa44c5b8e4'}
Path('gen/styled').mkdir(exist_ok=True)
for pid in sys.argv[1:]:
    out = Path(f'gen/styled/{pid}.png')
    if out.exists():
        print(pid, 'already made'); continue
    src = Path(f'gen/clean/{pid}-src.png' if pid in OWN else f'gen/clean/{pid}.png')
    try:
        r = higgsfield_client.subscribe('marketing-studio/image/sunburst',
                                        arguments={'prompt': PROMPT, 'image_urls': [higgsfield_client.upload_file(str(src))],
                                                   'aspect_ratio': '3:4', 'resolution': '2k', 'quality': 'medium', 'enhance_prompt': False})
    except Exception as e:   # one failure never stops the rest
        print(pid, 'failed:', str(e)[:200]); continue
    url = (r.get('images') or [{}])[0].get('url') if isinstance(r, dict) else None
    if not url:
        print(pid, 'no picture:', str(r)[:300]); continue
    urllib.request.urlretrieve(url, out); print(pid, 'saved', flush=True)
