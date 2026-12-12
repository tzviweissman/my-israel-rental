"""Proof: the 'one address at a time' guard looks only at domain_request, which is written after
payment, so an owner can open and pay two first-year orders; the second overwrites the first."""
import asyncio, os, sys, uuid
sys.path.insert(0, sys.argv[1])
from routes.deps import db
import routes.marketplace.custom_domains as cd
from routes.marketplace import orders as mo
from utils import openprovider
async def fake_check(name, endings): return [{"domain": f"{name}.{endings[0]}", "available": True, "first_year": 15.0, "yearly": 15.0}]
async def fake_email(*a, **k): return True
openprovider.check = fake_check; openprovider.configured = lambda: True; mo._email = fake_email
async def main():
    uid, bid = "audit-two-user", "audit-two-" + uuid.uuid4().hex[:6]
    await db.businesses.insert_one({"_id": bid, "name": "Two test", "owner_user_id": uid})
    user = {"user_id": uid, "role": "owner"}
    c = {"name": "A B", "street": "Main 1", "city": "Haifa", "zipcode": "12345", "country": "IL", "phone": "+972.501234567", "email": "a@example.com", "company": ""}
    q1 = await cd.domain_quote(bid, "firstshop.co.il", user, c)
    q2 = await cd.domain_quote(bid, "secondshop.co.il", user, c)
    print("both quotes accepted before either is paid:", q1["domain"], q2["domain"])
    for i, q in enumerate((q1, q2)):
        await cd.domain_paid({"id": f"ord{i}", "amount": 15.0, "user_id": uid, "metadata": {"business_id": bid, "domain": q["domain"], "quote": q, "contact": c}})
    b = await db.businesses.find_one({"_id": bid})
    print("after paying both, domain_request holds only:", b["domain_request"]["domain"], "order", b["domain_request"]["order_id"])
    await db.businesses.delete_one({"_id": bid})
asyncio.run(main())
