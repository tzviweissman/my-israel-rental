# Code review, 30 Nov 2026

## In short
- Top issue, for customers and food businesses: a "choose up to 3" product that already had a price typed on each choice now costs much more. Until today those choice prices were ignored; since today's paid choices feature they are added. A 115 shekel platter with a price of 115 on each flavour now comes to 460 on the order form, the shop page and the saved order. Nothing on the dashboard warns the owner.
- Everything else in today's server changes works: paid extras ("Grilled chicken +5"), "more picks for 12 more", and free sauces chosen from one section all price the same on the order form, the shop page and the server, and wrong picks are refused.
- Fixed tonight: nothing. The one issue is about prices, which an audit reports and does not change.
- Needs your decision: whether to look at the live listings that have "choose up to N" with prices on the choices (Bawk Bawk first), and either clear those prices or treat a price saved before today as not added.

## New findings

1. **[High] Old "choose up to N" choice prices are now added to the price.** From adc83e21. `backend/routes/marketplace/orders.py:2528` (`choice_line`) adds every chosen option's `price` to the product price. Until this commit the model comment in `shared.py:663` said "Option prices are not added", the order code charged the product price only, and the dashboard showed a "Price" box on every choice with the help text "Leave the price empty to use the product price". So an owner could have typed a price on each choice of a picks product, and it did nothing. The website reader also fills choice prices with each variant's full price (`product_extract.py:934`).
   Proof on the local API, a store listing with `Medium Platter`, price 115, `picks: 3`, three options priced 115, `POST /api/marketplace/order-form/{id}/orders?dry_run=true` with all three picked:
   `"name": "Medium Platter (Fire, BBQ, Honey)", "price": 460.0 ... "total": 460.0` (before this commit: 115).
   The order page (`OrderPage.jsx` `pickPrice`) and the starter shop sheet (`scrollcraft/starter/shop.js` `pickPrice`) compute the same 460, so the customer sees it before sending, but it is not what the owner set.
   Fix options (Tzvi's call, touches prices and stored data): a one-time look at live listings with `picks` and any priced option, clearing prices that equal the product price; or a flag saved with the new editor (`extras_priced: true`) so only choices priced after 30 Nov are added. Severity High: a broken price for customers if any live listing has it, which this sandbox cannot see.

No other findings; none dropped.

## Fixed this run
- None.

## Still open
- `test-i18n-parity` fails the same 3 checks as on 24 to 29 Nov (stray `browse.*` keys in he.js, `browse.*` and `wizard.pick*` missing from en.js, two plural sets). The fixes are on the audit merge branch (PR "Audit fixes 2026-11-30").
- 29 Nov [Low]: site deal keeps a deleted discount code; a failed reminder text loses the year. Code untouched today.
- 26 Nov [Medium]: starter shop flavour picks and out of stock; older lines as in open-issues.md.

## Could not confirm
- Whether any live listing has a "choose up to N" product with prices on its choices (finding 1). Needs a read of the live listings, which this audit does not do.

## Verified working
- **Paid choices** (local API dry run orders and `test_choice_extras.py`): a priced choice is added once per pick; past `picks_included` the `more_price` is added once; free sides must come from the product's `sides_from` section, at most `sides` (or `sides_more` with the extra), no repeats, nothing from another section (`Fries` refused), and a product with no sides refuses any. A plain product with sides names them on the line at its own price.
- **Price parity**: the order page and the starter shop sheet use the same sum as `choice_line`; `test_choice_extras.py` 4 passed, `test_listing_price_parity.py` 17 passed, `test-gig-price.mjs` and `test-store-basket.mjs` pass.
- **New dashboard and order words**: all 13 new keys (`editListing.sides*`, `picksIncluded`, `morePrice`, `choiceExtra`, `order.pickMore`, `order.sidesIncluded` and the rest) are in both en.js and he.js.
- **Sign-up photos** (1c4dd903, d504c36a): photos picked before sign-in are copied out of the FileList before it is reset; the reader's photos go through the existing `compressImage`, which never throws. No change to sign-in itself.
- **mir-catalog.js**: photos and sections kept from the built list are read from the page's own HTML, and the photo is set as `img.src`, never as markup.
- **hf.py**: the Kling 3.0 sound rate is read only when the rate text has a `(sound=on|off): $x` line; otherwise the old rules apply and an unknown price still refuses.
- **Build**: production build passes.
- **Script tests**: 12 of 15 pass (the parity test above, plus the two in "Not checked").
- **Backend suite**: 2230 passed, 51 skipped, 53 failed, 22 errors. None is in a file changed today; `test_page_edits.py` (changed today) passes 23 of 23 on its own. The rest: tests that sign in with seeded accounts this sandbox does not set, `test_mypy_clean` on the sandbox's stubs, and tests that make their own sign-in token with a secret different from the one the local API was started with (this run's setup; "Invalid token").
- **Secrets**: no key-shaped strings or env files in today's commits; no change to server.js, requirements or package.json.
- **Other commits today** (site rules, judges, kit pieces, inspiration notes, worktree and disk tools, republished business pages): scripts and static pages that read local files. Nothing in them touches data, secrets or the server.

## Not checked
- Live price check: not run. The nightly instructions say never to fetch myisraelrental.com, and the price check reads it. The parity test above was run.
- `test-moving-ad-checks.mjs` looks for the Windows path `backend/.venv/Scripts/python`. `test-order-picks.mjs` needs `GIG=<store listing id>`.
- How the new choice, extra and sauce controls look on the order form and the dashboard: that belongs to the UI audit.
