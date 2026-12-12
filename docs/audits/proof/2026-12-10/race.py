"""Proof: PayPal's webhook and the capture endpoint both finishing one domain_renewal order
run the renewal side effect twice (Openprovider renew called twice for one payment).
Local throwaway DB only; Openprovider and email are stubbed."""
import asyncio, os, sys, uuid
os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:27017"); os.environ.setdefault("DB_NAME", "israel_rental_audit")
os.environ.setdefault("JWT_SECRET", "x")
sys.path.insert(0, sys.argv[1])
from routes.deps import db
import routes.payments as payments
import routes.marketplace.custom_domains as cdm
from routes.marketplace import custom_domains, orders as mo
from utils import openprovider
calls = []
async def fake_renew(op_id, domain):
    calls.append(("renew", domain)); await asyncio.sleep(0.05); return "2028-01-01"
async def fake_register(domain, contact, recs):
    calls.append(("register", domain)); await asyncio.sleep(0.05); return {"op_id": 1, "expires": "2027-12-10"}
async def fake_email(*a, **k): return True
openprovider.renew = fake_renew; openprovider.register = fake_register; mo._email = fake_email
async def main():
    bid, oid, uid = "audit-race-" + uuid.uuid4().hex[:6], str(uuid.uuid4()), "audit-race-user"
    await db.businesses.insert_one({"_id": bid, "name": "Race test", "owner_user_id": uid,
        "domain_request": {"domain": "racetest.co.il", "op_id": 9, "expires": "2027-01-01"}})
    await db.orders.insert_one({"id": oid, "paypal_order_id": "PP-" + oid, "user_id": uid, "product_type": "domain_renewal",
        "metadata": {"business_id": bid, "domain": "racetest.co.il"}, "amount": 20.0, "currency": "USD",
        "description": "t", "status": "created"})
    # capture endpoint and webhook finishing the same order at the same moment
    await asyncio.gather(payments._finalize_captured_order(oid, {"status": "COMPLETED"}),
                         payments._finalize_captured_order(oid, {"status": "COMPLETED"}))
    b = await db.businesses.find_one({"_id": bid})
    print("Openprovider calls for ONE paid order:", calls)
    print("renewals recorded:", len(b["domain_request"].get("renewals", [])))
    await db.businesses.delete_one({"_id": bid}); await db.orders.delete_one({"id": oid})
async def many():
    global calls
    dup=0
    for i in range(40):
        calls.clear(); await main()
        dup += len(calls)>1
    print('trials with the renewal run twice:', dup, 'of 40')
asyncio.run(many())
