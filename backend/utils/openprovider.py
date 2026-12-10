"""Openprovider, the domain reseller (docs/selling-domains-plan.md).

Login is OPENPROVIDER_USERNAME / OPENPROVIDER_PASSWORD in backend/.env (on
Railway too). Checking names and reading prices is free; only register()
spends the account balance, and only after the owner has paid (payments.py).
"""
from __future__ import annotations

import asyncio
import math
import os
import re
import time
from typing import Any

import httpx

API = "https://api.openprovider.eu/v1beta"
# The endings offered first, in this order (plan: a short list, "more" later).
ENDINGS = ["co.il", "com", "co", "app", "shop", "net"]

_token: dict[str, Any] = {"value": None, "at": 0.0}
_renew: dict[str, tuple[float, float]] = {}  # ending -> (price, fetched at)
_DAY = 86400


def configured() -> bool:
    return bool(os.environ.get("OPENPROVIDER_USERNAME") and os.environ.get("OPENPROVIDER_PASSWORD"))


def our_price(cost: float) -> float:
    """What the owner pays a year: our cost plus DOMAIN_MARGIN_USD, rounded up to .99.
    ponytail: one flat margin for every ending; per-ending prices once Tzvi sets them."""
    margin = float(os.environ.get("DOMAIN_MARGIN_USD") or 0)
    return round(math.ceil(cost + margin + 0.01) - 0.01, 2)  # never below cost: 56 -> 56.99


async def _call(c: httpx.AsyncClient, method: str, path: str, **kw) -> dict[str, Any]:
    # A token lasts 48 hours; renew after 24.
    if not _token["value"] or time.time() - _token["at"] > _DAY:
        r = await c.post(f"{API}/auth/login", json={"username": os.environ["OPENPROVIDER_USERNAME"],
                                                   "password": os.environ["OPENPROVIDER_PASSWORD"]})
        r.raise_for_status()
        _token.update(value=r.json()["data"]["token"], at=time.time())
    r = await c.request(method, f"{API}{path}", headers={"Authorization": f"Bearer {_token['value']}"}, **kw)
    if r.status_code == 401:  # token revoked early: log in again next time
        _token["value"] = None
    r.raise_for_status()
    return r.json().get("data") or {}


async def _renew_price(c: httpx.AsyncClient, ending: str) -> float | None:
    # Priced on a random name: short dictionary names like "example" come back premium-priced.
    hit = _renew.get(ending)
    if hit and time.time() - hit[1] < _DAY:
        return hit[0]
    try:
        d = await _call(c, "GET", "/domains/prices", params={"domain.name": "zq7rk2mp9xw4", "domain.extension": ending, "operation": "renew"})
        price = float(d["price"]["reseller"]["price"])
    except Exception:
        return None
    _renew[ending] = (price, time.time())
    return price


async def check(name: str, endings: list[str]) -> list[dict[str, Any]]:
    """Each name.ending: free or taken, and our first-year and yearly price (USD)."""
    async with httpx.AsyncClient(timeout=20) as c:
        d = await _call(c, "POST", "/domains/check", json={
            "domains": [{"name": name, "extension": e} for e in endings], "with_price": True})
        by = {r["domain"]: r for r in d.get("results") or []}
        renews = await asyncio.gather(*(_renew_price(c, e) for e in endings))  # cached a day; first search fetches all at once
        out = []
        for e, renew in zip(endings, renews):
            r = by.get(f"{name}.{e}") or {}
            first = ((r.get("price") or {}).get("reseller") or {}).get("price")
            out.append({
                "domain": f"{name}.{e}",
                "available": r.get("status") == "free" and not r.get("is_premium"),
                "first_year": our_price(float(first)) if first is not None else None,
                "yearly": our_price(renew) if renew is not None else None,
                "currency": "USD",
            })
        return out


CALLING = {"IL": "+972", "US": "+1"}


def contact_body(ct: dict[str, Any]) -> dict[str, Any]:
    """The owner's details as Openprovider wants a contact (POST /customers)."""
    first, _, last = ct["name"].strip().rpartition(" ")
    m = re.match(r"^(.*?)[\s,]*(\d+\S*)$", ct["street"].strip())
    if not first or not m or not m.group(1):
        raise ValueError("name or street")
    digits = re.sub(r"\D", "", ct["phone"])
    cc = CALLING[ct["country"]]
    digits = digits.removeprefix(cc[1:]).lstrip("0")
    return {"name": {"first_name": first, "last_name": last},
            "address": {"street": m.group(1), "number": m.group(2), "zipcode": ct["zipcode"].strip(),
                        "city": ct["city"].strip(), "country": ct["country"]},
            "phone": {"country_code": cc, "area_code": digits[:2], "subscriber_number": digits[2:]},
            "email": ct["email"].strip(), **({"company_name": ct["company"]} if ct.get("company") else {})}


