"""Card payments through NMI, the gateway Rendrly boards merchants onto (Tzvi, 8 Dec 2026: "add rendrly to accept
payments because if people use our builder they need to pay").

The card never reaches us. The page loads NMI's Collect.js with the PUBLIC tokenization key, Collect.js turns the
card into a one-time payment_token, and the server charges that token here with the SECRET security key. That keeps
the site out of card-data scope (PCI SAQ A).

    NMI_SECURITY_KEY        secret, backend only. Unset = payments off (`enabled()` is False).
    NMI_TOKENIZATION_KEY    public, sent to the page for Collect.js.

A gateway account in test mode (NMI's free sandbox, or the merchant account before it goes live) uses the same
endpoint; the account itself decides whether cards are really charged.
"""
from __future__ import annotations

import logging
import os
from urllib.parse import parse_qs

import httpx

logger = logging.getLogger(__name__)

TRANSACT_URL = "https://secure.nmi.com/api/transact.php"
COLLECT_JS = "https://secure.nmi.com/token/Collect.js"


def enabled() -> bool:
    return bool(os.environ.get("NMI_SECURITY_KEY") and os.environ.get("NMI_TOKENIZATION_KEY"))


def tokenization_key() -> str:
    return os.environ.get("NMI_TOKENIZATION_KEY", "")


def parse(body: str) -> dict:
    """NMI answers `response=1&responsetext=SUCCESS&transactionid=...`; 1 approved, 2 declined, 3 error."""
    q = {k: v[0] for k, v in parse_qs(body, keep_blank_values=True).items()}
    return {"approved": q.get("response") == "1", "declined": q.get("response") == "2", "text": q.get("responsetext", ""),
            "transaction_id": q.get("transactionid", ""), "code": q.get("response_code", "")}


async def _post(fields: dict) -> dict:
    data = {"security_key": os.environ["NMI_SECURITY_KEY"], **fields}
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(TRANSACT_URL, data=data)
    r.raise_for_status()
    out = parse(r.text)
    # Never log the request: it carries the security key.
    logger.info("[nmi] %s approved=%s code=%s txn=%s", fields.get("type"), out["approved"], out["code"], out["transaction_id"])
    return out


async def sale(payment_token: str, amount: float, currency: str, order_id: str, description: str) -> dict:
    return await _post({"type": "sale", "payment_token": payment_token, "amount": f"{amount:.2f}",
                        "currency": currency, "orderid": order_id, "order_description": description[:255]})


if __name__ == "__main__":
    a = parse("response=1&responsetext=SUCCESS&authcode=123456&transactionid=9876&response_code=100")
    assert a == {"approved": True, "declined": False, "text": "SUCCESS", "transaction_id": "9876", "code": "100"}, a
    d = parse("response=2&responsetext=DECLINE&transactionid=1&response_code=200")
    assert not d["approved"] and d["text"] == "DECLINE"
    print("ok")
