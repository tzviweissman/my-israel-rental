"""An owner asks for their own custom website from the dashboard (Tzvi, 8 Dec 2026: "Start with 1 and 2", the
door in docs/research/easier-building-2026-12-07.md). Before this, site orders arrived only outside the app.

The form asks only what the record does not already hold: what the site should do, a site they like and a free
line. Everything else (page answers, socials, photos, products) is read from the business by the build
(scrollcraft/starter/fetch_business.py prints this request with the OWNER SAID lines). One request per business;
sending again replaces it. Admins see the list on the admin overview.

Payment (Tzvi, 8 Dec 2026: "if people use our builder they need to pay"): an admin sets the price on a request
(`quote`) together with the link to the owner's draft site, so the owner sees the site before paying (Tzvi, 9 Dec
2026: pay after the draft, as Wix and Squarespace charge to publish). The owner pays it by card on the same card
through NMI (utils/nmi.py, the gateway Rendrly boards merchants onto). The amount is always read from the saved quote, never from the page. While NMI's keys are unset,
payments are off and the pay endpoints answer 503. The card itself is shown to admins only until launch
(pages/Dashboard.js).
"""
from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator

from routes.deps import db, logger, verify_token
from .businesses import _owned
from .page_edits import PHOTO_URL
from utils import nmi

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
    out = {k: doc.get(k) for k in ("wants", "links", "pictures", "note", "status", "created_at", "updated_at", "quote", "payment")}
    out["status"] = "paid" if doc.get("payment") else "quoted" if doc.get("quote") else doc.get("status")
    return out


class QuoteIn(BaseModel):
    amount: float = Field(gt=0, le=100000)
    currency: Literal["ILS", "USD"] = "ILS"
    note: str = Field("", max_length=200)
    draft_url: str = Field(min_length=12, max_length=500)

    @field_validator("draft_url")
    @classmethod
    def _draft(cls, v: str) -> str:
        v = v.strip()
        if not v.lower().startswith("https://") or any(c in v for c in ' <>"\''):
            raise ValueError("the draft link must be a full https:// address")
        return v


class PayIn(BaseModel):
    payment_token: str = Field(min_length=8, max_length=200)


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


@router.post("/site-requests/{business_id}/quote")
async def set_quote(business_id: str, payload: QuoteIn, user=Depends(verify_token)):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admins only")
    doc = await db.site_requests.find_one({"_id": business_id})
    if not doc:
        raise HTTPException(status_code=404, detail="No request for this business")
    if doc.get("payment"):
        raise HTTPException(status_code=409, detail="Already paid")
    quote = {"amount": round(payload.amount, 2), "currency": payload.currency, "note": payload.note.strip(),
             "draft_url": payload.draft_url, "set_at": datetime.now(UTC).isoformat()}
    await db.site_requests.update_one({"_id": business_id}, {"$set": {"quote": quote}})
    return _out(await db.site_requests.find_one({"_id": business_id}))


@router.get("/site-request-payment-config")
async def payment_config(user=Depends(verify_token)):
    return {"enabled": nmi.enabled(), "tokenization_key": nmi.tokenization_key(), "collect_js": nmi.COLLECT_JS}


@router.post("/businesses/{business_id}/site-request/pay")
async def pay_site_request(business_id: str, payload: PayIn, user=Depends(verify_token)):
    biz = await _owned(business_id, user)
    if not nmi.enabled():
        raise HTTPException(status_code=503, detail="Payments are not open yet")
    # Take the request for this one payment, so a double click or two tabs never charge twice.
    doc = await db.site_requests.find_one_and_update(
        {"_id": business_id, "quote": {"$ne": None}, "payment": None, "paying": {"$ne": True}},
        {"$set": {"paying": True}})
    if not doc:
        raise HTTPException(status_code=409, detail="Nothing to pay, or a payment is already going through")
    q = doc["quote"]
    try:
        res = await nmi.sale(payload.payment_token, q["amount"], q["currency"], order_id=f"site-{business_id}",
                             description=f"Website for {biz.get('name') or business_id}")
    except Exception:
        logger.exception("[site-request] payment call failed biz=%s", business_id)
        await db.site_requests.update_one({"_id": business_id}, {"$unset": {"paying": ""}})
        raise HTTPException(status_code=502, detail="The payment service did not answer. You were not charged.")
    if not res["approved"]:
        await db.site_requests.update_one({"_id": business_id}, {"$unset": {"paying": ""}})
        if not res["declined"]:  # our side (key, setup), not the card: never show the gateway's words to the owner
            logger.error("[site-request] gateway error biz=%s: %s", business_id, res["text"])
            raise HTTPException(status_code=502, detail="Card payment is not available right now. You were not charged.")
        raise HTTPException(status_code=402, detail=res["text"] or "The card was declined")
    payment = {"amount": q["amount"], "currency": q["currency"], "transaction_id": res["transaction_id"],
               "paid_at": datetime.now(UTC).isoformat(), "by_user_id": user.get("id")}
    await db.site_requests.update_one({"_id": business_id}, {"$set": {"payment": payment}, "$unset": {"paying": ""}})
    logger.info("[site-request] paid biz=%s txn=%s", business_id, res["transaction_id"])
    return _out(await db.site_requests.find_one({"_id": business_id}))
