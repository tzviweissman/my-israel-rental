# Parts library

Written by `node scripts/parts.mjs` from docs/parts/parts.tsv, the sites' `data-part` attributes, docs/inspo/our-moves.tsv,
docs/parts/site-sections.tsv, the judges (docs/judge-notes.jsonl) and docs/parts/live.json (`scripts/parts-live.py`). Do not edit
by hand: add or change a part in parts.tsv and run the script.

How a build uses it (Tzvi, 5 Dec 2026, "each build gets faster and better than the last"): pick each section from the parts
below, best record for this kind of business first, and give it `data-part="<id>"`; a new idea becomes a new row. After
judging, `node scripts/judge-lessons.mjs --add <build>` and this script put its scores on its parts; a fault found once
is fixed in the part (kit/pieces/ or the site it lives in), never only in one site.

Live numbers: last 30 days, read 2026-12-05T18:11+00:00. "Acts per 100" is WhatsApp, phone, email and order taps per 100 visitors, shown from 20 visitors; "taps in it" is every tap made inside that part's own sections (sent since 6 Dec 2026); "reached" is the share of page views that scrolled to the part (from 20 page views, sent since 7 Dec 2026): a part few reach is a part to move up or a section above it to fix.

## Tried on our sites (37), best first (acts per 100, then judges)

