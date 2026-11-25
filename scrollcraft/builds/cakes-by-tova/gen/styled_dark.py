"""Her bakes restyled to match the dark opening (Tzvi, 23 Nov 2026: "Yes restyle", after two judges rated the site 3.5
of 5 with photo lighting lowest: the light linen shots and the dark side-lit hero did not read as one shoot). Same
sources and checks as gen/styled.py; only the scene changes to BRAND.md "Image style"'s dark ground. One billable API
picture each (sunburst, 2k, medium: 1.75 credits by get_cost, 23 Nov 2026). Writes gen/styled-dark/<id>.png."""
import sys
import urllib.request
from pathlib import Path
from dotenv import load_dotenv
load_dotenv(Path('C:/Users/tzviw/Documents/my-israel-rental/backend/.env.local'))
import higgsfield_client  # noqa: E402

PROMPT = ('A premium bakery editorial photograph of exactly these bakes. Keep every single piece exactly as it is: the same '
          'number of pieces, the same shapes, sizes, colours, toppings, sprinkles, icing, writing, wrapping, tray or box, and '
          'the same arrangement. Place them on a dark warm walnut board against a deep warm chocolate-brown backdrop, seen from '
          'a gentle three-quarter angle, lit by one soft side light from the left with rich, gentle shadows and depth, the bakes '
          'glowing warmly. Generous dark space around them, the bakes whole and centred, nothing cut off. No new food, no extra '
          'pieces, no garnish, no flowers, no hands, no people, no text, no logos. Photographic, natural colours, not glossy, '
          'not illustrated.')
OWN = {'5efa44c5b8e4'}
Path('gen/styled-dark').mkdir(exist_ok=True)
for pid in sys.argv[1:]:
    out = Path(f'gen/styled-dark/{pid}.png')
    if out.exists():
        print(pid, 'already made'); continue
    src = Path(f'gen/clean/{pid}-src.png' if pid in OWN else f'gen/clean/{pid}.png')
    try:
        r = higgsfield_client.subscribe('marketing-studio/image/sunburst',
                                        arguments={'prompt': PROMPT, 'image_urls': [higgsfield_client.upload_file(str(src))],
                                                   'aspect_ratio': '3:4', 'resolution': '2k', 'quality': 'medium', 'enhance_prompt': False})
    except Exception as e:
        print(pid, 'failed:', str(e)[:200]); continue
    url = (r.get('images') or [{}])[0].get('url') if isinstance(r, dict) else None
    if not url:
        print(pid, 'no picture:', str(r)[:300]); continue
    urllib.request.urlretrieve(url, out); print(pid, 'saved', flush=True)
