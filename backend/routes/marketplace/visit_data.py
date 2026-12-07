"""What visits are made of, for every business and rental (Tzvi, 6 Nov 2026: "we
should be tracking all the data we can").

Each visit already written by utils/view_tracking now says where the person came
from, phone or laptop, language and new or returning. This adds taps on a designed
site (they use their own wa.me and tel: links, so nothing else sees them) and shows
all of it to the owner. Super Admin can ask for the whole site.

Kept to the same rule as the rest of the tracking: an anonymous browser id, no IP,
no city, no full address of the page someone came from (source_of).
"""
from __future__ import annotations

import re
from datetime import UTC, datetime, timedelta
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, Query, Request, Response
from pydantic import BaseModel, Field

from routes.deps import db, verify_token
from routes.site_visits import clean_label
from utils import view_tracking
from utils.rate_limit import check_rate

from .businesses import _resolve

router = APIRouter(prefix="/marketplace", tags=["marketplace"])

# "order" and "button" added 12 Nov 2026 (Tzvi: "track clicks on the business pages too"): every other button or link
# on a business page, with the words on it, so the owner sees which ones people press.
Tap = Literal["whatsapp", "phone", "email", "directions", "instagram", "facebook", "tiktok", "order", "button"]


class TapIn(BaseModel):
    kind: Tap
    page: Optional[str] = Field(None, max_length=40)
    label: Optional[str] = Field(None, max_length=80)
    # the section tapped in (its id or place in <main>) and its part, for the parts library (Tzvi, 6 Dec 2026);
    # kept only when a short plain name (_name), so nothing a visitor typed lands here; an odd one is dropped, never
    # a refused tap
    section: Optional[str] = None
    part: Optional[str] = None
    where: Optional[str] = None   # the section's heading, shown to the owner (clean_label, like a button's words)


def _name(v: Optional[str]) -> Optional[str]:
    return v if v and len(v) <= 60 and re.fullmatch(r"[A-Za-z0-9_ -]+", v) else None


@router.post("/business/{slug_or_id}/tap", status_code=204)
async def designed_site_tap(slug_or_id: str, body: TapIn, request: Request):
    check_rate(request, bucket="designed_tap", limit=150, window_seconds=600)
    if view_tracking.is_bot(request.headers.get("user-agent") or ""):
        return Response(status_code=204)
    biz = await _resolve(slug_or_id)
    if biz:
        now = datetime.now(UTC)
        await db.site_taps.insert_one({
            "business_id": biz["_id"], "owner_id": biz.get("owner_user_id"), "kind": body.kind,
            "page": view_tracking.page_name(body.page), "label": clean_label(body.label),
            **{k: v for k, v in (("section", _name(body.section)), ("part", _name(body.part)), ("where", clean_label(body.where))) if v}, "at": now, "day": view_tracking.il_day_of(now),
            # the anonymous browser id (7 Dec 2026), so Site results counts the people who tapped, not the presses
            **({"visitor": vid} if (vid := (request.headers.get("X-Visitor-Id") or "").strip()[:64]) else {}),
            **view_tracking.visit_facts(request),
        })
    return Response(status_code=204)


class SeenIn(BaseModel):
    view: str = Field(..., pattern=r"^[a-z0-9]{8,40}$")   # a random id per page view, made by mir-taps.js
    page: Optional[str] = Field(None, max_length=40)
    sections: list[str] = Field(default_factory=list, max_length=60)
    parts: list[str] = Field(default_factory=list, max_length=60)


@router.post("/business/{slug_or_id}/seen", status_code=204)
async def designed_site_seen(slug_or_id: str, body: SeenIn, request: Request):
    """How far one page view got (Tzvi, 7 Dec 2026: "Do all 4"): the sections and parts that came onto the screen,
    sent by mir-taps.js when the page is hidden. One record per page view; a later send only adds to it. Only plain
    names are kept (_name), never anything typed."""
    check_rate(request, bucket="designed_seen", limit=150, window_seconds=600)
    if view_tracking.is_bot(request.headers.get("user-agent") or ""):
        return Response(status_code=204)
    biz = await _resolve(slug_or_id)
    if biz:
        now = datetime.now(UTC)
        keep = lambda xs: [x for x in dict.fromkeys(map(_name, xs)) if x]
        await db.site_reach.update_one(
            {"business_id": biz["_id"], "view": body.view},
            {"$setOnInsert": {"page": view_tracking.page_name(body.page), "at": now, "day": view_tracking.il_day_of(now),
                              **view_tracking.visit_facts(request)},
             "$addToSet": {"sections": {"$each": keep(body.sections)}, "parts": {"$each": keep(body.parts)}}},
            upsert=True)
    return Response(status_code=204)


