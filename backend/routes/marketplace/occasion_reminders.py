"""Remind me next year (Tzvi, 29 Nov 2026: "build this feature for all stores and services").

After an order or a booking, the customer's own status page offers "Remind me next time": they pick what it
was for (a birthday, an anniversary, a holiday, or something else with a date) and, optionally, who it was for.
A week before that day comes round again, they get one text from the business (with texts on), or else one
email, with a link straight back: the same order ready to send again (orders.reorder_path), or the listing to
book. Then it waits for the next year. No sign-in, like everything on the status pages.

It is the customer's own request, so it is not a marketing message; the email still carries a stop link, and
a stopped reminder never sends again. Holidays are dated from the Hebrew calendar each year (occasions.py).
Never between 20:00 and 10:00 Israel time.
"""
from __future__ import annotations

import asyncio
import datetime as dt
import uuid
from typing import Any, Literal, Optional
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field

from routes.deps import db, logger
from utils.rate_limit import check_rate

router = APIRouter(prefix="/marketplace", tags=["marketplace"])

IL = ZoneInfo("Asia/Jerusalem")
DAYS_BEFORE = 7
LOOP_SECONDS = 3600
HOLIDAYS = ("rosh_hashana", "sukkot", "chanukah", "purim", "pesach", "shavuot")
PERSONAL = ("birthday", "anniversary", "other")

LABEL = {
    "en": {"birthday": "birthday", "anniversary": "anniversary", "other": "special day", "rosh_hashana": "Rosh Hashana",
           "sukkot": "Sukkot", "chanukah": "Chanukah", "purim": "Purim", "pesach": "Pesach", "shavuot": "Shavuot"},
    "he": {"birthday": "יום ההולדת", "anniversary": "יום הנישואין", "other": "היום המיוחד", "rosh_hashana": "ראש השנה",
           "sukkot": "סוכות", "chanukah": "חנוכה", "purim": "פורים", "pesach": "פסח", "shavuot": "שבועות"},
}


class RemindIn(BaseModel):
    occasion: Literal["birthday", "anniversary", "other", "rosh_hashana", "sukkot", "chanukah", "purim", "pesach", "shavuot"]
    month_day: Optional[str] = Field(None, pattern=r"^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$")  # MM-DD, never the year
    for_name: Optional[str] = Field(None, max_length=60)


def next_date(occasion: str, month_day: Optional[str], today: dt.date) -> dt.date:
    """The next time the day comes round, today or later. 29 Feb is the 28th in other years. Pure, for tests."""
    if occasion in HOLIDAYS:
        from hdate.hebrew_date import HebrewDate
        from .occasions import _year_holidays
        hy = HebrewDate.from_gdate(today).year
        return min(d for y in (hy, hy + 1) for k, d in _year_holidays(y) if k == occasion and d >= today)
    m, d = (int(x) for x in month_day.split("-"))
    for y in (today.year, today.year + 1):
        try:
            when = dt.date(y, m, d)
        except ValueError:
            when = dt.date(y, m, 28)
        if when >= today:
            return when
    raise ValueError(month_day)


def first_date(occasion: str, month_day: Optional[str], today: dt.date) -> dt.date:
    """The occasion to remind about: the next one at least a month away, so an order for this week's birthday is
    remembered for next year's, not texted about tomorrow."""
    return next_date(occasion, month_day, today + dt.timedelta(days=30))


