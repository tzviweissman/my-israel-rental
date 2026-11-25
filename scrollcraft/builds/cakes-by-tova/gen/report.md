# Cakes by Tova: build report (16 to 17 Nov 2026)

Her three listings (weekly menu in shekels, Chanukah menu in shekels, cakes and treat boxes sent from abroad in dollars)
are one site: Home, Shop (weekly and Chanukah), Send a gift (dollars), Contact. Built in the worktree mir-cakes-by-tova
on branch site/cakes-by-tova, not committed or published yet.

- Opening: the baker's rack. Her tray photo fills the screen; the three menus are big labels; it shows each tray once on
  arrival and the visitor's pick changes the photo, the line, the price tag and the button.
- Shop: every product from her listings and flyers, flavours and sizes as tiles in each item's sheet, sizes priced from
  her own Chanukah flyer, real savings worked out from her prices (a dozen doughnuts 10% less than two half dozens).
  One order is saved to each listing it touches before WhatsApp opens.
- Gifts from abroad: its own page and basket in dollars (one order is one currency), delivery only.
- Paid generation: 8 pictures on the Higgsfield API at 0.25 credits each (read with get_cost), 2.0 credits: the plain
  sides of three tray photos, wide and tall (6, used), and two tries at a tall Sprinkle Sugar tray (refused by the paste
  check because the model moved the photo; not used, the card is a straight cut of her photo instead).
- Checks: check-build 65 of 68 pass; the three left are the two order-saving checks (below) and the second review.

## Not done yet
- Orders cannot be saved until her listings get the products the site sends (LISTING-CHANGES.json, run through
  backend/scripts/add_site_products.py --apply --convert-to-store). Dry run is clean: 22 products, ids match the site.
- OWNER-QUESTIONS.md is not sent: lead time (the form assumes 2 days), delivery fee, box prices for 9 and 12, the
  flavours on her flyer but not in her listing, kosher wording, more photos of her birthday cakes.

## For your call
- Write her products to the live listings and make them stores (needed for orders to save).
- Publish to /pages/cakes-by-tova once the products are in.
