# Awwwards Sites of the Day, 28 Nov to 8 Dec 2026 and older shops: what repeats (8 Dec 2026)

Extends `../awwwards-2026-11-27/` (read its README for the method).

**Sample.** 20 more Sites of the Day, none in the 27 Nov set. 8 from the newest stretch (Continuance, premotio, Monet 100,
Kiss Branding, Casa Momo, Daddy Yankee, Chande Bootcamp, Where Opportunity Takes Root = 8, from 28 Nov to 8 Dec), and 12 older
ones picked for being shops, food, hotels, products or places (Delta Cafes, Agrumea Farm, Santioni Spirits, Tengile MalaMala,
White Desert, Sobha Privy, Noho, Seasats, Butter, Warm and Fuzzy, Tuscan Journey, 197 Historias = 12).
**All 20 are listed "Site of the Day" on their own Awwwards page, read 8 Dec 2026; jury scores 7.22 to 8.09** (Santioni 8.09 is
also shown as Site of the Month on the list page). Scores and tags are in `sites.md`. None is a Honorable Mention or Nominee.

**Method.** Same capture as before (`capture.mjs`, 1440x900 opening at 0.8, 2.5, 5 s then up to 22 wheel scrolls; phone at 390x844),
sheets in `sheets/`, code signals in `signals.tsv`. Nothing was clicked, so four sites stay on their gate (Santioni age gate,
Monet "Enter", Daddy Yankee "Enter", Tuscan Journey "Start now"): only their opening counts, nothing behind them was seen. Cookie
banners were declined or left. No site refused the visit. **Added later on 8 Dec:** `watch-site.mjs` was run on all 20 with its new pointer probe (`watch-summary.json`; Tuscan Journey errored, so 19). The pointer rows below come from it, measured but not each checked by eye; the probe only tests the first screen. **Not done here at first:** `watch-site.mjs` (no recorded openings, no measured
pointer or pinning), and the phone sheets were captured but not looked at. So "looked at" below means read from the stills; "code"
means found in the page's own source (a floor: bundled code hides libraries).

## Counts, new 20 and combined with the 27 Nov set

Combined denominators: tools out of 60 loaded (40 + 20); looked-at patterns out of 57 seen (37 + 20); the four gated sites
count only for their openings.

| Pattern | How known | New 20 | Combined |
|---|---|---|---|
| Weighted smooth scrolling (Lenis) | code | 14 of 20 | 44 of 60 |
| WebGL canvas present | code | 13 of 20 | 36 of 60 |
| three.js named in code | code | 7 of 20 | not counted before |
| Video on the page | code | 13 of 20 | 36 of 60 |
| Custom cursor (code guess) | code | 10 of 20 | 29 of 60 |
| Moving strip / marquee (code guess) | code | 8 of 20 | 24 of 60 |
| Page transitions (barba) | code | 3 of 20 | not counted before |
| Loader, counter, or gate before the page | looked at | 13 of 20 (4 need a click) | about 37 of 57 |
| One 3D product or object, the page's constant (jars, boat, cards, device, cube, ribbon) | looked at | 6 of 20: Agrumea, premotio, Continuance, Seasats, Warm and Fuzzy, Sobha | not counted before |
| WebGL picture effects: pixel mosaic, bent slider, ice-slice wipe, distortion | looked at | 3 of 20: Chande, Sobha, White Desert (Monet's water ripple unseen behind its gate) | not counted before |
| Pinned scene that swaps content as you scroll | looked at | 9 of 20 | about 23 of 57 |
| Sticky list or big word whose active item swaps the picture | looked at | 3 of 20: premotio (list re-arranges 3D cards), Sobha (VILLAS / PENTHOUSES / TENETS), Seasats (boat switcher) | about 10 of 57 |
| Next section slides over the last, or page lifts to a fixed footer | looked at | 6 of 20: Tengile, Delta, Noho, Sobha, Casa Momo, White Desert | about 15 of 57 |
| Something follows the pointer (chip, circle, dot, label) | looked at | 4 of 20: Agrumea "Discover the product", Noho "Open", Casa Momo dot, Tengile "Next" | about 13 of 57 |
| Magnetic button or link (leans toward a pointer inside it) | measured, `watch-site.mjs` pointer probe, 8 Dec | 5 of 19: premotio "Open premotio", Delta "Product", White Desert "Watch Film", Monet "Sound on", Casa Momo menu links (may be a letter roll, not a pull) | not counted before |
| Something follows the pointer (custom cursor, chip) | measured, same probe | 6 of 19: Noho (cursor and magnet icon), Warm and Fuzzy (cursor and picture), Continuance, Casa Momo, Monet, Tengile | not counted before |
| Things react to the pointer without following it (tilt, parallax, hover lists) | measured, same probe | 7 of 19: Delta, Continuance, Agrumea, Monet, Santioni, Warm and Fuzzy, Chande | not counted before |
| Giant name or object closing the page | looked at | 3 of 20: Noho, Warm and Fuzzy, Butter | about 17 of 57 |
| Prices or Buy buttons visible | looked at | 1 of 20: Noho (price, colour dots, Learn more, Buy) | still almost none |

**What this changes in the 27 Nov picture.** Smooth scrolling and WebGL hold (about 73 percent and 60 percent of all 60). The
food and place sites here (Delta, Agrumea, Tengile, White Desert, Casa Momo) are calmer than the studios: serif, cream or deep green,
photo-led, and they mostly use Lenis plus a film. The only winner with real prices and a Buy button is a furniture concept.

## New pattern seen in 3 or more sites (looked at, not measured)

1. **Loose pictures float, then gather** (scattered small photos or objects that converge around a sentence or into a grid):
   Where Opportunity (photos drift apart and re-gather around each sentence), 197 Historias (a handful of portraits grow into a
   draggable grid of 197), Casa Momo (furniture floats around "Feel at Home. Beautifully."), Chande (stickers and photos pile into
   a collage), Tengile (small photos around "Preserving Life's Balance"). 5 of 20.
2. **One 3D object stays the page's constant and turns with the scroll** (not just a hero object): Agrumea, Seasats,
   Warm and Fuzzy (cube rolls across the closing name), Continuance, premotio. 5 of 20. Our scroll film shows the product but does
   not turn a real object under the wheel.
3. **A tool or footer that waits behind a designed gate** (age check, Enter ring, Start now): 4 of 20 and none behind a 27 Nov
   "wait" pattern; kept as part of the loader count.

## Caveats

Stills, not video; motion is read from consecutive frames. Four sites are gate-only. Phone not viewed. Code signals undercount
GSAP (3 of 20 found) because it is usually bundled, so GSAP is not reported. Food and place sites are 7 of 20; the rest are
studios, a tool, an event and a memorial.
