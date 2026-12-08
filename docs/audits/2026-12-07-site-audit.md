# Code review, 7 Dec 2026

## In short
- Nothing broke for customers or business owners today. The day's server work (counting people instead of button presses, leaving owners' own test orders out of the numbers, the new "how far down the page did visitors get" record, and site tests) all work as described on a local copy.
- Two small fixes. First: if the new "same person tapped twice" check ever failed, a customer tapping WhatsApp on a service listing got an error page instead of WhatsApp. Rentals and requests were already safe. Second: two automatic tests still tapped like a script, which today's change rightly ignores, so they failed; they now tap like a phone. Both on branch `claude/exciting-bell-9k3ryw`.
- Worth knowing: two different customers tapping WhatsApp on the same service within 10 minutes now count as one, and the owner's "tell me when a customer taps" alert fires only for the first. The code says so on purpose; say if that trade is not what you want.
- Needs your decision: only whether that 10-minute rule is right. Still open from earlier: the 30 Nov High (old "choose up to N" choice prices added to the total).

## New findings

1. **[Low] Services WhatsApp tap gave an error page when the new repeat-tap check failed.** `backend/routes/marketplace/gigs.py:2485` called `view_tracking.skip_whatsapp_click` outside the try that keeps logging from blocking the lead (the route's own docstring: "Logging never blocks the lead"); the rental (`properties/browse.py:578`) and request (`requests.py:1008`) routes call it inside theirs. Proof: with the lookup forced to raise, `GET /marketplace/gigs/{id}/contact` answered **500**, `GET /properties/{id}/contact` answered 302 to wa.me. Fixed (below).
2. **[Low] A second customer on the same listing within 10 minutes is not counted, and on services the owner's "lead.received" automation does not fire for them.** `view_tracking.skip_whatsapp_click` (`utils/view_tracking.py:414`) matches on the listing and time only, since a WhatsApp tap carries no browser id. Proof: three taps on one gig from the local API added 1 `lead_events` row; the gig route returns before `fire_in_background("lead.received", ...)` (`gigs.py:2486`). The docstring names this trade-off ("ponytail"), so it is a decision, not a bug: passing the browser id (`mir_vid`) on the redirect URL would tell two people apart. For Tzvi.
3. **[Low] Each rental and request WhatsApp tap now scans the whole `lead_events` collection.** The new repeat check queries `{type, property_id|request_id, created_at}`; `lead_events` has indexes only on `gig_id` and `provider_id` (`server.py:597`). Proof: `explain()` on the local database gives `COLLSCAN` for both. Harmless at today's size; an index `(property_id, created_at)` and `(request_id, created_at)` would fix it. Not fixed (index change on stored data, report only).

4. **[Low] Two backend tests broke with today's "scripts are not visitors" change.** `test_short_links_mine.py::test_rollup_sums_scans_across_links_and_is_scoped` (0 scans of 5) and `test_business_automations.py::test_a_lead_notifies_the_business` (no "notified" run) tapped with the python-requests user agent, which `view_tracking.is_bot` now rightly ignores. The code is right; the tests were stale. Fixed (below).

No other new findings. Nothing dropped.

## Fixed this run
- `620cf2e8` the two tests tap with a phone browser's user agent. Checked after: 27 of 27 in both files pass.
- `24f0b88b` gigs.py: the repeat-tap check is inside a try; a failure logs and counts the tap as before. Checked after: forced failure now 302 to wa.me (was 500); three real taps in a row still add one lead (the repeat filter still works); curl taps still not counted.

## Still open
- 30 Nov [High]: "choose up to N" products saved before 30 Nov with priced choices charge product price plus every choice.
- 1 Dec: `choice_line` refusals are English on a Hebrew order page.
- 2 Dec [Low]: once-per-customer and first-time codes not enforced for phones without a country code; +972 landlines on designed order pages.
- 3 Dec [Low]: morning order reminder scans every order (no index on `needed_by`).
- 1 Dec [Low]: failed replacement logo saved as "~gone~".
- 29 Nov [Low]: site deal keeps showing a deleted code; a failed reminder text loses the year.
- 6 Dec [Low]: `parts.mjs` shallow-clone publish dates, fixed on the 7 Dec audit merge branch, awaiting merge.
- Script tests: `test-i18n-parity`, `test-moving-ad-checks` (Windows venv path), `test-order-picks` (needs `GIG=`) still fail, as before.

## Could not confirm
- **Starter shop delivery fee vs the saved total** (`022e92c0`). The basket now adds the owner's flat `delivery_fee`, copied into the page at build time; the server charges `delivery_fee_for`, which uses a per-city `area_fees` entry first and reads the owner's current settings. An owner with city fees, or one who changes the fee after the site is built, would see the page's total differ from the saved order. No built or live site uses `data-delivery-fee` yet (grep of `frontend/public/pages` and `scrollcraft/builds`), and whether any owner has `area_fees` needs the live database.

## Verified working
- **Admin overview** (`6fc9b1c5`), local API: owner and anonymous 403, admin 200 for `/admin/metrics`, `/admin/metrics/daily`, `/admin/site-results`. Two website orders by the owner (one by account, one by phone `054-999-8877` against `+972549998877`) and one by a customer: `website_orders` went 0 to 1. WhatsApp tile counted gig and rental taps once each.
- **Repeat WhatsApp taps** (`80f495e6`): gig 3 taps to 1 lead, rental 2 taps to 1 lead, curl taps not counted. Rental and request routes still redirect when the check fails.
- **Reach record** (`119d07f0`, `POST /marketplace/business/{slug}/seen`): two sends for one page view merged into one record (`Hero, Menu, Reviews`); `<b>x` dropped; bad view id 422; curl and unknown business write nothing (204).
- **Site tests** (`4a48f78d`): `ab_of` takes only `<test>:a|b`; `server.js` injects the test name only after its own `[a-z0-9-]` match; no live page uses `data-ab` or `data-variant` yet. `test_site_ab.py` passes.
- **Hebrew**: all 37 `admin.siteResults.*` keys used by `SiteResultsTab.jsx` exist in `en.js` and `he.js`.
- **Scripts**: `site-results.py` and `parts-live.py` only read (no insert, update or delete); the Railway values go into the environment, never printed. `site-results.py --selftest` runs.
- **Prices**: `test_listing_price_parity.py` passed.
- **Frontend build**: compiles; warnings as before, none from today's files.
- **Backend suite**: 2240 passed, 51 skipped, 55 failed, 22 errors (6 Dec: 2237, 52 failed). Two of the new failures were finding 4, fixed. Five more (weekly insights, customer messages, notification preferences, page edits, admin settings) were this run's test settings signing links with a different secret than the local API; run with the API's secret they pass (60 passed, 1 known renter sign-in failure). The rest are the known families (seeded sign-in accounts, bulk upload, role switch, page versions, jobs end to end, cancellation, no mail key in the sandbox). `test_mypy_clean` still fails as since 1 Dec.
- **Script tests**: 12 of 15 pass; the 3 failures are the known ones.

## Not checked
- PRICE CHECK DID NOT RUN: the live price check is refused in the sandbox, expected.
- Kit pieces, judges, check-kit, rule and skill text, and the starter shop's look: site-builder tooling and the visual layer, the UI audit's area.