| part | kind | status | sites | section score | site rating | visitors | acts per 100 | taps in it | reached | orders |
|---|---|---|---|---|---|---|---|---|---|---|
| **split-opening** Split opening halves | opening | site | l-a-cholent-by-rabbi-samuels |  |  | 71 | 50.7 |  |  | 2 |
| **review-source** Review with name and source | proof | site | l-a-cholent-by-rabbi-samuels, michal-simkin |  |  | 72 | 50 |  |  | 2 |
| **scroll-film** Scroll plays a film | opening | site | american-crust, bake-away, aidy-yaniv, finest-cut, gremier-coffee, krysp, l-a-cholent-by-rabbi-samuels, ls-fruit-platter, m-and-n-jewelry, daniel, the-brown-box, rena-lipschitz, cakes-by-tova |  | 3.57 | 285 | 26.32 |  |  | 6 |
| **product-cards** Product cards with price and Add | section | site | american-crust, bake-away, aidy-yaniv, chicken-munch, finest-cut, gifted-israel, gremier-coffee, l-a-cholent-by-rabbi-samuels, ls-fruit-platter, michal-balloons, m-and-n-jewelry, ravit-hen, the-brown-box, rena-lipschitz, cakes-by-tova |  | 3.57 | 335 | 24.18 |  |  | 7 |
| **branches-map** Branches beside a map | section | site | american-crust, clean-plus, daniel |  | 3.5 | 135 | 20 |  |  | 3 |
| **info-facts** Practical facts block | section | site | american-crust, bake-away, blazin-boards, aidy-yaniv, elisheva-brandeis, the-gift-boutique, hadassah-prys, ls-fruit-platter, michal-yodaiken, noa-levi, ravit-hen, the-brown-box, rena-lipschitz |  |  | 230 | 18.26 |  |  | 4 |
| **type-stage** Giant letters, object lands on them | opening | site | american-crust, blazin-boards, aidy-yaniv, chicken-munch |  |  | 188 | 18.09 |  |  | 4 |
| **gallery** Photo gallery grid | section | site | american-crust, bake-away, chicken-munch, clean-plus, elisheva-brandeis, finest-cut, the-gift-boutique, gifted-israel, gremier-coffee, hadassah-prys, m-and-n-jewelry, noa-levi, daniel, ravit-hen, cakes-by-tova |  | 3.54 | 260 | 16.54 |  |  | 5 |
| **question-cards** Question cards | section | kit | american-crust, clean-plus, gifted-israel, gremier-coffee, hadassah-prys, michal-yodaiken, cakes-by-tova |  | 3.54 | 182 | 15.93 |  |  | 3 |
| **price-menu** Menu or price list in rows | section | site | bake-away, blazin-boards, elisheva-brandeis, the-gift-boutique, hadassah-prys, kashermybnb-kashering-services, michal-balloons, daniel, the-brown-box |  |  | 89 | 15.73 |  |  | 1 |
| **story-text** Short story block | section | site | bake-away, chicken-munch, clean-plus, the-gift-boutique, gifted-israel, gremier-coffee, kashermybnb-kashering-services, ls-fruit-platter, michal-simkin, noa-levi, rena-lipschitz, cakes-by-tova |  | 3.54 | 105 | 15.24 |  |  | 2 |
| **closing-band** Closing contact band | section | site | american-crust, bake-away, blazin-boards, aidy-yaniv, chicken-munch, clean-plus, elisheva-brandeis, finest-cut, the-gift-boutique, gifted-israel, gremier-coffee, hadassah-prys, kashermybnb-kashering-services, ls-fruit-platter, michal-balloons, michal-simkin, michal-yodaiken, m-and-n-jewelry, noa-levi, daniel, ravit-hen, the-brown-box, rena-lipschitz, cakes-by-tova |  | 3.54 | 336 | 14.88 |  |  | 5 |
| **numbered-list** Numbered editorial list on white | section | site | american-crust, finest-cut, the-gift-boutique, gifted-israel, gremier-coffee, hadassah-prys, kashermybnb-kashering-services, ls-fruit-platter, michal-yodaiken, m-and-n-jewelry, daniel, ravit-hen, cakes-by-tova |  | 3.57 | 218 | 14.68 |  |  | 3 |
| **product-worlds** Each product brings its own world | section | kit | elisheva-brandeis, gifted-israel, gremier-coffee, ls-fruit-platter |  |  | 45 | 11.11 |  |  |  |
| **statement-band** Statement band | section | kit | blazin-boards, chicken-munch, finest-cut, hadassah-prys, m-and-n-jewelry |  |  | 87 | 9.2 |  |  | 1 |
| **mirror-first-screen** First screen with mirror test | opening | site | clean-plus, elisheva-brandeis, the-gift-boutique, michal-simkin, noa-levi, ravit-hen |  | 3.5 | 20 | 5 |  |  |  |
| **promise-bar** Promise bar and icon row | proof | site | blazin-boards, finest-cut, gremier-coffee, michal-balloons |  |  | 41 | 4.88 |  |  |  |
| **bento** Bento grid | section | kit | cakes-by-tova |  | 3.57 | 5 |  |  |  |  |
| **box-builder** Fill the box | builder | kit | cakes-by-tova |  | 3.57 | 5 |  |  |  |  |
| **occasion-chooser** Occasion chooser | section | kit | cakes-by-tova |  | 3.57 | 5 |  |  |  |  |
| **tabs-numbers** Tabs that change numbers in place | section | kit | clean-plus, finest-cut, rena-lipschitz |  | 3.5 | 14 |  |  |  |  |
| **cards-arrive** Cards arrive one by one | section | site | clean-plus, the-gift-boutique, michal-simkin, noa-levi |  | 3.5 | 10 |  |  |  |  |
| **plan-by-tapping** Tap the rooms to build a plan | builder | site | clean-plus |  | 3.5 | 5 |  |  |  |  |
| **light-switch** Light switch and flashlight | opening | kit | hadassah-prys |  |  | 19 |  |  |  |  |
| **day-night** Day to night on the same scene | opening | idea | hadassah-prys, rena-lipschitz |  |  | 19 |  |  |  |  |
| **pic-facts** Picture beside four facts | section | kit | elisheva-brandeis, michal-balloons, ravit-hen |  |  | 17 |  |  |  |  |
| **camera-fly-in** Camera flies into the place | opening | site | finest-cut, kashermybnb-kashering-services, ravit-hen |  |  | 15 |  |  |  |  |
| **one-huge-object** Giant product over giant word | opening | kit | blazin-boards |  |  | 14 |  |  |  |  |
| **scale-grow** Sizes grow at true scale | section | kit | blazin-boards |  |  | 14 |  |  |  |  |
| **circle-reveal** Circle reveal second photo | effect | kit | michal-balloons, noa-levi |  |  | 11 |  |  |  |  |
| **picture-buttons** Picture buttons swap hero | opening | kit | gifted-israel |  |  | 11 |  |  |  |  |
| **category-icons** Category icon row | menu | site | gifted-israel |  |  | 11 |  |  |  |  |
| **callouts** Product with true facts around it | section | kit | finest-cut |  |  | 9 |  |  |  |  |
| **particles-form** Pieces gather into a shape | opening | site | michal-balloons |  |  | 7 |  |  |  |  |
| **still-photo-words** Plain photo with live clock | opening | site | michal-yodaiken |  |  | 7 |  |  |  |  |
| **cutout-tiles** Cut-out tiles | section | kit | noa-levi |  |  | 4 |  |  |  |  |
| **pointer-reveal** Pointer plucks or reveals | effect | kit | aaron-kaluszyner |  |  |  |  |  |  |  |

