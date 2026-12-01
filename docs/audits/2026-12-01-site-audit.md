# Code review, 1 Dec 2026

## In short
- Nothing serious broke today. The new sign-up (photos wait on the phone, password asked once at Publish) works end to end: a signed-out person added a photo, pressed Publish, chose a password, and the page went live with the photo uploaded.
- One small slip in that sign-up: if someone signed out replaces an existing logo and that one upload fails, the business is saved with the logo address "~gone~" (a broken picture) instead of no logo. Rare, because the logo box only shows once a logo is already there.
- Fixed tonight: nothing. The one bug found changes what the sign-up saves, which audits report and do not fix.
- Needs your decision: nothing new. The 30 Nov High (old "choose up to N" choice prices now added to the total) is still open.

## New findings

1. **[Low] Sign-up: a failed logo upload is saved as the logo address "~gone~".**
   `frontend/src/pages/CreateGig.jsx:403-415` (`sendKeptPhotos`). Failed uploads are swapped for the marker `~gone~`; arrays drop it, and the line meant to blank a single field (`if (v === GONE) return ''`) never runs, because the reviver sees the original `blob:` value, not the marker. So `bizLogo` stays `"~gone~"` and goes to the server as `logo_url` (`:1164`, `:1178`; `logo_url` is a plain `Optional[str]`, nothing refuses it).
   Proof: the exact reviver run in node with the logo upload failing and one gallery photo succeeding gives `{"form":{"images":["https://res.cloudinary.com/x/a.jpg"]},"bizLogo":"~gone~"}`.
   Reach: signed out, the logo picker shows only when a logo is already set (`:1862`), so this needs a restored draft with a logo, then a replacement logo whose upload fails. Gallery, product and tier photos are all arrays and are handled correctly.
   Fix (one line): after the parse, `if (out.bizLogo === GONE) out.bizLogo = '';` (and drop the dead `v === GONE` line). Not fixed tonight: it changes what the sign-up saves.

No other new findings. Nothing dropped.

## Fixed this run
None.

## Still open
- 30 Nov [High]: "choose up to N" products saved before 30 Nov with priced choices now charge product price plus every choice (`orders.py` `choice_line`). Needs Tzvi.
- 1 Dec (audit follow-up): `choice_line` refusals are English on a Hebrew order page.
- 29 Nov [Low]: site deal keeps showing a deleted discount code; a failed reminder text loses the year. Code untouched today.
- 29 Nov (info): `test_page_edits.py::test_most_ordered_counts_orders_not_quantities` flaky.
- test-i18n-parity: the same 3 checks fail (stray he.js keys, 9 t() keys missing from en.js, 2 plural sets); none of today's new `wizard.*` keys is among them.
- `test-moving-ad-checks.mjs` wants the Windows venv path; `test-order-picks.mjs` needs `GIG=`.

## Could not confirm
- Sign-up password sheet: an email that already has an account made with Google gets "that is not its password", since that account's password is unknown to its owner. The sheet also shows the Google button right below, so the way out is on screen; whether people get stuck there needs real sign-up data.

## Verified working
- **New sign-up flow, signed out, in a browser** (local copy, uploads answered locally): email, skip finders, one product with a photo ("stays on this phone"), Publish opens "Save your page" with "Choose a password for <email>" and "Type it again" (screenshot `shots/2026-12-01/signup-password-sheet.png`). Save and continue: `POST /auth/register` 200 as provider named after the business, then the business and the listing are saved and "your page is live" shows. The saved product photo is the uploaded address, no `blob:` left.
- Password checks: under 6 characters and a mismatch stop before any request; both texts exist in English and Hebrew (`auth.passwordTooShort`, `auth.passwordMismatch`). All eight new `wizard.*` keys exist in `en.js` and `he.js`. An invalid email domain makes register refuse (422) and the sheet stays open.
- Drafts never keep a `blob:` address (`noBlobs` on both the device draft and the server draft).
- Catalog reader: the logo standing in for photos is now kept, all its rows sharing the first upload; `flat_edges` trims only whole flat strips, at most 35% a side. `test_product_extract.py` and `test_catalog_crops_edges.py` 13 passed.
- `publish-page.mjs`: script picture paths made absolute only for quoted `assets/...` strings not already joined to a base (`(?<!\+\s*)`).
- **Prices**: `test_listing_price_parity.py` 17 passed. The live price check (below) lists the same listings as on 27 Nov; nothing new to call owners about.
- **Frontend build**: passes.
- **Backend suite**: 2234 passed, 51 skipped, 51 failed, 22 errors. None in a file changed today; the same families as 29 and 30 Nov (tests that sign in with seeded accounts this sandbox does not set, `test_bulk_upload`, `test_role_switch`, `test_page_versions`, and `test_mypy_clean` / type coverage on the sandbox's stubs).
- **Script tests**: 12 of 15 pass; the 3 failures are the known ones above.

## Not checked
- The live price check reached myisraelrental.com this time (on earlier nights the sandbox blocked it). It only reads the public /stays list; its output is `2026-12-01-price-check.md` and matches 27 Nov. This routine's own instructions say never to fetch the live site, while the site-audit skill runs this script: worth deciding which rule wins.
- Rulebook, judging and site-building scripts (`check-places`, `check-keyframes`, `check-travel`, `judges`, `remove-worktree` and others): tooling for building business sites, not run here.
- How the new password sheet looks in Hebrew and on a phone: the UI audit's area.
