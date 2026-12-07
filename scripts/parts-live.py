"""What real visitors did on each hand-built business site, for the parts library (read only, LIVE database).

    backend/.venv/Scripts/python scripts/parts-live.py [days]      (default 30; run from the main checkout,
                                                                   where the railway CLI is linked)

Why (Tzvi, 5 Dec 2026: "a way of learning from mistakes and tracking what has worked"): the judges are stand-ins;
what worked is what visitors did. For every page in frontend/public/pages it writes docs/parts/live.json:
visitors (distinct browsers that opened the business), contact taps (WhatsApp, phone, email), order taps, website
orders, and taps by part and by section (mir-taps.js `part` and `section`, from 6 Dec 2026). scripts/parts.mjs joins it to each part.
Only counts and reads. The database address comes from Railway and is never printed.
"""
import asyncio
import json
import os
import subprocess
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _railway_var(name: str) -> str:
    out = subprocess.run(["railway", "variables", "--service", "my-israel-rental Backend", "--kv"],
                         capture_output=True, text=True, shell=True).stdout
    return next((ln.split("=", 1)[1] for ln in out.splitlines() if ln.startswith(name + "=")), "")


async def main(days: int) -> None:
    for k in ("MONGO_URL", "DB_NAME"):
        os.environ[k] = os.environ.get(k) or _railway_var(k)
        if not os.environ[k]:
            sys.exit(f"could not read {k} from Railway (is the railway CLI linked here?)")
    from motor.motor_asyncio import AsyncIOMotorClient
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    since = datetime.now(UTC) - timedelta(days=days)
    slugs = sorted(p.name for p in (ROOT / "frontend" / "public" / "pages").iterdir() if (p / "index.html").exists())
    out = {"days": days, "at": datetime.now(UTC).isoformat(timespec="minutes"), "sites": {}}
    for slug in slugs:
        biz = await db.businesses.find_one({"$or": [{"slug": slug}, {"_id": slug}, {"old_slugs": slug}]}, {"_id": 1})
        if not biz:
            continue
        bid = biz["_id"]
        visitors = len(await db.marketplace_view_events.distinct("visitor", {"entity_id": bid, "at": {"$gte": since}}))
        taps = {r["_id"]: r["n"] async for r in db.site_taps.aggregate([
            {"$match": {"business_id": bid, "at": {"$gte": since}}}, {"$group": {"_id": "$kind", "n": {"$sum": 1}}}])}
        by_part = {r["_id"]: r["n"] async for r in db.site_taps.aggregate([
            {"$match": {"business_id": bid, "at": {"$gte": since}, "part": {"$type": "string"}}},
            {"$group": {"_id": "$part", "n": {"$sum": 1}}}])}
        # a live page has no data-part: its taps carry the section, which parts.mjs maps through site-sections.tsv
        by_section = {r["_id"]: r["n"] async for r in db.site_taps.aggregate([
            {"$match": {"business_id": bid, "at": {"$gte": since}, "section": {"$type": "string"}}},
            {"$group": {"_id": "$section", "n": {"$sum": 1}}}])}
        # how far page views got (mir-taps.js, from 7 Dec 2026): page views, and how many reached each part and section
        reach = {"views": 0, "parts": {}, "sections": {}}
        async for r in db.site_reach.find({"business_id": bid, "at": {"$gte": since}}, {"sections": 1, "parts": 1}):
            reach["views"] += 1
            for k in ("parts", "sections"):
                for x in r.get(k) or []:
                    reach[k][x] = reach[k].get(x, 0) + 1
        # store_orders.created_at is an ISO string (lead_events too), so it is compared as one
        orders = await db.store_orders.count_documents({"business_id": bid, "source": "website", "created_at": {"$gte": since.isoformat()}})
        out["sites"][slug] = {"visitors": visitors, "contact_taps": sum(taps.get(k, 0) for k in ("whatsapp", "phone", "email")),
                              "order_taps": taps.get("order", 0), "orders": orders, "taps_by_part": by_part, "taps_by_section": by_section, "reach": reach}
    dest = ROOT / "docs" / "parts" / "live.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf8")
    print(f"{len(out['sites'])} sites, last {days} days -> {dest.relative_to(ROOT)}")


if __name__ == "__main__":
    asyncio.run(main(int(sys.argv[1]) if len(sys.argv) > 1 else 30))
