"""Same model, two sellers: Higgsfield's price next to fal.ai's for the models our gen scripts use. Spends nothing.
(Tzvi, 9 Dec 2026: "how can we get these models for a wholesale price".)

    backend/.venv/Scripts/python scripts/provider-cost.py

Higgsfield prices come from hf.price (its free /estimate). fal's model search is public; fal's prices need FAL_KEY in
backend/.env.local (never printed). Without it the fal column lists the matching fal models, so the key is the only
step left. Add a row to MODELS when a gen script starts naming a new model.
"""
from __future__ import annotations

import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hf  # noqa: E402

IMG = "https://example.com/a.jpg"
# (what it is, Higgsfield model, arguments priced, words to find the same model on fal)
MODELS = [
    ("Kling 3.0 pro, 5 s 1080p", "kling-video/v3.0/pro/image-to-video",
     {"prompt": "x", "image_url": IMG, "duration": 5, "resolution": "1080p"}, "kling image-to-video"),
    ("Seedance 2.5, 5 s 1080p", "bytedance/seedance-2.5/text-to-video",
     {"prompt": "x", "duration": 5, "resolution": "1080p"}, "seedance 2.5 text-to-video"),
    ("MiniMax H3, 5 s", "minimax/h3/image-to-video",
     {"prompt": "x", "image_url": IMG, "duration": 5}, "minimax image-to-video"),
    ("HappyWan, 5 s 1080p", "alibaba/happy-wan/image-to-video",
     {"prompt": "x", "image_url": IMG, "duration": 5, "resolution": "1080p"}, "happywan"),
    ("Qwen Image 3 edit, 1 picture", "alibaba/qwen-image-3/edit",
     {"prompt": "x", "image_urls": [IMG]}, "qwen image edit"),
]


def _get(url: str, key: str | None = None) -> dict:
    req = urllib.request.Request(url, headers={"Authorization": f"Key {key}"} if key else {})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def fal_matches(words: str, n: int = 3) -> list[str]:
    q = urllib.parse.urlencode({"q": words, "limit": n})
    return [m["endpoint_id"] for m in _get(f"https://api.fal.ai/v1/models?{q}").get("models", [])]


def fal_price(endpoint: str, key: str) -> str:
    try:
        p = _get(f"https://api.fal.ai/v1/models/pricing?endpoint_id={urllib.parse.quote(endpoint)}", key)["prices"][0]
        return f"${p['unit_price']} per {p['unit']}"
    except Exception as e:  # noqa: BLE001
        return f"no price ({e})"


def main() -> None:
    hf._client()  # loads backend/.env.local
    key = os.environ.get("FAL_KEY")
    for label, model, args, words in MODELS:
        try:
            p = hf.price(model, args)
            higgs = f"${p['usd']} ({p['credits']} credits)" if p else "rate only, priced when it runs"
        except SystemExit as e:
            higgs = str(e)
        print(f"\n{label}\n  Higgsfield {model}: {higgs}")
        for ep in fal_matches(words):
            print(f"  fal {ep}: {fal_price(ep, key) if key else 'price needs FAL_KEY'}")
    if not key:
        print("\nAdd FAL_KEY to backend/.env.local (fal.ai > Dashboard > Keys) to see fal's prices.")


if __name__ == "__main__":
    main()
