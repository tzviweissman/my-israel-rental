# Code review, 10 Dec 2026

Covers the 33 commits on main from 9 Dec 21:00 to 10 Dec 23:00 UTC, outside the visual layer. Most backend work today was the new paid web address feature (search, buy, register, renew, reminders), plus the sign-up reader sending its answer in pieces, the merged setup list and own-address short links.

## In short
- Top issue: when an owner pays to renew their web address, our server can renew it twice and spend the domain account's money twice for one payment. It happens when PayPal's confirmation and the owner's own return to the site arrive at the same moment; tested 40 times, it doubled every time. The same gap can run a first-year registration twice and lose the record needed to renew it later.
- Also: an owner can open two web address purchases for one business and pay both. The second one replaces the first in our records, so we keep the money for an address nobody is following up.
- Fixed tonight: nothing. Both issues are about payments, which an audit reports and does not change.
- Needs your decision: both fixes change how payments are completed. The first is about 5 lines: only the first of the two arrivals should do the work. Worth doing before `DOMAIN_AUTO_REGISTER=1` is switched on.

## New findings

1. **[High] Payments: one paid domain order can run its registry work twice** (`backend/routes/payments.py:268-281`).
   `_finalize_captured_order` reads the order, checks `status == "captured"`, then sets it with a plain `update_one`. The capture endpoint and the PayPal webhook (`PAYMENT.CAPTURE.COMPLETED`) both call it. When both arrive together, both pass the check and both call `_apply_business_side_effects`. Until today that function did nothing (document services are off), so the gap was harmless. Today it gained `domain_paid` and `domain_renewed`, which spend the Openprovider balance.
   Proof: `docs/audits/proof/2026-12-10/race.py` (local throwaway database, Openprovider and email stubbed) finishes one `domain_renewal` order from two callers at once:
   ```
   Openprovider calls for ONE paid order: [('renew', 'racetest.co.il'), ('renew', 'racetest.co.il')]
   trials with the renewal run twice: 40 of 40
   ```
   For a first-year order, the second `domain_paid` writes `domain_request` again without `op_id` (line 320) before its register call fails ("taken"). Whether the stored record ends up with or without `op_id` depends on which call finishes last. Without it, renewal is refused ("isn't ready to renew yet") and no reminders are sent. Admins also get a false "automatic registration failed" email.
   Fix: claim the order atomically, `find_one_and_update({"id": order_id, "status": {"$ne": "captured"}}, {"$set": {...}}, return_document=AFTER)`, and run side effects and emails only when that returns a document. Severity High: money and the registry. Payments, so report only.

2. **[Medium] Domains: two first-year orders for one business can both be paid** (`custom_domains.py:304`, `320`).
   `domain_quote` refuses a second address only when `domain_request` exists, but that is written after PayPal captures. Two orders opened before paying either both pass, and both can be paid. The second `domain_paid` overwrites the first's `domain_request`. With auto-register on, `attach_domain` also disconnects the first address from Railway.
   Proof: `docs/audits/proof/2026-12-10/two_orders.py`:
   ```
   both quotes accepted before either is paid: firstshop.co.il secondshop.co.il
   after paying both, domain_request holds only: secondshop.co.il order ord1
   ```
   Fix: in `domain_quote` also refuse when an unpaid `orders` row with `product_type: "domain"` and this `business_id` was created in the last hour, and in `domain_paid`, when `domain_request` already holds another paid domain, email the admins to refund instead of overwriting. Payments, report only.

3. **[Low] Tests: `test_custom_domains.py::test_domain_payment` fails wherever Openprovider is not configured** (`tests/test_custom_domains.py:95`). Its last step expects 409 "already on the way", but `domain_quote` returns 422 at line 299 first because `openprovider.configured()` is false. It fails in any run without the registry login (this sandbox, CI). Fix: monkeypatch `configured` and `check` in the test the way `test_domain_auto_register` does, or move the `domain_request` check above line 299.

3 new findings; none dropped.

## Fixed this run
None. Both real findings are payments, which audits report only.

## Still open
- [High] Website card payment (NMI): a slow answer tells the owner "not charged" and lets Pay charge again. First seen 9 Dec.
- [High] Prices: "choose up to N" choices with prices charged on top of the product price. First seen 30 Nov.
- [Medium] Own domains: an address is reserved before the owner proves they own it. First seen 15 Oct. `attach_domain` (split out today) keeps the same behaviour.
- [Low] Own domains: a rejected change has already deleted the old domain in Railway. First seen 15 Oct. Same in `attach_domain` today.
- [Low] Tests: `test_type_coverage.py` (mypy) fails. First seen 30 Oct.
- The other open lines in `open-issues.md` were not touched by today's commits.

## Could not confirm
- **Renewal paid but expiry not moved**: `domain_renewed` saves `new_end or req.get("expires")` (`custom_domains.py:391`) and clears `reminded`. If Openprovider's `GET /domains/{id}` still shows the old date right after `/renew`, the hourly loop could email "expires in N days, renew now" to an owner who just paid. Confirming needs one real renewal on the Openprovider sandbox.
- **QR codes follow a domain that stopped pointing at us**: once `custom_domain.status` is `live`, nothing sets it back, and short links and QR codes then redirect to `https://<their address>/` (`short_links.py:_destination`). If the owner later points the address at another site, printed QR codes go there. Needs a decision on whether `domains_live_once` should also re-check live addresses.

## Verified working
- **Price parity**: `tests/test_listing_price_parity.py` passes.
- **Domain price is set by the server**: the order amount comes from a live registry check made while the order is created (`payments.py`, `domain_quote`), never from the browser. Renewal price likewise (`renewal_quote`). A stranger opening a domain order for someone else's business gets 403 (test passes up to its last line).
- **Domain contact details**: bad street, Hebrew city and empty phone are refused with 422 before any payment (test).
- **Sign-up reader stream** (`/socials/read?stream=1`): `tests/test_socials_read_stream.py` passes. It needs a signed-in user, as before, and the reader task is cancelled when the browser disconnects.
- **New translation keys**: all 107 `t()` keys added in today's frontend changes exist in both `en.js` and `he.js`.
- **Backend suite** (local API's own secret): 2288 passed, 52 skipped, 45 failed, 22 errors (9 Dec: 2263 passed, 42 failed, 22 errors). The failures are the known families (jobs end to end, bulk upload, cancellation, role switch, page versions, refactor regression, classes, property fields, mypy) plus sandbox ones (`KeyError: 'MONGO_URL'` in tests that read it directly) and finding 3. No other failing test touches a file changed today.
- **Production build**: `craco build` passes.
- **pyflakes** on today's changed backend files: no undefined names. Two unused variables (`custom_domains.py:427` `step`, `payments.py:239` `metadata`), harmless. The new commit check (`pre-commit-check.mjs`) would refuse an undefined name, which is what broke one-time PayPal captures earlier today. That was already fixed in `4c047882`.
- **Script tests**: 14 of 16 `scripts/test-*.mjs` pass.

## Not checked
- Live listing price check: `live_price_check.py` cannot reach the live site from this sandbox (proxy). Expected; parity test used instead.
- `scripts/test-moving-ad-checks.mjs`: needs the Windows path `backend/.venv/Scripts/python`. Sandbox limit, as on 8 and 9 Dec.
- `scripts/test-order-picks.mjs`: needs `GIG=<store listing id>`, not given.
- Real Openprovider and Railway calls: not configured here and they cost money; all domain proofs use stubs.
