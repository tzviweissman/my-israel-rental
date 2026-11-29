"""The room in clear morning daylight (Tzvi, 26 Nov 2026: "yes generate the daylight room photo"): the same room as
assets/room-wide.webp, relit, because three judges called its golden-hour browns dim and muddy and light sat at 3.
python gen/day.py wide|tall  (run from the build folder with the main checkout's backend/.venv python)."""
import sys
from pathlib import Path
from PIL import Image
MAIN = Path("C:/Users/tzviw/Documents/my-israel-rental")
sys.path.insert(0, str(MAIN / "scripts")); import hf
shape = sys.argv[1]
src = {'wide': 'assets/room-wide.webp', 'tall': 'assets/room-tall.webp'}[shape]
OUT = Path('gen/pics/day'); OUT.mkdir(parents=True, exist_ok=True)
png = OUT / f'{shape}-src.png'; Image.open(src).convert('RGB').save(png)
import higgsfield_client
url = hf._client().upload_file(str(png)) if hasattr(hf._client(), 'upload_file') else higgsfield_client.upload_file(str(png))
P = ("Image 1 is a photograph of a living room. Keep the room EXACTLY as it is: the same walls, window, sofa, table, "
     "floor, plant, furniture positions, camera angle and framing. Change only the light and colour: make it a bright, "
     "clear late-morning daylight photograph, crisp white walls, true neutral whites, a clear pale blue sky in the window, "
     "soft even daylight filling the room, gentle natural shadows, airy and fresh like a premium home-cleaning brand "
     "photo. No golden or orange cast, no sunset, no brown haze. No people, no text, no logos, nothing added or removed. "
     "Photographic, sharp, natural colours.")
hf.make('marketing-studio/image/sunburst',
        {'prompt': P, 'image_urls': [url], 'aspect_ratio': '16:9' if shape == 'wide' else '9:16', 'resolution': '2k',
         'quality': 'medium', 'enhance_prompt': False},
        OUT / f'{shape}.png', why=f'clean-plus opening room relit to daylight ({shape})', credits=2.0, max_credits=3)
print('done', OUT / f'{shape}.png')
