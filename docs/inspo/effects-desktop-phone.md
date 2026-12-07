# Effects for laptop and phone (6 Dec 2026)

Every effect and section idea in `docs/inspo/` (about 83 notes, `our-moves.tsv`), merged where several notes saw the
same thing, each with a recipe for a laptop and for a 390 px touch phone. For builders: pick here, then copy the kit
or starter piece named, or build the "not built yet" ones on a test page first (kit README, 3u.12).

**Words used here.**
- *Scroll-led:* it moves only as far as the visitor scrolls, and back when they scroll up.
- *Pinned:* the section sticks to the screen for a while as the page scrolls under it.
- *Cut-out:* a photo of the product with its background removed (`cutout.py`, `extend_photo.py` for the opposite).
- *Hover:* what happens when the mouse points at something. A phone has no hover and no pointer.
- *Plays by itself:* runs on a clock once it is on screen, no scrolling needed.
- *Reduced motion:* the visitor's "less motion" setting; every effect then shows its last, still state.

**Phone rules every recipe below follows** (read in the notes and rules, not new):
- An opening is one screen and plays by itself in 4 to 8 s, then holds (rules 3ac.1, `check-phone-opening.mjs`).
- Every mouse effect needs a tap or scroll version (motionsites README, "What the mouse does").
- Layered parallax and depth are off on phones (rules 3al.7, 3u.6; Ruben Stom video 4).
- The GSAP Flip tutorial turns travelling photos off below 551 px "because it can cause stutter or flicker on
  mobile" (videos-2026-11-30). Heavy WebGL drew a blank screen on a phone (Sweet Tape, awwwards-2026-11-27/sites.md).
- Reviews stay stacked and open on a phone, never a swiping row or ribbon (3ab.2).
- Taps are 44 px (kit base). Award sites recompose the phone layout rather than shrink it (awwwards-2026-11-27).
- Upright phone film of the same story, not the laptop film cropped (videos-2026-11-08, Bramble).

**Status words.** "Ready" = a kit class (`scrollcraft/starter/kit/`) or starter file builds it. "On a site" = built by
hand on a live site; copy it from there (`docs/parts/README.md` has its record). "Not built yet" with a size: small
(an afternoon of CSS/JS), medium (a day, or one paid clip), large (3D model or several clips).

**Read vs inferred.** A phone recipe marked *(inferred)* is my proposal; the notes did not say. Everything else was
read in the note or the code named.

---

## Index

| # | Effect | Section | Ready? | Best for |
|---|---|---|---|---|
| O1 | Scroll plays a film | opening | ready: film.js | food, shops, cleaners |
| O2 | Connected slides film | opening | ready: slides.js | coffee, food with a process |
| O3 | Product on one giant word | opening | ready: kit .huge-word | food, shops, one hero product |
| O4 | Photo inside the name | opening | ready: kit .nameslot | short name, 3+ strong photos |
| O5 | Split opening | opening | on a site (Homespread, Bawk Bawk; both not merged yet) | any; best acts per 100 of all parts |
| O6 | Branching hero, two halves | opening | not built (medium) | business with two offers |
| O7 | Name behind the subject, layered | opening | ready: kit .name-behind | salons, fashion, bakeries |
| O8 | Pieces at their own depth | opening | ready: kit.js data-depth, glide.js data-drift | food, sauces, gifts |
| O9 | Light switch or flashlight | opening | ready: kit light-switch | bars, salons, restaurants by night |
| O10 | Light sweeps in from dark | opening | in the film pipeline | bakeries, jewellery, products |
| O11 | Day turns to night | opening | not built (no site has it, checked in the code 7 Dec 2026) | places open at night, rentals |
| O12 | Camera flies into the place | opening | on a site (KasherMyBnb) | rentals, venues, kitchens |
| O13 | Plan becomes the real thing | opening | ready: kit .plan-real | cakes, events, cleaning, building |
| O14 | Pieces gather into a shape | opening | on a site (Michal Balloons) | events, balloons, gifts |
| O15 | First screen arrives in beats | opening | ready: kit.js data-arrive | any page without a film |
| O16 | Rotating word in the headline | opening | ready: kit .rot | any |
| O17 | Picture buttons swap the hero | opening | ready: kit .chips + .swap | cakes/boxes/platters, hair/nails |
| O18 | Video ends, layers take over | opening | not built (medium) | a film site that wants pointer play |
| O19 | Cards spiral in, settle to a grid | opening | not built (medium) | events, decor, galleries |
| O20 | One object changes into each kind | opening | not built (medium) | shops with several kinds |
| P1 | Each product brings its own world | product | ready: kit .worlds | 3 to 5 best sellers |
| P2 | One colour panel per product line | product | ready: site.css .panels | flavours, cake lines, cleaning types |
| P3 | Ground colour follows the product | product | ready: kit data-ground | juice, sweets, colourful ranges |
| P4 | Object travels down the page | product | ready: travel.js | a product with one clear shape |
| P5 | Pinned story act round one object | product | ready: act.js | bread, bottles, one hero item |
| P6 | Facts pinned on the product | product | ready: kit .callouts | sauces, cosmetics, platters |
| P7 | Product taken apart, labelled | product | not built (no site has it, checked in the code 7 Dec 2026) | layer cakes, sandwiches, jewellery |
| P8 | Product you can turn | product | not built (large); turn360.py makes frames | one main item |
| P9 | Photo pins and shrinks to a frame | product | ready: kit .inset, choices.js data-shrink | any big photo |
| P10 | Fixed frame, changing product | product | not built (small) | bakeries, menus by time of day |
| P11 | Cut-out tiles | product | ready: kit .cutouts | services, categories |
| P12 | Sizes grow at true scale | product | ready: kit size-scale | boards, cakes, trays by size |
| P13 | Line-up on plinths or a ribbon | product | not built (small) | drinks, jars, a range |
| P14 | Hands lay or offer the product | product | in the film pipeline (made-by-hand) | boards, cakes, flowers, cosmetics |
| P15 | Card grows into the next scene | product | ready: kit .card-grow | sites with 2+ films or places |
| P16 | Photo travels between sections | product | not built (medium) | any, laptop-led |
| M1 | Price list in rows | menus | on many sites | restaurants, salons, services |
| M2 | List row shows its picture | menus | ready: kit .row-pics | menus, services, venues |
| M3 | Hover lifts one, opens in place | menus | partly: shop.js sheet | shops, food |
| M4 | Build-your-order picture | menus | ready: kit build-order | platters, boxes, cleaning plans |
| M5 | Occasion chooser | menus | ready: kit occasion | bakeries, gifts, events |
| M6 | Plate or tray as the menu | menus | not built (medium) | caterers, platters, set menus |
| M7 | Chooser on two axes | menus | not built (medium) | 8+ items: coffee, drinks, sauces |
| M8 | Tabs change numbers in place | menus | ready: kit tabs-numbers | packages, sizes |
| M9 | Two options side by side | menus | not built (small) | rentals, services with 2 models |
| M10 | Price beside the booking, card over the edge | menus | not built (small) | services, rentals |
| M11 | Quick quote or "which is for me" quiz | menus | not built (medium) | cleaners, caterers, coffee |
| M12 | An everyday object as the price control | menus | not built (medium) | any with a strong prop |
| M13 | Product page that answers everything | menus | partly: shop.js sizes | shops |
| M14 | Category icons row | menus | not built (no site has it, checked in the code 7 Dec 2026) | shops with categories |
| R1 | Reviews open, with who, where, what | proof | ready: reviews.js | all |
| R2 | Real rating by the headline | proof | not built (small) | any with a Google rating |
| R3 | Customers' videos | proof | ready: kit .reels | shops, services |
| R4 | Numbers that count, with a line | proof | not built (small) | years, clients, items |
| R5 | Customers' photos as a wall | proof | not built (small) | food, shops |
| S1 | Story that ends at the button | steps | not built (medium) | any; bakery box, cleaner checklist |
| S2 | Zigzag steps | steps | ready: kit .zigzag | services, events, rentals |
| S3 | Cards that stack or arrive | steps | ready: kit stack-cards | services with 3-4 promises |
| S4 | A line that draws itself | steps | ready: route.js | movers, tours, delivery |
| S5 | Numbered rows 01 to 05 | steps | on many sites | services, places |
| S6 | Pinned timeline | steps | not built (small) | family businesses with a history |
| G1 | Photo grid, same width, own height | gallery | on many sites | all |
| G2 | Fanned photos | gallery | ready: kit .fan | salons, decorators, trainers |
| G3 | Circle reveal, before and after | gallery | ready: kit .iris | cleaners, salons, decor |
| G4 | Collage of loose photos | gallery | not built (small) | events, family bakeries |
| G5 | Peek row | gallery | ready: kit .peek-row | flavours, rooms, past events |
| G6 | Bento boxes | gallery | ready: kit .bento | shops, beauty, events |
| G7 | Photo sphere | gallery | not built (medium) | events, decor, balloons |
| G8 | Shaped photo frames | gallery | not built (small) | jewellery, villas, cakes |
| C1 | Order typed into a WhatsApp phone | ordering | ready: kit .waphone | food, services |
| C2 | Order to your phone by QR | ordering | ready: qr.js | food, shops |
| C3 | Receipt writes each choice | ordering | ready: kit receipt | food |
| C4 | Branches beside a map | ordering | not built (no site has it, checked in the code 7 Dec 2026) | 2+ places to buy |
| C5 | Contact panel over the page | ordering | not built (small) | services |
| C6 | Gift card on the page | ordering | ready: gift.js | all |
| F1 | Giant name closes the page | footer | ready: site.css .giant | all |
| F2 | Page lifts off its footer | footer | ready: site.css data-lift | any long page |
| F3 | Footer line fills in | footer | not built (small) | any |
| F4 | Ending is the opening backwards | footer | on a site (Homespread) | film sites |
| F5 | End on how it arrives | footer | in the film pipeline | delivery, boxes, gifts |
| H1 | Next section slides over | hand-over | ready: site.css data-over | any |
| H2 | Pixel dissolve | hand-over | ready: kit .pixels | cleaners, trainers, no product to pour |
| H3 | The product floods the screen | hand-over | not built (small code, medium film) | drinks, sauces, chocolate |
| H4 | Shaped edge between sections | hand-over | ready: kit .scallop-t/-b (others not) | bakeries, food |
| H5 | One strip of real facts | hand-over | ready: kit price-strip | food, shops |
| H6 | Curtain between pages | hand-over | ready: kit .curtain | multi-page sites |
| H7 | Floor becomes the next ceiling | hand-over | not built (medium) | places, food tables |
| H8 | Each section a different world | hand-over | rule-level, no piece | all |
| T1 | Wheel with weight | small touch | ready: glide.js, site.js | all laptops |
| T2 | Custom cursor | small touch | ready: kit motif-cursor | any with a strong motif |
| T3 | Pointer plucks or reveals | small touch | ready: kit pluck | playful brands |
| T4 | Light on the cards | small touch | ready: kit .glow-cards | salons, trainers, dark grounds |
| T5 | Rolling letters on links | small touch | ready: kit .roll | any |
| T6 | Sliced giant word | small touch | ready: slice.js | any with a short strong word |
| T7 | Sentence lights up as you read | small touch | not built (small) | any, once per site |
| T8 | Progress line, chapter labels | small touch | not built (small) | long film pages |
| T9 | Trail down the margin | small touch | ready: choices.js data-trail | bakeries (crumbs), pets |
| T10 | Live art behind the words | small touch | not built (small) | any, never on prices |
| T11 | Tilted label over headings | small touch | ready: kit .tilt | any |
| T12 | Statement band | small touch | ready: kit .statement | any |
| T13 | Words on a curve or circle | small touch | not built (small) | perfume, pizza, plates |
| T14 | Real details as texture or readouts | small touch | not built (small) | places, delivery, clocks |
| T15 | Something alive at rest | small touch | ready: travel.js idle | any with a travelling object |
| T16 | Charms swing when touched | small touch | not built (small) | gifts, keys, balloons |
| T17 | Signature button shape | small touch | not built (small) | any |
| T18 | Swipe smear per item | small touch | ready: kit .swipe-draw | sauces, paints, drinks |
| T19 | Questions as cards | small touch | ready: kit .faq-q | all |
| X | 38 smaller ideas seen once | various | see the table at the end | |

