"""A business's own web address (Tzvi, 15 Oct 2026, from the Shopify list:
"a business can use its own domain, e.g. www.mybakery.co.il").

How a request on www.mybakery.co.il reaches the business's page:

  1. The domain is added to the frontend service on Railway, which gives
     two DNS records: a CNAME to route it and a TXT to prove ownership.
     Railway then issues the HTTPS certificate.
  2. The owner adds both records where they bought the domain.
  3. frontend/server.js asks `/marketplace/domains/{host}` which business
     the host belongs to and serves that business's page at "/", exactly
     as it does for <slug>.myisraelrental.com. Any other path goes to the
     main site. The page's API calls go to /api on the same host, which
     server.js proxies, so nothing cross-site is involved.

Step 1 is automatic when the backend has a Railway token
(RAILWAY_PROJECT_TOKEN, a project token for the production environment,
or RAILWAY_API_TOKEN). Without one, the request is saved, the site's
admins are emailed to add the domain in Railway, and the owner's page
says it is being set up. Either way "Check now" calls the domain's own
/api/health over HTTPS: only a 200 from our server, through a valid
certificate, marks it live.

The owner only (not staff): it changes where the business lives.
"""
from __future__ import annotations

import os
import re
from datetime import datetime
from typing import Any, Optional
from zoneinfo import ZoneInfo

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from pymongo.errors import DuplicateKeyError

from routes.deps import db, logger, verify_token
from utils.rate_limit import check_rate

router = APIRouter(prefix="/marketplace", tags=["marketplace"])
IL = ZoneInfo("Asia/Jerusalem")

RAILWAY_API = "https://backboard.railway.com/graphql/v2"
# The production frontend service ("My Israel Rental Frontend"). Railway
# sets RAILWAY_PROJECT_ID / RAILWAY_ENVIRONMENT_ID in every container.
_PROJECT = os.environ.get("RAILWAY_PROJECT_ID", "f8293b5e-79d6-4b60-8ed1-fd5ffc72ff0d")
_ENV = os.environ.get("RAILWAY_ENVIRONMENT_ID", "883ca4de-b069-4084-9777-9e7321ce09a3")
_FRONTEND = os.environ.get("RAILWAY_FRONTEND_SERVICE_ID", "87986381-12d7-4138-9783-0617a030995f")

_LABEL = r"(?!-)[a-z0-9-]{1,63}(?<!-)"
_DOMAIN = re.compile(rf"^(?:{_LABEL}\.)+[a-z]{{2,24}}$")
# Hosts that are already ours, or a platform's: never a business's domain.
_OURS = ("myisraelrental.com", "railway.app", "railway.com", "up.railway.app", "localhost")


def norm_domain(raw: str) -> str:
    d = (raw or "").strip().lower()
    d = re.sub(r"^[a-z]+://", "", d).split("/")[0].split("?")[0].split("#")[0]
    return re.sub(r":\d+$", "", d).rstrip(".")


def _check_domain(d: str) -> None:
    if len(d) > 253 or not _DOMAIN.match(d):
        raise HTTPException(status_code=422, detail="That does not look like a web address. Write it like www.mybakery.co.il")
    if any(d == o or d.endswith("." + o) for o in _OURS):
        raise HTTPException(status_code=422, detail="Use an address you own, not one of ours")


def _now() -> str:
    return datetime.now(IL).isoformat(timespec="seconds")


async def _owner_business(business_id: str, user: dict[str, Any]) -> dict[str, Any]:
    from utils.business_access import business_access
    return await business_access(db, business_id, user, None)


# ---------------------------------------------------------------------------
# Railway
# ---------------------------------------------------------------------------

def _railway_headers() -> Optional[dict[str, str]]:
    if os.environ.get("RAILWAY_PROJECT_TOKEN"):
        return {"Project-Access-Token": os.environ["RAILWAY_PROJECT_TOKEN"]}
    if os.environ.get("RAILWAY_API_TOKEN"):
        return {"Authorization": f"Bearer {os.environ['RAILWAY_API_TOKEN']}"}
    return None


async def _railway(query: str, variables: dict[str, Any]) -> dict[str, Any]:
    headers = _railway_headers()
    if not headers:
        raise RuntimeError("no Railway token")
    async with httpx.AsyncClient(timeout=20) as c:
        r = await c.post(RAILWAY_API, json={"query": query, "variables": variables}, headers=headers)
    body = r.json()
    if body.get("errors"):
        raise RuntimeError("; ".join(e.get("message", "") for e in body["errors"])[:300])
    return body["data"]


