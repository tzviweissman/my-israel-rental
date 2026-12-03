# Code review, 3 Dec 2026

## In short
- Nothing serious broke today. The one server change is the new morning reminder: at 7:00 each business with orders due that day gets one email listing them (and a text when texts are on). It works as written: it goes once a day, never twice, skips cancelled orders, counter sales and businesses that switched it off, and the customer details in it are made safe to show.
- Small: the settings line under the new switch says the list comes "by email" even for a business that turned its emails off. Such a business gets no morning email (only the text, if texts are on), so the sentence promises something that does not happen.
- Small, for later: the reminder looks through every order on the site every 15 minutes, because no index fits its search. Harmless at today's size; one index line fixes it.
- Fixed tonight: nothing. Both items need a choice of wording or a database index, which audits report and do not add.
- Needs your decision: nothing new. Still open from earlier: the 30 Nov High (old "choose up to N" choice prices now added to the total).

## New findings

1. **[Low] Settings hint promises a morning email to businesses with emails off.**
   `frontend/src/components/dashboard/TextNotificationsPanel.jsx:252` shows "On: at 7:00 ... you get a list of them with every detail by email, and by text when texts are on." whatever the email switch above it says. The sender uses `business_email()` (`backend/routes/marketplace/order_emails.py:42`), which returns nothing when `email_on` is False, so `_send_email` returns False and no email goes.
   Proof (code path run locally): with `email_on: False`, `business_email` returns `None`; `_send_email` returns False before building anything.
   Fix: when `emailOn` is false, show a third hint, e.g. "On: at 7:00 on the day orders are due, you get a text listing them (emails are off)." with a natural Hebrew line beside it in `he.js`; or hide the switch when both emails and texts are off.

2. **[Low] The morning reminder scans every order every 15 minutes.**
   `backend/routes/marketplace/order_day_reminders.py:116` searches `store_orders` by `status` and `needed_by` with no `business_id`; every index on the collection starts with `business_id` (`orders.py:284-302`).
   Proof (local database, `explain()` on the exact query): `['COLLSCAN']`.
   Fix: `await db.store_orders.create_index([("needed_by", 1), ("status", 1)], background=True)` beside the others in `orders.py`. Between 7:00 and 22:00 that is about 60 full reads a day; fine now, slower as orders grow. Not fixed: database index.

No other new findings. Nothing dropped.

## Fixed this run
None (see In short).

## Still open
- 30 Nov [High]: "choose up to N" products saved before 30 Nov with priced choices charge product price plus every choice (`choice_line`, untouched today).
- 1 Dec: `choice_line` refusals are English on a Hebrew order page.
- 2 Dec [Low]: once-per-customer and first-time discount codes not enforced for phones without a country code; +972 landlines cannot be sent on designed order pages; CLAUDE.md vs disk-check worktree removal.
- 1 Dec [Low]: failed replacement logo saved as "~gone~".
- 29 Nov [Low]: site deal keeps showing a deleted code; a failed reminder text loses the year.
- test-i18n-parity: the same 3 checks fail. `test-moving-ad-checks.mjs` wants the Windows venv path; `test-order-picks.mjs` needs `GIG=`.

## Could not confirm
- The morning text could not be exercised end to end in the sandbox: `texts_on` returned False for a hand-built business, so only the test's own text path (which passes) was seen. A long day in Hebrew (up to six names plus a link) may run to three or four text segments; worth a look at the real cost once one goes.

## Verified working
- **Morning order reminder** (`800bc647`, `f1058ecf`): `test_order_day_reminders.py` passes against the local database: nothing before 7:00, one email and one text at 7:05, nothing again at 7:20; open orders of that day only, in time order, all-day ones last; cancelled, tomorrow's and switched-off businesses left out; totals "6 × Challah" added as the prep list does. A failed send gives its claim back and is retried next pass; a sent one is kept, so no double sends even with two copies of the server. Customer name, items and notes are escaped (a name `<b>...</b>` arrived as `&lt;b&gt;` in the Hebrew email). The switch saves through the existing owner-checked `PUT /orders/emails`; `None` leaves it unchanged. English and Hebrew strings added together.
- **Prices**: `test_listing_price_parity.py` 17 passed.
- **Frontend build**: compiles (warnings only, the existing Tailwind ones).
- **Backend suite**: 2235 passed, 52 skipped, 53 failed, 22 errors. None in a file changed today. Same families as earlier nights (seeded sign-in accounts, `test_bulk_upload`, `test_role_switch`, `test_page_versions`, `test_jobs_end_to_end`, type coverage); `test_appointment_reminders` fails here because the sandbox has no mail key; `test_page_edits` most-ordered is the known flaky one.
- **Script tests**: 12 of 15 pass; the 3 failures are the known ones.
- `pre-commit-check.mjs` (`f334d86e`): message text only.

## Not checked
- PRICE CHECK DID NOT RUN: the live listings cannot be read from the sandbox (expected).
- The rest of the day's commits are site-builder rules, scrollcraft starters and CLAUDE.md wording, outside this audit's area.
