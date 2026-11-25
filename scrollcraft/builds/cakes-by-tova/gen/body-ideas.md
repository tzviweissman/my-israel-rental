# Cakes by Tova: the body after the rack (rules 3ad)

One plan. Facts only from src/record.json and the two catalogues. Photos only hers. The opening (#film) stays as is.

## 1. Paste into CONCEPT.md

## Body
- sections: #menu this week's menu sheet (Qissa's text menu with prices, food/qissa-menu-list.webp, set out like her own flyer p02); #chanukah the Chanukah doughnut box and cookie tray (Best Bean Best Cup's one panel per product with its add button, food/bestbean-colour-per-product.webp; Aardvark's open box, shops/ec-aardvark-sheet.webp); #abroad treats sent from abroad (La Joya's mosaic of different-sized product photos, food/lajoya-product-mosaic.webp; Vero's three-picture collage, shops/ec-vero-sheet.webp); #how your order as the WhatsApp message (Qissa's "two ways to taste: reserve or order", food/qissa.webp); #gallery out of Tova's oven (Theobroma's photo strip, food/theobroma.webp); #faq what to know before you order (Aardvark's FAQ, shops/ec-aardvark-sheet.webp); #card Tova's card as the closing band (Le Saint Georges' contact block, food/stgeorges.webp)
- signature: #menu | her weekly flyer as a working menu sheet: the visitor taps a flavour word (Sesame, Marble, Pecan) and an order slip beside the sheet writes itself, line by line, with the total in shekels | from: her own weekly menu flyer (p02) and the five bakes, prices and flavours in catalog-shop.js
- signature: #chanukah | the visitor fills a baker's box: picks half dozen or dozen, then one of her four fillings or assorted; the box fills with her real doughnuts and the paper tag swings to ₪50, ₪90, ₪55 or ₪95 | from: her Chanukah doughnut prices (one flavour or assorted, 6 or 12) and the four fillings in catalog-shop.js

## 2. Sections, in order

Type: every section headline is `--t3` (36 px at 1366), except #abroad at `--t5` (76 px at 1366, 42 px on a phone). 76 / 36 = 2.1, so SCALE passes. No h3 or "big" class over 36 px anywhere else. #card headline is `--t4` (52 px); the middle size stays 36.

Grounds (check-rhythm counts a change only above 24 apart in RGB; cream to blush is 18 and cream to ice is 23, which is why the page had 1 change):
cream, ice, blush, charcoal, cream (gallery and faq, when shown), blush. Sure changes: #abroad to #how (blush to charcoal) and #how to the next section (charcoal to cream or blush). Ice to blush is a third (25.5, too close to rely on).

### #menu: this week's menu sheet (signature)
- Ground: cream `#FBF4EC`. The sheet itself is white paper, radius 18 px, the raspberry-tinted shadow.
- Headline (36 px): "Fresh challah, babka and pies for your Shabbat table" (kept). Charcoal notched ribbon above it: "This week's menu".
- Laptop: two parts, 2/3 and 1/3. Left, the sheet, laid out like her flyer p02: five blocks in two columns. Each block has a ribbon title with the price ("Challah ₪25", "Chocolate Babka ₪55", "Loaf Cakes ₪55", "Cookies ₪50 a dozen", "Pies ₪60"), a round photo of that bake (96 px) and its flavours as a short list of words, each a button with a small heart tick like the flyer's bullets. Tapping a word fills its heart and adds that bake in that flavour. Babka has one line, "Chocolate babka, one loaf". Under the blocks, her sentence in full: "If you don't see your favorite flavor listed, just ask and we can provide."
- Right, the order slip: a narrow white slip that stays in view while the sheet scrolls. Empty: "Tap a flavour to start your order". Filled: one line per bake ("Challah, Sesame ₪25", with minus and plus), the total, and the raspberry button "Order" (to shop.html basket). This is the page's one raspberry button in this section.
- Bottom strip of the sheet, full width, as on her flyer's corner: "Decorated cakes, cupcakes and cake pops, by special order, from ₪140" with p23 (the number six cake) and the line button "Ask about a cake" (WhatsApp, as now). It replaces the separate special card.
- Phone: one column of blocks, round photo left of each title, flavour words wrap in rows (44 px tall each). The slip becomes the starter's bottom bar: count, total, "Order".
- Photos: p03 challah, p04 babka, p05 loaf cakes, p06 cookies, p07 pie, p23 special cake. p02 is the model for the layout only and is never shown (it lists bakes she has not confirmed, OWNER-QUESTIONS 2).
- Flavours shown: only the `opts` in catalog-shop.js. Build note: basket keys are already `id::option` (catalog.js), but the click handler opens the item when it has opts; let a key that already carries an option add straight.

### #chanukah: the Chanukah doughnut box and cookie tray (signature)
- Ground: ice `#E8F1F8`, the same ground the Chanukah tray gives the opening (add it to BRAND.md's colours, it is in use but not listed).
- Headline (36 px): "Fill a box of fresh doughnuts for Chanukah". Small line under it: "Chanukah treats, all month long."
- Laptop: left half, the box: a white baker's box drawn in code (like the one in p21), lid open, with 6 slots (3 by 2) or 12 (4 by 3). Each slot is a round cut of one real powdered doughnut from p10. Above the box two choices as plain words with an underline on the chosen one: "Half dozen / Dozen", then "Jelly / Cookies N Cream / Custard / Lemon Meringue / Assorted". On a choice the doughnuts drop in one after another (under 0.5 s in all), the lid label writes what is in it ("12 Custard doughnuts", or "12 doughnuts, assorted flavours"), and the paper tag on the box rim swings to the price. Under it the catalogue's own saving line ("Dozen is ₪90, 10% less than two half dozens"). Raspberry button: "Add the box" (adds `dd7d9ca93aac::<flavour+size>` or `5efa44c5b8e4::n6|n12`).
- For Assorted no slot is labelled with a filling: we do not know her mix.
- Right half, the cookie tray: her four Chanukah cookies as one long baking tray, four photos touching with no gaps, one 18 px radius round the whole tray. A paper tag on each: "Linzer ₪60", "Frosted Sugar ₪50", "Chocolate Dipped ₪45", "Sprinkle Sugar ₪40", "a dozen" under each, and a line button "Add". Line under the tray: "Beautiful, buttery Chanukah cookies."
- Phone: the box first, full width (6 as 3 by 2, 12 as 3 by 4), the choices as two rows of words that wrap; then the tray as 2 by 2, still touching.
- Photos: p10 (doughnut rounds), p14 Linzer, p15 frosted, p17 chocolate dipped, p19 sprinkle.

### #abroad: treats sent from abroad (the big headline and the collage)
- Ground: blush `#F6E3E8`.
- Headline at 76 px, across the left 60%, three lines: "Far away? Send a treat to Israel". Under it her sentence: "A custom cake or a treat box, thoughtfully wrapped and hand delivered to your friends and family in Israel."
- Collage, right side, overlapping the headline's last line: four of her photos at clearly different sizes, straight, no tilt. p24 cookie cake 420 by 560, p22 cupcakes 270 by 360, p25 cake pops 180 by 240, p26 chocolate pretzels in their box 180 by 240. Largest to smallest is 5 to 1 by area (BLEED asks 1.6).
- Under the headline, three lines with a rule between them, not cards: "Birthday cakes and cookie cakes, your flavour, colours, design and writing, from $35"; "Treat boxes, from $16"; "Chanukah boxes, from $10". Then the raspberry button "See the gifts, in dollars" (gifts.html). Prices in dollars only.
- Phone: headline 42 px, then the collage as p24 full width with p22 and p25 side by side under it (p26 dropped), then the three lines and the button.
- Photos: p24, p22, p25, p26.

### #how: your order as the WhatsApp message
- Ground: charcoal `#2A2326` (her card's ribbon), text cream. Links cream and underlined (lavender is too dark here).
- Headline (36 px), the visitor's words: "How do I order? Fill your basket and send one WhatsApp".
- Laptop: left, the headline. Right, one cream message bubble with a tail, showing the order exactly as the shop writes it for WhatsApp (copy the format from shop.js). If the visitor already has a basket it shows their own lines; if not, an example from the catalogue: "1 Challah (Sesame) ₪25, 1 Chocolate Babka ₪55". Three short notes sit beside the bubble, each joined by a thin line to the part of the message it explains: "Your bakes and flavours", "Delivery in Jerusalem, for an extra fee we confirm with you", "Tova confirms it on WhatsApp". No numbered circles and no `<ol>`; mark it up as a `<dl>`.
- Under it, her line "If you don't see your favorite flavor listed, just ask and we can provide." and the link "Ask Tova on WhatsApp".
- Phone: headline, the bubble full width, the three notes under it as plain lines with a small tick.
- Photos: none.
- Fact to remove: today's step says "Delivery or pickup". Pickup is not in the record (OWNER-QUESTIONS 4), so say delivery only.

### #gallery: out of Tova's oven (filled live, may be hidden)
- Ground: cream. Heading (36 px): "Out of Tova's oven this month". Layout as now.

### #faq: what to know before you order (filled live, may be hidden)
- Ground: cream. Heading (36 px), the visitor's words: "What should I know before I order?" Layout as now.

## 3. Her own menu bar and closing band

### The bar: a shelf with a piped edge (replaces header.top, a.mark, nav.nav, div.top-r, a.btn-line, button.menu-btn)
- `header.tv-shelf#top`: a full-width cream strip, flush to the top, not a floating pill. Its lower edge is a row of small piped scallops (the CBT-B1 scallop, in cream over the page).
- Left: `a.tv-name`, her round cupcake mark and "Cakes by Tova" in Young Serif.
- Middle: `nav.tv-pages#nav`, the four pages as plain serif words with no pills and no boxes: Home, Shop, Send a gift, Contact. The current page has a raspberry scallop under its word.
- Right: `a.tv-order`, the Order button as a raspberry rectangle with the 18 px radius, and hanging from its lower edge the charcoal notched ribbon `span.count#count` with the basket count.
- Phone: `button.tv-open#menu-btn` with the word "Menu" at the right, beside the Order button. The nav opens as a cream sheet dropping from the shelf, its pages as large serif lines (26 px), each 56 px tall, with the same scalloped lower edge.
- Works as now: the ids `top`, `nav`, `menu-btn` and `count` are kept, so site.js needs no change. Only `span.count` is shared with the starter's markup (1 of 12 classed elements).

### The closing band: Tova's card (replaces section.close)
- `section.tv-card#card`, ground blush. It is her business card (p01) redrawn, not the photo (the photo shows a phone line and an Instagram name she has not confirmed).
- A charcoal ribbon runs edge to edge across the band at one third of its height, notched at the right end, as on her card. The headline sits on it in cream at 52 px: "Homemade, baked to order for you."
- Her cupcake mark, large (160 px, on a cream circle), sits at the left and overlaps the ribbon's top edge, as the cupcake does on her card.
- Under the ribbon, set like the card's three lines (`ul.tv-lines`): "WhatsApp +1 404-903-9461", "E-mail eidex.tova01@gmail.com", "Jerusalem". Right of them the raspberry button "Order" (`a.btn`, shop.html) and the link "Ask Tova on WhatsApp".
- No arrow in the button and no giant wordmark under the band.
- Phone: mark centred above the ribbon, headline on the ribbon at 34 px over two lines, the three lines, then the button full width.
- Shares only `a.btn` with the starter's close (1 of 8 classed elements). The footer after it stays the starter's five parts (3v.1).

## 4. Headings in the visitor's words
- #how: "How do I order? Fill your basket and send one WhatsApp"
- #faq: "What should I know before I order?"

## Not used, and why
- No order deadline or baking day anywhere: she has not given one (OWNER-QUESTIONS 3).
- No pickup, no delivery price, no areas beyond "Delivery in Jerusalem for an extra fee" (OWNER-QUESTIONS 4).
- No kosher word or badge (BRAND.md ban).
- No edge-to-edge photo: her photos are upright phone pictures and a wide band would cut the bake. The collage carries BLEED.
