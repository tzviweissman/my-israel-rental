"""The morning list of the day's orders to the business (routes/marketplace/order_day_reminders.py).

Writes marked test rows into the LOCAL dev database (never Atlas) and removes
them after. The pass is run with a chosen "now"; the email and text senders are
replaced, so nothing leaves the machine.
"""
import asyncio
import os
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pymongo import MongoClient  # noqa: E402

LOCAL = any(h in os.environ.get("MONGO_URL", "") for h in ("localhost", "127.0.0.1"))
pytestmark = pytest.mark.skipif(not LOCAL, reason="needs the local MongoDB")
MARKER = "_order_day_test"
IL = ZoneInfo("Asia/Jerusalem")
DAY = "2031-05-06"


def _db():
    return MongoClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]


def _clean(db):
    db.businesses.delete_many({"marker": MARKER})
    db.store_orders.delete_many({"marker": MARKER})
    db.order_day_reminder_log.delete_many({"_id": {"$regex": f"^{MARKER}"}})


@pytest.fixture()
def seeded():
    db = _db()
    _clean(db)
    db.businesses.insert_one({"_id": f"{MARKER}-biz", "marker": MARKER, "slug": "order-day-test-bakery", "name": "Day Bakery", "owner_user_id": f"{MARKER}-u",
                              "order_settings": {"text_on": True, "text_number": "0501234567", "email_to": "bakery@example.test"}})
    db.businesses.insert_one({"_id": f"{MARKER}-off", "marker": MARKER, "slug": "order-day-test-quiet", "name": "Quiet", "owner_user_id": f"{MARKER}-u",
                              "order_settings": {"day_reminder": False}})
    rows = [("a", f"{MARKER}-biz", f"{DAY}T11:00", "new", "Avi"), ("b", f"{MARKER}-biz", f"{DAY}T09:30", "preparing", "Dana"),
            ("c", f"{MARKER}-biz", DAY, "ready", "Noa"), ("d", f"{MARKER}-biz", f"{DAY}T10:00", "cancelled", "Gone"),
            ("e", f"{MARKER}-biz", "2031-05-07T09:00", "new", "Tomorrow"), ("f", f"{MARKER}-off", f"{DAY}T09:00", "new", "Off")]
    for k, b, nb, st, who in rows:
        db.store_orders.insert_one({"_id": f"{MARKER}-{k}", "marker": MARKER, "business_id": b, "needed_by": nb, "status": st,
                                    "customer_name": who, "items": "2 x Challah", "lines": [{"name": "Challah", "qty": 2}], "owner_token": f"tok-{k}", "total": 50, "currency": "ILS"})
    yield db
    _clean(db)


def test_morning_list(seeded, monkeypatch):
    from routes.marketplace import order_day_reminders as odr, order_texts, orders
    emails, texts = [], []

    async def fake_email(to, subject, html, **kw):
        emails.append((to, subject, html))
        return True

    async def fake_text(to, body, **kw):
        texts.append((to, body))
        return True
    monkeypatch.setattr(orders, "_email", fake_email)
    monkeypatch.setattr(order_texts, "_text", fake_text)

    async def go(now):
        return await odr.run_once(now)
    # The claim keys start with the business id, which carries the marker, so cleanup finds them.
    loop = asyncio.new_event_loop()
    try:
        assert loop.run_until_complete(go(datetime(2031, 5, 6, 6, 30, tzinfo=IL))) == 0      # before 7:00: nothing
        assert loop.run_until_complete(go(datetime(2031, 5, 6, 7, 5, tzinfo=IL))) == 2       # one email, one text
        assert loop.run_until_complete(go(datetime(2031, 5, 6, 7, 20, tzinfo=IL))) == 0      # never twice
    finally:
        loop.close()
    assert len(emails) == 1 and emails[0][0] == "bakery@example.test"
    html = emails[0][2]
    # open orders of that day only, earliest first, an all-day order last; not cancelled, not tomorrow, not the switched-off business
    assert html.index("Dana") < html.index("Avi") < html.index("Noa")
    assert "Gone" not in html and "Tomorrow" not in html and "Off" not in html
    assert "To make today" in html and "6 × Challah" in html   # three open orders of 2
    assert "Not confirmed yet" in html and "tok-a" in html
    assert len(texts) == 1 and "(3)" in texts[0][1] and "09:30 Dana" in texts[0][1]
