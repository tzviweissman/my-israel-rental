# Code review, 5 Dec 2026

## In short
- Nothing broke today for customers or business owners. No server, payment, sign-in or order code changed; the day's work was tools for building business websites.
- Small, for later: the new "parts library" promises to show which section of a website people tap most, but the server throws that information away when a tap arrives, so that column will stay empty forever. Adding it means one new field on the saved taps, which is your call.
- The new script that reads the live database for the parts library only counts and reads, and never shows the database password. Fine.
- Fixed tonight: nothing (the one finding changes what the server saves, which audits report and do not change).
- Needs your decision: nothing new. Still open from earlier: the 30 Nov High (old "choose up to N" choice prices now added to the total).

## New findings

1. **[Low] Taps by part can never fill.** `scripts/parts-live.py:49` counts `site_taps` grouped by a `part` field, "once sites send one (mir-taps.js `part`)" (its docstring), while every new section must now carry `data-part` (build skill step 7). Even a site that sends it would not be counted: `frontend/public/pages/mir-taps.js:25` sends only `kind`, `page`, `label`, and the server's `TapIn` (`backend/routes/marketplace/visit_data.py:34`) has no `part`, so Pydantic drops it and `designed_site_tap` never stores one.
   Proof (local API): `POST /api/marketplace/business/dev-owner-bakery/tap` with `{"kind":"order","page":"home","label":"Order","part":"hero-film"}` returned 204; the saved row had no `part` key (`'part' in row` is False).
   Fix: add `part: Optional[str] = Field(None, max_length=40)` to `TapIn`, store it cleaned like `page` (`view_tracking.page_name`), and have `mir-taps.js` send the nearest `closest('[data-part]')?.dataset.part`. Until then `taps_by_part` is `{}` for every site, as `docs/parts/live.json` shows. Not fixed: changes stored data.

No other new findings. Nothing dropped.

## Fixed this run
None.

## Still open
- 30 Nov [High]: "choose up to N" products saved before 30 Nov with priced choices charge product price plus every choice (`choice_line`, untouched today).
- 1 Dec: `choice_line` refusals are English on a Hebrew order page.
- 2 Dec [Low]: once-per-customer and first-time discount codes not enforced for phones without a country code; +972 landlines cannot be sent on designed order pages; CLAUDE.md vs disk-check worktree removal.
- 3 Dec [Low]: morning order reminder scans every order (no index on `needed_by`).
- 1 Dec [Low]: failed replacement logo saved as "~gone~".
- 29 Nov [Low]: site deal keeps showing a deleted code; a failed reminder text loses the year.
- test-i18n-parity: still fails. `test-moving-ad-checks.mjs` wants the Windows venv path; `test-order-picks.mjs` needs `GIG=`.

## Could not confirm
- None.

## Verified working
- **`scripts/parts-live.py`** (`63772d86`): reads the live database address from Railway into the process only, never prints it; only `find_one`, `distinct`, `aggregate` and `count_documents` (no writes); `docs/parts/live.json` holds counts per site only, no names, phones or emails. Its field names (`marketplace_view_events.visitor/entity_id/at`, `site_taps.business_id/kind/at`, `store_orders.source/created_at`) match what the server writes. Minor: order times are Israel-time strings compared to a UTC cutoff, a two-hour edge on a 30-day window; not worth a change. It is Windows-only (`shell=True` with a list), as its usage line says.
- **`scripts/parts.mjs`** runs cleanly and rewrites `docs/parts/README.md` identically to the committed copy (127 parts: 9 on sites, 38 kit, 80 ideas); `--check` reports sections with no `data-part`.
- **`scripts/check-load.mjs`**: a local Playwright check, no network writes; now run by hand only (page-checks no longer calls it after `b4449ac3`).
- **Prices**: `test_listing_price_parity.py` 17 passed.
- **Frontend build**: compiles.
- **Backend suite**: 2235 passed, 52 skipped, 53 failed, 22 errors, the same counts as 3 Dec; no backend file changed today, so these are the known families (seeded sign-in accounts, bulk upload, role switch, page versions, jobs end to end, no mail key in the sandbox).
- **Script tests**: 12 of 15 pass; the 3 failures are the known ones above.

## Not checked
- PRICE CHECK DID NOT RUN: the live price check was refused in the sandbox (it reads the live site), expected.
- `scrollcraft/starter` (film.js deferred loading, kit-base CSS), `section-shots.mjs`, rules and skill text: the visual layer and site-builder tooling, the UI audit's area.
