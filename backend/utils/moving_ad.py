"""A free moving ad for every new business (Tzvi, 9 Dec 2026: "do both"): one 5-second clip of its first product
photo, a slow push-in that keeps the product as photographed, shown on its listing.

Billable: fal.ai HappyWan image-to-video, $0.025 a second at 1080p (fal's price API, 9 Dec 2026, at a 50% launch
discount), so $0.125 a clip. One clip per business, ever; at most MONTHLY_CLIPS a month for the whole site
(MOVING_AD_MONTHLY_CAP, default 160 = $20). Tried by hand first: docs/provider-tests/happywan-poppers.mp4.
Needs FAL_KEY (backend/.env.local locally, a Railway variable live); without it nothing is made.
"""
from __future__ import annotations

import asyncio
import json
import os
import ssl
import time
import urllib.request
from datetime import UTC, datetime

ENDPOINT = "alibaba/happy-wan/image-to-video"
MONTHLY_CLIPS = int(os.environ.get("MOVING_AD_MONTHLY_CAP") or 160)
PROMPT = ("Slow, steady push-in on {what}. A little soft light moves across it; if it is food, a soft wisp of steam "
          "rises and a glaze or sauce glistens. The product, its shape, colour and packaging stay exactly as in the "
          "photo; nothing is added, removed or changed. No people, no words, no glow.")


def _key() -> str | None:
    if not os.environ.get("FAL_KEY"):
        from pathlib import Path

        from dotenv import load_dotenv
        load_dotenv(Path(__file__).resolve().parent.parent / ".env.local")
    return os.environ.get("FAL_KEY")


def _ctx() -> ssl.SSLContext:
    import certifi  # fal's queue host failed the Windows certificate store on 9 Dec 2026
    return ssl.create_default_context(cafile=certifi.where())


def _call(url: str, key: str, body: dict | None = None) -> dict:
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Key {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120, context=_ctx()) as r:
        return json.load(r)


def make_clip(photo_url: str, what: str, key: str) -> bytes:
    """One billable call. Blocking: run it in a thread."""
    photo = photo_url.replace("/upload/f_auto,q_auto/", "/upload/f_jpg,q_85,w_1400/")
    q = _call(f"https://queue.fal.run/{ENDPOINT}", key, {
        "prompt": PROMPT.format(what=what), "start_image_url": photo, "duration": 5, "resolution": "1080p",
        "aspect_ratio": "adaptive", "audio": False})  # the photo's own shape: 9:16 cut the sides off wide photos (Mini Munch Box, 9 Dec 2026)
    t0 = time.time()
    while (s := _call(q["status_url"], key))["status"] != "COMPLETED":
        if time.time() - t0 > 900:
            raise RuntimeError(f"clip still {s['status']} after 15 minutes")
        time.sleep(5)
    url = (_call(q["response_url"], key).get("video") or {}).get("url")
    if not url:
        raise RuntimeError("clip not made: no video")
    with urllib.request.urlopen(url, timeout=300, context=_ctx()) as r:
        return r.read()


async def start(business_id: str, photo_url: str, what: str) -> bool:
    """Starts the clip unless this business has one (or one is being made), there is no key, or this month's clips
    are used up. Returns whether it started. Never raises."""
    from routes.deps import db, logger
    try:
        key = _key()
        if not key or not photo_url:
            return False
        now = datetime.now(UTC)
        claimed = await db.businesses.update_one(
            {"_id": business_id, "moving_ad": {"$exists": False}},
            {"$set": {"moving_ad": {"status": "making", "photo": photo_url, "created_at": now.isoformat()}}})
        if not claimed.modified_count:
            return False
        month = await db.paid_usage.find_one_and_update(
            {"_id": f"moving-ad-{now:%Y-%m}"}, {"$inc": {"n": 1}}, upsert=True, return_document=True)
        if (month or {}).get("n", 1) > MONTHLY_CLIPS:
            await db.businesses.update_one({"_id": business_id}, {"$unset": {"moving_ad": ""}})
            logger.info("[moving_ad] monthly cap of %s reached; %s skipped", MONTHLY_CLIPS, business_id)
            return False
        asyncio.create_task(_run(business_id, photo_url, what, key))
        return True
    except Exception as exc:  # noqa: BLE001 - a missing clip never stops a sign-up
        logger.warning("[moving_ad] start for %s failed: %s", business_id, type(exc).__name__)
        return False


async def _run(business_id: str, photo_url: str, what: str, key: str) -> None:
    from routes.deps import db, logger
    from utils.cloud_storage import upload_bytes_to_cloudinary
    try:
        content = await asyncio.to_thread(make_clip, photo_url, what, key)
        up = await upload_bytes_to_cloudinary(content, is_video=True, folder="myisraelrental/moving-ads")
        clip = {"status": "ready", "url": up["url"], "public_id": up.get("public_id"), "photo": photo_url,
                "made_with": ENDPOINT, "ready_at": datetime.now(UTC).isoformat()}
        await db.businesses.update_one({"_id": business_id}, {"$set": {"moving_ad": clip}})
        await db.marketplace_gigs.update_many({"business_id": business_id},
                                              {"$set": {"moving_ad": {"url": clip["url"]}}})
    except Exception as exc:  # noqa: BLE001
        logger.warning("[moving_ad] %s failed: %s %s", business_id, type(exc).__name__, str(exc)[:120])
        await db.businesses.update_one({"_id": business_id}, {"$set": {"moving_ad.status": "failed"}})
