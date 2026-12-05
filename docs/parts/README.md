# Parts library

Written by `node scripts/parts.mjs` from docs/parts/parts.tsv, the sites' `data-part` attributes, docs/inspo/our-moves.tsv,
the judges (docs/judge-notes.jsonl, each build's judged.md) and docs/parts/live.json (`scripts/parts-live.py`). Do not edit
by hand: add or change a part in parts.tsv and run the script.

How a build uses it (Tzvi, 5 Dec 2026, "each build gets faster and better than the last"): pick each section from the parts
below, best record for this kind of business first, and give it `data-part="<id>"`; a new idea becomes a new row. After
judging, `node scripts/judge-lessons.mjs --add <build>` and this script put its scores on its parts; a fault found once
is fixed in the part (kit/kit.css or the site it lives in), never only in one site.

Live numbers: last 30 days, read 2026-12-05T18:11+00:00. "Acts per 100" is WhatsApp, phone, email and order taps per 100 visitors, shown from 20 visitors.

## Tried on our sites (9), best first (acts per 100, then judges)

| part | kind | status | sites | section score | site rating | visitors | acts per 100 | orders |
|---|---|---|---|---|---|---|---|---|
| **scroll-film** Scroll plays a film | opening | site | bake-away, gremier-coffee, krysp, l-a-cholent-by-rabbi-samuels, m-and-n-jewelry, daniel, the-brown-box, rena-lipschitz |  |  | 122 | 37.7 | 3 |
| **type-stage** Giant letters, object lands on them | opening | site | american-crust, blazin-boards, aidy-yaniv, chicken-munch |  |  | 188 | 18.09 | 4 |
| **product-worlds** Each product brings its own world | section | kit | elisheva-brandeis, gifted-israel, ls-fruit-platter |  |  | 34 | 14.71 |  |
| **cards-arrive** Cards arrive one by one | section | site | clean-plus, the-gift-boutique, michal-simkin, noa-levi |  | 3.5 | 10 |  |  |
| **day-night** Day to night on the same scene | opening | site | hadassah-prys |  |  | 19 |  |  |
| **camera-fly-in** Camera flies into the place | opening | site | finest-cut, kashermybnb-kashering-services, ravit-hen |  |  | 15 |  |  |
| **particles-form** Pieces gather into a shape | opening | site | michal-balloons |  |  | 7 |  |  |
| **still-photo-words** Plain photo with live clock | opening | site | michal-yodaiken |  |  | 7 |  |  |
| **pointer-reveal** Pointer plucks or reveals | effect | site | aaron-kaluszyner |  |  |  |  |  |

## In the kit, not on a site yet (38)

- **photo-in-name** (opening, any): A full-screen photo shrinks into a slot between the words of the name and keeps swapping photos there.
- **plan-to-real** (opening, cake, event, cleaning, building): The owner's sketch or plan turns into the finished thing as you scroll.
- **scallop-edge** (edge, food): A coloured band meets a cream one with a tray-liner scalloped edge instead of a hard line.
- **swipe-draw** (effect, food, shop): Each item's coloured smear draws out once as it comes into view.
- **bento** (section, shop, beauty, event): Boxes of mixed sizes with the key one biggest and first.
- **zigzag-steps** (section, service, event, rental): A picture and words change sides each step, labelled Step 1, 2, 3.
- **callouts** (section, shop, food): One clean product in the middle with real facts pointing at it from around.
- **pic-facts** (section, rental, salon, trainer): A big picture beside four short facts.
- **peek-row** (section, food, rental, event): A row of cards whose last one is cut off, swiped sideways to show there is more.
- **glow-cards** (effect, service, salon): A soft light follows the mouse across price or treatment cards and their borders glow.
- **fan-photos** (effect, salon, decor, trainer): Five or more of the owner's photos fan out under the headline by mouse, once on phone.
- **rolling-letters** (effect, any): The letters of a link or button roll up on hover.
- **circle-reveal** (effect, rental, gallery, beauty): A second photo opens in a circle where the mouse enters or a tap lands.
- **curtain** (edge, any (multi-page)): Slabs of the brand colour sweep up on a link and the next page opens as they leave.
- **picture-buttons** (opening, any): Buttons on the first screen (Cakes / Boxes / Platters) change the big picture.
- **statement-band** (section, any): One big line in the owner's words with their words drifting behind it, a short pause.
- **tilted-label** (section, any): A small stamp, price tag or ribbon label turned a few degrees over each section heading.
- **rotating-word** (opening, any): One word in the headline changes among three or four of the owner's real occasions every 2.4 seconds.
- **question-cards** (section, any): Rounded FAQ cards with a plus that turns to x, answer growing smoothly, several open at once.
- **smooth-wheel** (effect, any): On laptops the wheel eases to a target and moves the real scroll position.
- **slide-over** (edge, any): The next section rises over the last as a sheet with a rounded top edge.
- **lift-footer** (footer, any): The footer stays put while the page above rises away to reveal it.
- **shrink-frame** (edge, any): The full-screen opening photo scales down into a framed picture and the story writes in beside it.
- **colour-panels** (section, food, shop): Each of three to six lines gets a full-screen panel in its own colour, name big, price and Add on it, wiping up over the last.
- **giant-name-bookend** (footer, any): The business name set huge in the opening comes back the same size as the closing footer.
- **trail** (effect, any): Small marks of the business appear down the margin as you scroll and something rises at the end.
- **pixel-dissolve** (edge, any): A full-bleed photo breaks into blocks of the next section's colour as it leaves.
- **cutout-tiles** (section, shop, service, food): Each product cut out on a flat brand-colour tile, breaking the top edge and lifting on hover.
- **customer-reels** (proof, shop, service): Upright 9:16 clips from customers with first name and area, all in view, muted with a sound button.
- **sliced-word** (effect, any): A giant word of five strips slides in and breaks apart or re-forms when a tab picks it (slice.js).
- **story-act** (section, food, shop): One stage pinned for several screens, the object big in the middle, each scene doing one thing to it (act.js).
- **thread-object** (effect, food, shop): One of the business's own objects glides down the page and lands in each section's picture (travel.js).
- **tweaks-panel** (builder, any): A page of switches and sliders for layout, type, accent and interactions instead of "make it pop" (tweaks.js).
- **reviews-with-item** (proof, food, shop): A review shows the item it was for and an Order this button (reviews.js).
- **qr-order** (order, food, shop): On a laptop the order summary shows a QR that opens the written WhatsApp message on the phone (qr.js).
- **waphone-order** (order, food, service): A phone drawing shows the order text typing into a WhatsApp chat.
- **gift-card** (order, any): Gift cards are bought on the order page, hidden until the owner turns it on.
- **draw-line** (effect, service, rental): A route traces as you scroll with figures under it (route.js).

## Ideas, not built yet (80), most sources first

- **one-huge-object** (opening, any; 7 sources): First screen is one cut-out product overlapping a huge word of the business name on a plain ground, with one line and one button.
- **exploded-view** (section, food, repair, jewellery; 6 sources): The product comes apart as you scroll and each part is named with a real fact.
- **split-opening** (opening, any; 5 sources): The business name splits along a hairline and the two halves open onto the hero photo.
- **layered-parallax** (opening, any; 5 sources): The cut-out subject stands in front of the huge name with layers shifting slightly with the mouse (laptop only).
- **light-switch** (opening, food, place; 4 sources): A switch lights a dark first screen (bulbs around a mirror, or a soft light that follows the mouse), with an off button.
- **ticker-strip** (edge, food, shop; 4 sources): One moving strip of real facts sits where the page turns from dark film to light section.
- **count-up** (proof, any; 4 sources): Real proof figures count up once to the exact number (never prices).
- **progress-line** (menu, any; 4 sources): A thin accent line down the edge fills as the long page scrolls.
- **custom-cursor** (effect, any; 4 sources): The pointer is drawn from the business's world and becomes the normal text cursor in fields.
- **chapter-labels** (menu, any; 3 sources): Tiny numbered chapter name bottom right ("02 Let the good stuff fall") and a "skip to" link bottom left on a long film.
- **light-up-sentence** (effect, any; 3 sources): One sentence goes word by word from grey to ink as it scrolls past, at most one per site.
- **card-grows-film** (edge, any (2+ films); 3 sources): A small clip grows to fill the screen and becomes the next scene.
- **box-builder** (builder, food, gift; 3 sources): The visitor picks size and filling and a baker's box fills with the real items while the tag swings to the price.
- **plan-by-tapping** (builder, cleaning, home services; 3 sources): Tapping the rooms of a home builds a cleaning plan and a price before any call.
- **instant-quote** (order, service, rental; 3 sources): Two or three questions give a real price from the owner's own record and carry the answer into the order.
- **one-light-section** (edge, any; 3 sources): A single pale section (often the FAQ) joined by a hard clean edge.
- **hover-preview-list** (menu, any; 3 sources): Pointing at a list row turns the cursor into a View bubble and swaps a preview photo.
- **ground-colour-shift** (effect, food, shop; 3 sources): The whole background slides through the colours of each product as you scroll.
- **alternating-worlds** (section, any; 3 sources): Dark film, white list, full-bleed photo and giant type alternate so no two neighbours match.
- **mirror-first-screen** (opening, any; 3 sources): First screen shows who it is for, what you get and the main task with proof under the button.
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
- **order-slip** (order, food; 2 sources): A receipt slip writes each choice line by line as the visitor picks.
- **tray-counter** (section, food; 2 sources): Each product sits in a foil pan with a taped label, the lead one twice the size.
- **occasion-chooser** (section, food, gift, event; 2 sources): Tapping Shabbat, Chanukah or a birthday changes the big photo, three bakes with prices and the button.
- **price-with-booking** (order, service, rental; 2 sources): The prices or total sit beside the form on a laptop and above the send button on a phone.
- **hang-over-card** (edge, any; 2 sources): A booking or order card sits a third to half over the next section.
- **return-hook** (section, food, service; 2 sources): A For Chanukah row or Most people book again after 6 weeks shows what brings the customer back, plus Order again.
- **benefit-headings** (section, any; 2 sources): Each heading states what the visitor gets on its own.
- **reviews-open** (proof, any; 2 sources): Real reviews are fully shown and stacked, never in a carousel or fold-out.
- **review-source** (proof, any; 2 sources): Each review shows first name, photo if given and where it was left (Google, our reviews).
- **rating-top** (proof, any; 2 sources): A real star score and count with the Google mark sits above the headline.
- **promise-bar** (proof, shop; 2 sources): A thin bar of real promises above everything and four promise icons under the hero.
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
- **depth-pieces** (effect, food, shop; 1 source): Cut-out pieces on the first screen move at their own speed as the page scrolls, near ones faster.
- **branches-map** (section, food, shop, service; 1 source): A list of places beside a simple numbered map, the map staying while the list scrolls.
- **find-with-map** (section, food, shop; 1 source): A huge picked box on a map lets the visitor find where to collect or choose.
- **compare-cards** (section, service, rental; 1 source): Two models as cards with the same bars in the same order and one form listing both prices.
- **tabs-numbers** (section, service, rental; 1 source): Tabs (sizes or packages) change one panel's figures in place with a glow colour change.
- **category-icons** (menu, shop; 1 source): Cleansers, serums and the like in one row of round icons, one tap each.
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
- **numbered-list** (section, service, place; 1 source): Hairline rows 01 to 05 each with one line, as a rest between photos.
- **variation-picker** (builder, ads; 1 source): A numbered picker of many variations with risk labels where Tzvi's picks are saved.

## Live sites

| site | parts | visitors | contact taps | order taps | orders |
|---|---|---|---|---|---|
| american-crust | type-stage | 124 | 2 | 24 | 3 |
| l-a-cholent-by-rabbi-samuels | scroll-film | 71 | 2 | 34 | 2 |
| chicken-munch | type-stage | 38 | 2 | 3 | 1 |
| hadassah-prys | day-night | 19 | 1 | 0 | 0 |
| the-brown-box | scroll-film | 16 | 0 | 2 | 0 |
| blazin-boards | type-stage | 14 | 0 | 2 | 0 |
| ls-fruit-platter | product-worlds | 13 | 1 | 1 | 0 |
| aidy-yaniv | type-stage | 12 | 0 | 1 | 0 |
| bake-away | scroll-film | 11 | 0 | 7 | 1 |
| gifted-israel | product-worlds | 11 | 0 | 2 | 0 |
| gremier-coffee | scroll-film | 11 | 0 | 0 | 0 |
| elisheva-brandeis | product-worlds | 10 | 1 | 0 | 0 |
| finest-cut | camera-fly-in | 9 | 0 | 0 | 0 |
| m-and-n-jewelry | scroll-film | 7 | 0 | 0 | 0 |
| michal-balloons | particles-form | 7 | 0 | 0 | 0 |
| michal-yodaiken | still-photo-words | 7 | 0 | 0 | 0 |
| daniel | scroll-film | 6 | 1 | 0 | 0 |
| kashermybnb-kashering-services | camera-fly-in | 6 | 0 | 0 | 0 |
| cakes-by-tova |  | 5 | 0 | 0 | 0 |
| clean-plus | cards-arrive | 5 | 0 | 0 | 0 |
| noa-levi | cards-arrive | 4 | 0 | 0 | 0 |
| michal-simkin | cards-arrive | 1 | 0 | 0 | 0 |
