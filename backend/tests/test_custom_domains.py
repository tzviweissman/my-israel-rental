"""A business's own domain (custom_domains.py): owner-only, checked and
normalised, one business per domain, resolvable by host for
frontend/server.js, removable. No Railway token locally, so a new domain
waits as "setting_up" (the admins are told), and the live check fails.

Runs against the live local API (see backend/tests/.env.test).
"""
import os
from datetime import UTC, datetime

import requests

BASE = os.environ.get("TEST_API_BASE", "http://localhost:8001/api")


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


def _owner(tag):
    stamp = datetime.now(UTC).strftime("%H%M%S%f")
    r = requests.post(f"{BASE}/auth/register", json={
        "email": f"{tag}-{stamp}@example.com", "password": f"Pw-{stamp}-ok1", "name": f"{tag} owner", "role": "owner",
    }, timeout=30)
    assert r.status_code in (200, 201), r.text
    return r.json()["token"]


def test_own_domain_lifecycle():
    stamp = datetime.now(UTC).strftime("%H%M%S%f")
    owner = _owner("domain")
    biz = requests.post(f"{BASE}/marketplace/businesses", json={"name": f"TEST_domain shop {stamp}"}, headers=_auth(owner), timeout=30).json()
    url = f"{BASE}/marketplace/businesses/{biz['id']}/custom-domain"
    domain = f"www.test-{stamp}.co.il"

    assert requests.get(url, headers=_auth(owner), timeout=30).json()["domain"] is None
    for bad in ("not a domain", "shop.myisraelrental.com", "x.up.railway.app"):
        assert requests.put(url, json={"domain": bad}, headers=_auth(owner), timeout=30).status_code == 422, bad
    stranger = _owner("domain-stranger")
    assert requests.put(url, json={"domain": domain}, headers=_auth(stranger), timeout=30).status_code == 403

    r = requests.put(url, json={"domain": f"https://{domain.upper()}/"}, headers=_auth(owner), timeout=30)
    assert r.status_code == 200, r.text
    assert r.json()["domain"] == domain and r.json()["status"] == "setting_up"

    res = requests.get(f"{BASE}/marketplace/domains/{domain}", timeout=30)
    assert res.status_code == 200 and res.json()["slug"] == biz["slug"]
    assert requests.get(f"{BASE}/marketplace/domains/www.nobody-{stamp}.com", timeout=30).status_code == 404

    other = requests.post(f"{BASE}/marketplace/businesses", json={"name": f"TEST_domain other {stamp}"}, headers=_auth(stranger), timeout=30).json()
    taken = requests.put(f"{BASE}/marketplace/businesses/{other['id']}/custom-domain", json={"domain": domain}, headers=_auth(stranger), timeout=30)
    assert taken.status_code == 409

    chk = requests.post(f"{url}/check", headers=_auth(owner), timeout=30).json()
    assert chk["status"] == "setting_up" and chk["checked_at"]

    assert requests.delete(url, headers=_auth(owner), timeout=30).status_code == 200
    assert requests.get(f"{BASE}/marketplace/domains/{domain}", timeout=30).status_code == 404


def test_domain_payment():
    """Buying an address: only the owner can start a payment, and once PayPal
    takes it the request is saved as paid (payments.py product "domain")."""
    import asyncio
    stamp = datetime.now(UTC).strftime("%H%M%S%f")
    owner = _owner("domain-pay")
    biz = requests.post(f"{BASE}/marketplace/businesses", json={"name": f"TEST_domain pay {stamp}"}, headers=_auth(owner), timeout=30).json()
    contact = {"name": "Dana Levi", "street": "Herzl 12", "city": "Haifa", "zipcode": "3100000", "country": "IL",
               "phone": "054-1234567", "email": "dana@example.com"}
    order = {"product_type": "domain", "metadata": {"business_id": biz["id"], "domain": f"test-{stamp}.com", "contact": contact}}
    # Details the registry can't use are refused before any payment.
    for bad in ({"street": "Herzl"}, {"city": "חיפה"}, {"phone": ""}):
        r = requests.post(f"{BASE}/payments/orders", json={**order, "metadata": {**order["metadata"], "contact": {**contact, **bad}}},
                          headers=_auth(owner), timeout=30)
        assert r.status_code == 422, (bad, r.text)
    stranger = _owner("domain-pay-stranger")
    assert requests.post(f"{BASE}/payments/orders", json=order, headers=_auth(stranger), timeout=30).status_code == 403

    from routes.deps import db
    from routes.payments import _finalize_captured_order

    async def paid():
        oid = f"test-domain-{stamp}"
        await db.orders.insert_one({"id": oid, "paypal_order_id": "x", "user_id": "u", "product_type": "domain",
                                    "metadata": {**order["metadata"], "quote": {"first_year": 9.99}}, "amount": 9.99,
                                    "currency": "USD", "description": "test", "status": "created"})
        await _finalize_captured_order(oid, {})
        b = await db.businesses.find_one({"_id": biz["id"]}, {"domain_request": 1})
        await db.orders.delete_one({"id": oid})
        return b["domain_request"]

    req = asyncio.run(paid())
    assert req["paid"] and req["domain"] == f"test-{stamp}.com" and req["amount"] == 9.99
    # A second address can't be bought while one is on the way.
    assert requests.post(f"{BASE}/payments/orders", json=order, headers=_auth(owner), timeout=30).status_code == 409


