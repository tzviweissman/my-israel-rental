# Code review, 29 Nov 2026

## In short
- Nothing serious in today's code. Two new features went in on the server side: "Remind me next time" (a customer asks to be reminded of a birthday or a holiday, and a week before it they get one text or email), and owners changing their designed site from the dashboard (a special deal, listings switched on and off, a reopen day while orders are paused). Both work on the local copy, and only the owner can change their own deal.
- Small issue for customers: if an owner puts a discount code in their site's special deal and later deletes that code, the site keeps showing it. A customer copies it and the order says "This code is not valid".
- Small issue for reminders: if the reminder text fails and the customer left no email, nothing is sent and the reminder waits a whole year.
- Fixed tonight: reminders no longer go out for a business its owner has hidden. Before the fix, its customers still got a text or email linking to a page that no longer opens (branch `claude/exciting-bell-tfn38l`).
- Needs your decision: none new.

## New findings

1. **[Low] Special deal shows a deleted discount code.** New in e34a2f9d / 3281b482. `backend/routes/marketplace/businesses.py:876-881` checks the code exists when the deal is saved. `page_edits.py:211` (`live_deal`) shows the stored code without checking it again. Proof on the local API: made code AUDIT10, saved a deal with it, deleted the code (`DELETE .../discount-codes/{id}` 200). `GET /business/dev-owner-bakery/page-edits` still returned `deal: {'title': 'Ten percent off', ..., 'code': 'AUDIT10'}`, while `discount-codes/check` for AUDIT10 answered `"This code is not valid"`. The same happens with a code switched off. Fix: in `get_page_edits`, look the code up (active, not deleted, not past its end) and drop `code` from the deal when it is not. This touches discount codes, so it is reported, not fixed.
2. **[Low] A failed reminder text loses the year.** `backend/routes/marketplace/occasion_reminders.py:292-298`: `run_once` moves the reminder to next year before `_send`. When the text fails and there is no email, nothing is sent. Proof: a local probe with texts on and a failing `_text` gave `run_once sent: 0`, and the reminder now reads `occasion_date 2027-12-06, notify_on 2027-11-29`. Booking reminders and website orders from the order form often have a phone and no email. Fix: if `_send` returns False, set the old `notify_on` back (or retry the next day once). This is the same pattern as the 16 Oct appointment-reminder line, which was fixed there on 23 Oct.
3. **[Low] Reminders for a hidden business.** `_send` checked only that the business exists. Proof: the probe with a business `active: False` emailed "Birthday is on 06.12" with a link to its removed listing. **Fixed** (below).

No other findings; none dropped.

## Fixed this run
- `bc90a5fd` Remind me next time: `_send` returns early for a business with `active: False`, the same rule that makes its public page 404. Checked after: the same probe gave `run_once sent: 0 emails: []`; `test_occasion_reminders.py` 4 passed.

## Still open
- `test-i18n-parity` fails the same 3 checks as on 24 to 28 Nov (stray `browse.*` keys in he.js, `browse.*` and `wizard.pick*` missing from en.js, two plural sets). The fixes are on the audit merge branches, not on main.
- 26 Nov [Medium]: starter shop flavour picks ignore a flavour being out of stock. 27 Nov: service cards with no business lead with "Provider". 25 Nov page draft and old payment links; 24 Nov staff test texts; 22 and 23 Nov discount-code items. All still waiting on a decision; not touched by today's code.

## Could not confirm
- The reminder email's stop link is a plain GET (`/occasion-reminders/{id}/stop`). Some work email filters open every link to scan it, which would stop the reminder before the customer reads it. Confirming this needs a real mailbox behind such a filter.
- `mir-listings.js` (a new listing's section on a designed site) writes "from" and "Order" in English only. Today only Cakes by Tova has the slot, and that site is English, so no Hebrew visitor sees it yet.

## Verified working
- **Remind me next time endpoints**, local API, on a real booking track link: a birthday with a day and a name saves (next year's date, because this one is under a month away); a birthday with no day gives 400 "Pick the day"; Chanukah gives 25 Dec 2027; an unknown occasion gives 422; a short or wrong token gives 404; an unknown stop id answers "Not found." The order form path skips table orders and never blocks the order. The STOP reply only stops an occasion reminder when the last text to that number was one. The hourly pass claims each reminder by its `notify_on`, so two server copies cannot both send it.
- **Special deal**: owner only (same `update_business` check); title 60 and text 140 characters; a code that is not the business's is refused 422; a deal on a removed or sold-out product is not shown; no deal while orders are paused. The deal card and the new listing sections escape every owner-typed text before it goes on the page, and the JSON put into the page escapes `<`.
- **server.js**: the baseline file name comes from a slug already limited to `[a-z0-9-]`; the 25 baseline files use the same product list as the live endpoint, so a site changes only where its owner changed something.
- **Prices**: `test_listing_price_parity.py` 17 passed.
- **Build**: production build passes.
- **Script tests**: 12 of 15 pass (the parity test above, plus the two in "Not checked").
- **Backend suite**: 2235 passed, 51 skipped, 44 failed, 22 errors. None is in a file changed today except one flaky test (in open-issues). The rest: tests that sign in with admin or seeded test accounts this sandbox does not set (`test_bulk_upload`, `test_role_switch`, `test_page_versions` and others: "login failed: 422 ... email ''"), and `test_mypy_clean` reading the sandbox's numpy stubs.
- **Secrets**: no key-shaped strings or env files in today's commits.
- **Other commits today** (site rules, judging tools, inspiration library, ad maker words): scripts that read local files and pages. Nothing in them touches data, secrets or the server.

## Not checked
- Live price check: not run. The nightly instructions say never to fetch myisraelrental.com, and the price check reads it. The parity test above was run.
- `test-moving-ad-checks.mjs` looks for the Windows path `backend/.venv/Scripts/python`. `test-order-picks.mjs` needs `GIG=<store listing id>`.
- How the deal card, the reminder box and the holiday line look: that belongs to the UI audit.
