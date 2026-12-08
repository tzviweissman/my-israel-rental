"""The day's orders, to the business, on the morning they are due (Tzvi,
3 Dec 2026: "businesses can take orders for a certain date and they are
reminded the day of the order via email or text about the order with the
details").

At 07:00 Israel time (or the first pass after it, until 22:00) each business
with open orders due that day gets one email listing them in time order:
customer, phone, items, pickup or delivery, total, and a link to each order,
under the day's totals to make (as the prep list adds them up).
A business with texts on also gets one short text with the count, the times
and a link to its Orders tab. Once per business per day and channel (a claim
row, as appointment_reminders.py does); a send that fails gives its claim
back so the next pass tries again. `order_settings.day_reminder` switches it
off; it is on unless set to False. Customers get nothing from this.
"""
from __future__ import annotations

import asyncio
from datetime import UTC, datetime
from typing import Any, Optional
from zoneinfo import ZoneInfo

from pymongo.errors import DuplicateKeyError

from routes.deps import db, logger

IL = ZoneInfo("Asia/Jerusalem")
LOOP_SECONDS = 900
SEND_FROM_HOUR = 7


def reminder_on(biz: dict[str, Any]) -> bool:
    return (biz.get("order_settings") or {}).get("day_reminder") is not False


def _time(o: dict[str, Any]) -> str:
    from .prep_route import _time_of
    return _time_of(o)


def _totals(orders: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """What to make today, added up across the orders, as the prep list does (prep_route.py)."""
    from .prep_route import _add, _rows
    t: dict[str, int] = {}
    for o in orders:
        _add(t, o.get("lines") or [])
    return _rows(t)


async def _claim(key: str, now: datetime) -> bool:
    try:
        await db.order_day_reminder_log.insert_one({"_id": key, "at": now.isoformat()})
        return True
    except DuplicateKeyError:
        return False


async def _send_email(biz: dict[str, Any], orders: list[dict[str, Any]], he: bool) -> bool:
    from .order_emails import _how, _phone, business_email
    from .order_texts import _money, order_no, owner_link
    from .orders import _email, _esc, _esc_ml
    to = await business_email(biz)
    if not to:
        return False
    n = len(orders)
    subject = (f"ההזמנות של היום: {n}" if he else f"Today's orders: {n}")
    rows = []
    for o in orders:
        head = " · ".join(x for x in (_time(o) or ("כל היום" if he else "Any time"), order_no(o)) if x)
        waiting = o.get("status") == "new"
        facts = " · ".join(x for x in (_how(o, he), _money(o, True)) if x)
        link = (f' · <a href="{_esc(owner_link(o))}">{"פתיחה" if he else "Open"}</a>') if o.get("owner_token") else ""
        rows.append(
            f'<div style="border-top:1px solid #E3E3E3;padding:10px 0;">'
            f'<p style="margin:0 0 4px;"><strong>{_esc(head)}</strong> · {_esc(o.get("customer_name") or "")}{_phone(o.get("customer_phone") or "")}</p>'
            f'<p dir="auto" style="margin:0 0 4px;">{_esc_ml(o.get("items") or "")}</p>'
            + (f'<p dir="auto" style="margin:0 0 4px;color:#666;">{_esc_ml(o["notes"])}</p>' if o.get("notes") else "")
            + f'<p style="margin:0;">{_esc(facts)}{link}</p>'
            + (f'<p style="margin:4px 0 0;color:#B45309;">{"עוד לא אושרה" if he else "Not confirmed yet"}</p>' if waiting else "")
            + "</div>")
    make = _totals(orders)
    intro = ((f'<div style="background:#F9FAFB;border-radius:10px;padding:10px 14px;margin:0 0 14px;">'
              f'<p style="margin:0 0 4px;"><strong>{"להכין היום" if he else "To make today"}</strong></p>'
              + "".join(f'<p dir="auto" style="margin:0;">{r["qty"]} × {_esc(r["name"])}</p>' for r in make) + "</div>")
             if make else "") + (f"<p>{'אלה ההזמנות שלך להיום:' if he else 'These are your orders for today:'}</p>")
    log = {"business_id": biz.get("_id"), "who": "business", "kind": "order_day", "label": subject}
    return await _email(to, subject, intro + "".join(rows), tag="order-day", lang="he" if he else "en", log=log,
                        button=("כל ההזמנות" if he else "See all orders", f"/dashboard?tab=orders&business={biz.get('_id')}"))


async def _send_text(biz: dict[str, Any], orders: list[dict[str, Any]], he: bool) -> bool:
    from .order_texts import _business_text_number, _frontend, _text, texts_on
    if not texts_on(biz):
        return False
    number = await _business_text_number(orders[0])
    if not number:
        return False
    times = ", ".join(f"{_time(o) or ''} {o.get('customer_name') or ''}".strip() for o in orders[:6])
    more = (f" ועוד {len(orders) - 6}" if he else f" and {len(orders) - 6} more") if len(orders) > 6 else ""
    # With the business, so an owner of two opens this one's orders, not the one picked last (dead-ends 6 Dec 2026).
    link = f"{_frontend()}/dashboard?tab=orders&business={biz.get('_id')}"
    body = (f"ההזמנות של היום ({len(orders)}): {times}{more}. הפרטים: {link}" if he
            else f"Today's orders ({len(orders)}): {times}{more}. Details: {link}")
    return await _text(number, body, biz_id=biz.get("_id"), who="business", kind="order_day", label=f"{len(orders)} orders")


async def run_once(now: Optional[datetime] = None) -> int:
    """One email (and text) per business with open orders due today. Returns how many went."""
    from .order_texts import _owner_he
    from .orders import OPEN_STATUSES
    now = now or datetime.now(UTC)
    local = now.astimezone(IL)
    if not (SEND_FROM_HOUR <= local.hour < 22):
        return 0
    today = local.date().isoformat()
    by_biz: dict[str, list[dict[str, Any]]] = {}
    async for o in db.store_orders.find({"status": {"$in": list(OPEN_STATUSES)},
                                         "needed_by": {"$gte": today, "$lte": today + "T23:59"}}):
        if o.get("business_id") and o.get("source") != "counter":   # sold over the counter: already made and gone
            by_biz.setdefault(o["business_id"], []).append(o)
    sent = 0
    for bid, orders in by_biz.items():
        biz = await db.businesses.find_one({"_id": bid}) or {}
        if not biz or not reminder_on(biz):
            continue
        orders.sort(key=lambda o: (_time(o) or "99", str(o.get("created_at") or "")))
        he = await _owner_he({"owner_user_id": biz.get("owner_user_id")})
        for channel, send in (("email", _send_email), ("text", _send_text)):
            key = f"{bid}:{today}:{channel}"
            if not await _claim(key, now):
                continue
            try:
                ok = await send(biz, orders, he)
            except Exception:  # noqa: BLE001 - one business must not stop the others
                logger.exception("[order-day] %s crashed business=%s", channel, bid)
                ok = False
            if ok:
                sent += 1
            else:
                # Not sent (switched off, no address, or a failure): the claim goes back, so a later pass
                # today tries again once it can. Nothing is sent twice: a sent claim is kept.
                await db.order_day_reminder_log.delete_one({"_id": key})
    return sent


async def order_day_reminders_loop() -> None:
    await asyncio.sleep(150)
    while True:
        try:
            n = await run_once()
            if n:
                logger.info("[order-day] sent %s", n)
        except Exception as e:  # noqa: BLE001 - one bad pass must not end the loop
            logger.warning("[order-day] pass failed: %s", e)
        await asyncio.sleep(LOOP_SECONDS)
