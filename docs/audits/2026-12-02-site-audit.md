# Code review, 2 Dec 2026

## In short
- Nothing serious broke today. The one server change (an order is now kept even when the customer's phone has no country code, so a business no longer loses an order over a US number typed without +1) works, and the order and discount tests pass.
- A side effect of that change: a customer who types their phone without a country code can use a "once per customer" or "first-time customers only" discount code again and again, because the site can no longer tell it is the same person. Before today such an order was refused, so the gap is new. Small in practice (someone could already type a different number), but worth closing.
- On the designed order pages, someone who types an Israeli landline in international form (+972 2 ...) is told to add a country code they already added, and cannot send until they retype it starting with 0. Mobiles are fine.
- Fixed tonight: nothing. The discount gap touches discount codes, which audits report and do not fix; the landline one changes the order script every designed site uses, so it is left for a build session that can check it in a browser.
- Needs your decision: the daily disk check now deletes finished copies of the code by itself, while CLAUDE.md still says that is done only after you have seen the list. Say which stands and the other gets updated. The 30 Nov High (old "choose up to N" choice prices now added to the total) is still open.

## New findings

1. **[Low] Discount codes: per-customer limits are skipped when the phone has no country code.**
   `backend/routes/marketplace/orders.py:2889-2891` (since ca5922b7) now keeps an order whose phone `normalize_whatsapp_number` cannot place, with `customer_phone_e164 = None`. `discounts.py:216` (`once_per_customer`) only refuses when that normalised number is in `used_by`, and `:218` (`first_order_only`) calls `_is_returning(business, None)`, which always says "new". `redeem` (`:240`) also records no `used_by` entry for such a number.
   Proof (local database, `discounts.evaluate` with a code already used by `19295676525` and an earlier order from that number):
   ```
   '+1 929 567 6525': refused (You have already used this code)
   '9295676525': ACCEPTED, 10.0 off
   ```
   Before ca5922b7 the second order was refused at the phone check, which runs before the code is evaluated. The designed pages now ask "Is this a US number?" before sending, so this is reached mainly by posting to the API or from a page without `mir-order.js`.
   Fix: when `phone_e164` is empty, fall back to the typed digits as the per-customer key in `evaluate`/`redeem`/`_is_returning` (or refuse once-per-customer and first-order codes without a placeable number, with a sentence asking for the country code). Not fixed: discounts.

2. **[Low] Designed order pages: an Israeli landline in +972 form cannot be sent.**
   `frontend/public/pages/mir-order.js` `withCountry` moves `+972` into the country box and leaves `25551234` in the field; `fullPhone` returns the field bare when the box is Israel, and `phoneKind('25551234')` is `unclear`, so the send is stopped with "Add your country code, for example +1 for the US, or a 0 at the start of an Israeli number." Typing +972 again only repeats it.
   Proof (the page's own three functions run in node):
   ```
   "+972 2 555 1234" -> field "25551234" sent "25551234" kind unclear
   "+972 3 555 1234" -> field "35551234" sent "35551234" kind unclear
   "02-555-1234"     -> sent "02-555-1234" kind ok
   "+972 52 929 5676" -> field "529295676" kind ok
   ```
   Fix: in `fullPhone`, when the box is 972 and the field has no leading 0 and is not a 9-digit 5 number, send `'+972 ' + d`; add `'+972 2 555 1234'` to `scripts/check-phone-kind.mjs`. Mobiles (the usual case for WhatsApp orders) are unaffected.

3. **[Low] Docs drift: automatic worktree removal vs CLAUDE.md.**
   `CLAUDE.md:78` says `--stale --yes` removes copies "only after Tzvi has seen the list, since some back preview servers in `.claude/launch.json` or another session's work". `scripts/disk-check.ps1:12-14` (e6d0d01a) now runs `remove-worktree.mjs --stale --yes --idle 3` daily. The script itself is careful (keeps copies with uncommitted or untracked files, commits not on main, or git use in the last 3 days), so the risk is a preview copy idle for 3 days; the two texts should agree. Needs Tzvi.

No other new findings. Nothing dropped.

## Fixed this run
None (see In short).

## Still open
- 30 Nov [High]: "choose up to N" products saved before 30 Nov with priced choices now charge product price plus every choice (`choice_line`, untouched today).
- 1 Dec (follow-up): `choice_line` refusals are English on a Hebrew order page.
- 1 Dec [Low]: failed replacement logo saved as "~gone~" (`CreateGig.jsx`, untouched today).
- 29 Nov [Low]: site deal keeps showing a deleted code; a failed reminder text loses the year.
- 29 Nov (info): `test_page_edits.py::test_most_ordered_counts_orders_not_quantities` flaky.
- test-i18n-parity: the same 3 checks fail. `test-moving-ad-checks.mjs` wants the Windows venv path; `test-order-picks.mjs` needs `GIG=`.

## Could not confirm
- Nothing new.

## Verified working
- **Orders keep a phone the server cannot place**: an order with a 7+ digit phone that has no country is saved with the phone as typed and no normalised number; texts to it are skipped because `utils/sms.py:82` normalises again and gets nothing; WhatsApp replies (`whatsapp_webhook.py:214`) do the same. Under 7 digits is still refused.
- `scripts/check-phone-kind.mjs`: 11 numbers as expected; its rules agree with `utils/whatsapp_link.py` for every listed case.
- **Prices**: `test_listing_price_parity.py` 17 passed. `test_store_orders_website.py`, `test_discount_codes.py`, `test_whatsapp_link.py`, `test_delivery_fees.py`: 50 passed.
- **Frontend build**: passes.
- **Backend suite**: 2232 passed, 52 skipped, 52 failed, 22 errors. None in a file changed today; the same families as 29 Nov to 1 Dec (seeded sign-in accounts, `test_bulk_upload`, `test_role_switch`, `test_page_versions`, `test_jobs_end_to_end`, type coverage).
- **Script tests**: 12 of 15 pass; the 3 failures are the known ones.
- `commit-staged-only.mjs`: disk copies now saved to `.git/commit-staged-only-backup` before being overwritten and deleted only after they are back.
- `remove-worktree.mjs --idle`: a copy whose index cannot be read counts as not recent, but it is still kept by the existing checks if it has any uncommitted or untracked file or a commit not on main.

## Not checked
- Live price check: not run. This routine's instructions forbid fetching myisraelrental.com (the conflict with the skill is the 27 Nov open line).
- Tests for the new "keep an unplaceable phone" path: there is none; the change has no test of its own.
- Site-building and judging scripts changed today (`judges.mjs`, `check-feel.mjs`, `check-site-clip.mjs`, `record-owner-video.mjs`, `setup-worktree.mjs` sparse checkout, `check-concept`, `check-rule-homes`): tooling for building business sites, not run here.
- How the new country box looks on the designed order pages: the UI audit's area.
