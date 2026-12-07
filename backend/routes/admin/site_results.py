"""Which hand-built business sites turn visitors into customers, and what helps (Super Admin, "Site results").

Tzvi, 6 Dec 2026: "build it all for my super admin dashboard and we can use the data to learn and keep making better
and better sites". Read only, from what is already counted:

  * visitors: marketplace_view_events for the business (one per browser per day; distinct browsers in the window)
  * taps: site_taps (mir-taps.js on every hand-built page): contact (WhatsApp, phone, email) and order buttons, with
    the visitor's source and device and, since 6 Dec 2026, the section tapped in
  * page views of the site's own pages (page_view_counts), so the shop or order page is a funnel step
  * website orders: store_orders with source "website"
  * reach (7 Dec 2026): site_reach, one record per page view with the sections and parts whose top came onto the
    screen (mir-taps.js), so every visitor says how far they got, not only the few who tap

The server cannot see which parts a site is built from or when it was published (no git, no frontend folder on
Railway): scripts/parts.mjs writes those into backend/data/site_parts.json, refreshed weekly with the live numbers.
An "act" is a person who tapped to contact or order; rates are per 100 visitors. Small numbers are flagged, never
hidden. People, not presses (7 Dec 2026): L.A. Cholent showed 34 order taps where about 7 people had tapped, because
every press counted (the basket bar, the order button pressed again, testers on build day). A tap carries the
browser id since 7 Dec 2026; an older tap counts as one person per day, device and source. Website orders leave out
the owner's own (their account or their phone): the first L.A. Cholent order was the owner's phone.
"""
from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query

from routes.deps import db, verify_token

router = APIRouter()

PARTS_FILE = Path(__file__).resolve().parents[2] / "data" / "site_parts.json"
CONTACT = ["whatsapp", "phone", "email"]
ACTS = CONTACT + ["order"]
FEW = 50           # under this many visitors a rate is a hint, not a finding
SHOP_PAGES = ("shop", "order", "menu", "book", "basket", "cart")
AB_MIN = 150       # visitors each version needs before a test can name a winner


def ab_verdict(a: tuple[int, int], b: tuple[int, int]) -> str:
    """A site test (Tzvi, 7 Dec 2026): a and b are (visitors, acts). "early" until both versions have AB_MIN visitors,
    then "a" or "b" when one rate is ahead by about two standard errors (acts counted as Poisson), else "tie"."""
    if min(a[0], b[0]) < AB_MIN:
        return "early"
    ra, rb = a[1] / a[0], b[1] / b[0]
    se = (ra / a[0] + rb / b[0]) ** 0.5
    if not se or abs(ra - rb) / se < 1.96:
        return "tie"
    return "a" if ra > rb else "b"


def pool_tests(tests: list[dict]) -> list[dict]:
    """One test run under the same name on two or more sites, judged on all of them together (Tzvi, 7 Dec 2026: "Do
    all 4"): one quiet site never reaches AB_MIN visitors a version, several together can."""
    pooled: dict[str, dict] = {}
    for t in tests:
        d = pooled.setdefault(t["test"], {"sites": [], "a": [0, 0], "b": [0, 0]})
        d["sites"].append(t["slug"])
        for k in "ab":
            d[k][0] += t[k]["visitors"]
            d[k][1] += t[k]["acts"]
    return [{"test": t, "sites": d["sites"], "verdict": ab_verdict(tuple(d["a"]), tuple(d["b"])),
             **{k: {"visitors": d[k][0], "acts": d[k][1], "per100": _per100(d[k][1], d[k][0])} for k in "ab"}}
            for t, d in pooled.items() if len(d["sites"]) > 1]


# who tapped: the browser id, or for a tap from before 7 Dec 2026 (no id) its day, device and source
PERSON = {"$ifNull": ["$visitor", {"$concat": [{"$ifNull": ["$day", ""]}, "|", {"$ifNull": ["$device", ""]}, "|",
                                               {"$ifNull": ["$source", ""]}]}]}


async def _people(match: dict, by: str | None = None) -> dict:
    """Distinct people with a tap matching `match`, per value of the field `by` (one total under None without it)."""
    return {r["_id"]: r["n"] async for r in db.site_taps.aggregate([
        {"$match": match}, {"$group": {"_id": {"b": f"${by}" if by else None, "p": PERSON}}},
        {"$group": {"_id": "$_id.b", "n": {"$sum": 1}}}])}


def _digits(v: Any) -> str:
    return "".join(c for c in str(v or "") if c.isdigit())[-9:]


