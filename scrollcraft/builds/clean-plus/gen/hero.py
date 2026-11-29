"""The bright full-screen opening photo (rules 3aj.30, 29 Nov 2026): a person at work, not an empty room.
Run from the build folder with the main checkout's python. Paid through scripts/hf.py (price read first, logged)."""
import sys
from pathlib import Path
MAIN = Path("C:/Users/tzviw/Documents/my-israel-rental")
sys.path.insert(0, str(MAIN / "scripts")); import hf
P = ("A real photograph, wide, bright and airy: a woman's forearms and hands in a plain white t-shirt smoothing crisp "
     "white linen on a freshly made bed, seen from the side at eye level, in a bright white Jerusalem-stone apartment "
     "bedroom. Strong warm morning sun pours through a large window on the right, laying long golden light and soft "
     "shadows across the bed and the pale oak floor, a pale blue folded throw at the foot. The left 45 percent of the "
     "frame is a plain smooth warm-white wall in soft even light with nothing on it. Her face is out of frame. Sharp, "
     "natural colours, deep soft shadows, advert-grade interior photography. No text, no logos, no gloves, no bottles, "
     "no plants, no clutter.")
hf.make("higgsfield-ai/soul/standard", {"prompt": P, "resolution": "1080p", "aspect_ratio": "16:9", "num_images": 2},
        Path(__file__).parent / "pics" / "hero" / "bed-hands.png", why="clean-plus bright full-screen hero, person at work")