async def register(domain: str, contact: dict[str, Any], records: list[dict[str, Any]]) -> dict[str, Any]:
    """Spends the balance: a contact in the owner's name, the domain for one year on
    Openprovider's name servers, and a zone holding `records` (relative names like "www").
    Our own handle (OPENPROVIDER_HANDLE) is the admin, tech and billing contact."""
    name, _, ext = domain.partition(".")
    ours = os.environ["OPENPROVIDER_HANDLE"]
    async with httpx.AsyncClient(timeout=60) as c:
        owner = (await _call(c, "POST", "/customers", json=contact_body(contact)))["handle"]
        d = await _call(c, "POST", "/domains", json={
            "domain": {"name": name, "extension": ext}, "period": 1, "owner_handle": owner, "admin_handle": ours,
            "tech_handle": ours, "billing_handle": ours, "ns_group": "dns-openprovider", "autorenew": "off"})
        await _call(c, "POST", "/dns/zones", json={"domain": {"name": name, "extension": ext}, "type": "master",
                                                   "records": [{"name": r["name"], "type": r["type"], "value": r["value"], "ttl": 900} for r in records]})
    return {"owner_handle": owner, "op_id": d.get("id"), "op_status": d.get("status"), "expires": _day(d)}


def _day(d: dict[str, Any]) -> str | None:
    # "2027-12-10 14:00:00" (CET); renewal_date is what the control panel calls the expiry.
    v = d.get("renewal_date") or d.get("expiration_date")
    return v[:10] if v else None


async def renew_price(domain: str) -> float | None:
    """What the owner pays for one more year of `domain`, live."""
    async with httpx.AsyncClient(timeout=20) as c:
        cost = await _renew_price(c, domain.partition(".")[2])
    return our_price(cost) if cost is not None else None


async def expiry(op_id: int) -> str | None:
    async with httpx.AsyncClient(timeout=20) as c:
        return _day(await _call(c, "GET", f"/domains/{op_id}"))


async def balance() -> float:
    """What the account can still spend (USD): balance less what pending orders hold.
    GET /resellers/{id} answers 501; the list of our one reseller carries it (10 Dec 2026)."""
    async with httpx.AsyncClient(timeout=20) as c:
        d = await _call(c, "GET", "/resellers")
    r = (d.get("results") or [d])[0]
    return float(r.get("balance") or 0) - float(r.get("reserved_balance") or 0)


async def renew(op_id: int, domain: str) -> str | None:
    """Spends the balance: one more year. Returns the new expiry day."""
    name, _, ext = domain.partition(".")
    async with httpx.AsyncClient(timeout=60) as c:
        await _call(c, "POST", f"/domains/{op_id}/renew", json={"domain": {"name": name, "extension": ext}, "period": 1})
        return _day(await _call(c, "GET", f"/domains/{op_id}"))


if __name__ == "__main__":  # self-check of the price rule, no network
    os.environ["DOMAIN_MARGIN_USD"] = "0"
    assert our_price(8.71) == 8.99 and our_price(56) == 56.99 and our_price(0.98) == 0.99
    os.environ["DOMAIN_MARGIN_USD"] = "4"
    assert our_price(11.17) == 15.99
    b = contact_body({"name": "Dana Levi Cohen", "street": "Herzl 12a", "city": "Haifa", "zipcode": "3100000",
                      "country": "IL", "phone": "054-123 4567", "email": "d@x.co"})
    assert b["name"] == {"first_name": "Dana Levi", "last_name": "Cohen"} and b["address"]["number"] == "12a"
    assert b["phone"] == {"country_code": "+972", "area_code": "54", "subscriber_number": "1234567"}
    assert contact_body({**{"name": "A B", "street": "Main St 5", "city": "X", "zipcode": "1", "email": "e"},
                         "country": "US", "phone": "+1 (212) 555-0100"})["phone"]["area_code"] == "21"
    for bad in ({"name": "Dana"}, {"street": "Herzl"}):
        try:
            contact_body({"name": "Dana Levi", "street": "Herzl 1", "city": "H", "zipcode": "1", "country": "IL",
                          "phone": "0541234567", "email": "e", **bad})
            raise AssertionError(bad)
        except ValueError:
            pass
    print("ok")