_STATUS = "status { verificationToken certificateStatus dnsRecords { hostlabel requiredValue currentValue status } }"


def _records(domain: str, status: dict[str, Any]) -> list[dict[str, Any]]:
    """What the owner adds at their DNS provider, from Railway's answer."""
    out = []
    for rec in status.get("dnsRecords") or []:
        host = rec.get("hostlabel") or "@"
        out.append({"type": "CNAME", "name": host, "value": rec.get("requiredValue"), "ok": rec.get("status") == "VALID"})
    if status.get("verificationToken"):
        host = (out[0]["name"] if out else "@")
        out.append({"type": "TXT", "name": "_railway-verify" + ("" if host == "@" else "." + host),
                    "value": status["verificationToken"], "ok": None})
    return out


async def _connect(domain: str) -> dict[str, Any]:
    data = await _railway(
        f"mutation c($input: CustomDomainCreateInput!) {{ customDomainCreate(input: $input) {{ id domain {_STATUS} }} }}",
        {"input": {"projectId": _PROJECT, "environmentId": _ENV, "serviceId": _FRONTEND, "domain": domain}})
    cd = data["customDomainCreate"]
    return {"railway_id": cd["id"], "records": _records(domain, cd.get("status") or {}),
            "certificate": (cd.get("status") or {}).get("certificateStatus")}


async def _refresh(railway_id: str, domain: str) -> dict[str, Any]:
    data = await _railway(f"query q($id: String!, $p: String!) {{ customDomain(id: $id, projectId: $p) {{ id {_STATUS} }} }}",
                          {"id": railway_id, "p": _PROJECT})
    st = (data.get("customDomain") or {}).get("status") or {}
    return {"records": _records(domain, st), "certificate": st.get("certificateStatus")}


async def _disconnect(railway_id: str) -> None:
    await _railway("mutation d($id: String!) { customDomainDelete(id: $id) }", {"id": railway_id})


async def _tell_admins(biz: dict[str, Any], domain: str) -> None:
    from .orders import _email, _esc
    async for a in db.users.find({"role": "admin"}, {"email": 1}).limit(5):
        await _email(a.get("email"), f"Connect a domain: {domain}",
                     f"<p>{_esc(biz.get('name'))} wants to use <b>{_esc(domain)}</b> for its page.</p>"
                     "<p>Add it to the frontend service in Railway (Settings, Networking, Custom domain). "
                     "The owner's dashboard shows the DNS records once it is added there.</p>",
                     tag="custom-domain-request")


# ---------------------------------------------------------------------------
# the owner's endpoints
# ---------------------------------------------------------------------------

def _out(biz: dict[str, Any]) -> dict[str, Any]:
    cd = biz.get("custom_domain") or {}
    return {"domain": cd.get("domain"), "status": cd.get("status"), "records": cd.get("records") or [],
            "checked_at": cd.get("checked_at"), "automatic": _railway_headers() is not None}


class DomainIn(BaseModel):
    domain: str = Field(..., min_length=4, max_length=260)


@router.get("/businesses/{business_id}/custom-domain")
async def get_domain(business_id: str, user=Depends(verify_token)):
    return _out(await _owner_business(business_id, user))


@router.put("/businesses/{business_id}/custom-domain")
async def set_domain(business_id: str, body: DomainIn, user=Depends(verify_token)):
    biz = await _owner_business(business_id, user)
    d = norm_domain(body.domain)
    _check_domain(d)
    return _out(await attach_domain(biz, d))


async def attach_domain(biz: dict[str, Any], d: str) -> dict[str, Any]:
    """Point domain d at this business: Railway when its token is set, else the admins are told."""
    business_id = biz["_id"]
    cur = biz.get("custom_domain") or {}
    if cur.get("domain") == d:
        return biz
    if cur.get("railway_id"):
        try:
            await _disconnect(cur["railway_id"])
        except Exception as e:  # the old one lingering in Railway is harmless
            logger.warning("[domains] could not remove %s: %s", cur.get("domain"), e)
    doc: dict[str, Any] = {"domain": d, "status": "setting_up", "records": [], "added_at": _now()}
    try:
        await db.businesses.update_one({"_id": business_id}, {"$set": {"custom_domain": doc, "custom_domain_host": d}})
    except DuplicateKeyError as exc:
        raise HTTPException(status_code=409, detail="Another business on the site already uses that address") from exc
    if _railway_headers():
        try:
            doc.update(await _connect(d), status="waiting_dns")
        except Exception as e:
            logger.warning("[domains] connect %s failed: %s", d, e)
            doc["status"] = "setting_up"
            await _tell_admins(biz, d)
    else:
        await _tell_admins(biz, d)
    await db.businesses.update_one({"_id": business_id}, {"$set": {"custom_domain": doc}})
    logger.info("[domains] business=%s domain=%s status=%s", business_id, d, doc["status"])
    return {**biz, "custom_domain": doc}


