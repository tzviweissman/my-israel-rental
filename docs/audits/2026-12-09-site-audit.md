# Code review audit, 9 Dec 2026

Commits from 8 Dec 21:00 to 9 Dec 23:08 UTC (30 on main), outside the visual layer. The backend changes were two: card payment for website orders (NMI, through Rendrly) and the free moving ad made at sign-up (fal.ai).

## In short
- Website card payment can charge an owner twice. If the card company is slow to answer (over 30 seconds), the owner is told "You were not charged" and can press Pay again, even though the first charge may have gone through. Not live yet: payment is still hidden from owners and its keys are not set, so nobody has been charged.
- Also in payment: if the server restarts while a payment is going through, that owner can never pay (every try says a payment is already going through, and nothing clears it).
- The free moving ad is shown on every listing of the business, not only the one whose product it shows (a cleaning service listing would play the cake clip of the same business).
- Fixed tonight: the settings template now lists the fal.ai key and the monthly clip limit the moving ad reads (branch `claude/exciting-bell-i1pdjy`).
- Needs your decision: how payment should handle "no answer from the card company" before you open it to owners. Suggested: never say "not charged" then; ask NMI whether the charge went through (by order number) before allowing another try.

## New findings

1. **[High, before launch] Payments: a slow gateway answer leads to a second charge.** `backend/routes/marketplace/site_requests.py:157-161`, `backend/utils/nmi.py:45-47` (76883554).
   Any exception from `nmi.sale` (httpx's 30 s read timeout, a dropped connection, a 5xx after NMI processed the sale) releases the `paying` lock and answers 502 "The payment service did not answer. You were not charged." The sale may already be approved at NMI. The owner can pay again at once, and a second `sale` is sent.
   Proof, the real endpoint against the local database, `nmi.sale` replaced by a stub that raises `httpx.ReadTimeout` once and then approves:
   ```
   1st try: 502 The payment service did not answer. You were not charged.
   after timeout, doc: {'_id': 'audit-pay', 'quote': {'amount': 1500, 'currency': 'ILS'}}
   2nd try status: paid payment: {... 'transaction_id': '9', ...}
   sale calls sent to the gateway: [1500, 1500]
   ```
   Fix (payments, Tzvi's call): on an exception keep the lock and set `payment_unknown`; before any new try, ask NMI's Query API (`query.php` by `order_id`) whether `site-<id>` was approved and record it; show "We could not confirm the payment, we will check and message you" instead of "not charged". Also send `dup_seconds` so NMI itself refuses a repeat of the same order.

2. **[Medium, before launch] Payments: a server restart mid-payment locks the owner out for good.** `site_requests.py:149-151`. The `paying: True` lock is cleared only by the same request; if the copy of the server stops while waiting for NMI (a deploy drains in 20 s, the call can take 30), the flag stays. Every later Pay answers 409 and the card still says "pay below".
   Proof, a request left with `paying: True`:
   ```
   owner pays after restart: 409 Nothing to pay, or a payment is already going through
   GET status shown to owner: quoted
   ```
   `grep '"paying"'` finds no other code that clears it. Fix: store `paying_since` and treat a lock older than a few minutes as unknown (the Query API check above), not as busy.

3. **[Low] Payments: the payment record never says who paid.** `site_requests.py:169` saves `by_user_id: user.get("id")`, but the session from `verify_token` holds `user_id` (`utils/auth.py:41`, and `_owned` uses `user["user_id"]`). The stub run above saved `'by_user_id': None`. Fix: `user.get("user_id")`. Reported, not fixed (stored payment data).

4. **[Low] Moving ad: the clip plays on every listing of the business.** `backend/utils/moving_ad.py:101` copies the clip to `marketplace_gigs.update_many({"business_id": ...})`; `GigDetail.jsx:908-911` shows it on any listing that has it, with the comment "the same product is in the photos", which holds only for the listing the first product came from. A listing added after the clip was made gets none. Fix: save the clip on the business only and show it on the listing whose photos include `moving_ad.photo`.

5. **[Low] Moving ad: a clip cut off by a restart is paid for and never shown or retried.** `moving_ad.py:85` starts `_run` with `asyncio.create_task` and keeps no reference; a deploy during the up to 15 minute wait leaves `moving_ad.status: "making"` for good (fal has already been paid), and `start()` refuses that business forever (`"moving_ad": {"$exists": False}`). Nothing reads "making" to resume. Fix: save fal's `request_id` with the claim and let a startup job fetch finished clips for rows still "making".

5 new findings; none dropped.

## Fixed this run

- `29bed41ed` `backend/.env.example`: added `FAL_KEY=` and `MOVING_AD_MONTHLY_CAP=` with a note. `utils/moving_ad.py` reads both since acc71f85 and CLAUDE.md asks the template to be kept in sync. Checked: an empty `MOVING_AD_MONTHLY_CAP` still gives 160 (`int(... or 160)`), an empty `FAL_KEY` still means no clip.

## Still open

- [Medium] The website's API relay can save an order twice (8 Dec); `frontend/server.js` not changed today.
- [Medium] Get your own website card: English payment errors on a Hebrew page (9 Dec UI audit). Same cause seen here: a decline returns NMI's own `responsetext` as the message (`site_requests.py:167`).
- [Low] `tests/test_type_coverage.py` (mypy) still fails (30 Oct); deselected tonight.
- All other lines in `open-issues.md` untouched by today's commits; not re-checked.

## Could not confirm

- Whether NMI, through Rendrly's merchant account, accepts `currency=ILS`. Would confirm: one sandbox sale with the test keys.
- Moving ad "Share the clip" on an iPhone: `shareClip` awaits the whole video download before `navigator.share`, which Safari may refuse once the tap is a few seconds old; the refusal is swallowed (`.catch(() => {})`), so the button would do nothing. Needs a real iPhone.

## Verified working

- **Quote endpoint** is admin only (403 otherwise); a paid request cannot be re-priced (409); the amount charged is read from the saved quote, never from the page; the draft link must be `https://`.
- **Pay endpoint** goes through `_owned` (owner or admin); a second Pay while one is going through gets 409 (the lock itself works).
- **Card data** never reaches the server (Collect.js token only); the secret key is never logged; the public tokenization key is the only one sent to the page.
- **Payment card** shows only to admins and local builds (`utils/hidden.js`); the pay endpoints answer 503 while the NMI keys are unset.
- **Moving ad**: `backend/scripts/check_moving_ad.py` against the local database (paid call and upload replaced): "all moving_ad checks passed" (one clip per business, monthly cap releases its claim, clip saved on business and listings).
- **Translations**: every new `t()` key (`advertising.moving*`, `siteRequest.pay.*`, `siteRequest.admin.*`, `quotedLead`, `paidLead`, `seeDraft`) is in both `en.js` and `he.js`; `test-i18n-parity.mjs` passes.
- **Tests**: `test_site_requests.py` (quote bounds, status, NMI answer parsing) passes.
- **Backend suite** (local API's own secret): 2263 passed, 51 skipped, 42 failed, 22 errors (8 Dec: 2250 passed, 52 failed, 22 errors). The failing files are the known families (jobs end to end, bulk upload, cancellation, role switch, page versions, refactor regression, classes, property fields); none touches a file changed today.
- **Build**: `craco build` passes.
- **Script tests**: 14 of 16 pass; the two that fail are the known sandbox limits under Not checked.

## Not checked

- PRICE CHECK DID NOT RUN: not started, because the nightly prompt forbids fetching myisraelrental.com (the open [Decision] line). `test_listing_price_parity.py` ran in the suite.
- `scripts/test-moving-ad-checks.mjs`: cannot run on Linux (Windows path `backend/.venv/Scripts/python`). Sandbox limit, same as 8 Dec.
- `scripts/test-order-picks.mjs`: needs `GIG=<store listing id>`, not given.
- A real NMI sandbox sale and a real fal clip: both need keys this sandbox does not have, and fal costs money.
- Dependency audit and Lighthouse: not run tonight.