async def _save(body: RemindIn, *, kind: str, ref: dict[str, Any], business_id: str, gig_id: Optional[str],
                link_path: str, phone: Optional[str], email: Optional[str], lang: str) -> dict[str, Any]:
    if body.occasion in PERSONAL and not body.month_day:
        raise HTTPException(status_code=400, detail="Pick the day")
    if not (phone or email):
        raise HTTPException(status_code=400, detail="There is no phone or email to remind")
    today = dt.datetime.now(IL).date()
    doc = {"business_id": business_id, "gig_id": gig_id, "kind": kind, "link_path": link_path,
           "phone": phone, "email": (email or "").strip().lower() or None, "lang": lang,
           "month_day": body.month_day if body.occasion in PERSONAL else None,
           "for_name": (body.for_name or "").strip() or None,
           "stopped": False}
    when = first_date(body.occasion, body.month_day, today)
    doc.update(occasion_date=when.isoformat(), notify_on=(when - dt.timedelta(days=DAYS_BEFORE)).isoformat())
    saved = await db.occasion_reminders.find_one_and_update(
        {"ref_id": ref["_id"], "occasion": body.occasion},
        {"$set": doc, "$setOnInsert": {"_id": str(uuid.uuid4()), "created_at": dt.datetime.now(dt.UTC).isoformat()}},
        upsert=True, return_document=True)
    return {"occasion": body.occasion, "occasion_date": saved["occasion_date"], "for_name": saved.get("for_name")}


@router.post("/orders/track/{token}/remind")
async def remind_order(token: str, body: RemindIn, request: Request):
    check_rate(request, bucket="occasion_remind", limit=30, window_seconds=600)
    o = await db.store_orders.find_one({"track_token": token}) if token and len(token) >= 16 else None
    if not o:
        raise HTTPException(status_code=404, detail="This link is not valid")
    return await save_for_order(body, o)


async def save_for_order(body: RemindIn, o: dict[str, Any]) -> dict[str, Any]:
    """From the status page, or asked on the order form itself (orders.py)."""
    from .orders import reorder_path
    path = reorder_path(o) or (f"/businesses/{o['gig_id']}" if o.get("gig_id") else f"/orders/track/{o['track_token']}")
    return await _save(body, kind="order", ref=o, business_id=o["business_id"], gig_id=o.get("gig_id"), link_path=path,
                       phone=o.get("customer_phone_e164") or o.get("customer_phone"), email=o.get("customer_email"),
                       lang="he" if (o.get("lang") or "").startswith("he") else "en")


def holiday_soon(today: Optional[dt.date] = None, days: int = 21) -> Optional[dict[str, Any]]:
    """The next gift-giving holiday within three weeks, for the line on a food, gift or flower business's page."""
    from .occasions import upcoming_holidays
    return next((h for h in upcoming_holidays(today or dt.datetime.now(IL).date(), days) if h["key"] in HOLIDAYS), None)


@router.post("/bookings/track/{token}/remind")
async def remind_booking(token: str, body: RemindIn, request: Request):
    check_rate(request, bucket="occasion_remind", limit=30, window_seconds=600)
    b = await db.marketplace_bookings.find_one({"track_token": token}) if token and len(token) >= 16 else None
    if not b:
        raise HTTPException(status_code=404, detail="This link is not valid")
    gig = await db.marketplace_gigs.find_one({"_id": b.get("gig_id")}, {"business_id": 1}) or {}
    if not gig.get("business_id"):
        raise HTTPException(status_code=404, detail="This link is not valid")
    return await _save(body, kind="booking", ref=b, business_id=gig["business_id"], gig_id=b.get("gig_id"),
                       link_path=f"/businesses/{b['gig_id']}", phone=b.get("contact_phone"), email=b.get("contact_email"),
                       lang="he" if (b.get("lang") or "").startswith("he") else "en")


@router.get("/occasion-reminders/{rid}/stop", response_class=HTMLResponse)
async def stop(rid: str):
    """The stop link in the email: the id is a random uuid only that customer was sent."""
    r = await db.occasion_reminders.find_one_and_update({"_id": rid}, {"$set": {"stopped": True}})
    he = (r or {}).get("lang") == "he"
    msg = ("התזכורת בוטלה. לא נשלח אותה שוב." if he else "Reminder stopped. We will not send it again.") if r else "Not found."
    return f'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body dir="{"rtl" if he else "ltr"}" style="font:16px system-ui;padding:40px;text-align:center">{msg}</body>'


