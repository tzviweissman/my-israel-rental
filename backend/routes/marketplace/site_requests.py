"""An owner asks for their own custom website from the dashboard (Tzvi, 8 Dec 2026: "Start with 1 and 2", the
door in docs/research/easier-building-2026-12-07.md). Before this, site orders arrived only outside the app.

The form asks only what the record does not already hold: what the site should do, a site they like and a free
line. Everything else (page answers, socials, photos, products) is read from the business by the build
(scrollcraft/starter/fetch_business.py prints this request with the OWNER SAID lines). One request per business;
sending again replaces it. Admins see the list on the admin overview.
"""
from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator

from routes.deps import db, logger, verify_token
from .businesses import _owned
from .page_edits import PHOTO_URL

router = APIRouter(prefix="/marketplace", tags=["marketplace"])

Want = Literal["orders", "bookings", "show", "stand_out"]


class SiteRequestIn(BaseModel):
    wants: list[Want] = Field(default_factory=list, max_length=4)
    # Looks they like (Tzvi, 8 Dec 2026: "allow people to send inspo if they like a specific look"): links to
    # sites or posts, and pictures or screenshots uploaded through our own uploader.
    links: list[str] = Field(default_factory=list, max_length=3)
    pictures: list[str] = Field(default_factory=list, max_length=6)
    note: str = Field("", max_length=600)

    @field_validator("links")
    @classmethod
    def _links(cls, v: list[str]) -> list[str]:
        out = []
        for u in (x.strip() for x in v):
            if not u:
                continue
            if len(u) > 300 or any(c in u for c in ' <>"'):
                raise ValueError("a link is too long or not a link")
            out.append(u if u.lower().startswith(("http://", "https://")) else "https://" + u)
        return out

    @field_validator("pictures")
    @classmethod
    def _pictures(cls, v: list[str]) -> list[str]:
        if any(not PHOTO_URL.match(u) for u in v):
            raise ValueError("pictures must be uploaded here")
        return v


def _out(doc: Optional[dict[str, Any]]) -> Optional[dict[str, Any]]:
    if not doc:
        return None
    return {k: doc.get(k) for k in ("wants", "links", "pictures", "note", "status", "created_at", "updated_at")}


@router.get("/businesses/{business_id}/site-request")
async def get_site_request(business_id: str, user=Depends(verify_token)):
    await _owned(business_id, user)
    return _out(await db.site_requests.find_one({"_id": business_id}))


@router.post("/businesses/{business_id}/site-request")
async def send_site_request(business_id: str, payload: SiteRequestIn, user=Depends(verify_token)):
    biz = await _owned(business_id, user)
    now = datetime.now(UTC).isoformat()
    await db.site_requests.update_one(
        {"_id": business_id},
        {"$set": {"wants": sorted(set(payload.wants)), "links": payload.links, "pictures": payload.pictures, "note": payload.note.strip(),
                  "status": "new", "updated_at": now, "business_name": biz.get("name"), "slug": biz.get("slug"),
                  "owner_user_id": biz.get("owner_user_id")},
         "$setOnInsert": {"created_at": now}},
        upsert=True)
    logger.info("[site-request] biz=%s wants=%s", business_id, ",".join(payload.wants))
    return _out(await db.site_requests.find_one({"_id": business_id}))


@router.get("/site-requests")
async def list_site_requests(user=Depends(verify_token)):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admins only")
    rows = await db.site_requests.find({}).sort("updated_at", -1).to_list(100)
    owners = {u["id"]: u for u in await db.users.find(
        {"id": {"$in": [r.get("owner_user_id") for r in rows]}},
        {"_id": 0, "id": 1, "name": 1, "email": 1, "phone": 1, "whatsapp_number": 1}).to_list(100)}
    return [{**_out(r), "business_id": r["_id"], "business_name": r.get("business_name"), "slug": r.get("slug"),
             "owner": {k: (owners.get(r.get("owner_user_id")) or {}).get(k) for k in ("name", "email", "phone", "whatsapp_number")}}
            for r in rows]
