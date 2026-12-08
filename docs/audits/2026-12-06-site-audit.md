# Code review, 6 Dec 2026

## In short
- Nothing broke today for customers or business owners. The day's server work was your new Super Admin "Site results" tab and taps that say which section of a website they came from; both work, and only admins can open the results.
- One small fix: when the parts list was refreshed from a cloud session, every site's publish history was quietly replaced by one wrong date, so the "before and after your last change" numbers in Site results would have compared the wrong days. Fixed tonight on branch `claude/exciting-bell-usbmm9`.
- Last night's finding (taps by section could never be counted) is fixed by today's work.
- Needs your decision: nothing new. Still open from earlier: the 30 Nov High (old "choose up to N" choice prices added to the total).

## New findings

1. **[Low] `scripts/parts.mjs` wrote false publish dates in a shallow clone.** `scripts/parts.mjs:139` read each site's publish days from `git log`. Cloud sessions clone with a shallow history, where the oldest commit looks as if it wrote every file. Proof: running `node scripts/parts.mjs` here changed `backend/data/site_parts.json` by 22 insertions and 207 deletions, every site's `published` list becoming `["2026-12-02"]` (the boundary commit's day). `publish-page.mjs` runs it and says "commit backend/data/site_parts.json with the site", so a site published from a cloud session would ship this to `GET /admin/site-results`, whose `_before_after` picks the newest judgeable publish from that list. Fixed (below).

No other new findings. Nothing dropped.

## Fixed this run
- `3c0feebb` parts.mjs: skips the shallow boundary commits (`.git/shallow`) and keeps the dates already written. Checked after: `node scripts/parts.mjs` in this shallow clone leaves `site_parts.json` byte-identical to the committed copy; a full clone has no `.git/shallow`, so it behaves as before.

## Still open
- 30 Nov [High]: "choose up to N" products saved before 30 Nov with priced choices charge product price plus every choice.
- 1 Dec: `choice_line` refusals are English on a Hebrew order page.
- 2 Dec [Low]: once-per-customer and first-time codes not enforced for phones without a country code; +972 landlines on designed order pages.
- 3 Dec [Low]: morning order reminder scans every order (no index on `needed_by`).
- 1 Dec [Low]: failed replacement logo saved as "~gone~".
- 29 Nov [Low]: site deal keeps showing a deleted code; a failed reminder text loses the year.
- Script tests: `test-i18n-parity`, `test-moving-ad-checks` (Windows venv path), `test-order-picks` (needs `GIG=`) still fail, as before.
- Fixed since last run: 5 Dec [Low] taps by part never stored (`ca6d4d74`; a local tap with `part` now saves it).

## Could not confirm
- None.

## Verified working
- **`GET /admin/site-results`** (`38221579`), local API: no token 403, owner 403, admin 200; `days=5` refused (422). With a seeded business under an old slug, 10 visitors and 3 browser taps it reported 30 acts per 100, `part_taps` mapped through the site's section map (`flavours-wall` to `product-cards`) and through a tap's own `part`, sources and devices counted as distinct visitors. Read only (find, distinct, aggregate, count). Website orders use the Israel-time string cutoff already noted 5 Dec, a two-hour edge.
- **Tap sections** (`ca6d4d74`, `659f9fa7`): `section`/`part` kept only as short plain names; a tap with `<script>`, a 5000-character part and `where: "call 0521234567"` was still saved (204), with all three dropped. Taps from scripts (curl) are not saved, as designed. The owner's `/marketplace/visits/breakdown` returns `sections: [{"key": "Our flavours", "n": 1}]`. `test_tap_section.py` passes.
- **Hebrew**: all 34 `admin.siteResults.*` keys and `visits.sections` exist in `he.js`.
- **`publish-page.mjs`**: parses; the new package check runs before anything is deleted.
- **Prices**: `test_listing_price_parity.py` passed.
- **Frontend build**: compiles, no warning from the new files.
- **Backend suite**: 2237 passed, 52 skipped, 52 failed, 22 errors (5 Dec: 2235 passed, 53 failed, 22 errors), the known families. `test_mypy_clean` still fails as since 1 Dec (925 errors in 103 files); the new `site_results.py:83` adds two of them (`by_source`, `by_device` need a type), not worth a fix alone.
- **Script tests**: 12 of 15 pass; the 3 failures are the known ones.

## Not checked
- PRICE CHECK DID NOT RUN: the live price check is refused in the sandbox, expected.
- `scrollcraft/starter`, check-web-basics, check-load, rule and skill text: site-builder tooling and the visual layer, the UI audit's area.