@router.post("/businesses/{business_id}/custom-domain/check")
async def check_domain(business_id: str, request: Request, user=Depends(verify_token)):
    check_rate(request, bucket="domain_check", limit=30, window_seconds=600)
    biz = await _owner_business(business_id, user)
    cd = biz.get("custom_domain") or {}
    if not cd.get("domain"):
        raise HTTPException(status_code=404, detail="No address set")
    if cd.get("railway_id") and _railway_headers():
        try:
            cd.update(await _refresh(cd["railway_id"], cd["domain"]))
        except Exception as e:
            logger.warning("[domains] refresh %s failed: %s", cd["domain"], e)
    cd["status"] = "live" if await reaches_us(cd["domain"]) else ("waiting_dns" if cd.get("records") else "setting_up")
    cd["checked_at"] = _now()
    await db.businesses.update_one({"_id": business_id}, {"$set": {"custom_domain": cd}})
    return _out({**biz, "custom_domain": cd})


async def reaches_us(domain: str) -> bool:
    """HTTPS to the domain answers with our health check: DNS, routing and
    the certificate are all in place."""
    try:
        async with httpx.AsyncClient(timeout=8, follow_redirects=False) as c:
            r = await c.get(f"https://{domain}/api/health")
        return r.status_code == 200 and "status" in r.text
    except Exception:
        return False


@router.delete("/businesses/{business_id}/custom-domain")
async def remove_domain(business_id: str, user=Depends(verify_token)):
    biz = await _owner_business(business_id, user)
    cd = biz.get("custom_domain") or {}
    if cd.get("railway_id") and _railway_headers():
        try:
            await _disconnect(cd["railway_id"])
        except Exception as e:
            logger.warning("[domains] could not remove %s: %s", cd.get("domain"), e)
    await db.businesses.update_one({"_id": business_id}, {"$unset": {"custom_domain": "", "custom_domain_host": ""}})
    return {"ok": True}


# ---------------------------------------------------------------------------
# a new address, bought through us (utils/openprovider.py)
# ---------------------------------------------------------------------------

def _split(q: str) -> tuple[str, list[str]]:
    """'My Bakery' -> ('mybakery', all endings); 'mybakery.co.il' -> co.il first."""
    from utils import openprovider
    q = norm_domain(q).removeprefix("www.")
    endings = list(openprovider.ENDINGS)
    for e in sorted(endings, key=len, reverse=True):
        if q.endswith("." + e):
            q = q[: -len(e) - 1]
            endings.remove(e)
            endings.insert(0, e)
            break
    name = re.sub(r"[^a-z0-9-]", "", q.split(".")[0]).strip("-")[:63]
    return name, endings


@router.get("/businesses/{business_id}/domain-search")
async def search_domains(business_id: str, q: str, request: Request, user=Depends(verify_token)):
    from utils import openprovider
    check_rate(request, bucket="domain_search", limit=40, window_seconds=600)
    await _owner_business(business_id, user)
    name, endings = _split(q)
    if len(name) < 2:
        raise HTTPException(status_code=422, detail="Type a name of at least 2 letters")
    if not openprovider.configured():
        raise HTTPException(status_code=503, detail="Address search is not switched on yet")
    try:
        return {"name": name, "results": await openprovider.check(name, endings)}
    except Exception as e:
        logger.warning("[domains] search %s failed: %s", name, e)
        raise HTTPException(status_code=502, detail="Could not check addresses right now. Try again in a minute.") from e