## In the kit, not on a site yet (47)

- **photo-in-name** (opening, any): A full-screen photo shrinks into a slot between the words of the name and keeps swapping photos there.
- **layered-parallax** (opening, any): The cut-out subject stands in front of the huge name with layers shifting slightly with the mouse (laptop only).
- **depth-pieces** (effect, food, shop): Cut-out pieces on the first screen move at their own speed as the page scrolls, near ones faster.
- **plan-to-real** (opening, cake, event, cleaning, building): The owner's sketch or plan turns into the finished thing as you scroll.
- **ticker-strip** (edge, food, shop): One moving strip of real facts sits where the page turns from dark film to light section.
- **scallop-edge** (edge, food): A coloured band meets a cream one with a tray-liner scalloped edge instead of a hard line.
- **swipe-draw** (effect, food, shop): Each item's coloured smear draws out once as it comes into view.
- **zigzag-steps** (section, service, event, rental): A picture and words change sides each step, labelled Step 1, 2, 3.
- **peek-row** (section, food, rental, event): A row of cards whose last one is cut off, swiped sideways to show there is more.
- **glow-cards** (effect, service, salon): A soft light follows the mouse across price or treatment cards and their borders glow.
- **fan-photos** (effect, salon, decor, trainer): Five or more of the owner's photos fan out under the headline by mouse, once on phone.
- **rolling-letters** (effect, any): The letters of a link or button roll up on hover.
- **curtain** (edge, any (multi-page)): Slabs of the brand colour sweep up on a link and the next page opens as they leave.
- **tilted-label** (section, any): A small stamp, price tag or ribbon label turned a few degrees over each section heading.
- **rotating-word** (opening, any): One word in the headline changes among three or four of the owner's real occasions every 2.4 seconds.
- **smooth-wheel** (effect, any): On laptops the wheel eases to a target and moves the real scroll position.
- **slide-over** (edge, any): The next section rises over the last as a sheet with a rounded top edge.
- **lift-footer** (footer, any): The footer stays put while the page above rises away to reveal it.
- **shrink-frame** (edge, any): The full-screen opening photo scales down into a framed picture and the story writes in beside it.
- **colour-panels** (section, food, shop): Each of three to six lines gets a full-screen panel in its own colour, name big, price and Add on it, wiping up over the last.
- **giant-name-bookend** (footer, any): The business name set huge in the opening comes back the same size as the closing footer.
- **trail** (effect, any): Small marks of the business appear down the margin as you scroll and something rises at the end.
- **pixel-dissolve** (edge, any): A full-bleed photo breaks into blocks of the next section's colour as it leaves.
- **customer-reels** (proof, shop, service): Upright 9:16 clips from customers with first name and area, all in view, muted with a sound button.
- **sliced-word** (effect, any): A giant word of five strips slides in and breaks apart or re-forms when a tab picks it (slice.js).
- **story-act** (section, food, shop): One stage pinned for several screens, the object big in the middle, each scene doing one thing to it (act.js).
- **thread-object** (effect, food, shop): One of the business's own objects glides down the page and lands in each section's picture (travel.js).
- **custom-cursor** (effect, any): The pointer is drawn from the business's world and becomes the normal text cursor in fields.
- **card-grows-film** (edge, any (2+ films)): A small clip grows to fill the screen and becomes the next scene.
- **tweaks-panel** (builder, any): A page of switches and sliders for layout, type, accent and interactions instead of "make it pop" (tweaks.js).
- **reviews-with-item** (proof, food, shop): A review shows the item it was for and an Order this button (reviews.js).
- **qr-order** (order, food, shop): On a laptop the order summary shows a QR that opens the written WhatsApp message on the phone (qr.js).
- **waphone-order** (order, food, service): A phone drawing shows the order text typing into a WhatsApp chat.
- **order-slip** (order, food): A receipt slip writes each choice line by line as the visitor picks.
- **gift-card** (order, any): Gift cards are bought on the order page, hidden until the owner turns it on.
- **ground-colour-shift** (effect, food, shop): The whole background slides through the colours of each product as you scroll.
- **draw-line** (effect, service, rental): A route traces as you scroll with figures under it (route.js).
- **stack-cards** (steps, service, any): Step or promise cards stick one a little lower and turned, landing on the one before; 3 or 4 cards.
- **first-screen-arrival** (opening, any): The first screen comes in once in a set order (name, words, picture, button) when there is no opening film.
- **button-facts** (opening, any): Three short true facts sit small and plain right under the main button.
- **picture-3d** (effect, any): One photo drawn in WebGL: rings spread from the pointer, it swells under it, or it bends with scroll speed.
- **order-sheet** (order, food, shop): The shop page opens in a sheet over the page the visitor is on instead of loading a new page.
- **piece-word** (opening, food, shop, gift): A word, usually the name, is spelled in the business's own product cut-outs, packed close.
- **pointer-pull** (effect, any): A button or the product cut-out leans toward the pointer and eases back when it leaves.
- **menu-row-pictures** (section, food): Phone: each menu row has a small picture. Laptop: one large picture beside the list changes as the pointer moves over the rows.
- **scroll-list** (section, food, shop, service): The line crossing the middle of the screen picks the big picture held beside the list; a phone shows each line's own picture.
- **turn3d** (section, food, shop, gift): A flat product (card, board, box lid) built in CSS 3D turns with the scroll while the steps beside it pass.

