# Code review audit, 8 Dec 2026

Commits from 7 Dec 21:00 to 8 Dec 23:08 UTC (56 on main), outside the visual layer.

## In short
- A customer's order or booking can be saved twice. Yesterday's change to the website's connection to the server resends an order when the connection drops before an answer comes back, even when the server already took the order. Rare (the server has to stop mid-order, for example during an update), but when it happens the business sees a double order. Needs a guard on the order side; not fixed tonight because it touches orders.
- The new "Get your own website" request is safe: only the business's owner (or an admin) can read or send it, only admins see the list with owners' contact details, and pictures must come from our own uploader. Checked against the local site.
- Fixed tonight: nothing. Nothing new was small and safe enough. One old flaky test was fixed by the day's own commits and is marked fixed.
- Needs your decision: how to stop the double order. Options: give each order a one-time key that the server checks (best), or go back to resending only page loads, not orders.

## New findings

1. **[Medium] Orders and bookings can be saved twice by the API relay.** `frontend/server.js:715-740` (commit 7d6c0865). A POST is now resent when its reused upstream connection ends with `ECONNRESET` or "socket hang up" before any reply. The commit treats that as "the API never saw the request", but the same error also comes when the API received and processed the request and then the connection died (an API copy stopping or crashing mid-request, Railway's 20s overlap and draining at a deploy). `place_website_order` (`backend/routes/marketplace/orders.py:~2800`) has no idempotency key or duplicate check, so the second send makes a second order, a second set of texts and emails, and a second use of a once-per-customer code.
   Proof: a fake API (`/tmp/claude-0/proxytest/fake-api.js`) that reads the second request on a kept-alive connection in full and then drops the socket, behind `node frontend/server.js` with `API_PROXY_TARGET` pointing at it:
   ```
   GET  -> 200 {"ok":true}
   POST -> 200 {"ok":true}
   API saw POST /api/marketplace/order-form/g1/orders #1 (request 2 on this connection) body={"item":"cholent","qty":1}
   API saw POST /api/marketplace/order-form/g1/orders #2 (request 1 on this connection) body={"item":"cholent","qty":1}
   [server] api proxy POST /api/marketplace/order-form/g1/orders: socket hang up, sent once more
   ```
   The customer got one "200", the API saved the order twice.
   Fix (Tzvi's call, touches orders): either (a) the proxy adds an `Idempotency-Key` header once per incoming request (the same on the retry) and `place_website_order` and the booking routes keep it with a unique index, answering the stored result on a repeat; or (b) limit the write retry to errors raised before the request was fully written (`upstream.on('finish')` not yet fired), which covers the idle-close race the commit was aimed at without resending a request the API may have read.

1 new finding; none dropped.

## Fixed this run

None. The only new finding touches orders, which an audit reports rather than fixes.

Fixed by the day's own commits (checked tonight):
- `test_page_edits.py::test_most_ordered_counts_orders_not_quantities` flakiness: `rank_most_ordered` now counts with `dict.fromkeys`, so ties keep first-seen order (6846c5c6). Passed under `PYTHONHASHSEED` 1 to 6.

## Still open

- [Medium] Sign-up website reader copies up to 300 photos per read (first seen Nov).
- [Low] `_product_photos` still runs the blocking DNS check on the event loop (`product_extract.py:1291`); the day's change moved `_fetch` and `_fetch_json` off it, not this one (17 Nov).
- [Low] `lead_events` has no index on `property_id` or `request_id`; the new repeat-tap check (`view_tracking.skip_whatsapp_click`) now runs a lookup on those fields for every rental and request tap (7 Dec).
- [Low] A second customer on the same listing within 10 minutes is not counted as a WhatsApp lead (7 Dec).
- [Low] `tests/test_type_coverage.py` (mypy) still fails (30 Oct).
- All other lines in `open-issues.md` untouched by today's commits; not re-checked.

## Could not confirm

- Whether the relay's double send has already happened on the live site. Would confirm: the Railway frontend log lines `api proxy POST ... sent once more` since 8 Dec 17:05 Israel time, matched against two orders with the same phone and items a few seconds apart.

## Verified working

- **Get your own website** (`site_requests.py`, 5a2181bc, 45888afe), against the local API: renter GET and POST on another's business 403; owner 200; `GET /marketplace/site-requests` 403 for an owner, 200 for an admin; a picture from another host refused ("pictures must be uploaded here"). Links are forced to http(s).
- **Admin overview and Needs attention** (`core.py`, `marketplace.py`, `site_results.own_orders`): owners' own orders subtracted using one shared function; WhatsApp tile counts site taps as people, same field (`at`, a datetime) as the range filter. Hebrew has `_one`, `_two`, `_other` for every new attention line; English `_one`, `_other`.
- **Repeat-tap check** on gigs, rentals and requests: each stored tap carries the field the check looks up (`gig_id`, `property_id`, `request_id`); a failed check still sends the customer to WhatsApp.
- **Page edits**: new `idx:N` product ids match `orders._products_for_order` (same index over all products), so a designed page can order a product saved before ids existed.
- **Website reader**: `_fetch` and `_fetch_json` now stream with a 1.5 MB and 5 MB cap and check every hop's host off the event loop; `_clean_catalog` drops a blank name by the same test as `_rows`.
- **Pictures**: `shrink_picture` refuses over 40 megapixels before decoding.
- **Tests**: `test_listing_price_parity.py`, `test_site_requests.py`, `test_page_price_sync.py`, `test_site_reader.py`, `test_order_emails.py`: 46 passed.
- **Backend suite**: 2250 passed, 52 skipped, 52 failed, 22 errors (7 Dec: 2240, 55 failed). Rerun with the local API's own secret, the secret-signing ones pass; the 9 left are the known families (seeded renter sign-in, no mail key, stale test data in classes, property fields, WhatsApp-gig booking, translate and contact routes), plus bulk upload, jobs end to end, cancellation, role switch and page versions as every night. None of their code changed today.
- **Build**: `craco build` passes.
- **Script tests**: 15 of 17 pass, including `test-i18n-parity.mjs` and `test-rules-merge.mjs` (new today).

## Not checked

- PRICE CHECK DID NOT RUN: not started, because the nightly prompt forbids fetching myisraelrental.com (the open [Decision] line). The parity test above passed.
- `scripts/test-moving-ad-checks.mjs`: cannot run on Linux; it calls the Windows path `backend/.venv/Scripts/python` (`ENOENT` at line 19). Sandbox limit, not a code fault.
- `scripts/test-order-picks.mjs`: needs `GIG=<store listing id>`, not given.
- Dependency audit and Lighthouse: not run tonight.