Totals (counted from this file with grep, 6 Dec 2026; the "on a site" labels checked against each site's code on 7 Dec 2026, which moved 4 to not built): 145 entries, 107 with full recipes and 38 in the closing
table. Of the 107: ready in kit or starter 57, on a live site only 7, not built 37, and 6 partly (film pipeline,
shop.js, rule-level). Of the 38: 32 not built, 6 close to or covered by an existing piece.

---

## Opening and hero

### O1. Scroll plays a film
- **Sees:** the product's story as one real film; scrolling moves it on, scrolling up plays it back.
- **From (6):** `our-moves.tsv` (Bake Away, Gremier, Krysp, L.A. Cholent, M&N Jewelry, RBS Cleaning, The Brown Box,
  Whipped Cup); `videos-2026-11-01/websites.md`; `videos-2026-11-07` (PULP smoothie); `videos-2026-11-08` (Bramble);
  `motionsites-2026-11-29` (14 designs); `awwwards-2026-11-27` (12 of 37 pin a scene that changes).
- **Suits:** food, drinks, jewellery, cleaners, anything with a process.
- **Laptop:** pinned stage 3+ screens tall, video led by the scroll, chapter words light by `data-marks`. Build with
  `film.js` (all-keyframe H.264, frames as fallback).
- **Phone:** one screen; the phone file (upright, normal keyframes, about half the size) plays by itself in 4 to 8 s
  and holds its last frame with the button. `film.js` does this already. Make an upright film of the same story
  (Bramble), not a crop.
- **Status:** ready: `scrollcraft/starter/film.js`.
- **Traps:** on a laptop a scroll film shows nothing for the first 8 s (awwwards-2026-11-27 measured American Crust);
  add an intro that plays by itself (`slides.js` data-intro). End on a sharp frame and ease the speed down, never just
  stop (Ruben Stom 11: a pause "reads as a bug"). No dark overlay (videos-2026-11-10). Every move needs a real cause:
  fruit speeds up as it falls (PULP).

### O2. Connected slides film
- **Sees:** several clips, each starting on the last frame of the one before, one push between them.
- **From (3):** Gremier Coffee (`our-moves.tsv`); Ruben Stom 25 (chained shot); `videos-2026-11-07` (PULP, "each
  scene's end is the next scene's start").
- **Suits:** coffee, juice, bakery: anything with stages.
- **Laptop:** `slides.js`: each slide's clip led by the scroll, then it pushes up; `data-intro` seconds play by
  themselves on arrival.
- **Phone:** the same player uses the phone clips (`m`) and, by 3ac.1, plays on a clock in one screen.
- **Status:** ready: `scrollcraft/starter/slides.js`; clips chained with `clipchain.py`.
- **Traps:** the seam must show the same picture on both sides; one push only, never a fade.

### O3. Product on one giant word
- **Sees:** one cut-out product standing on a word as wide as the screen, letters reading through it.
- **From (9):** `videos-2026-11-07` (cut-out object + huge word, 6 videos); `videos-2026-11-30-flow` (VERA, the can);
  `videos-2026-11-30` (Midi Engineering); `awwwards-food-2026-10-18/part-3.md` (CRAV burger in the title, Burrito Madre
  type behind, Deadstock outline word); `part-2.md` (Still can in the wordmark); `awwwards-categories-2026-10-18/part-d.md`
  (giant outline word behind product, giant name behind portrait); `motionsites-2026-11-29` (type-stage, 28 designs);
  `videos-2026-11-08` (Offgrid bike in front of the words); `our-moves.tsv` (Blazin' Boards, Chicken Munch, American
  Crust, Bun Intended).
- **Suits:** food shops, sauces, boards, bakeries, any one hero product.
- **Laptop:** `.huge-word`: `.hw-word` behind, `.hw-obj` cut-out, `.hw-line` outline in front. Optional: scroll spreads
  the letters apart (Chicken Munch, on its site).
- **Phone:** the kit's phone rule: the product is as wide as the word, so the word rises to the product's top edge
  and shows its upper half (kit.css line 305). The letter spread is a laptop extra; on a phone it is still.
- **Status:** ready: kit `.huge-word` (test `#huge-word-demo`).
- **Traps:** never put words people must read under the product, or repeat them smaller in the clear (BONT,
  videos-2026-11-30). Needs a cut-out; a boxed photo hides the word.

### O4. Photo inside the name
- **Sees:** a full-screen photo shrinks into a slot between the words of the name and keeps changing there.
- **From (6):** `videos-2026-11-30` (paulkalkbrenner.net, Form Studio); `awwwards-food-2026-10-18/part-2.md` (Do You G
  photo circle in name, Zeroz photo window in logo, Monarque photo inside heading); `part-1.md` (Masia Mont photos
  between words); `awwwards-categories-2026-10-18/part-d.md` (Colonia Zacamil image inside headline).
- **Suits:** a short name (1 to 3 words) with 3+ strong photos.
- **Laptop:** `.nameslot`: shrinks within about 1.4 s on load, then swaps photos.
- **Phone:** the same, since it runs on a clock, not the scroll. *(inferred)* Let the name break onto two lines with
  the slot on the first, and keep the slot at least a third of the screen wide so the photo reads.
- **Status:** ready: kit `.nameslot`.
- **Traps:** the headline that says the offer still has to be on the first screen (3g.18).

### O5. Split opening
- **Sees:** the business name splits along a hairline and the halves open onto the hero photo.
- **From (5):** Ruben Stom 2 (`Op5kncXOL-A`); `videos-2026-11-01`; `awwwards-food-2026-10-18/part-3.md` (Sakazuki split
  giant name); `awwwards-categories-2026-10-18/part-b.md` (Tengile headline words slide apart over a film);
  `videos-2026-11-30` (Ma Sai Gon word splits, film in the gap).
- **Suits:** any; it is the part with the most taps per visitor (50.7 per 100, `docs/parts/README.md`).
- **Laptop:** halves slide left and right (code only, no paid clip).
- **Phone:** halves stack top and bottom, and the product sits on the line, standing on both grounds, never wholly on
  one (3al.7; `check-opening-photo.mjs` fails it as SPLIT).
- **Status:** on a site: Homespread, Bawk Bawk (both not merged yet). L.A. Cholent's split was replaced by the slow-cooker dial (checked in the code 7 Dec 2026).
- **Traps:** the phone product placement (Tzvi, 27 Nov 2026, Bawk Bawk).

### O6. Branching hero, two halves
- **Sees:** the screen is two halves, one per offer; pointing at one widens it, a click goes in.
- **From (5):** Ruben Stom 5 (`V16Yhbu2eKg`, two clips from one start picture); `awwwards-categories-2026-10-18/part-d.md`
  (Concrete owner or tenant, Agnes Toth split-panel picker); `part-b.md` (Deadly Ponies split two-product); `part-e.md`
  (Second Ride split hero).
- **Suits:** two offers: cakes and catering, cleaning homes and offices, buy and rent.
- **Laptop:** hover fades the other half and plays its clip; click pushes in.
- **Phone:** halves stack; "hover or tap one and it widens while the other dims" (part-d). *(inferred)* each half is
  half the screen, a tap plays that half's clip and shows its button; no clip plays until tapped, beyond 3ac.1's
  opening clock.
- **Status:** not built yet (medium: two clips from one start still).
- **Traps:** counts as one of the three decorations (3ai).

### O7. Name behind the subject, layered
- **Sees:** the business name sits behind the person or product, in front of the background, layers shifting a little.
- **From (4):** Ruben Stom 15 (`OoRjBPxKN24`, Solenne); `videos-2026-11-08` (Offgrid); `videos-2026-11-30-flow` (can,
  VERA); `awwwards-categories-2026-10-18/part-d.md` (Dawn Saunders giant name behind portrait).
- **Suits:** salons, fashion, trainers, bakeries with one strong photo.
- **Laptop:** three PNG layers with alpha; the mouse and scroll shift them a few pixels each.
- **Phone:** off (3al.7). *(inferred)* keep the same three layers still, so the name-behind look stays.
- **Status:** ready: kit `.name-behind` (test `#name-behind-demo`, 7 Dec 2026). Needs a cut-out product picture.
- **Traps:** cut layers with GPT Image (Nano Banana fills white, Ruben 15). Add props by generating them into the
  picture first so the light matches, then cut.

### O8. Pieces at their own depth
- **Sees:** cut-out ingredients or pieces float at different speeds, near ones faster and sharper.
- **From (4):** rules 3u.6 (video m491R3ewNgE); `awwwards-food-2026-10-18/part-3.md` (Bucks bottle with fruit at
  different depths); `prompts/` (Helio's chillies at 1.5 times the page, Melli's flowers); `pinterest-touches` (its
  world around it).
- **Suits:** sauces, drinks, salads, gifts, balloons.
- **Laptop:** kit.js `[data-depth]` (1.1 to 1.25 near, 0.8 to 0.9 far), shadow with each piece; or glide.js
  `data-drift="1.5" data-spin` for pieces passing faster than the page.
- **Phone:** `data-depth` stays still on phones (kit.js). `data-drift` does run on phones (only glide's wheel part is
  laptop only), so keep drifting pieces few and small there.
- **Status:** ready: kit.js `data-depth`, `glide.js` `data-drift`. (`docs/parts/parts.tsv` still lists depth-pieces
  as "idea"; it is built.)
- **Traps:** never on a whole photo; only real things the business sells, cut from its own photos.

### O9. Light switch or flashlight
- **Sees:** a dark first screen; a switch lights it, or a soft light follows the mouse.
- **From (5):** `videos-2026-11-04` (dive site flashlight); Ruben Stom 21 (`SLnGJ9iezYo`); `awwwards-categories-2026-10-18/part-d.md`
  (Halcyon lights-off toggle); rules 3x.5; Hadassah Prys (bulbs round a mirror, `our-moves.tsv`).
- **Suits:** only a business whose world is light or mood: bars, night tours, candles, salons, lamp shops.
- **Laptop:** dim photo, a light that follows the pointer with a soft edge and fades when it leaves; an off button.
- **Phone:** "the light sweeps once by itself, then the photo is lit" (3x.5); the switch is a 44 px button.
- **Status:** ready: kit `light-switch` (7 Dec 2026; a pointer light and a switch, the phone gets one sweep; Hadassah Prys's bulb-by-bulb lighting is not in it).
- **Traps:** never dims the words or the main button. It is the site's one cursor effect (8a.4).

### O10. Light sweeps in from dark
- **Sees:** a near-black room; warm light slides across and the product fills with light.
- **From (2):** Ruben Stom 5, 13, 21, 24 (`V16Yhbu2eKg-light-reveal-sweep-from-left.png`); rules 3ah (Cakes by Tova).
- **Suits:** bakeries, jewellery, sauces, anything that looks best lit.
- **Laptop:** a clip, scroll-led or played once; poster of the end frame for returning visitors.
- **Phone:** the clip plays by itself on arrival (3ac.1), ends lit.
- **Status:** in the film pipeline (a clip through `film.js`); no code-only version.
- **Traps:** design the lit end frame first, with room for the words (Ruben 5).

### O11. Day turns to night
- **Sees:** the same scene changes light from day to night, or through the times of day.
- **From (5):** `motionsites-2026-11-29` (Havana Nights; day-night, 8 designs; Stillmind, Offline in "morph");
  `awwwards-food-2026-10-18/part-2.md` (Pier88 "Day lingers" to "Night lingers"); `subtle-touches` 14 (Halcyon's
  Morning/Day/Evening/Night switch); `our-moves.tsv` (Hadassah Prys).
- **Suits:** restaurants and bars open at night, rentals, venues.
- **Laptop:** scroll-led crossfade of two matched stills or one clip; or a small mode switch in the menu bar.
- **Phone:** plays by itself as the opening (3ac.1), or a tap switch. *(inferred)* show the time beside the logo only
  from real hours.
- **Status:** not built. Hadassah Prys only turns one room's lights on and off (O9); Rena Lipschitz opens on a sky (checked in the code 7 Dec 2026).
- **Traps:** the two stills must match exactly (one generated from the other).

### O12. Camera flies into the place
- **Sees:** from outside or above, the camera travels through the door into the room, or along a kitchen wall.
- **From (5):** `our-moves.tsv` (Finest Cut, KasherMyBnb, RS Modest); `motionsites-2026-11-29` (Villa Tour, Cabin Tour,
  Infinity Zoom; camera-fly-in 16, zoom-through 15); `videos-2026-11-08` (Stillpine cabin door);
  `awwwards-categories-2026-10-18/part-c.md` (Schlosshotel: outside dissolves into the sauna); `awwwards-2026-10-18`
  (Usavionix speed dive).
- **Suits:** rentals, venues, shops people visit, kitchen services.
- **Laptop:** scroll-led clip in `film.js`, landing on the room with the button.
- **Phone:** an upright clip that plays by itself and ends in the room (3ac.1).
- **Status:** on a site: KasherMyBnb (`#walk`). Finest Cut's camera flies over a board, not into a place (checked in the code 7 Dec 2026).
- **Traps:** places must look photographed; check generated views beside a real photo before any clip.

### O13. Plan becomes the real thing
- **Sees:** the owner's sketch, floor plan or cake drawing turns into the finished thing.
- **From (3):** `videos-2026-11-30` (Nate Herk's Aldworth architect site); `motionsites-2026-11-29` (Rooftop Dining);
  rules 3as.8.
- **Suits:** cakes, events, cleaning, building, gardens; first choice when the owner has a real drawing.
- **Laptop:** best as a film from a matched pair (real picture first, plan made from it). Code version: `.plan-real`
  builds the photo up from the bottom over the drawing, pinned.
- **Phone:** *(inferred)* as an opening it must play by itself (3ac.1): drive `--p` from 0 to 1 on a 5 s clock
  instead of the scroll, or play the matched-pair clip. Lower on the page it can stay scroll-led.
- **Status:** ready: kit `.plan-real` (kit.js draws a pencil sketch from the photo when no drawing is given).
- **Traps:** none of our sites opens this way yet (30 Nov 2026).

### O14. Pieces gather into a shape
- **Sees:** balloons, dust or small pieces rise and gather into an arch, a logo or a word.
- **From (4):** `our-moves.tsv` (Michal Balloons); `motionsites-2026-11-29` (particles-form, 15 designs);
  `awwwards-categories-2026-10-18/part-a.md` (Atmospherik words turn to particles); `part-d.md` (Kyoosang Choi particles
  spell a word).
- **Suits:** balloons, events, gifts.
- **Laptop:** a generated clip (Michal Balloons) rather than WebGL particles.
- **Phone:** the same clip upright, played once (3ac.1).
- **Status:** on a site: Michal Balloons.
- **Traps:** WebGL particle scenes drew blank on phones on award sites (Sweet Tape); use a clip.

### O15. First screen arrives in beats
- **Sees:** menu bar, then headline, then line, picture and button come in one after another, once.
- **From (2):** rules 3u.5; `awwwards-2026-11-27` (the fast winners open in 0 to 4 s in beats; 13 of 37 write the
  headline in).
- **Suits:** any page without a film opening.
- **Laptop:** kit.js `data-arrive="0..4"`.
- **Phone:** the same; it is cheap transforms.
- **Status:** ready: kit.js / kit.css `data-arrive`.
- **Traps:** Tzvi left out "first screen words never fade in" (3z) because of our openings; still keep the whole
  arrival short.

### O16. Rotating word in the headline
- **Sees:** one word changes among three or four real occasions every 2.4 s ("Cakes for birthdays / weddings").
- **From (2):** rules 3u.7 (video DCwh7SIfWL4); `awwwards-categories-2026-10-18/part-b.md` (Stefano Girardelli).
- **Laptop / Phone:** the same `.rot` pill; on a phone keep the longest word inside the line *(inferred)*.
- **Status:** ready: kit `.rot`.
- **Traps:** one per site; not on a first screen whose words already move (film chapters).

### O17. Picture buttons swap the hero
- **Sees:** buttons on the first screen (Cakes / Boxes / Platters) change the big picture.
- **From (2):** rules 3v.13; Elisheva Nails "tap a shade" (`our-moves.tsv`).
- **Laptop / Phone:** the same `.chips` + `.swap`; chips are 40 to 44 px and wrap.
- **Status:** ready: kit `.chips[data-for]` + `.swap`; used on Gifted Israel.

### O18. Video ends, layers take over
- **Sees:** the opening clip plays once; at its last frame it becomes layers that react to the pointer.
- **From (1):** Ruben Stom 24 (`LYZbx1PYzfA`).
- **Laptop:** swap the last frame for the same picture as cut layers at the same size and place.
- **Phone:** *(inferred)* skip the layers; end on the still frame (nothing to point with).
- **Status:** not built yet (medium).

### O19. Cards spiral in and settle into a grid
- **Sees:** a fan or ring of photo cards turns through depth and lands as the gallery grid.
- **From (4):** `videos-2026-11-30` (4w53A269A00 card stack); Ruben Stom 12 (ring intro); `awwwards-food-2026-10-18/part-2.md`
  (Zeroz ring of cards); `motionsites-2026-11-29` (Sphere Gallery: ring collapses and spreads into a grid).
- **Suits:** events, decor, photographers.
- **Laptop:** CSS 3D transforms on load or scroll.
- **Phone:** *(inferred)* cards rise straight into a two-column grid, no 3D.
- **Status:** not built yet (medium). One "travel" effect per site at most (Ruben's notes, 3ai).

### O20. One object changes into each kind
- **Sees:** the hero product twists into each kind the business sells as you scroll.
- **From (2):** `videos-2026-11-07` (the football that becomes each ball); `awwwards-categories-2026-10-18/part-b.md`
  (Switchblade, one object in many materials).
- **Laptop:** one scroll-led clip, one kind per chapter.
- **Phone:** the clip plays by itself (opening) or one kind per tap *(inferred)*.
- **Status:** not built yet (medium: one clip per change).

---

## Product showcase

### P1. Each product brings its own world
- **Sees:** choosing a flavour wipes the whole section to its colour, swaps the giant word and lifts the product in.
- **From (9):** `motionsites-2026-11-29` (Smoothie Slider, Gelato Shop, Cereal Boxes; product-worlds, 20 designs);
  `product-pages-2026-10-20` (2, 3: the choice recolours the page); `pinterest-touches-2026-11-12` (33);
  `awwwards-2026-10-18` (Seasats switcher); `awwwards-food-2026-10-18/part-1.md` (Theobroma colour swap slider);
  `part-2.md` (Still flavour glow swap); `awwwards-categories-2026-10-18/part-e.md` (Pilato model cycle); `prompts/`
  (Helio switches by itself every 4 s); `our-moves.tsv` (Elisheva Nails, Gifted Israel, LS Fruit Platter).
- **Suits:** a shop with 3 to 5 best sellers: smoothies, ice cream, sauces, polish shades.
- **Laptop:** `.worlds` with tabs; arrow keys work.
- **Phone:** the same section; tabs are 44 px pills under the product; it turns on its own every 4.5 s until tapped
  (kit.js), never while the tab is hidden.
- **Status:** ready: kit `.worlds`.
- **Traps:** best with cut-outs (the word shows round them). Colours come from the products (3g.19), not a rainbow.

### P2. One colour panel per product line
- **Sees:** each line gets a full-screen panel in its own colour, name big, price and Add on it, wiping up over the last.
- **From (7):** MyFrida (`awwwards-2026-11-27`); `awwwards-food-2026-10-18/part-2.md` (Best Bean colour panels, La Table
  de Joakim colour blocks); `part-3.md` (Slight Twist flavour blocks); `awwwards-categories-2026-10-18/part-c.md` (Omni);
  `part-d.md` (LPAS); `videos-2026-11-07` (PULP: colour cards per kind).
- **Laptop:** `.panels` of `.panel` with `--panel`, stacking with `data-over`.
- **Phone:** the panels simply stack (rules 3an.9).
- **Status:** ready: starter `site.css` `.panels`.
- **Traps:** each line gets its own photo; make missing ones from the owner's photo with `hf.py` and check piece by
  piece (Tzvi, 28 Nov 2026).

### P3. Ground colour follows the product
- **Sees:** the whole background slides from one product's colour to the next as you scroll.
- **From (4):** `subtle-touches` 1 (`videos-2026-11-12/chroma-juice-chameleon.jpg`); `videos-2026-11-07` (PULP: the
  colour travels with the story); `awwwards-2026-10-18` (Seasats grey sea to green to sunset); `awwwards-2026-11-27`
  (22 of 37 change ground every section).
- **Laptop / Phone:** *(inferred)* set `body` background from the section in the middle of the screen
  (IntersectionObserver), with a 600 ms colour transition. Cheap on phones too.
- **Status:** ready: kit `data-ground` / `data-ink` (test `#ground-demo`, 7 Dec 2026).
- **Traps:** 3aa.3 asks for one ground; the note reads this as "one ground that travels". Check readable contrast at
  every colour.

### P4. Object travels down the page
- **Sees:** one of the business's own objects glides from section to section, turning, and lands in each picture.
- **From (9):** `videos-2026-11-30-flow` (Honey Lab bee, jellyfish, DRIP, the can); `motionsites-2026-11-29` ("carry",
  54 designs: Crystal Koi, Honey Bee, Avelon Drive); `awwwards-2026-10-18` (United Carriers' container); `awwwards-2026-11-27`
  (Justin Jefferson's card); `pinterest-touches` (37, 38); `prompts/` (Melli bee, Helio bottle); `videos-2026-11-07`
  (watch swaps sides as the words change); `our-moves.tsv` (Homespread loaf).
- **Suits:** a product with one clear shape: loaf, bottle, box, cake, bee for honey.
- **Laptop:** `travel.js` stops per section; it eases after a smoothed scroll, turns with even frames
  (`turn360.py`), holds its place while the page passes and rides only where it sits in a scene. Words sit on the side
  it is not on.
- **Phone:** `travel.js` runs on phones: it trails the finger less (0.2 s) and is not re-planned when only the height
  changes (the address bar). *(inferred)* keep it smaller and put each stop beside, not over, the words.
- **Status:** ready: `scrollcraft/starter/travel.js` (check with check-travel).
- **Traps:** the header lists every glitch it fixed: raw wheel steps, swapped `<img>` frames blinking, CSS
  drop-shadow per frame, frames decoded at draw time (9 of 14 s decoding on a phone). Use its bitmaps.

### P5. Pinned story act round one object
- **Sees:** one stage holds for a few screens; the object stays big in the middle and each scene does one thing to it,
  with one giant word and one line, and the ground grows as a circle.
- **From (4):** `videos-2026-11-30-flow` (DRIP cap, VERA jar); `pinterest-touches` (31 handled, not placed; 39 move in
  to the detail); `awwwards-2026-10-18` (drone held on screen, turning to show each feature); Homespread.
- **Suits:** bread, bottles, jars, one hero product.
- **Laptop:** `act.js` (`when: '(min-width: 1025px)'`), after `slice.js` for its words.
- **Phone:** off: every word on the act is said again in the plain sections below (act.js markup, `aria-hidden`).
- **Status:** ready: `scrollcraft/starter/act.js`.
- **Traps:** turns and closings are real footage played with the scroll, never a flat picture slid or faded
  (videos-2026-11-30-flow).

### P6. Facts pinned on the product
- **Sees:** the product in the middle, its true facts around it on thin lines, or dots that open one line each.
- **From (9):** `product-pages-2026-10-20` (4 hotspot labels); `awwwards-2026-10-18` (Seasats hotspots, Butter icons fly
  in and land); `awwwards-food-2026-10-18/part-1.md` (Palmo stat bubbles); `part-3.md` (Banh Mi anatomy labels);
  `awwwards-categories-2026-10-18/part-a.md` (Fitosauna hotspots); `part-d.md` (Blunt product hotspots);
  `motionsites-2026-11-29` (facts-pin, 8: Nature Ritual, TrueEarth); `pinterest-touches` (32 leader lines);
  `videos-2026-11-30-flow` (VERA ingredients orbit the jar).
- **Suits:** sauces, cosmetics, platters, sandwiches, cleaning kits.
- **Laptop:** `.callouts` (facts left and right of the product), or dots that open on hover and click.
- **Phone:** `.callouts` collapses to one column under 700 px: the facts become a list under the product. Dots must
  be 44 px and open on tap.
- **Status:** ready: kit `.callouts`; dots not built.
- **Traps:** facts only from the owner. Never tilt or move a price (3ak.4).

### P7. Product taken apart, labelled
- **Sees:** the product comes apart as you scroll; each part named with a real fact.
- **From (7):** `videos-2026-11-30` (watch layers); `videos-2026-11-25` (Kyle Skelly VR headset, Matt Penny headphones);
  `videos-2026-11-08` (Veyr watch into its gears); `product-pages-2026-10-20` (5); `motionsites-2026-11-29`
  (split-assemble, 12); `pinterest-touches` (31 grinder opens into its pieces); `videos-2026-11-01/websites.md` (parts
  move on their own axis).
- **Suits:** layer cakes, sandwiches, rings, repair parts.
- **Laptop:** scroll-led clip or Blender frames, labels in code.
- **Phone:** *(inferred)* play the clip once when in view and list the labels under it; or a "Next layer" tap button.
- **Status:** not built. Boxed Israel's box swings in 3D with items fading in; no labelled parts (checked in the code 7 Dec 2026).
- **Traps:** each part moves along its own axis, nothing tumbles (videos-2026-11-01). Not on shop or menu pages (3al.8).

### P8. Product you can turn
- **Sees:** the visitor drags the product round; dots on its parts open the owner's facts.
- **From (6):** `videos-2026-11-04` (e-bike "turn it over"); `motionsites-2026-11-29` (product-turn, 20);
  `awwwards-2026-10-18` (drone turns to look at the mouse); `awwwards-categories-2026-10-18/part-b.md` (numbered steps
  with a turning object); `awwwards-food-2026-10-18/part-3.md` (Ciao can tilts with feature text);
  `motionsites-2026-11-29` (Abyss Atlas drag to spin).
- **Suits:** one main item: a cake, a board, a bottle, a ring.
- **Laptop:** drag or two buttons turn it; up to four 44 px dots; it may lean toward the pointer.
- **Phone:** swipe to turn plus the two buttons. "On phones there is no pointer: use the phone's tilt or a slow
  automatic sway instead" (awwwards-2026-10-18, item 20).
- **Status:** not built as a section (large: a model through the API, compared beside the photo). `turn360.py` already
  makes even turn frames from a clip, which a frame-based version can use (medium).
- **Traps:** loads after the page; with no script it is their photo.

### P9. Photo pins and shrinks to a frame
- **Sees:** a full-screen photo holds while its words rise away and it draws in to a rounded inset or a framed card.
- **From (4):** `videos-2026-11-30` (Apple, three videos); Vineyard Hotel (`awwwards-2026-11-27`); Ruben Stom 16 (hero
  video shrinks to a card, neighbours peek in); Ruben Stom 13 (video starts at 45% and grows to 100%).
- **Laptop:** `.inset` (cut, not scaled, so it stays sharp) or choices.js `data-shrink` (frame on the left third, words
  write in on the right).
- **Phone:** `.inset` keeps a 4% side under 700 px; `data-shrink` is laptop only: on a phone the photo, then the words.
- **Status:** ready: kit `.inset`, `choices.js` `data-shrink`.

### P10. Fixed frame, changing product
- **Sees:** a round window or plate stays put while what is inside it changes (breakfast, lunch, dinner).
- **From (4):** `awwwards-food-2026-10-18/part-1.md` (Foodnia tomato porthole); `part-2.md` (Pier88 plate as the menu;
  Kervan product on a red circle); `part-3.md` (Ballena window holds while the headline changes); `videos-2026-11-30`
  (Panton keeps "19" while the years change).
- **Laptop:** sticky frame, content swaps per scroll step.
- **Phone:** *(inferred)* no pin; the frame swaps on a 3 s clock when in view, with small dots to tap.
- **Status:** not built yet (small).

### P11. Cut-out tiles
- **Sees:** each product or service cut out on one flat brand colour, breaking the tile's top edge.
- **From (4):** `videos-2026-11-30` (AnyVan); `awwwards-food-2026-10-18/part-1.md` (Kindi category cards, product
  pops over the edge); `part-3.md` (Burrito Madre cut-out menu grid); Noa Levi (site).
- **Laptop:** `.cutouts`; lifts on hover.
- **Phone:** no hover, so the lift is gone; the break over the edge carries it. *(inferred)* two tiles a row.
- **Status:** ready: kit `.cutouts` (`.cutout.on-white` for photos shot on white).

### P12. Sizes grow at true scale
- **Sees:** one board or cake grows through its sizes at true scale as you scroll.
- **From (1):** Blazin' Boards (site).
- **Laptop:** scroll steps the size, the price beside it.
- **Phone:** *(inferred)* size chips; each tap scales the one picture, price in the button.
- **Status:** ready: kit `pieces/size-scale` (test `#size-scale-demo`, 7 Dec 2026), lifted from Blazin' Boards.

### P13. Line-up on plinths or a ribbon
- **Sees:** the whole range stands on plinths of different heights, or slides by in a ribbon.
- **From (4):** `pinterest-touches` (41 plinths); `awwwards-food-2026-10-18/part-3.md` (Ciao cans in a diagonal ribbon);
  `part-2.md` (Soufflet cards at different heights like a shelf); `pinterest-touches` (37: the range lines up at the end).
- **Laptop:** a row, each item on its own height, sliding a little with the scroll.
- **Phone:** *(inferred)* a peek row (G5) the thumb swipes.
- **Status:** not built yet (small).

### P14. Hands lay or offer the product
- **Sees:** gloved hands reach in from the far side and set the pieces in place, or a hand offers the product.
- **From (4):** `pinterest-burnt-reveal-2026-11-23` (Burnt Meatboards); `product-films-2026-10-21` (platter build);
  `pinterest-touches` (45 hand offers); `videos-2026-11-30-flow` (VERA jar rests in a hand).
- **Laptop / Phone:** part of the film; on a phone it plays by itself as any opening.
- **Status:** in the film pipeline (rules 3al.7 "made by hand").
- **Traps:** hands stay small, from behind the table; each move is one clip between two stills.

### P15. Card grows into the next scene
- **Sees:** a small card of the next place or product grows until it is the whole screen and the next scene.
- **From (5):** `pinterest-touches` (46); `videos-2026-11-25` (video 1); `videos-2026-11-06` (AyzZ);
  `motionsites-2026-11-29` ("through", 28: AI Driving Assistant, Laptop Portfolio); Avelon Drive (car grows into the
  booking card).
- **Laptop:** a `clip-path: inset()` that opens the card to the full screen with the scroll; its content is the next
  section.
- **Phone:** *(inferred)* the same clip-path is cheap; if it stutters, show the card full width above the section.
- **Status:** ready: kit `.card-grow` (test `#card-grow-demo`, 7 Dec 2026).

### P16. Photo travels between sections
- **Sees:** one framed photo slides across as the words change and swaps picture as it lands.
- **From (2):** `videos-2026-11-30` (GSAP Flip tutorial, `flip-photo-travels-between-sections.jpg`); Ruben Stom.
- **Laptop:** Flip-style move by `transform` only.
- **Phone:** a plain stack: the tutorial switches it off below 551 px for flicker.
- **Status:** not built yet (medium).

---

## Menus and prices

### M1. Price list in rows
- **Sees:** items as rows, name, a short line and the price, like a printed menu.
- **From (4):** live sites (`docs/parts/site-sections.tsv`); `awwwards-categories-2026-10-18/part-f.md` (Kota services
  as priced rows; Bello rows with a small photo); `part-b.md` (Aya fat pill rows, "easy to tap on a phone");
  `awwwards-food-2026-10-18/part-3.md` (Flora editorial menu with doodles).
- **Laptop:** two columns of rows.
- **Phone:** one column; with `kit-base`, names wrap and prices stay on one line.
- **Status:** on many sites (price-menu).

### M2. List row shows its picture
- **Sees:** pointing at a row (a dish, a treatment) shows its photo beside it; the cursor may become a "View" bubble.
- **From (6):** `subtle-touches` 12 (Mike Wilcock); `awwwards-categories-2026-10-18/part-a.md` (Signal-A hover list);
  `part-e.md` (Bulletproof name list); `part-b.md` (East 64 poster list); `motionsites-2026-11-29` (Atlas Nav);
  `awwwards-2026-11-27` (7 of 37 have a sticky list whose line swaps a picture).
- **Laptop:** hover swaps one preview photo in a fixed spot.
- **Phone:** Signal-A's phone keeps "the ruled rows with a thumbnail right; very legible"
  (`awwwards-2026-11-27/sites.md`): each row shows its own small photo.
- **Status:** ready: kit `.row-pics` (test `#row-pics-demo`, 7 Dec 2026).
- **Traps:** previews that follow the cursor over the text were a named fault (DesignCourse, videos-2026-11-30); keep
  the preview beside the list, pushed inside the screen near edges.

### M3. Hover lifts one, opens in place
- **Sees:** one card lifts forward, the others make room; a click opens size and Add without a new page.
- **From (3):** `motionsites-2026-11-29` (rail-hover, 25: Maison Verrel, Protein Bars, Soda Bottles; 40 of 148 open a
  product in place); `awwwards-categories-2026-10-18/part-a.md` (Forum Cases trio lights up); `product-pages` (18 a
  round "+" on every card).
- **Laptop:** hover lift, click opens the product sheet.
- **Phone:** no lift; a tap opens the same sheet (shop.js); "+" adds straight away, 44 px.
- **Status:** partly ready: `shop.js` product sheet; the lift and "+" are not built (small).

### M4. Build-your-order picture
- **Sees:** as the visitor picks, a picture fills: wedges on a plate, bakes in a box, rooms in a plan, with the price.
- **From (4):** Bawk Bawk platter builder; Cakes by Tova box (`#chanukah`); Clean Plus tap the rooms; `videos-2026-11-30`
  (Jack Roberts' quote card).
- **Laptop:** picture beside the choices, total in the button.
- **Phone:** picture above, chips under it, total in the button; stays one screen where it can.
- **Status:** ready: kit `pieces/build-order` (a tray whose slots fill as items are added; test `#build-order-demo`, 7 Dec 2026). New code: Cakes by Tova's box swaps one photo and Clean Plus's is a plan board; Bawk Bawk's platter is not on main yet.

### M5. Occasion chooser
- **Sees:** tapping Shabbat, Chanukah or a birthday changes the photo, three bakes with prices and the button.
- **From (1):** Cakes by Tova (`#occasion`).
- **Laptop / Phone:** the same; chips in one row on a phone.
- **Status:** ready: kit `pieces/occasion` (test `#occasion-demo`, 7 Dec 2026), lifted from Cakes by Tova's `#occasion`.

### M6. Plate or tray as the menu
- **Sees:** one plate or tray, each dish a named part; tap a part to read it, or ring text round the plate.
- **From (3):** `awwwards-food-2026-10-18/part-1.md` (Mam circular tray diagram); `part-2.md` (Pier88 plate label
  changes); `part-3.md` (Pizza Amici plate with ring text and an order card per half).
- **Laptop:** SVG plate, hover and click on each part.
- **Phone:** *(inferred)* tap a part; its line shows under the plate; a plain list follows for screen readers.
- **Status:** not built yet (medium).

### M7. Chooser on two axes
- **Sees:** drag a marker on a taste map (strong to gentle, sweet to savoury); the nearest real item shows with its
  price and Add.
- **From (2):** `videos-2026-11-25` (Nate Herk "Find your drink"); `awwwards-food-2026-10-18/part-1.md` (3DCC flavour
  space).
- **Laptop:** drag or click on the map.
- **Phone:** *(inferred)* tap a spot (no drag), `touch-action: none` only on the map; the full list sits below.
- **Status:** not built yet (medium). Only for 8+ items placed from what the owner says.

### M8. Tabs change numbers in place
- **Sees:** tabs (sizes, packages) change one panel's figures in place; the glow under the product changes too.
- **From (2):** `videos-2026-11-04` (modes tabs); `subtle-touches` 5 (glow changes with the choice).
- **Laptop / Phone:** the same; tabs 44 px.
- **Status:** ready: kit `pieces/tabs-numbers` (test `#tabs-numbers-demo`, 7 Dec 2026). Built new: on 7 Dec neither Clean Plus nor Finest Cut had tabs that change figures (the old label was wrong; Rena Lipschitz not checked).

### M9. Two options side by side
- **Sees:** two models as cards with the same bars in the same order; one form lists both prices.
- **From (1):** `videos-2026-11-04` (e-bike compare cards).
- **Laptop:** two columns. **Phone:** *(inferred)* stacked, same order of rows so they compare by scrolling.
- **Status:** not built yet (small).

### M10. Price beside the booking, card over the edge
- **Sees:** the prices sit next to the form; or the booking card hangs over the edge of the next section.
- **From (5):** `subtle-touches` 17 and 22; `videos-2026-11-04` (prices beside booking); `videos-2026-11-10` (Herk's
  "Next open slots" card); `awwwards-categories-2026-10-18/part-d.md` (Sixes booking card in the page).
- **Laptop:** prices left, form right; or the card a third over the next section (3z.1).
- **Phone:** the price above the send button (rules 3x.10). *(inferred)* the hanging card overlaps by a quarter.
- **Status:** not built yet (small).

### M11. Quick quote or "which is for me" quiz
- **Sees:** two or three questions give a real price or the right item, carried into the order.
- **From (6):** `videos-2026-11-30` (pUu4G2lINnk instant quote); `videos-2026-11-10` and `-11-17` (Herk free sample);
  `awwwards-food-2026-10-18/part-1.md` (Delta "What is your coffee profile?"); `awwwards-categories-2026-10-18/part-e.md`
  (Awake "I need..." sentence picker, Itsua intent picker); `part-a.md` (Flux "pick who you are" cards).
- **Laptop / Phone:** one question per step, big chips; on a phone one screen per question *(inferred)*.
- **Status:** not built yet (medium). Prices from the owner's own record only.

### M12. An everyday object as the price control
- **Sees:** a slide rule switches monthly and yearly, a postal scale points at the price, a ticket dispenser.
- **From (1):** `videos-2026-12-05-ai-builds` (Sourasith: pick a real object, its hand move, the part of the site with
  that move).
- **Laptop:** drag or pull the object.
- **Phone:** not shown in the video ("taps on a phone are never shown"). *(inferred)* a tap does the same move.
- **Status:** not built yet (medium). Judge it all year: a Christmas-only object fails.

### M13. Product page that answers everything
- **Sees:** size chips with the total in the button, thumbnails, fact chips, "you might also like", struck real price.
- **From (2):** `product-pages-2026-10-20` (6, 8, 9, 11); `videos-2026-11-30` (Blaze Smith: fact chips, who models the
  size); `subtle-touches` 29.
- **Laptop / Phone:** standard; chips 44 px.
- **Status:** partly ready: `shop.js` sizes and sheet; the rest not built (small each).
- **Traps:** a struck price only for a real saving, like for like.

### M14. Category icons row
- **Sees:** one row of round icons, one per category, one tap each.
- **From (1):** `product-pages-2026-10-20` (16). **Phone:** one swipeable row, 44 px *(inferred)*.
- **Status:** not built. Gifted Israel has a row of tall photo cards and text chips, no icons (checked in the code 7 Dec 2026).

---

## Reviews and proof

### R1. Reviews open, with who, where and what was ordered
- **Sees:** real reviews fully shown, first name and source, the item ordered and "Order this".
- **From (2):** `videos-2026-11-12-landing-pages` (3ab); `videos-2026-11-25` (video 4, review with the item).
- **Laptop:** two or three side by side, all visible.
- **Phone:** stacked and open, never a swiping row (3ab.2, `check-reviews-open.mjs`).
- **Status:** ready: `reviews.js`. No site shows who, where and what yet: L.A. Cholent and Michal Simkin show quotes without the item ordered (checked in the code 7 Dec 2026).

### R2. Real rating by the headline
- **From (1):** 3ab.4. **Laptop / Phone:** "4.9 on Google, 224 reviews" beside the main button. Not built (small).

### R3. Customers' videos
- **Sees:** upright 9:16 clips customers sent, name and area under each, muted, a round sound button.
- **From (1):** `videos-2026-11-30` (AnyVan, Blaze Smith).
- **Laptop:** a row. **Phone:** two side by side, never a swiping row (kit).
- **Status:** ready: kit `.reels`.

### R4. Numbers that count, with a line
- **Sees:** a real figure counts up once; a stepped line climbs beside it, the product faint behind.
- **From (6):** `videos-2026-11-04` (count-up chart); `videos-2026-11-07` (Nexa, F1 big numbers);
  `awwwards-categories-2026-10-18/part-a.md` (Boostlab big numbers, Ride to Rio stat badges); `part-e.md` (Itsua stats
  row); `videos-2026-11-30` (Kalkbrenner rolling odometer); `subtle-touches` 4, 16.
- **Laptop / Phone:** counts when reached; the figure is in the text, so it simply shows without script.
- **Status:** not built yet (small).
- **Traps:** never a price, never a rounded or made-up figure (Tzvi, 29 Nov 2026).

### R5. Customers' photos as a wall
- **Sees:** customer photos of the product in use, scattered like polaroids or in a wall with their handles.
- **From (4):** `awwwards-food-2026-10-18/part-3.md` (Bucks reviews photo wall; Sunbeam polaroid collage);
  `videos-2026-11-30` (Blaze Smith 4:5 and 9:16 phone photos); `awwwards-categories-2026-10-18/part-e.md` (71three
  client photos fly round the quote).
- **Laptop:** a loose wall; photos may settle as you scroll.
- **Phone:** *(inferred)* two columns, all visible, no flying (3ab.2 applies when they carry review words).
- **Status:** not built yet (small). Only photos the owner may show.

---

## How-it-works steps

### S1. Story that ends at the button
- **Sees:** one device of the business advances a step each section (a checklist ticks, a box fills); its last step
  is the order button.
- **From (2):** `videos-2026-11-28` (Ben AI's to-do list page); `videos-2026-12-05-ai-builds` (punch clock stamps each
  step).
- **Laptop / Phone:** the same, one step per section, no pinning needed on a phone (3ao.1).
- **Status:** not built yet (medium). Cakes by Tova's box builder is the nearest.

### S2. Zigzag steps
- **From (1):** rules 3v.7. **Laptop:** picture and words swap sides each step. **Phone:** one column (kit, under
  700 px). **Status:** ready: kit `.zigzag`.

### S3. Cards that stack or arrive
- **Sees:** promise or step cards pile up as you scroll, or photos land like a dealt deck.
- **From (6):** `awwwards-food-2026-10-18/part-1.md` (Bettr cards slide over a fixed photo; Kindi stacked deck);
  `part-3.md` (Bucks claim cards drop at a tilt; Pizza Amici tilted ticket steps); `awwwards-categories-2026-10-18/part-e.md`
  (Awake card deck); `motionsites-2026-11-29` (cards-arrive, 27); `our-moves.tsv` (Clean Plus, Gift Boutique, Michal
  Simkin, Noa Levi).
- **Laptop:** sticky cards, each one a little lower and turned.
- **Phone:** *(inferred)* `position: sticky` stacking is plain CSS and works on a phone; keep it to three or four
  cards so it is not a long hold.
- **Status:** ready: kit `pieces/stack-cards.css` (test `#stack-cards-demo`, 7 Dec 2026). Built new: on 7 Dec neither Clean Plus nor Michal Simkin had stacking cards in its code (the old label was wrong).
- **Traps:** no row of equal boxes for facts or steps (awwwards-2026-11-27, rule change 2).

### S4. A line that draws itself
- **Sees:** a route or dashed line draws down the page, with stops or figures along it.
- **From (6):** `subtle-touches` 3 (F1 route); `awwwards-food-2026-10-18/part-3.md` (CRAV plane on a dotted line);
  `awwwards-categories-2026-10-18/part-a.md` (Ride to Rio journey map); `part-e.md` (Mediaquest dashed path); Ruben Stom
  (timeline line); OHM's drawn bike (named in route.js's header; its note folder is not in this worktree).
- **Laptop:** `route.js`: a drawing of the product rides a winding route, one beat per section.
- **Phone:** route.js is laptop only (min-width 1025). *(inferred)* a short line beside each step that draws once in
  view.
- **Status:** ready: `scrollcraft/starter/route.js` (Boxed Israel).

### S5. Numbered rows 01 to 05
- **From (2):** `moto-card-2026-10-21`; `awwwards-food-2026-10-18/part-3.md` (Sakazuki numbered pages).
- **Laptop / Phone:** hairline rows, one line each, a rest between photos. **Status:** on many sites.

### S6. Pinned timeline
- **Sees:** each year takes the screen with a photo, or a number stays fixed while the years beside it change.
- **From (3):** `awwwards-food-2026-10-18/part-3.md` (Banh Mi timeline takeover); `awwwards-categories-2026-10-18/part-c.md`
  (Woonpact pinned 01 to 05); `videos-2026-11-30` (Panton).
- **Laptop:** pinned, years swap. **Phone:** *(inferred)* each year a full-width block, no pin.
- **Status:** not built yet (small).
- **Traps:** steps that light up as you scroll are overused (Tzvi, 20 Oct 2026); at most 3 pinned sections (3h.20).

---

## Gallery

### G1. Photo grid, same width, own height
- **From (2):** live sites; `videos-2026-11-30` (BONT on ATN: each image keeps its own shape).
- **Laptop / Phone:** grid that opens larger on tap. **Status:** on many sites.

### G2. Fanned photos
- **From (1):** rules 3v.9. **Laptop:** the mouse spreads the stack. **Phone:** it spreads once by itself when in view
  (kit.js). **Status:** ready: kit `.fan`.

### G3. Circle reveal, before and after
- **From (1):** rules 3v.11. **Laptop:** the second photo opens in a circle where the mouse enters. **Phone:** a tap
  toggles it. **Status:** ready: kit `.iris` (Michal Balloons, Noa Levi).

### G4. Collage of loose photos
- **Sees:** photos of different sizes, tilted or pinned, words in the gaps.
- **From (6):** `awwwards-food-2026-10-18/part-1.md` (Delta memory collage); `part-3.md` (Sunbeam polaroids);
  `awwwards-categories-2026-10-18/part-b.md` (Tengile scattered cluster); `part-c.md` (Odyssee portrait collage, Duda
  tile wall); `part-e.md` (Pilato collage parts behind a line); `awwwards-2026-11-27` (8 sites).
- **Laptop:** loose layout, may part as a line passes.
- **Phone:** Viv's phone keeps "a two-column collage, staggered like desktop" (`awwwards-2026-11-27/sites.md`).
- **Status:** not built yet (small).

### G5. Peek row
- **From (2):** rules 3v.7; `awwwards-categories-2026-10-18/part-a.md` (Crosswalk tag cards slide sideways).
- **Laptop / Phone:** last card cut off at the edge; 74% cards on a phone (kit). **Status:** ready: kit `.peek-row`.
- **Traps:** never for reviews (3ab.2).

### G6. Bento boxes
- **From (3):** rules 3v.7; `awwwards-2026-11-27`; `videos-2026-11-10` (AI Labs). **Phone:** two columns, first box
  full width (kit). **Status:** ready: kit `.bento` (Cakes by Tova).

### G7. Photo sphere
- **Sees:** a ball of the owner's photos turns as you drag, the logo inside.
- **From (1):** Ruben Stom 23 (`mRYHgnnrCks`). **Laptop:** drag with momentum. **Phone:** a plain grid of the same
  photos (3al.7). **Status:** not built yet (medium). Never near prices.

### G8. Shaped photo frames
- **Sees:** arches for jewellery, portholes for houses, with a small true fact under each.
- **From (3):** `pinterest-touches` (44); `awwwards-categories-2026-10-18/part-a.md` (Belgrade Arbor soft-shaped image
  windows; April the Lantern three arched doors as the menu).
- **Laptop / Phone:** CSS `clip-path` or mask; the same on a phone. **Status:** not built yet (small).

---

## Ordering and contact

### C1. Order typed into a WhatsApp phone
- **From (1):** Clean Plus (kit). **Laptop / Phone:** a phone drawing types the order into a chat. **Status:** ready:
  kit `.waphone`.

### C2. Order to your phone by QR
- **From (1):** `videos-2026-11-25` (video 4). **Laptop:** a QR opens the written WhatsApp message on the phone.
  **Phone:** not needed; the button opens WhatsApp. **Status:** ready: `qr.js`.

### C3. Receipt writes each choice
- **From (1):** Bawk Bawk. **Laptop / Phone:** a slip writes each pick line by line. **Status:** ready: kit `receipt` (7 Dec 2026, new code on Bawk Bawk's pattern; any radios, checkboxes or buttons, the business's own currency).

### C4. Branches beside a map
- **From (1):** rules 3u.10. **Laptop:** the map stays while the list scrolls. **Phone:** the map sits above the list.
  **Status:** not built. American Crust, Clean Plus, Daniel and Boxed Israel have text lists, a drawn outline or a drawn route, no map beside branches (checked in the code 7 Dec 2026).

### C5. Contact panel over the page
- **Sees:** a panel opens over the page with name, tap chips for service and budget, message and send.
- **From (2):** `awwwards-categories-2026-10-18/part-f.md` (Dontmatter panel over a blurred page; Joshgrafik click to
  copy the email); `subtle-touches` 28 (a small join card in a corner).
- **Laptop:** a side panel. **Phone:** *(inferred)* a full-screen sheet.
- **Status:** not built yet (small).
- **Traps:** no blurred `backdrop-filter` over a moving scene (rules 3h: 60 fps).

### C6. Gift card on the page
- **From (1):** rules 3k.14. **Status:** ready: `gift.js` (hidden until the owner turns gift cards on).

---

## Footer and ending

### F1. Giant name closes the page
- **Sees:** the business name huge across the bottom, often cut by the edge; may also open the page.
- **From (11):** `awwwards-2026-11-27` (14 sites; ESR opens and closes with it); `awwwards-2026-10-18` (Butter glow
  wordmark, Seasats with live readouts); `awwwards-food-2026-10-18/part-2.md` (Monarque, Supreme letter by letter);
  `part-3.md` (CRAV food falling onto it; Deadstock; Sunbeam on a gradient with hours); `awwwards-categories-2026-10-18`
  part-a (Nook), part-b (Offforum), part-c (Mejuma), part-e (Grande Charte giant email), part-f (Thirdway sideways,
  Bello red).
- **Laptop / Phone:** `.giant` sized to the width; on ESR's phone the giant name is still there at the bottom.
- **Status:** ready: starter `site.css` `.giant` (bookend version: rules 3an.10).

### F2. Page lifts off its footer
- **From (1):** `awwwards-2026-11-27` (Huxley, Neutomni, Twks, LPAS, Mecha). **Laptop:** the footer stays while the
  page rises away. **Phone:** a plain footer. **Status:** ready: `site.css` `.foot[data-lift]`.

### F3. Footer line fills in
- **Sees:** a big sentence in the footer, faint outline, becomes solid as you reach it; or each section title does.
- **From (3):** `subtle-touches` 7; `videos-2026-11-04` (e-bike footer); `pinterest-touches` (49 ghost titles).
- **Laptop / Phone:** scroll-tied fill; cheap on a phone. **Status:** not built yet (small).

### F4. Ending is the opening backwards
- **From (2):** Homespread; DRIP bottle cap off and on (`videos-2026-11-30-flow`). **Laptop / Phone:** one clip
  played the other way. **Status:** on a site: Homespread (not merged yet; it plays mid-scroll in the loaf story, not at the end).

### F5. End on how it arrives
- **Sees:** the last scene puts the product in its box, on the table, in a hand.
- **From (3):** `pinterest-touches` (48 "deliver it to your doorstep"); `videos-2026-11-08` (Alto pizza drops into a box;
  "end the film with it being theirs"); `subtle-touches` 21 (the coffee site's shop closes round the cup).
- **Status:** in the film pipeline (plan the last frame).

---

## Hand-overs between sections

### H1. Next section slides over
- **From (2):** `awwwards-2026-11-27` (9 of 37: MyFrida, Polpharma, Grail, LPAS); `motionsites` ("overlap", 25).
- **Laptop:** the section after the film rises as a sheet with a rounded top. **Phone:** a plain stack (3an.3).
- **Status:** ready: `site.css` `[data-over]`.

### H2. Pixel dissolve
- **From (2):** `videos-2026-11-30` (Kalkbrenner); `awwwards-categories-2026-10-18/part-f.md` (Joshgrafik).
- **Laptop:** a full-bleed photo breaks into blocks of the next ground. **Phone:** half the columns (bigger blocks).
- **Status:** ready: kit `.pixels`.

### H3. The product floods the screen
- **Sees:** the seal is punched and the drink fills the screen, which becomes the next section's ground.
- **From (5):** `motionsites-2026-11-29` (Boba Pour, Chocolate Bars, Cereal Boxes; "flood", 12: Freight Scroll Hero,
  Internet Alchemist); `videos-2026-11-08` (Bramble splash); `videos-2026-11-30` (Panton rings of colour);
  `awwwards-food-2026-10-18/part-2.md` (Zeroz circle of light grows to the whole screen).
- **Laptop:** a clip-path circle (or filmed spread) in exactly the next section's colour grows from the product.
- **Phone:** *(inferred)* the same circle by `transform: scale`, which phones handle well.
- **Status:** not built yet (small in code, medium as a film).

### H4. Shaped edge between sections
- **Sees:** a scalloped, torn, wavy, dripping or angled edge instead of a straight line.
- **From (6):** Bawk Bawk (judges, 3 Dec 2026); `awwwards-food-2026-10-18/part-1.md` (Palmo scallop, Theobroma drip);
  `part-3.md` (CRAV wavy colour sections, Bonito torn paper); `awwwards-categories-2026-10-18/part-d.md` (torn edge),
  `part-f.md` (wavy and angled edges); `pinterest-touches` (40).
- **Laptop / Phone:** SVG or mask edge; the same on a phone.
- **Status:** ready: kit `.scallop-t` / `.scallop-b`; torn, drip and angled are not built (small).
- **Traps:** counts as a decoration (3ai, three at most).

### H5. One strip of real facts
- **Sees:** a slow band of short phrases where the page turns from the dark film to a light section.
- **From (4):** `videos-2026-11-08` (Bramble lime strip); `awwwards-2026-11-27` (16 of 40); `awwwards-food-2026-10-18`
  (Qissa gold band, KFC giant marquee); Chicken Munch, The Brown Box.
- **Laptop / Phone:** slow, still under reduced motion, one per page (`data-strip`, 3an.4).
- **Status:** ready: kit `price-strip` (7 Dec 2026). On a site: The Brown Box (`.ticker`, menu items with prices, in the closing band). Chicken Munch has only the still facts under the button (checked in the code 7 Dec 2026).

### H6. Curtain between pages
- **From (2):** rules 3v.12; `videos-2026-11-30` (stairs and curve variants; Kalkbrenner's two-page change).
- **Laptop / Phone:** colour slabs sweep up on a link to another page. **Status:** ready: kit `.curtain`. The
  "both pages at once" version (Barba) is not built (medium).

### H7. Floor becomes the next ceiling
- **Sees:** the ground of one scene rises and is the roof of the next (a table becomes the inside of the cupboard).
- **From (2):** `subtle-touches` 51 (Wix Studio); `awwwards-categories-2026-10-18/part-d.md` (underwater descent).
- **Laptop:** layers in code or one planned clip (rules 3aa.23 `floor_ok`). **Phone:** *(inferred)* the clip, played.
- **Status:** not built yet (medium).

### H8. Each section a different world
- **From (3):** `moto-card-2026-10-21`; `videos-2026-11-30` (Super Local); `subtle-touches` 6 (one section flips dark).
- Dark film, white list, full-bleed photo, giant type, alternating. The same on a phone. Rule-level (3ad), no piece.

---

## Small touches

### T1. Wheel with weight
- **From (3):** `awwwards-2026-11-27` (30 of 40 use Lenis); `prompts/` (Helio); rules 3an.1.
- **Laptop:** the wheel eases to its target. **Phone:** off; phones already glide.
- **Status:** ready: `glide.js` `<body data-glide>`, `site.js`.
- **Traps:** slow damping "makes the visitor work" (DesignCourse, videos-2026-11-30); glide closes the gap in about
  0.4 s.

### T2. Custom cursor
- **From (4):** The Whipped Cup (cloud pointer); Ruben Stom 26; `awwwards-2026-11-27` (19 of 40); `motionsites`
  (19 of 148). **Laptop:** a pointer from the business's world, the text cursor in fields. **Phone:** none, nothing
  depends on it. **Status:** ready: kit `motif-cursor` (7 Dec 2026, CSS only, mouse only). On a site: The Whipped Cup.

### T3. Pointer plucks or reveals
- **Sees:** strings strum, flowers bloom, pearls scatter or one arch lights where the pointer passes.
- **From (3):** Aaron Kaluszyner (`our-moves.tsv`); `motionsites-2026-11-29` (pointer-reveal, 29: Oasis Retreat,
  Breathstone, Boba Pour); `awwwards-categories-2026-10-18/part-a.md` (Half the Sky cursor light; AI UIs letter grid).
- **Laptop:** pointer driven. **Phone:** "the same on tap or scroll" (`docs/parts/parts.tsv`).
- **Status:** ready: kit `pluck` (7 Dec 2026, strings on a canvas). On a site: Aaron Kaluszyner.

### T4. Light on the cards
- **From (2):** rules 3v.8; `awwwards-categories-2026-10-18/part-c.md` (Armor dark glow grid). **Laptop:** a light
  follows the mouse, borders glow. **Phone:** plain cards. **Status:** ready: kit `.glow-cards`.

### T5. Rolling letters on links
- **From (2):** rules 3v.10; `videos-2026-11-30` (the same hover on every link). **Laptop:** letters roll on hover.
  **Phone:** plain (no hover). **Status:** ready: kit `.roll`.

### T6. Sliced giant word
- **From (2):** `videos-2026-11-30-flow` (mushroom site); Homespread. **Laptop / Phone:** five strips slide in and lock;
  `slice.js` has no width limit, only reduced motion. **Status:** ready: `slice.js`.

### T7. Sentence lights up as you read
- **From (4):** `videos-2026-11-04`; `videos-2026-11-07` (Nexa); `awwwards-food-2026-10-18/part-2.md` (Supreme grey to
  black); `awwwards-2026-10-18` (drone, Seasats). **Laptop / Phone:** word by word with the scroll.
- **Status:** not built yet (small). At most one per site, not on the site built before (3x.6).

### T8. Progress line, chapter labels
- **Sees:** a thin accent line fills down the edge; small "02 Let the good stuff fall" bottom right, "Skip to the
  blends" bottom left.
- **From (4):** `subtle-touches` 2 and 23; `videos-2026-11-04`; `videos-2026-11-08` (Bramble); `awwwards-2026-10-18`
  (scene titles and captions in corners).
- **Laptop:** both. **Phone:** *(inferred)* the line on the edge only; the chapter label replaces nothing, keep the
  skip link.
- **Status:** not built yet (small). Never over the menu bar or the phone bar.

### T9. Trail down the margin
- **From (1):** House of Giants (`awwwards-2026-11-27`). **Laptop:** small marks down the margin, something rises at the
  end. **Phone:** none (3an.11). **Status:** ready: `choices.js` `data-trail`.

### T10. Live art behind the words
- **From (2):** rules 3ak.1 (`cwai-flow-field-hero.png`); `awwwards-categories-2026-10-18/part-a.md` (Atmospherik swirl).
- **Laptop:** lines bend round the pointer. **Phone:** fewer lines, no pointer. **Status:** not built yet (small).

### T11. Tilted label over headings
- **From (1):** rules 3u.8. **Status:** ready: kit `.tilt`. One shape per site, never repeated on two sites.

### T12. Statement band
- **From (3):** rules 3v.16; `videos-2026-11-07` (promise line); `product-pages` (12). **Status:** ready: kit
  `.statement`.

### T13. Words on a curve or circle
- **From (4):** `pinterest-touches` (35 Byredo); `awwwards-food-2026-10-18/part-3.md` (Bucks curved "Why", Pizza Amici
  ring text); `awwwards-categories-2026-10-18/part-e.md` (Bhavana name ring round a portrait).
- **Laptop / Phone:** SVG `textPath`, turning slowly; the same on a phone. **Status:** not built yet (small).

### T14. Real details as texture or readouts
- **Sees:** prices, currencies, clocks or coordinates drift behind a headline, or small readouts sit at the edges.
- **From (4):** `moto-card-2026-10-21` (currencies, world clocks); `subtle-touches` 10, 18, 27; `awwwards-2026-10-18`
  (Seasats readouts); Michal Yodaiken (session clock in the bar).
- **Laptop:** at the edges. **Phone:** *(inferred)* one readout at most, in the menu bar.
- **Status:** not built yet (small). True numbers only; "Open now" only from real hours.

### T15. Something alive at rest
- **From (3):** `videos-2026-11-30-flow` (jellyfish pulses); `prompts/` (Melli bee hovers and leans);
  `pinterest-touches` (34). **Status:** ready: `travel.js` `idle: true` (leans to the pointer on a laptop; *(inferred)*
  only the hover on a phone).

### T16. Charms swing when touched
- **From (1):** `awwwards-2026-10-18` (Butter keys jingle). **Laptop:** the pointer's speed pushes them on a spring.
  **Phone:** "a tap gives the push". **Status:** not built yet (small).

### T17. Signature button shape
- **From (1):** `subtle-touches` 13 (one clipped corner). The same shape on menu, form and phone. Not built (small).

### T18. Swipe smear per item
- **From (2):** Bawk Bawk sauces; Olipop. **Status:** ready: kit `.swipe-draw`; draws once in view on both.

### T19. Questions as cards
- **From (3):** rules 3u.9; `videos-2026-11-30` (grid-row accordion); `moto-card` (FAQ). **Status:** ready: kit
  `.faq-q` (`<details>`, works without script).

---

## X. Smaller ideas seen once (phone version and status in one line each)

| Idea | From | Phone | Status |
|---|---|---|---|
| Single biscuit opening, page grows from it | awwwards-food part-1 (Kindi) | same, one cut-out | not built (small) |
| Film hero with one changing corner line | awwwards-food part-1 (Delta) | clip plays, line on a clock | film.js data-marks |
| Fog title over a night photo | awwwards-food part-1 (Haunted Boulder) | still photo, fog loop off | not built (small) |
| Real shop front opening, then the name | awwwards-food part-1 (Qissa) | same | not built (small) |
| Spotlight chapter: one big line per photo | awwwards-food part-1; awwwards-cat part-a (Belgrade) | one per screen | not built (small) |
| Chapter break with a drawn truck | awwwards-food part-1 (Foodnia) | truck crosses once | not built (small) |
| Line drawing becomes the photo | awwwards-food part-1 (Acme) | crossfade on view | close to kit .plan-real |
| Colour dots swap the product | awwwards-food part-1 (Acme); awwwards-cat part-d (Agnes Toth) | 44 px dots | close to kit .worlds |
| Recipe with a servings switch | awwwards-food part-1 (Mam) | same | not built (small) |
| Focus list: only the middle line bright | awwwards-food part-1 (Haunted Boulder) | same, scroll-tied | not built (small) |
| Offset sentence with photos between words | awwwards-food part-1 (Masia) | photos shrink inline | close to kit .nameslot |
| Repeat-word ground behind a card | awwwards-food part-1 (Proteinbolaget) | same, still | not built (small) |
| Hands photo dissolves into a portrait | awwwards-food part-1 (Theobroma) | crossfade on view | not built (small) |
| Split panel, text changes, photo stays | awwwards-food part-1 (Masia) | photo above, text below | not built (small) |
| Globe turns to each place | awwwards-food part-1 (Morpho) | a list of places | not built (medium) |
| Huge close-up before the closing line | awwwards-food part-1 (Morpho) | same | not built (small) |
| Illustrated tiles "where does your journey begin" | awwwards-food part-1 (Bettr) | stacked tiles | not built (small) |
| Giant mark as the opening picture | awwwards-food part-2 (Soufflet) | same | not built (small) |
| Bottle rises from a drawn vine | awwwards-food part-2 (Klimt) | clip plays | film pipeline |
| Huge arrow type with photos between letters | awwwards-food part-2 (Best Bean) | wraps to two lines | not built (small) |
| Wall of blank cards that fill with photos | awwwards-food part-2 (Cozy) | two columns | not built (small) |
| Glow orb closing call | awwwards-food part-2 (Monarque) | same | not built (small) |
| Tilted photo with heavy type over its edge | awwwards-food part-3 (Imperiale) | same | not built (small) |
| Speech-bubble quotes over a colour block | awwwards-food part-3 (Terry Ho) | stacked, open (3ab.2) | not built (small) |
| Collectible loyalty cards | awwwards-food part-3 (Bonito) | stacked | not built (small) |
| Letter with stamps and polaroids | awwwards-food part-3 (Pizza Amici) | badges wrap | not built (small) |
| Mascot points at the visitor | awwwards-food part-3 (Burrito Madre); awwwards-cat part-a (Stash, Niksen) | same | not built (small) |
| Steamed glass opening | awwwards-cat part-a (Flux Theory) | same, plays once | not built (medium) |
| Floating logos round a centre | awwwards-cat part-a (Boostlab) | a row | not built (small) |
| Paragraph that spreads and snaps back | awwwards-cat part-b (Design Society) | same | not built (small) |
| Sticker tags round a headline | awwwards-cat part-b (Ping Pong); part-e (Varsity) | fewer tags | not built (small) |
| Playful footnotes footer | awwwards-cat part-b (Ping Pong) | same | not built (small) |
| Viewfinder reveal | awwwards-cat part-d (Kinoria) | plays once | not built (small) |
| Pull the curtain to open | awwwards-cat part-d (Ten Pound Feather) | tap or plays once | not built (small) |
| A drawn animal runs into the house | awwwards-cat part-d (Fox Valuations) | plays once | not built (medium) |
| Review slats, pastel testimonial cards | awwwards-cat part-d (Dawn Saunders); part-f (Eemonroy) | stacked, open (3ab.2) | not built (small) |
| Falling balls with physics | awwwards-cat part-e (Awake) | fewer balls, tap | not built (medium) |
| Pill menu pinned at the bottom | awwwards-cat part-e (Room and Pillar); awwwards-2026-11-27 | the phone bar already does it | starter site.js phone bar |

---

## Seen, but the notes say not to copy

- **Loaders, percent counters, "enter" or "tap to start" gates** (about 24 of 37 award sites; awwwards-food Agrumea,
  CRAV bun, Meatopia): "for a shop they are a wait before the product" (awwwards-2026-11-27, do not copy).
- **"Desktop only" pages** (two award sites show "best viewed on desktop"): a dead end on a phone.
- **Previews that follow the cursor over the text, fast flashing film behind words, an intro you must click through,
  six scrolls where nothing changes** (DesignCourse, videos-2026-11-30).
- **A one-step-per-scroll lock** (Ruben Stom 20 had to undo it); soft-stop scroll needs keyboard and touch tests.
- **Transparent video subjects** (WebM with alpha, Ruben Stom 18): fragile across browsers; use a PNG layer.
- **Shipping protection pre-ticked** (Blaze Smith calls it dark UX).

## Notes that clash with a current rule (found while writing this; nothing changed)

- `subtle-touches-2026-11-12.md` 26 says the moving ticker "is banned (section 9.4)"; rule 3an.4 (27 Nov) now allows
  one moving strip of real facts. The note is out of date.
- `subtle-touches` 24 and `parts.tsv` start-button-gate offer a "press to start" gate; `awwwards-2026-11-27` says not to
  copy gates and DesignCourse calls a click-through intro a fault. `prompts/README.md` also took Melli's loader.
- `product-pages-2026-10-20` 10 and 15 (three feature cards, four promise icons; `parts.tsv` promise-bar) clash with
  "no row of equal boxes for facts or steps" (rule 3an.2).
- Speech-bubble quotes, review slats, pastel testimonial cards and photos flying round a quote (awwwards notes) clash
  with 3ab.2 on a phone (reviews stacked and open).
- Hover previews that follow the cursor (`subtle-touches` 12, `parts.tsv` hover-preview-list) are a named fault in
  DesignCourse's video (videos-2026-11-30); the two notes disagree.
- Pinned lists and timelines whose active line swaps a picture (Woonpact, drone sticky tabs) run against Tzvi's
  20 Oct 2026 ruling that steps lighting up as you scroll are overused.
- `docs/parts/parts.tsv` lists depth-pieces as "idea", but `kit/kit.js` builds `[data-depth]`.
