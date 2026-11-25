"""A Cake Truffle style hero of her own letter cake (Tzvi, 21 Nov 2026: "mock up all three"). One billable picture
(sunburst, 2k, medium, 1 credit by get_cost 20 Nov). Writes gen/styled/hero-drama.png; checked beside her photo."""
import urllib.request
from pathlib import Path
from dotenv import load_dotenv
load_dotenv(Path('C:/Users/tzviw/Documents/my-israel-rental/backend/.env.local'))
import higgsfield_client  # noqa: E402
PROMPT = ('A cinematic premium bakery hero photograph of exactly this cake. Keep the cake exactly as it is: the same '
          'letter shape, lying flat as it really does (it is a flat layered cake, never standing up), every cream rosette, strawberry, pink sprinkle and flower in the same place, the same colours. '
          'Place it lying flat on a wide pale stone cake board, seen from a high three-quarter angle, on the right third of a wide frame, against a deep warm chocolate-brown '
          'backdrop, lit by one soft side light from the left with rich shadows and gentle depth, a few fresh strawberries '
          'resting on the table beside the stand. The left two thirds stay dark, plain and empty for words. Photographic, '
          'natural colours, editorial, not glossy, not illustrated, no text, no logos, no hands.')
r = higgsfield_client.subscribe('marketing-studio/image/sunburst', arguments={'prompt': PROMPT,
    'image_urls': [higgsfield_client.upload_file('gen/clean/special-src.png')], 'aspect_ratio': '16:9',
    'resolution': '2k', 'quality': 'medium', 'enhance_prompt': False})
url = (r.get('images') or [{}])[0].get('url') if isinstance(r, dict) else None
print(url and 'saved' or r); url and urllib.request.urlretrieve(url, 'gen/styled/hero-drama.png')
