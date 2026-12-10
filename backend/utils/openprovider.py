"""Openprovider, the domain reseller (docs/selling-domains-plan.md).

Login is OPENPROVIDER_USERNAME / OPENPROVIDER_PASSWORD in backend/.env (on
Railway too). Checking names and reading prices is free; nothing here
registers a domain or spends the account balance.
"""
from __future__ import annotations

import asyncio
import math
import os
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


if __name__ == "__main__":  # self-check of the price rule, no network
    os.environ["DOMAIN_MARGIN_USD"] = "0"
    assert our_price(8.71) == 8.99 and our_price(56) == 56.99 and our_price(0.98) == 0.99
    os.environ["DOMAIN_MARGIN_USD"] = "4"
    assert our_price(11.17) == 15.99
    print("ok")