async def domain_quote(business_id: str, domain: str, user: dict[str, Any], contact: dict[str, Any] | None = None) -> dict[str, Any]:
    """The price of one free address, checked live, for the owner about to pay (payments.py).
    `contact` is whom it is registered to; checked here so a payment never meets a bad address."""
    from utils import openprovider
    biz = await _owner_business(business_id, user)
    try:
        openprovider.contact_body({k: str((contact or {}).get(k) or "") for k in ("name", "street", "city", "zipcode", "country", "phone", "email", "company")})
        if not all(str((contact or {}).get(k) or "").strip() for k in ("city", "zipcode", "phone", "email")):
            raise ValueError
    except (ValueError, KeyError) as exc:
        raise HTTPException(status_code=422, detail="Fill in the full name, street and house number, city, postcode, phone and email the address is registered to") from exc
    if not all(str(v).isascii() for v in (contact or {}).values()):
        raise HTTPException(status_code=422, detail="Write the details in English letters")
    name, endings = _split(domain)
    if len(name) < 2 or not openprovider.configured():
        raise HTTPException(status_code=422, detail="Choose an address from the search")
    hit = (await openprovider.check(name, endings[:1]))[0]
    if not hit["available"]:
        raise HTTPException(status_code=409, detail=f"{hit['domain']} was just taken. Pick another.")
    if biz.get("domain_request"):
        raise HTTPException(status_code=409, detail="You already have an address on the way")
    return hit


async def domain_paid(order: dict[str, Any]) -> None:
    """After PayPal takes the first year: save the request, then register the address in
    the owner's name and point www.<address> at their page. Registering spends the
    Openprovider balance, so it runs only with DOMAIN_AUTO_REGISTER=1; otherwise, or if
    any step fails, the admins are emailed to finish it by hand."""
    from utils import openprovider
    from .orders import _email, _esc
    m = order.get("metadata") or {}
    bid, domain = m.get("business_id"), m.get("domain")
    doc = {**(m.get("quote") or {}), "domain": domain, "requested_at": _now(), "paid": True,
           "order_id": order["id"], "amount": order["amount"], "by": order.get("user_id")}
    await db.businesses.update_one({"_id": bid}, {"$set": {"domain_request": doc}})
    biz = await db.businesses.find_one({"_id": bid}) or {"_id": bid}
    problem = "automatic registration is switched off (DOMAIN_AUTO_REGISTER)"
    if os.environ.get("DOMAIN_AUTO_REGISTER") == "1":
        try:
            # Railway first: its answer holds the records the new zone needs.
            biz = await attach_domain(biz, f"www.{domain}")
            recs = (biz.get("custom_domain") or {}).get("records") or []
            if not recs:
                raise RuntimeError("Railway gave no DNS records (is RAILWAY_TOKEN set?)")
            doc.update(await openprovider.register(domain, m.get("contact") or {}, recs), registered_at=_now())
            await db.businesses.update_one({"_id": bid}, {"$set": {"domain_request": doc}})
            logger.info("[domains] business=%s registered %s", bid, domain)
            return
        except Exception as e:  # the money is taken: a person finishes it
            logger.exception("[domains] auto-register %s failed", domain)
            problem = f"automatic registration failed: {_esc(str(e))[:300]}"
    async for a in db.users.find({"role": "admin"}, {"email": 1}).limit(5):
        await _email(a.get("email"), f"Paid: register {domain}",
                     f"<p>{_esc(biz.get('name'))} paid <b>${order['amount']}</b> for <b>{_esc(domain)}</b> "
                     f"(order {order['id']}). Not done yet: {problem}.</p>"
                     "<p>Register it in Openprovider in the business's name (details in the order's metadata.contact), "
                     "then connect www." + _esc(domain) + " from the owner's dashboard.</p>",
                     tag="domain-request")
    logger.info("[domains] business=%s paid for %s, left for an admin", bid, domain)


# ---------------------------------------------------------------------------
# renewals: registered for a year with auto-renew off, so the owner pays each year
# ---------------------------------------------------------------------------

RENEW_OPENS_DAYS = 60   # the Renew button appears this long before the expiry day
RENEW_GRACE_DAYS = 30   # after expiry, still renewed at the normal price; later, a restore fee (an admin)
REMIND_DAYS = (30, 7, 1, 0, -7, -25)  # emails to the owner, days before (negative: after) expiry


def _days_left(req: dict[str, Any], today: datetime | None = None) -> int | None:
    if not req.get("expires"):
        return None
    end = datetime.fromisoformat(req["expires"]).date()
    return (end - (today or datetime.now(IL)).date()).days