async def own_orders(q: dict) -> set[str]:
    """The website orders matching `q` that the business's own owner placed (from their account or their phone): a
    test, not a customer. Site results and the admin overview both leave them out (7 Dec 2026 check: 6 of 13 orders
    in 30 days were owners trying their own shop)."""
    rows = [o async for o in db.store_orders.find(q, {"business_id": 1, "customer_phone": 1, "customer_phone_e164": 1, "customer_user_id": 1})]
    owner_of = {b["_id"]: b.get("owner_user_id") async for b in db.businesses.find(
        {"_id": {"$in": list({o.get("business_id") for o in rows})}}, {"owner_user_id": 1})}
    phone_of = {u["id"]: _digits(u.get("phone")) async for u in db.users.find(
        {"id": {"$in": [v for v in owner_of.values() if v]}}, {"id": 1, "phone": 1})}
    own = set()
    for o in rows:
        oid = owner_of.get(o.get("business_id"))
        phone = _digits(o.get("customer_phone_e164") or o.get("customer_phone"))
        if oid and (o.get("customer_user_id") == oid or (phone_of.get(oid) and phone == phone_of[oid])):
            own.add(o["_id"])
    return own


async def _orders(biz: dict, since: datetime) -> int:
    """Website orders, less the owner's own."""
    q = {"business_id": biz["_id"], "source": "website", "created_at": {"$gte": since.isoformat()}}
    return await db.store_orders.count_documents(q) - len(await own_orders(q))


def _per100(n: int, of: int) -> float | None:
    return round(100 * n / of, 1) if of else None


async def _visitors(bid: str, since: datetime, until: datetime | None = None) -> int:
    at: dict[str, Any] = {"$gte": since}
    if until:
        at["$lt"] = until
    return len(await db.marketplace_view_events.distinct("visitor", {"entity_id": bid, "at": at}))


async def _acts(bid: str, since: datetime, until: datetime | None = None) -> int:
    at: dict[str, Any] = {"$gte": since}
    if until:
        at["$lt"] = until
    return (await _people({"business_id": bid, "kind": {"$in": ACTS}, "at": at})).get(None, 0)


async def _before_after(bid: str, published: list[str], now: datetime) -> dict | None:
    """The last publish at least 7 days ago with 7+ days of the site before it: acts per 100 visitors in the same
    number of days (up to 21) before and after. One change per site, the newest that can be judged."""
    first = datetime.fromisoformat(published[0]).replace(tzinfo=UTC) if published else None
    for day in reversed(published):
        p = datetime.fromisoformat(day).replace(tzinfo=UTC)
        w = min((now - p).days, 21)
        if w < 7 or not first or (p - first).days < 7:
            continue
        w = min(w, (p - first).days)
        vb, va = await _visitors(bid, p - timedelta(days=w), p), await _visitors(bid, p, p + timedelta(days=w))
        ab, aa = await _acts(bid, p - timedelta(days=w), p), await _acts(bid, p, p + timedelta(days=w))
        return {"changed": day, "days": w, "before": {"visitors": vb, "acts": ab, "per100": _per100(ab, vb)},
                "after": {"visitors": va, "acts": aa, "per100": _per100(aa, va)}}
    return None


