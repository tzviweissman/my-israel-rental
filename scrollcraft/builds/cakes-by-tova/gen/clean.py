"""Her product photos re-lit on one plain ground (Tzvi 19 Nov 2026: "compare to inspo ... why ours doesnt look as good";
the reference bakery sites all use studio light on a plain cream ground). One billable API picture per photo.
    <backend venv python> gen/clean.py 830b8adb4622 1efa433907d9      (ids in assets/p, or special, cupcakes-pink)
HF_KEY from the main checkout's backend/.env.local, never printed. Writes gen/clean/<id>.png; nothing goes on the
site until it passes the piece-by-piece check beside her photo (scripts/product-match-sheet.py)."""
import sys
import urllib.request
from pathlib import Path

from dotenv import load_dotenv
from PIL import Image

load_dotenv(Path('C:/Users/tzviw/Documents/my-israel-rental/backend/.env.local'))
import higgsfield_client  # noqa: E402

PROMPT = ('Re-photograph exactly these bakes as a professional bakery product photo. Keep every single piece exactly as it is: '
          'the same number of pieces, the same shapes, sizes, colours, toppings, sprinkles, icing, writing and arrangement, '
          'from the same camera angle. Change only what is around them and the light: replace any foil tray, counter, table, '
          'box edge, plastic wrap, hand or clutter with a plain warm cream linen surface (#F4EDE4), and light it with soft '
          'window daylight from the upper left with gentle natural shadows, no flash glare. No new food, no props, no garnish, '
          'no text, no logos. Photographic, natural colours, not glossy, not illustrated.')
for pid in sys.argv[1:]:
    src = Path(f'assets/p/{pid}.webp') if Path(f'assets/p/{pid}.webp').exists() else Path(f'assets/{pid}.webp')
    png = Path(f'gen/clean/{pid}-src.png'); Image.open(src).convert('RGB').save(png)
    r = higgsfield_client.subscribe('marketing-studio/image/sunburst',
                                    arguments={'prompt': PROMPT, 'image_urls': [higgsfield_client.upload_file(str(png))],
                                               'aspect_ratio': '3:4', 'resolution': '2k', 'quality': 'medium', 'enhance_prompt': False})
    url = (r.get('images') or [{}])[0].get('url') if isinstance(r, dict) else None
    if not url:
        print(pid, 'no picture:', str(r)[:300]); continue
    urllib.request.urlretrieve(url, f'gen/clean/{pid}.png'); print(pid, 'saved')