# Taps that are someone getting in touch, counted the same on the owner's dashboard and on the admin People tab
# (Tzvi, 19 Nov 2026: admin said 44, the owner's page said 4). A standard listing page's WhatsApp button is a
# lead_events whatsapp_click; a designed site's buttons are site_taps.
CONTACT_KINDS = ["whatsapp", "phone", "email"]


async def contact_taps(owner_id: str | None, since: datetime | None) -> int:
    who = {} if owner_id is None else {"$or": [{"owner_id": owner_id}, {"provider_id": owner_id}, {"poster_id": owner_id}]}
    lead_q: dict[str, Any] = {"type": "whatsapp_click", **who}
    site_q: dict[str, Any] = {"kind": {"$in": CONTACT_KINDS}}
    if owner_id is not None:
        site_q["owner_id"] = owner_id
    if since is not None:
        lead_q["created_at"] = {"$gte": since.replace(tzinfo=None).isoformat()}
        site_q["at"] = {"$gte": since}
    return await db.lead_events.count_documents(lead_q) + await db.site_taps.count_documents(site_q)


def _rows(counts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [{"key": r["_id"], "n": r["n"]} for r in sorted(counts, key=lambda r: -r["n"]) if r["_id"] not in (None, "")]


async def _names(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out = []
    for r in rows:
        kind, entity = r["_id"]["t"], r["_id"]["id"]
        if kind == view_tracking.ENTITY_BUSINESS:
            d = await db.businesses.find_one({"_id": entity}, {"name": 1})
            name = (d or {}).get("name")
        elif kind == view_tracking.ENTITY_GIG:
            d = await db.marketplace_gigs.find_one({"_id": entity}, {"title": 1})
            name = (d or {}).get("title")
        else:
            d = await db.properties.find_one({"id": entity}, {"title": 1})
            name = (d or {}).get("title")
        if name:
            out.append({"id": entity, "type": kind, "name": name, "n": r["n"]})
    return out


@router.get("/visits/breakdown")
async def visits_breakdown(days: int = Query(30, ge=1, le=365), everyone: bool = False, user=Depends(verify_token)):
    start = (datetime.now(view_tracking._IL_TZ).date() - timedelta(days=days - 1)).isoformat()
    match: dict[str, Any] = {"day": {"$gte": start}}
    if not (everyone and user.get("role") == "admin"):
        match["owner_id"] = user["user_id"]
    def by(field: str) -> list[dict[str, Any]]:
        return [{"$group": {"_id": f"${field}", "n": {"$sum": 1}}}]
    facets = await db[view_tracking.COLLECTION].aggregate([
        {"$match": match},
        {"$facet": {
            "total": [{"$count": "n"}],
            "sources": by("source"), "devices": by("device"), "langs": by("lang"), "returning": by("returning"),
            "since": [{"$match": {"source": {"$exists": True}}}, {"$group": {"_id": None, "day": {"$min": "$day"}}}],
            "listings": [{"$group": {"_id": {"t": "$entity_type", "id": "$entity_id"}, "n": {"$sum": 1}}}, {"$sort": {"n": -1}}, {"$limit": 15}],
        }},
    ]).to_list(1)
    f = facets[0] if facets else {}
    taps = await db.site_taps.aggregate([{"$match": match}, *by("kind")]).to_list(20)
    buttons = await db.site_taps.aggregate([
        {"$match": {**match, "label": {"$type": "string"}}}, *by("label"), {"$sort": {"n": -1}}, {"$limit": 12},
    ]).to_list(12)
    # which part of their site people tap in, by the section's heading (6 Dec 2026)
    where = await db.site_taps.aggregate([
        {"$match": {**match, "where": {"$type": "string"}}}, *by("where"), {"$sort": {"n": -1}}, {"$limit": 8},
    ]).to_list(8)
    pages = await db.page_view_counts.aggregate([
        {"$match": match}, {"$group": {"_id": "$page", "n": {"$sum": "$n"}}}, {"$sort": {"n": -1}}, {"$limit": 10},
    ]).to_list(10)
    back = {r["_id"]: r["n"] for r in f.get("returning") or []}
    owner = None if (everyone and user.get("role") == "admin") else user["user_id"]
    since = datetime.now(UTC) - timedelta(days=days)
    return {
        "days": days,
        "visits": (f.get("total") or [{"n": 0}])[0]["n"],
        "since": (f.get("since") or [{"day": None}])[0]["day"],
        "sources": _rows(f.get("sources") or []),
        "devices": _rows(f.get("devices") or []),
        "langs": _rows(f.get("langs") or []),
        "new": back.get(False, 0),
        "returning": back.get(True, 0),
        "taps": _rows(taps),
        "buttons": _rows(buttons),
        "sections": _rows(where),
        "pages": _rows(pages),
        "contact_taps": await contact_taps(owner, since),
        "contact_taps_all": await contact_taps(owner, None),
        "listings": await _names(f.get("listings") or []),
    }