## Ideas, not built yet (60), most sources first

- **exploded-view** (section, food, repair, jewellery; 6 sources): The product comes apart as you scroll and each part is named with a real fact.
- **count-up** (proof, any; 4 sources): Real proof figures count up once to the exact number (never prices).
- **progress-line** (menu, any; 4 sources): A thin accent line down the edge fills as the long page scrolls.
- **chapter-labels** (menu, any; 3 sources): Tiny numbered chapter name bottom right ("02 Let the good stuff fall") and a "skip to" link bottom left on a long film.
- **light-up-sentence** (effect, any; 3 sources): One sentence goes word by word from grey to ink as it scrolls past, at most one per site.
- **instant-quote** (order, service, rental; 3 sources): Two or three questions give a real price from the owner's own record and carry the answer into the order.
- **one-light-section** (edge, any; 3 sources): A single pale section (often the FAQ) joined by a hard clean edge.
- **hover-preview-list** (menu, any; 3 sources): Pointing at a list row turns the cursor into a View bubble and swaps a preview photo.
- **alternating-worlds** (section, any; 3 sources): Dark film, white list, full-bleed photo and giant type alternate so no two neighbours match.
- **branching-hero** (opening, any; 2 sources): Two clips from one start picture, one per half of the screen, for a business with two offers.
- **video-to-layers** (effect, any; 2 sources): The clip's last frame is swapped for the same picture as layers so the page reacts to the pointer.
- **panel-wipe** (effect, any; 2 sources): A panel rises over a still photo that does not move itself, labels sliding up with it.
- **pour-flood** (edge, food, shop; 2 sources): The seal is punched or the wrapper torn and the product fills the screen as the next section's ground.
- **depth-turn** (section, shop, food; 2 sources): A 3D model of the one hero item spins by drag or two buttons with dots opening owner facts.
- **ending-backwards** (footer, food, shop; 2 sources): The page closes on the opening's movement played backwards from one clip.
- **story-to-button** (section, any; 2 sources): One device (checklist, box, route) advances a step each section and its last step is the order button.
- **photo-sphere** (section, event, decor; 2 sources): A ball of the business's own photos turns as you drag, logo inside.
- **made-by-hand** (effect, food, gift, flowers; 2 sources): Gloved hands reach in from the far side and lay the pieces of a board or cake into place in short moves.
- **paper-cut-scene** (section, any; 2 sources): Layered cut-paper shapes with one soft light in the site's own colours.
- **two-axis-chooser** (section, food (8+ items); 2 sources): The visitor drags a marker on a taste map and the nearest real item shows with price and Add.
- **live-art** (effect, any; 2 sources): A field of lines or dots seeded from the business name bends round the pointer behind the words.
- **platter-builder** (builder, food; 2 sources): Wedges fill a round plate as the visitor picks flavours, with real price and one Add.
- **tray-counter** (section, food; 2 sources): Each product sits in a foil pan with a taped label, the lead one twice the size.
- **price-with-booking** (order, service, rental; 2 sources): The prices or total sit beside the form on a laptop and above the send button on a phone.
- **hang-over-card** (edge, any; 2 sources): A booking or order card sits a third to half over the next section.
- **return-hook** (section, food, service; 2 sources): A For Chanukah row or Most people book again after 6 weeks shows what brings the customer back, plus Order again.
- **benefit-headings** (section, any; 2 sources): Each heading states what the visitor gets on its own.
- **reviews-open** (proof, any; 2 sources): Real reviews are fully shown and stacked, never in a carousel or fold-out.
- **rating-top** (proof, any; 2 sources): A real star score and count with the Google mark sits above the headline.
- **best-sellers** (section, shop, food; 2 sources): Cards with a round plus that adds without opening the product.
- **struck-price** (order, shop; 2 sources): Real saving shown with the old price crossed out.
- **fact-chips** (section, shop; 2 sources): Short chips such as model is X tall, what fits inside the bag, answering every question.
- **phone-product-photos** (proof, shop; 2 sources): 4:5 or 9:16 customer photos of the product in use beside the studio shots.
- **facts-pin** (section, service, beauty; 2 sources): Labels with connector lines point at what is special right on the picture.
- **footer-headline-fill** (footer, any; 2 sources): A big faded outline sentence in the footer becomes solid as you reach it.
- **edge-readouts** (effect, any; 2 sources): Small vertical labels and coordinates at the screen edges make it feel made for that world.
- **signature-button** (effect, any; 2 sources): A button with one clipped corner repeated on menu and form.
- **photo-travel-flip** (effect, any; 2 sources): One framed photo slides across and swaps picture as it lands, plain stack on phones.
- **free-sample** (order, service, food; 2 sources): A short quiz or estimator ends on a real answer carried into the order.
- **story-ends-frame** (opening, any; 2 sources): An upright film with the same story rather than the laptop one cropped.
- **find-with-map** (section, food, shop; 1 source): A huge picked box on a map lets the visitor find where to collect or choose.
- **compare-cards** (section, service, rental; 1 source): Two models as cards with the same bars in the same order and one form listing both prices.
- **promo-tiles** (section, shop; 1 source): Two collection tiles side by side, each with photo, line and button.
- **size-chips** (order, shop, food; 1 source): Chips pick size and quantity and the button shows the total.
- **thumb-gallery** (section, shop; 1 source): Small thumbnails of the same product under the big photo.
- **you-might-like** (section, shop, food; 1 source): A row of related items at the end of the product page.
- **dish-rolls-in** (section, food; 1 source): Each dish arrives with its rating and who made it.
- **hover-open** (section, food, shop; 1 source): Hovering lifts one card forward and the others make room; a click opens size and Add in place.
- **hover-zone** (section, rental, place; 1 source): Hovering a table or room on a plan shows its price or details card.
- **big-word-options** (section, any; 1 source): Buy, Sell, Rent as huge rows each with a thin arrow that slide as you pass.
- **mode-switch** (menu, place, food; 1 source): A small Morning, Day, Evening, Night control changes the page look and shows the time by the logo.
- **brand-voice-cookie** (footer, any; 1 source): The cookie box is worded in the brand's own voice with equal buttons.
- **start-button-gate** (opening, any; 1 source): One round Start button between the headline words waits for a press.
- **ghost-product** (effect, any; 1 source): The product sits faint behind big numbers so they never float on nothing.
- **wave-quote** (proof, any; 1 source): A customer's sentence beside a wave and play dot, only with a real recording.
- **page-change-two-pages** (edge, any (multi-page); 1 source): The old page shrinks to a card and slides away as the new page arrives.
- **card-stack-3d** (opening, event, gallery; 1 source): A fan of photo cards spirals in through depth and settles into a grid.
- **word-split-reveal** (opening, food; 1 source): A restaurant name on black splits apart and the film plays in the gap.
- **texture-detail** (effect, any; 1 source): Real facts of the business (prices, hours, clocks) drift as a quiet texture behind a headline.
- **variation-picker** (builder, ads; 1 source): A numbered picker of many variations with risk labels where Tzvi's picks are saved.