@router.get("/admin/site-results")
async def site_results(days: int = Query(30, ge=7, le=365), payload: dict = Depends(verify_token)) -> dict:
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admins only")
    try:
        info = json.loads(PARTS_FILE.read_text(encoding="utf8"))
    except (OSError, ValueError):
        info = {"sites": {}, "names": {}}
    now = datetime.now(UTC)
    since = now - timedelta(days=days)
    start_day = (now - timedelta(days=days - 1)).date().isoformat()

    sites, by_source, by_device, tests = [], {}, {}, []
    for slug, meta in info.get("sites", {}).items():
        biz = await db.businesses.find_one({"$or": [{"slug": slug}, {"_id": slug}, {"old_slugs": slug}]}, {"_id": 1, "name": 1, "owner_user_id": 1})
        if not biz:
            continue
        bid = biz["_id"]
        visitors = await _visitors(bid, since)
        in_window = {"business_id": bid, "at": {"$gte": since}}
        pages = {r["_id"]: r["n"] async for r in db.page_view_counts.aggregate([
            {"$match": {"entity_id": bid, "day": {"$gte": start_day}}}, {"$group": {"_id": "$page", "n": {"$sum": "$n"}}}])}
        orders = await _orders(biz, since)
        contact = (await _people({**in_window, "kind": {"$in": CONTACT}})).get(None, 0)
        order_taps = (await _people({**in_window, "kind": "order"})).get(None, 0)
        acts = (await _people({**in_window, "kind": {"$in": ACTS}})).get(None, 0)   # contacted or ordered, once each
        # taps by part: the section each tap came from, through the site's own section -> part map
        part_taps: dict[str, int] = {}
        async for r in db.site_taps.aggregate([
            {"$match": {"business_id": bid, "at": {"$gte": since}, "section": {"$type": "string"}}},
            {"$group": {"_id": {"s": "$section", "p": "$part"}, "n": {"$sum": 1}}}]):
            part = r["_id"].get("p") or meta.get("sections", {}).get(r["_id"]["s"])
            if part:
                for one in part.split():
                    part_taps[one] = part_taps.get(one, 0) + r["n"]
        # visitors and acts by where they came from and their device, summed over every site
        for field, into in (("source", by_source), ("device", by_device)):
            async for r in db.marketplace_view_events.aggregate([
                {"$match": {"entity_id": bid, "at": {"$gte": since}}}, {"$group": {"_id": f"${field}", "v": {"$addToSet": "$visitor"}}}]):
                into.setdefault(r["_id"] or "unknown", [0, 0])[0] += len(r["v"])   # distinct visitors, like the totals
            for k, n in (await _people({**in_window, "kind": {"$in": ACTS}}, by=field)).items():
                into.setdefault(k or "unknown", [0, 0])[1] += n
        # site tests: each version's visitors (server.js tags the visit) and acts (mir-taps tags the tap)
        ab: dict[str, dict[str, list[int]]] = {}
        async for r in db.marketplace_view_events.aggregate([
                {"$match": {"entity_id": bid, "at": {"$gte": since}, "ab": {"$type": "string"}}}, {"$group": {"_id": "$ab", "v": {"$addToSet": "$visitor"}}}]):
            t, side = r["_id"].rsplit(":", 1)
            ab.setdefault(t, {"a": [0, 0], "b": [0, 0]})[side][0] = len(r["v"])
        for k, n in (await _people({**in_window, "kind": {"$in": ACTS}, "ab": {"$type": "string"}}, by="ab")).items():
            t, side = k.rsplit(":", 1)
            ab.setdefault(t, {"a": [0, 0], "b": [0, 0]})[side][1] = n
        for t, d in ab.items():
            tests.append({"slug": slug, "name": biz.get("name") or slug, "test": t, "verdict": ab_verdict(tuple(d["a"]), tuple(d["b"])),
                          **{k: {"visitors": v, "acts": n, "per100": _per100(n, v)} for k, (v, n) in d.items()}})
        # reach: of the page views that reported, how many got each part and section onto the screen
        # ponytail: reads every page view of the window in Python; an aggregation when sites have tens of thousands
        views, part_seen, section_seen = 0, {}, {}
        async for r in db.site_reach.find({"business_id": bid, "at": {"$gte": since}}, {"sections": 1, "parts": 1}):
            views += 1
            got = set(r.get("parts") or [])
            for s in r.get("sections") or []:
                section_seen[s] = section_seen.get(s, 0) + 1
                got.update((meta.get("sections", {}).get(s) or "").split())
            for p in got:
                part_seen[p] = part_seen.get(p, 0) + 1
        sites.append({
            "slug": slug, "name": biz.get("name") or slug, "parts": meta.get("parts", []), "rating": meta.get("rating"),
            "visitors": visitors, "contact": contact, "order_taps": order_taps, "orders": orders,
            "shop_views": sum(n for p, n in pages.items() if p and p.startswith(SHOP_PAGES)),
            "contact_per100": _per100(contact, visitors), "acts": acts, "acts_per100": _per100(acts, visitors),
            "orders_per100": _per100(orders, visitors), "few": visitors < FEW, "part_taps": part_taps,
            "reach_views": views, "part_seen": part_seen,
            "section_reach": sorted(([k, _per100(n, views)] for k, n in section_seen.items()), key=lambda x: -x[1]),
            "change": await _before_after(bid, meta.get("published", []), now),
            "last_published": (meta.get("published") or [None])[-1],
        })
    sites.sort(key=lambda s: (s["visitors"] >= 20, s["acts_per100"] or 0), reverse=True)

    # what helps: each part, over the sites that use it, against all sites together
    all_v = sum(s["visitors"] for s in sites)
    all_a = sum(s["acts"] for s in sites)
    all_o = sum(s["orders"] for s in sites)
    parts = []
    for pid in sorted({p for s in sites for p in s["parts"]}):
        on = [s for s in sites if pid in s["parts"]]
        v, a, o = sum(s["visitors"] for s in on), sum(s["acts"] for s in on), sum(s["orders"] for s in on)
        parts.append({"part": pid, "name": info.get("names", {}).get(pid, pid), "sites": len(on), "visitors": v,
                      "acts_per100": _per100(a, v), "orders_per100": _per100(o, v),
                      "taps_in_it": sum(s["part_taps"].get(pid, 0) for s in on), "few": v < FEW,
                      "reach": _per100(sum(s["part_seen"].get(pid, 0) for s in on), sum(s["reach_views"] for s in on))})
    parts.sort(key=lambda p: (not p["few"], p["acts_per100"] or 0), reverse=True)
    rows = lambda d: sorted(({"key": k, "visits": v[0], "acts": v[1], "per100": _per100(v[1], v[0])} for k, v in d.items()),
                            key=lambda r: -r["visits"])
    return {
        "days": days, "few": FEW,
        "total": {"sites": len(sites), "visitors": all_v, "acts": all_a, "orders": all_o,
                  "acts_per100": _per100(all_a, all_v), "orders_per100": _per100(all_o, all_v)},
        "funnel": {"visitors": all_v, "shop_views": sum(s["shop_views"] for s in sites),
                   "order_taps": sum(s["order_taps"] for s in sites), "orders": all_o},
        "sites": sites, "parts": parts, "sources": rows(by_source), "devices": rows(by_device),
        "tests": tests, "pooled_tests": pool_tests(tests), "ab_min": AB_MIN,
    }