async def renewal_quote(business_id: str, user: dict[str, Any]) -> tuple[dict[str, Any], float]:
    """The address on the way to renew and its price for one more year (payments.py)."""
    from utils import openprovider
    biz = await _owner_business(business_id, user)
    req = biz.get("domain_request") or {}
    left = _days_left(req)
    if not req.get("op_id") or left is None:
        raise HTTPException(status_code=409, detail="This address isn't ready to renew yet")
    if left > RENEW_OPENS_DAYS:
        raise HTTPException(status_code=409, detail=f"Renewing opens {RENEW_OPENS_DAYS} days before {req['expires']}")
    if left < -RENEW_GRACE_DAYS:
        raise HTTPException(status_code=409, detail="This address expired too long ago to renew here. Write to us and we'll restore it.")
    price = await openprovider.renew_price(req["domain"])
    if price is None:
        raise HTTPException(status_code=502, detail="Could not read the price right now. Try again in a minute.")
    return req, price


async def domain_renewed(order: dict[str, Any]) -> None:
    """After PayPal takes the year: renew at Openprovider; if that fails, the admins finish it."""
    from utils import openprovider
    from .orders import _email, _esc
    bid = (order.get("metadata") or {}).get("business_id")
    biz = await db.businesses.find_one({"_id": bid}) or {}
    req = biz.get("domain_request") or {}
    try:
        new_end = await openprovider.renew(req["op_id"], req["domain"])
        await db.businesses.update_one({"_id": bid}, {
            "$set": {"domain_request.expires": new_end or req.get("expires"), "domain_request.reminded": []},
            "$push": {"domain_request.renewals": {"order_id": order["id"], "amount": order["amount"], "at": _now()}}})
        logger.info("[domains] business=%s renewed %s to %s", bid, req.get("domain"), new_end)
        return
    except Exception as e:  # the money is taken: a person finishes it
        logger.exception("[domains] renew %s failed", req.get("domain"))
        problem = _esc(str(e))[:300]
    async for a in db.users.find({"role": "admin"}, {"email": 1}).limit(5):
        await _email(a.get("email"), f"Paid: renew {req.get('domain')}",
                     f"<p>{_esc(biz.get('name'))} paid <b>${order['amount']}</b> to renew <b>{_esc(req.get('domain'))}</b> "
                     f"(order {order['id']}, expires {req.get('expires')}). Automatic renewal failed: {problem}.</p>"
                     "<p>Renew it for one year in Openprovider and set the new expiry on the business's domain_request.</p>",
                     tag="domain-renewal")


async def renewal_reminders_once(today: datetime | None = None) -> int:
    """Email each owner as their address nears expiry (REMIND_DAYS), once per step."""
    from utils import openprovider
    from .orders import _email, _esc, _frontend_url
    sent = 0
    async for biz in db.businesses.find({"domain_request.op_id": {"$exists": True}},
                                        {"name": 1, "owner_user_id": 1, "domain_request": 1}):
        req = biz["domain_request"]
        if not req.get("expires"):  # registered while the registry was still busy
            req["expires"] = None
            try:
                req["expires"] = await openprovider.expiry(req["op_id"])
            except Exception as e:  # noqa: BLE001
                logger.warning("[domains] expiry of %s: %s", req.get("domain"), e)
            if not req["expires"]:
                continue
            await db.businesses.update_one({"_id": biz["_id"]}, {"$set": {"domain_request.expires": req["expires"]}})
        left = _days_left(req, today)
        due = [d for d in REMIND_DAYS if left <= d and d not in (req.get("reminded") or [])]
        if not due:
            continue
        step = min(due)  # one email, the latest step reached; the earlier ones are skipped
        owner = await db.users.find_one({"id": biz.get("owner_user_id")}, {"email": 1}) or {}
        d, price = _esc(req["domain"]), req.get("yearly")
        when = (f"expires in {left} day{'s' if left != 1 else ''}, on {req['expires']}" if left > 0
                else "expires today" if left == 0 else f"expired on {req['expires']}. You can still renew it for {RENEW_GRACE_DAYS + left} more days")
        ok = await _email(owner.get("email"), f"{req['domain']} {'expires soon' if left >= 0 else 'has expired'}",
                          f"<p>Your address <b>{d}</b> {when}.</p>"
                          f"<p>Renew it for another year{f' for ${price}' if price else ''} so your page keeps opening on it.</p>",
                          tag="domain-renewal-reminder",
                          button=("Renew now", f"{_frontend_url()}/dashboard?tab=web-address&biz={biz['_id']}"))
        await db.businesses.update_one({"_id": biz["_id"]}, {"$set": {"domain_request.reminded": [*(req.get("reminded") or []), *due]}})
        sent += bool(ok)
    return sent


