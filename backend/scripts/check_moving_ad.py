"""Checks utils/moving_ad.py against the LOCAL database with the paid call and upload replaced: one clip per
business, clip saved on the business and its listings, the monthly cap releases its claim. Spends nothing.
Run from backend/: .venv/Scripts/python scripts/check_moving_ad.py"""
import asyncio, sys
sys.path.insert(0, ".")
from routes.deps import db
import utils.moving_ad as m
import utils.cloud_storage as cs

async def main():
    calls = []
    m.make_clip = lambda photo, what, key: calls.append(photo) or b"fakevideo"
    async def up(content, is_video, folder): return {"url": "https://example.com/clip.mp4", "public_id": "x"}
    cs.upload_bytes_to_cloudinary = up
    m.os.environ["FAL_KEY"] = "test"
    await db.businesses.delete_many({"_id": {"$in": ["t-ma-1", "t-ma-2"]}})
    await db.marketplace_gigs.delete_many({"_id": "t-ma-gig"})
    await db.businesses.insert_many([{"_id": "t-ma-1", "slug": "t-ma-1"}, {"_id": "t-ma-2", "slug": "t-ma-2"}])
    await db.marketplace_gigs.insert_one({"_id": "t-ma-gig", "business_id": "t-ma-1"})
    from datetime import UTC, datetime
    key = f"moving-ad-{datetime.now(UTC):%Y-%m}"
    before = (await db.paid_usage.find_one({"_id": key}) or {}).get("n", 0)
    assert await m.start("t-ma-1", "https://p/a.jpg", "a bowl") is True
    assert await m.start("t-ma-1", "https://p/a.jpg", "a bowl") is False, "second clip for same business"
    await asyncio.sleep(0.5)
    b = await db.businesses.find_one({"_id": "t-ma-1"}); g = await db.marketplace_gigs.find_one({"_id": "t-ma-gig"})
    assert b["moving_ad"]["status"] == "ready" and g["moving_ad"]["url"].endswith("clip.mp4"), (b, g)
    m.MONTHLY_CLIPS = before + 1  # used up
    assert await m.start("t-ma-2", "https://p/b.jpg", "x") is False, "cap"
    assert "moving_ad" not in await db.businesses.find_one({"_id": "t-ma-2"}), "cap must release the claim"
    assert calls == ["https://p/a.jpg"], calls
    await db.paid_usage.update_one({"_id": key}, {"$inc": {"n": -2}})
    await db.businesses.delete_many({"_id": {"$in": ["t-ma-1", "t-ma-2"]}}); await db.marketplace_gigs.delete_many({"_id": "t-ma-gig"})
    print("all moving_ad checks passed")
asyncio.run(main())