def message(r: dict[str, Any], business: str, link: str) -> tuple[str, str]:
    """(subject, line) in the customer's language. Pure, for tests."""
    he = r.get("lang") == "he"
    what = LABEL["he" if he else "en"][r["occasion"]]
    d = dt.date.fromisoformat(r["occasion_date"]).strftime("%d.%m")
    who = r.get("for_name")
    if he:
        about = f"{what} של {who}" if who and r["occasion"] in PERSONAL else what
        return f"{about} ב־{d}", f"{business}: ביקשת שנזכיר לך, {about} ב־{d}. להזמין שוב? {link} (להפסקה השיבו עצור)"
    about = f"{who}'s {what}" if who and r["occasion"] in PERSONAL else what
    return f"{about[:1].upper()}{about[1:]} is on {d}", f"{business}: you asked us to remind you, {about} is on {d}. Send one again? {link} (Reply STOP to stop)"


async def _send(r: dict[str, Any]) -> bool:
    from .order_texts import _biz_name, _text, texts_on
    from .orders import _frontend_url, _subject
    biz = await db.businesses.find_one({"_id": r["business_id"]}) or {}
    # a business its owner hid is hidden from the public (businesses.py public_business): no text in its name
    if not biz or not biz.get("active", True):
        return False
    lang = "he" if r.get("lang") == "he" else "en"
    business = _biz_name(biz, lang)
    link = f"{_frontend_url()}{r['link_path']}"
    subject, line = message(r, business, link)
    if r.get("phone") and texts_on(biz):
        if await _text(r["phone"], line, biz_id=biz["_id"], who="customer", kind="occasion_reminder", ref_id=r["_id"]):
            return True
    if r.get("email"):
        from utils import email as em
        stop_url = f"{_frontend_url()}/api/marketplace/occasion-reminders/{r['_id']}/stop"
        body = line.split(f" {link}")[0]
        inner = (f'<h2 style="color:#222;font-size:22px;margin:0 0 8px;">{em._esc(subject)}</h2>'
                 f'<p style="color:#333;font-size:15px;line-height:1.7;margin:0 0 18px;">{em._esc(body)}</p>'
                 + em._button("להזמין שוב" if lang == "he" else "Order again", link)
                 + f'<p style="font-size:12px;color:#666;margin-top:22px;"><a href="{em._esc(stop_url)}" style="color:#666;">'
                 + ("לא להזכיר יותר" if lang == "he" else "Stop this reminder") + "</a></p>")
        owner = await db.users.find_one({"id": biz.get("owner_user_id")}, {"email": 1}) or {}
        await em.send_email(r["email"], _subject(subject), em._wrap(inner, preheader=subject, lang=lang),
                            tag="occasion-reminder", from_name=business or None, reply_to=owner.get("email"))
        return True
    return False


async def run_once(now: Optional[dt.datetime] = None) -> int:
    local = (now or dt.datetime.now(dt.UTC)).astimezone(IL)
    if not (10 <= local.hour < 20):
        return 0
    today, sent = local.date(), 0
    async for r in db.occasion_reminders.find({"stopped": False, "notify_on": {"$lte": today.isoformat()}}):
        nxt = next_date(r["occasion"], r.get("month_day"), dt.date.fromisoformat(r["occasion_date"]) + dt.timedelta(days=1))
        claimed = await db.occasion_reminders.update_one(
            {"_id": r["_id"], "notify_on": r["notify_on"]},
            {"$set": {"notify_on": (nxt - dt.timedelta(days=DAYS_BEFORE)).isoformat(), "occasion_date": nxt.isoformat(),
                      "last_sent_at": dt.datetime.now(dt.UTC).isoformat()}})
        if claimed.modified_count and await _send(r):
            sent += 1
    return sent


async def occasion_reminders_loop() -> None:
    try:
        await db.occasion_reminders.create_index([("ref_id", 1), ("occasion", 1)], unique=True)
        await db.occasion_reminders.create_index([("stopped", 1), ("notify_on", 1)])
    except Exception as e:  # noqa: BLE001
        logger.warning("[occasion reminders] index: %s", e)
    await asyncio.sleep(240)
    while True:
        try:
            n = await run_once()
            if n:
                logger.info("[occasion reminders] sent %s", n)
        except Exception as e:  # noqa: BLE001
            logger.warning("[occasion reminders] pass failed: %s", e)
        await asyncio.sleep(LOOP_SECONDS)