async def balance_alert_once() -> bool:
    """Email the admins when the Openprovider balance drops under DOMAIN_BALANCE_ALERT_USD (default 30), so a
    paid registration or renewal never fails for want of money. Once per drop: again only if it falls further,
    and afresh after it was topped up."""
    from utils import openprovider
    if not openprovider.configured():
        return False
    left = await openprovider.balance()
    floor = float(os.environ.get("DOMAIN_BALANCE_ALERT_USD") or 30)
    seen = await db.app_flags.find_one({"_id": "openprovider_balance"}) or {}
    if left >= floor:
        if seen.get("alerted") is not None:
            await db.app_flags.update_one({"_id": "openprovider_balance"}, {"$set": {"alerted": None}})
        return False
    if seen.get("alerted") is not None and left >= seen["alerted"]:
        return False
    from .orders import _email
    async for a in db.users.find({"role": "admin"}, {"email": 1}).limit(5):
        await _email(a.get("email"), f"Openprovider balance low: ${left:.2f}",
                     f"<p>The domain account has <b>${left:.2f}</b> left, under the ${floor:.0f} alert line. "
                     "Paid web addresses are registered and renewed from it; add money before the next one.</p>",
                     tag="domain-balance", button=("Add money in Openprovider", "https://cp.openprovider.eu/"))
    await db.app_flags.update_one({"_id": "openprovider_balance"}, {"$set": {"alerted": left, "at": _now()}}, upsert=True)
    logger.warning("[domains] Openprovider balance low: %.2f", left)
    return True


async def domains_live_once() -> int:
    """Mark an address "live" once it opens their page, and tell the owner. Before this, only
    the owner's own "check" button did, so an address we registered never showed as working."""
    from .orders import _email, _esc
    n = 0
    async for biz in db.businesses.find({"custom_domain.domain": {"$exists": True}, "custom_domain.status": {"$ne": "live"}},
                                        {"name": 1, "owner_user_id": 1, "custom_domain": 1}):
        cd = biz["custom_domain"]
        if not await reaches_us(cd["domain"]):
            continue
        await db.businesses.update_one({"_id": biz["_id"]}, {"$set": {"custom_domain.status": "live", "custom_domain.checked_at": _now()}})
        owner = await db.users.find_one({"id": biz.get("owner_user_id")}, {"email": 1}) or {}
        await _email(owner.get("email"), f"{cd['domain']} now opens your page",
                     f"<p>Your page is live at <b>{_esc(cd['domain'])}</b>. Your ads, QR code and share link now show it too.</p>",
                     tag="domain-live", button=("Open your page", f"https://{cd['domain']}/"))
        n += 1
    return n


async def renewal_reminders_loop() -> None:
    import asyncio
    await asyncio.sleep(300)
    while True:
        try:
            await balance_alert_once()
        except Exception as e:  # noqa: BLE001  (Openprovider down: the rest still runs)
            logger.warning("[domains] balance check failed: %s", e)
        try:
            if await domains_live_once():
                logger.info("[domains] an address went live")
            n = await renewal_reminders_once()
            if n:
                logger.info("[domains] renewal reminders sent: %s", n)
        except Exception as e:  # noqa: BLE001
            logger.warning("[domains] renewal reminders failed: %s", e)
        await asyncio.sleep(3600)  # hourly: a new address shows as live soon after it works


@router.get("/businesses/{business_id}/domain-request")
async def get_domain_request(business_id: str, user=Depends(verify_token)):
    biz = await _owner_business(business_id, user)
    return {"domain_request": biz.get("domain_request")}


# ---------------------------------------------------------------------------
# which business a host belongs to (frontend/server.js)
# ---------------------------------------------------------------------------

@router.get("/domains/{host}")
async def resolve_domain(host: str, request: Request):
    check_rate(request, bucket="domain_resolve", limit=600, window_seconds=60)
    biz = await db.businesses.find_one({"custom_domain_host": norm_domain(host), "active": {"$ne": False}}, {"slug": 1})
    if not biz or not biz.get("slug"):
        raise HTTPException(status_code=404, detail="Not a business address")
    return {"slug": biz["slug"]}


async def ensure_domain_indexes() -> None:
    await db.businesses.create_index("custom_domain_host", unique=True, sparse=True)