def test_domain_auto_register(monkeypatch):
    """With DOMAIN_AUTO_REGISTER=1 a paid address is connected on Railway, then registered with
    Railway's records in its zone; if registering fails the money stays recorded for an admin.
    Openprovider and Railway are stood in for: a real run spends the balance."""
    import asyncio
    from routes.deps import db
    from routes.marketplace import custom_domains as cd
    from utils import openprovider
    stamp = datetime.now(UTC).strftime("%H%M%S%f")
    owner = _owner("domain-auto")
    biz = requests.post(f"{BASE}/marketplace/businesses", json={"name": f"TEST_domain auto {stamp}"}, headers=_auth(owner), timeout=30).json()
    seen = {}

    async def attach(b, d):
        seen["attached"] = d
        return {**b, "custom_domain": {"domain": d, "records": [{"type": "CNAME", "name": "www", "value": "x.up.railway.app"}]}}

    async def register(domain, contact, records):
        if seen.get("fail"):
            raise RuntimeError("registry said no")
        seen.update(domain=domain, contact=contact, records=records)
        return {"owner_handle": "AB1-US", "op_id": 7}

    monkeypatch.setenv("DOMAIN_AUTO_REGISTER", "1")
    monkeypatch.setattr(cd, "attach_domain", attach)
    monkeypatch.setattr(openprovider, "register", register)
    order = {"id": f"o-{stamp}", "amount": 9.99, "user_id": "u", "metadata": {"business_id": biz["id"], "domain": f"t-{stamp}.com",
             "contact": {"name": "Dana Levi"}, "quote": {"first_year": 9.99}}}

    async def run():
        out = []
        for fail in (False, True):
            seen["fail"] = fail
            await cd.domain_paid(order)
            out.append((await db.businesses.find_one({"_id": biz["id"]}, {"domain_request": 1}))["domain_request"])
        return out

    ok, failed = asyncio.run(run())
    assert seen["attached"] == f"www.t-{stamp}.com" and seen["records"][0]["name"] == "www"
    assert seen["contact"]["name"] == "Dana Levi" and ok["owner_handle"] == "AB1-US" and ok["registered_at"]
    assert failed["paid"] and "registered_at" not in failed


def test_domain_renewal(monkeypatch):
    """Each year the owner pays again: renewing opens 60 days before expiry and closes 30 after,
    a paid renewal moves the expiry on, and the owner is emailed once per reminder step.
    Openprovider and email are stood in for."""
    import asyncio
    from datetime import timedelta

    from fastapi import HTTPException

    from routes.deps import db
    from routes.marketplace import custom_domains as cd
    from routes.marketplace import orders
    from utils import openprovider
    stamp = datetime.now(UTC).strftime("%H%M%S%f")
    token = _owner("domain-renew")
    me = requests.get(f"{BASE}/auth/me", headers=_auth(token), timeout=30).json()
    biz = requests.post(f"{BASE}/marketplace/businesses", json={"name": f"TEST_domain renew {stamp}"}, headers=_auth(token), timeout=30).json()
    user = {"user_id": me["id"], "role": "owner"}
    mails, renewed = [], []

    async def email(to, subject, html, **kw):
        mails.append(subject)
        return True

    async def renew(op_id, domain):
        renewed.append(domain)
        return "2028-01-01"

    async def price(domain):
        return 14.99

    monkeypatch.setattr(orders, "_email", email)
    monkeypatch.setattr(openprovider, "renew", renew)
    monkeypatch.setattr(openprovider, "renew_price", price)

    async def no_expiry(op_id):
        return None

    monkeypatch.setattr(openprovider, "expiry", no_expiry)  # other test businesses with no date yet
    day = lambda n: (datetime.now(cd.IL) + timedelta(days=n)).date().isoformat()  # noqa: E731

    async def run():
        out = {}
        for left, key in ((90, "early"), (20, "open"), (-40, "late")):
            await db.businesses.update_one({"_id": biz["id"]}, {"$set": {"domain_request": {
                "domain": f"t-{stamp}.com", "op_id": 1, "expires": day(left), "yearly": 14.99, "reminded": []}}})
            try:
                out[key] = (await cd.renewal_quote(biz["id"], user))[1]
            except HTTPException as e:
                out[key] = e.status_code
        # 20 days left: one email (the 30-day step), none on a second pass the same day.
        await db.businesses.update_one({"_id": biz["id"]}, {"$set": {"domain_request.expires": day(20), "domain_request.reminded": []}})
        out["mails"] = [await cd.renewal_reminders_once(), await cd.renewal_reminders_once()]
        await cd.domain_renewed({"id": f"r-{stamp}", "amount": 14.99, "metadata": {"business_id": biz["id"]}})
        out["req"] = (await db.businesses.find_one({"_id": biz["id"]}, {"domain_request": 1}))["domain_request"]
        await db.businesses.update_one({"_id": biz["id"]}, {"$unset": {"domain_request": 1}})
        return out

    out = asyncio.run(run())
    assert out["early"] == 409 and out["open"] == 14.99 and out["late"] == 409, out
    mine = [m for m in mails if f"t-{stamp}.com" in m]  # earlier runs' test businesses may get theirs too
    assert out["mails"][1] == 0 and len(mine) == 1 and "expires soon" in mine[0]
    assert renewed == [f"t-{stamp}.com"] and out["req"]["expires"] == "2028-01-01" and out["req"]["reminded"] == []
    assert out["req"]["renewals"][0]["amount"] == 14.99