## Live sites

| site | parts | visitors | contact taps | order taps | orders |
|---|---|---|---|---|---|
| american-crust | type-stage, scroll-film, product-cards, branches-map, numbered-list, info-facts, question-cards, gallery, closing-band | 124 | 2 | 24 | 3 |
| l-a-cholent-by-rabbi-samuels | scroll-film, split-opening, product-cards, review-source | 71 | 2 | 34 | 2 |
| chicken-munch | type-stage, product-cards, gallery, story-text, statement-band, closing-band | 38 | 2 | 3 | 1 |
| hadassah-prys | day-night, light-switch, statement-band, price-menu, info-facts, numbered-list, gallery, question-cards, closing-band | 19 | 1 | 0 | 0 |
| the-brown-box | scroll-film, product-cards, price-menu, info-facts, closing-band | 16 | 0 | 2 | 0 |
| blazin-boards | type-stage, one-huge-object, scale-grow, promise-bar, statement-band, price-menu, info-facts, closing-band | 14 | 0 | 2 | 0 |
| ls-fruit-platter | product-worlds, scroll-film, product-cards, story-text, numbered-list, info-facts, closing-band | 13 | 1 | 1 | 0 |
| aidy-yaniv | type-stage, scroll-film, product-cards, info-facts, closing-band | 12 | 0 | 1 | 0 |
| bake-away | scroll-film, product-cards, price-menu, story-text, info-facts, gallery, closing-band | 11 | 0 | 7 | 1 |
| gifted-israel | product-worlds, picture-buttons, category-icons, product-cards, story-text, numbered-list, gallery, question-cards, closing-band | 11 | 0 | 2 | 0 |
| gremier-coffee | scroll-film, product-worlds, promise-bar, product-cards, story-text, numbered-list, gallery, question-cards, closing-band | 11 | 0 | 0 | 0 |
| elisheva-brandeis | product-worlds, mirror-first-screen, gallery, price-menu, pic-facts, info-facts, closing-band | 10 | 1 | 0 | 0 |
| finest-cut | camera-fly-in, scroll-film, promise-bar, statement-band, product-cards, callouts, tabs-numbers, numbered-list, gallery, closing-band | 9 | 0 | 0 | 0 |
| m-and-n-jewelry | scroll-film, statement-band, product-cards, numbered-list, gallery, closing-band | 7 | 0 | 0 | 0 |
| michal-balloons | particles-form, promise-bar, product-cards, price-menu, pic-facts, closing-band, circle-reveal | 7 | 0 | 0 | 0 |
| michal-yodaiken | still-photo-words, numbered-list, info-facts, question-cards, closing-band | 7 | 0 | 0 | 0 |
| daniel | scroll-film, price-menu, numbered-list, branches-map, gallery, closing-band | 6 | 1 | 0 | 0 |
| kashermybnb-kashering-services | camera-fly-in, price-menu, numbered-list, story-text, closing-band | 6 | 0 | 0 | 0 |
| cakes-by-tova | scroll-film, occasion-chooser, product-cards, bento, story-text, box-builder, numbered-list, gallery, question-cards, closing-band | 5 | 0 | 0 | 0 |
| clean-plus | cards-arrive, mirror-first-screen, plan-by-tapping, tabs-numbers, story-text, branches-map, gallery, question-cards, closing-band | 5 | 0 | 0 | 0 |
| noa-levi | cards-arrive, mirror-first-screen, cutout-tiles, story-text, circle-reveal, info-facts, gallery, closing-band | 4 | 0 | 0 | 0 |
| michal-simkin | cards-arrive, mirror-first-screen, story-text, review-source, closing-band | 1 | 0 | 0 | 0 |