def test_own_address_everywhere(monkeypatch):
    """Once a business's own address works, its short link opens there (visits still counted),
    the dashboard is told the host, and an address is marked live by the hourly check."""
    import asyncio

    from routes import short_links as sl
    from routes.deps import db
    from routes.marketplace import custom_domains as cd
    from routes.marketplace import orders
    stamp = datetime.now(UTC).strftime("%H%M%S%f")
    token = _owner("domain-own")
    biz = requests.post(f"{BASE}/marketplace/businesses", json={"name": f"TEST_domain own {stamp}"}, headers=_auth(token), timeout=30).json()
    host = f"www.own-{stamp}.co.il"
    mails = []

    async def email(to, subject, html, **kw):
        mails.append(subject)
        return True

    async def reaches(domain):
        return domain == host

    monkeypatch.setattr(orders, "_email", email)
    monkeypatch.setattr(cd, "reaches_us", reaches)

    async def run():
        link = await sl.ensure_short_link("business", biz["id"], "u")
        before = (await sl._pub(link))["host"], await sl._destination(link)
        await db.businesses.update_one({"_id": biz["id"]}, {"$set": {"custom_domain": {"domain": host, "status": "waiting_dns"}, "custom_domain_host": host}})
        mid = (await sl._pub(link))["host"]
        went = await cd.domains_live_once()
        after = (await sl._pub(link))["host"], await sl._destination(link)
        await db.businesses.update_one({"_id": biz["id"]}, {"$unset": {"custom_domain": 1, "custom_domain_host": 1}})
        return before, mid, went, after

    before, mid, went, after = asyncio.run(run())
    assert before[0] is None and before[1].endswith(f"/business/{biz['id']}?src=qr")
    assert mid is None  # set but not opening their page yet: links stay on our site
    assert went >= 1 and any(host in m for m in mails)
    assert after == (host, f"https://{host}/?src=qr")


def test_balance_alert(monkeypatch):
    """Admins hear once when the Openprovider balance drops under the line, again only if it falls
    further, and afresh after a top-up."""
    import asyncio

    from routes.deps import db
    from routes.marketplace import custom_domains as cd
    from routes.marketplace import orders
    from utils import openprovider
    mails, left = [], {"v": 50.0}

    async def email(to, subject, html, **kw):
        mails.append(subject)
        return True

    async def balance():
        return left["v"]

    monkeypatch.setattr(orders, "_email", email)
    monkeypatch.setattr(openprovider, "balance", balance)
    monkeypatch.setattr(openprovider, "configured", lambda: True)
    monkeypatch.setenv("DOMAIN_BALANCE_ALERT_USD", "30")

    async def run():
        await db.app_flags.delete_one({"_id": "openprovider_balance"})
        out = []
        for v in (50, 20, 20, 25, 10, 60, 20):
            left["v"] = v
            out.append(await cd.balance_alert_once())
        await db.app_flags.delete_one({"_id": "openprovider_balance"})
        return out

    # fine, low (alert), same, a little up (quiet), lower (alert), topped up, low again (alert)
    assert asyncio.run(run()) == [False, True, False, False, True, False, True]
    assert mails and all("balance low" in m for m in mails)
