# Review of Clean Plus (reviewer did not build it)

Rendered in real Chrome (Playwright) at 1440x900, 1366x768, 1280x720, 768x1024, 390x844 and 360x640 (phones as touch devices), index, book and contact, scrolled top to bottom at every size, plus reduced motion at 1440x900 and 360x640. Tapped the board's day cells, the three pills, all four option toggles, and walked all three steps of Build your plan at 390, 360 and 1440 with /book and wa.me caught by route (nothing was sent). Sources: src/record.json, flyer src/owner/p01.jpg, and the facts given for this review. No page errors; no sideways scroll at any size.

1. Items of one kind shown alike: PASS. Six option tiles share one layout at every size. Note: "Professional cleaners" is a white tile and "Weekly visits" has no toggle while the other four have one (index, 1440x900 and 390x844); both are deliberate (statement tiles) and read fine.
2. Prices, units, buttons in one place: PASS. One price, shown as "₪325 a visit"; every toggle sits at the bottom of its tile; "Build your plan" buttons use one shape.
3. One wording per purpose: PASS. The action is "Build your plan" in the header, hero, board, option strip, price card, close band, footer and phone bar. Nit: contact.html at 1440 and 390 shows the heading "WhatsApp" directly above the line "WhatsApp +972 50-423-2291".
4. Pressable things respond: PASS. Day cells, pills, toggles, step chips and the form chips take taps at 390 and 360 (touch) and clicks at 1440; pressed states show (toggle fills dark with a check).
5. List beside a big photo changes the photo: N/A. One picture only, the option tiles change the plan line, not a photo.
6. Choices under what they belong to: PASS. A toggle changes the plan sentence and line list right below the tiles at once; deep and one-time are exclusive (pressing one-time unpressed deep) and move the sentence to "price on WhatsApp". The board's choices (often, day, same, supplies, deep, once) reach book.html through the link and arrive pre-chosen (checked: kind=once, extra=same, extra=sup, wday=thu). Every two weeks lifts every other visit.
7. Order message complete and correct: PASS. Every-two-weeks plan sent at 390, 360 and 1440: saved with tier "Price on WhatsApp", the preferred date, name and phone, and the WhatsApp text carries the plan, the added line, name, phone and the tracking link. Number is 972504232291 everywhere (index, book, contact).
7a. Savings: N/A. None claimed. Price shown only for the weekly plan; every-two-weeks, deep and one-time say "We send the price on WhatsApp".
8. Photos not soft, stretched or cropped: PASS. Room picture sharp at all sizes; at 768 it is shown whole above the words; at 390 and 360 it is the tall version and shows the whole sofa and window.
9. One look per product: PASS. One picture (the same room wide and tall). It is generated and never called their work or a customer's home: alt text reads "A bright, tidy Jerusalem living room with a big window onto stone buildings", no caption claims anything.
10. Every stop makes sense: PASS. No stop shows half a photo with words missing. Nit (not a fail): at 1440x900 the price card ends above a stretch of empty tinted band left of the "Your plan in three steps" list.
11. Nothing blank: PASS. Entry order finishes on its own; with reduced motion at 1440x900 and 360x640 the full page shows with no empty reveal bands. The gallery ("From our cleans") and "Your questions" sections are `hidden` and empty (display none, zero height), so no fake reviews or FAQ show.
12. Phone order bar never covers what you press: PASS. At 390 and 360 the bar sits under the cards; every toggle, pill, day cell and the Build your plan buttons were tapped through it without being blocked. The bar is not shown over the form.
13. Every fact is theirs: FAIL (two small points; see below). Phone +972 50-423-2291, ₪325, 4 hours, all around Jerusalem, "Home cleaning, your way.", "Pick the options that fit you and we'll build the right plan" idea, and the six options are all in the owner's words. Flags:
   - index.html, all sizes: step 3 "We confirm your first visit. Then we come on the same day, all around Jerusalem." is a process promise that is not in the listing or flyer ("we come on the same day" is read as a same-day promise next to "confirm"). Reword to the flyer: "We confirm your plan on WhatsApp."
   - index.html and book.html: "Deep, one-time and every-two-weeks cleans are priced for your home on WhatsApp" and "Morning / Afternoon / Any time" and the "Anything we should know about your home" fields claim a pricing method and choices the owner has not given. They are requests rather than facts, so treat as a question for the owner, not a block. 
   - Contradiction in the form: book.html, step 1, with "Every two weeks" chosen the chip "The same cleaner every week" is still offered and goes into the message ("Every two weeks ... The same cleaner every week, please."). Say "The same cleaner each visit" or hide it for one-time.
   The flyer's own number 058-713-0664 differs from the listing's; the page uses the listing's, as instructed.
14. Small touch only this business has: PASS. The week board with a gold booked mark on the chosen visits, which re-lays itself as you tap a day or switch every week, every two weeks or once; works by touch and by mouse.

## FAILs

A. index.html, 360x640 (also tight at 390x844): the three pills "Every week / Every two weeks / Just once" are narrower than their text. Measured at 360 wide: "Every two weeks" has scrollWidth greater than clientWidth, and "Every two weeks" runs into "Just once" ("Every two weeksJust once" touching on screen). At 320 wide "Every week" overflows too. Fix: let the pills wrap or shrink the label font and padding below 400px (or stack them), so each label fits with a gap.

B. index.html, 390x844 and 360x640, after choosing a one-time clean, a deep clean or every two weeks: the phone order bar still says "₪325 a visit, Weekly, 4 hours" while the plan sentence above it says "We send the price for your home on WhatsApp". A price is shown on a plan that is not priced. Fix: the bar should follow the plan (show "Price on WhatsApp") or say only "From the plan above".

C. index.html, all sizes, step 3 of "Your plan in three steps": "Then we come on the same day, all around Jerusalem." is invented (not in the listing or flyer). Replace with the flyer's wording or the confirmed plan only.

D. book.html, step 1, all sizes: "The same cleaner every week" can be added to an every-two-weeks or one-time plan and is then written into the WhatsApp message as a contradiction. Fix as above.

## Second pass (after the coordinator's fixes), rendered again

- A. Pills: STILL FAIL at 360x640 and 320x640. Text of "Every two weeks" is wider than its pill: at 360 the text overruns its box by 9px (scrollWidth 104 vs clientWidth 95) and sits about 2px from "Just once"; at 320 it overruns by 23px (104 vs 81) and runs into the neighbour. Passes at 390x844 (all three fit) and 768. Fix: below about 380px let the pills wrap or stack, or drop the label to "Every 2 weeks".
- B. Phone bar: PASS. At 390, 360 and 320 (touch): weekly shows "₪325 a visit / Weekly, 4 hours"; after tapping Every two weeks, Just once or the Deep clean toggle it reads "Your plan / Price on WhatsApp"; switching back restores the price.
- C. Step 3: PASS. Now "We confirm your first visit. On WhatsApp, anywhere in Jerusalem." No invented same-day promise.
- D. Same cleaner: PASS. Chip on book.html is "The same cleaner each visit" and the WhatsApp text carries "The same cleaner each visit, please."; the message, name, phone and tracking link are complete.
- Contact nit: PASS. The heading is now "Write to us".

## Third pass (pill fix and the options section split)

- A. Pills: PASS now. scrollWidth minus clientWidth is 0 for all three pills at 320x640, 360x640, 390x844, 1440x900 and 1280x650, and the screenshots show clear gaps (below 400px the label reads "Every 2 weeks"). No sideways scroll, no page errors.
- Section split (#pick-sec): PASS. Looked at index at 1440x900, 1280x650 and 390x844 from top to bottom. The opening fits one screen under the menu bar with the board visible beside the headline (1440, 1280) or below it (390); "Pick what fits your home" and the six tiles follow as their own section with nothing cut off or blank. Tapping Equipment then Deep still updates the sentence ("A deep clean on Tuesday 17 November. We send the price...") and the link, and book.html arrives with kind=deep, extra=sup, wday=tue chosen, at 1440 and by touch at 390.
- Nit, not a fail (320x640 only, below the sizes asked for): the board's "4 hours" marks are clipped on the narrow day cells, "Your plan / November to December" wraps, and the phone bar's "₪325 a visit" wraps onto two lines. 
- Nit: the lede "goes onto your plan above and the line below" still reads fine now the board is in the opening.

All four earlier FAILs (A, B, C, D) are fixed and the contact heading nit is fixed.

Verdict: PASS

## Judged 23 Nov 2026 (compare.jpg: ours beside Homeaglow and Molly Maid)
Judge 1: layout 3.5, light 3, colour 3, type 3.5, detail 3.5, motion 3.5
Judge 2: layout 3.5, light 3, colour 3, type 3.5, detail 3, motion 3

## Judged again 23 Nov 2026 (after the cleaning pictures and the WhatsApp preview; compare.jpg beside Homeaglow and Molly Maid)
Judge 1: layout 3.5, light 3, colour 3.5, type 3.5, detail 3, motion 3
Judge 2: layout 3, light 2.5, colour 3, type 3.5, detail 3, motion 3
Both: no reviews, ratings or people (waiting on the owner, OWNER-QUESTIONS 10 and 12); the pale blue sections run alike.

## Judged 23 Nov 2026 on the look (judges.mjs --brief; compare.jpg, screens.jpg and the build's inspo and Pinterest pictures)
Judge 1: layout 3.5, light 2.5, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3
Judge 2: layout 3.5, light 3, colour 3.5, type 4, detail 3.5, motion 3.5, wow 3
Both: the opening room photo is washed out; the option tiles and price card are flat pale blue, alike, template-like; the pictures are boxed small; the Jerusalem outline is the memorable moment but too small; no warm accent.

## Review after the look changes, 23 Nov 2026 (Sonnet reviewer that did not build it; docs/page-review-checklist.md)

Rendered index, book and contact at 1440x900, 1280x650, 390x844 and 360x640, tapped every board day, pill and toggle and walked Build your plan for every kind with wa.me and /api/ caught. No console errors, no sideways scroll. Items 2, 3, 4, 4a, 6, 7, 7a, 9, 11, 12, 14, 16 PASS; 5 N/A.

FAILs it found, and what was done:
1. Items 1 and 15: the six option tiles differ (two photos, four fills) and the page has more than three decorations. Not changed: the varied tiles, the big price card and the gold are the look Tzvi chose on 23 Nov 2026 ("build all five" after seeing gen/board/look.html). Put to Tzvi.
2. Items 8 and 10, phone opening at 390 and 360: the navy shade stopped short of the photo's width and left a lighter box. Fixed (the shade and the photo are the full width).
3. Item 8, tile photos darkened and cropped. Fixed in part: the shade only under the words, the photos placed to show the hand and the basin.
4. Item 13, book step 2 said "the visit is 4 hours" for deep, one-time and other cleans. Fixed: said only for regular visits.
5. Item 17, repeats: the hero's three facts, the footer's How it works and seven "Build your plan" buttons. Not changed: the three facts and the full footer are rules on every site (real-website structure). Put to Tzvi.

Verdict: FAIL (items 1, 15 and 17 wait on Tzvi)

## Judged 23 Nov 2026 after the five look changes (judges.mjs --brief; compare.jpg, gen/compare/ours-close-lit.png and the build's inspo and Pinterest pictures)

Judge 1: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3
Judge 2: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3

Both: the opening photo still reads dim under the navy shade, and the calendar card carries the first screen; the Jerusalem map is the one ownable idea, and it would be stronger with the served neighbourhoods lit; the tiles' four tints read busy; the photo strip is soft.

Rating: 3.43/5

## Judged 24 Nov 2026 after the lift (judges.mjs --brief; compare.jpg, screens.jpg, gen/compare/ours-tiles.png, ours-pics.png, ours-close-lit.png and the build's Pinterest pictures)

Judge 1: layout 3.5, light 3.5, colour 3.5, type 4, detail 3.5, motion 3.5, wow 3
Judge 2: layout 3.5, light 3.5, colour 3.5, type 4, detail 3.5, motion 3.5, wow 3

Both: the photo strip is now the strongest section; the Jerusalem outline is the memorable idea but sits small in an empty navy field (make it much bigger, bleeding off the right edge); the white tiles read empty beside the photo tiles; the steps beside the price card are plain text; the opening photo is dim (kept: Tzvi chose it).

Rating: 3.5/5

## Judged 24 Nov 2026 after the second lift (bigger map, numbered steps, warmer tiles, shekel in the body face)
Judge 1: layout 3.5, light 3.5, colour 3.5, type 4, detail 3.5, motion 3.5, wow 3
Judge 2: layout 3.5, light 3.5, colour 3.5, type 4, detail 3.5, motion 3.5, wow 3
- Both: the opening room reads dim under its navy shade (kept: Tzvi chose this opening); the photo tiles turn muddy
  under dark overlays and the pale tiles look empty; the map still sits small at the edge; the room-photos row is
  the best part.
Rating: 3.5/5

## Judged 24 Nov 2026 after the structure round (three bright photo tiles, map fills the close with a drawn route)
Judge 1: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3
Judge 2: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3
- Both: the opening is murky under its navy shade and the plan board, the best idea, is the smallest thing on the
  first screen (kept: Tzvi chose this opening); the price card is the strongest moment but sits boxed in; the tiles are
  clean but a standard grid; the map reads, but wants more stops and a richer glow.
Rating: 3.5/5

## Judged 24 Nov 2026 after the opening lift (Tzvi: "yes"), the price band and the count-up
Judge 1: layout 4, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 2: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
- Both: motion and wow up a half; the opening photo still reads dim behind the words (the shade had to stay deep
  where the headline sits, for contrast); the plain row of three tiles is the most forgettable part; the map is the
  thing no cleaning site does, wants a brighter route and bigger stops.
Rating: 3.5/5

## Judged 25 Nov 2026 after the frosted opening panel and the ticks on the board (Tzvi: "yes and do all 3")
Judge 1: layout 3.5, light 3.5, colour 4, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 2: layout 3.5, light 3.5, colour 4, type 3.5, detail 3.5, motion 4, wow 3.5
- Both: the opening's word panel and plan board are two equal boxes; make the board the one hero.
- Both: the three photo cards are small and alike; one big card, the ticked option flying into the WhatsApp bubble.
- Both: the price is the best moment; bigger, a glow, a line through the steps.
- Both: the map route is the signature; bigger stops, neighbourhood names, the gold line the thing the eye lands on.
Rating: 3.5/5

## Judged 26 Nov 2026 after the 2-hour switch (owner's note), the named route and the fly-in (Tzvi: "Do all 3")
Judge 1: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 2: layout 3.5, light 3.5, colour 4, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 3: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
- Judge 3 saw only the preview recording (gen/preview-sheet.jpg), no stills.
- All three: the map is the moment to remember; make it big and central, the close's full-screen finale.
- All three: the three photo cards are the weakest screen.
- Two of three: the navy word panel still darkens the opening; the white "Come home to clean" section after the navy band is a hard switch.
Rating: 3.5/5

## Judged 26 Nov 2026 after the map became the close's full screen (Tzvi: "do all 3")
The first two judges of this round saw a screens.jpg taken before the route had drawn (screen-strip.mjs waited only on the
first screen; fixed and pushed, 72b9fd4ca); their scores are not counted. These two saw the drawn route and names.
Judge 1: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 2: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 3: layout 3.5, light 3, colour 3.5, type 3.5, detail 3, motion 4, wow 3.5
- Judge 3 saw only gen/preview-sheet.jpg (the recording); it saw the first frame as a blank white page with a navy box before the room loads.
- Both: the opening's room reads dim and the word panel and plan board are two boxes, not one scene.
- Both: the three option cards are small; stage the WhatsApp moment bigger.
- Both: the map is the signature, still wants to be larger with bigger names and the footer further from it.
- One: the hard cut from the navy price band into the white "Come home to clean".
Rating: 3.5/5

## Judged 26 Nov 2026 after one planned round for every repeated note (Tzvi: "yes and do all 3")
Changed: no word panel on the opening (a soft falloff behind the words only), the picker as three wide photo cards beside a
WhatsApp phone, the price band's foot curved into a warm ground, the steps larger, the photo row inside the page.
Judge 1: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 2: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 3: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3.5
- Judge 3 saw only gen/preview-sheet.jpg (the recording).
- All three: the room photo itself is dim and brown ("muddy"), unlike the bright, airy references; no shade change fixes it.
- All three: the map is the one remembered moment; bigger still, a travelling dot, the gold line carried through the page.
- Two of three: the phone's chat is mostly empty; the photo row is a stock strip; one oversized type moment is missing.
Rating: 3.5/5

## Judged 26 Nov 2026 after the daylight room photo (Tzvi: "yes generate the daylight room photo")
The opening room relit to clear daylight (gen/day.py, 2 + 2 credits), dark words on a soft white falloff on laptops.
Judge 1: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 2: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 3: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
- Judge 3 saw only gen/preview-sheet.jpg (the recording).
- All three: the room now reads washed out under the white falloff, flat, no depth; the board reads as a generic widget.
- All three: the map is the signature and should be bigger, brighter, with a moving dot; two: one accent (gold), one
  expressive display face for the key words; the photo cards small and alike.
Rating: 3.5/5

## Judged 28 Nov 2026 after the opening chosen from three versions, the bigger map and the heavier middle
The opening was picked from three versions side by side (gen/board/judged.md, both judges: B, the navy word card;
check-screen-light passes, depth 36 against 29 and 31); the map fills the close's right half with a dot driving the
route; the option cards grew and the WhatsApp phone shows the room as its chat wallpaper.
Judge 1: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3
Judge 2: layout 3.5, light 3, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3
Judge 3: layout 3, light 3, colour 3.5, type 3.5, detail 3, motion 3, wow 2.5
Notes given by all three: the opening reads as "a navy slab and a booking widget over a stock room", wanted: one bright
full-bleed photo with the plan floating on it; the photos look stock; the phone should fill in live as options are
ticked; the map is the one memorable thing and should be bigger still and tied to the scroll. Judge 3 also saw the
navy card arrive empty before its words (fixed the same day: the card arrives with them).
Rating: 3.5/5

## Judged 29 Nov 2026 after the bright full-screen opening photo (Tzvi: "Do all 4")
A new opening photo (gen/hero.py, 3 credits): hands smoothing fresh linen on a bed in low sun, across the whole laptop
screen, the words in ink on its plain wall, the plan card floating at the right; the navy card is gone. Every check
passes (fits, readable, photo-clear, arrival, speed, screen-light).
Judge 1: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3
Judge 2: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3
Judge 3: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 3, wow 3
- Judge 3 saw only gen/preview-sheet.jpg (the recording, now with all twelve frames).
- Light rose from 3 to 3.5 on every judge; wow stayed at 3.
- All three: the opening is tidy but "a template"; the headline should be poster-sized and the plan card a moment
  (overlapping, tilted or arriving), not a widget; the person should be the clear subject.
- All three: the map is the one remembered thing; build the close around it (bigger, a trail, pauses at each stop).
- Two or three: the middle is a stack of colour blocks; the WhatsApp phone should be bigger and overlap the cards;
  the "Come home to clean" photo row is the plainest screen; the big gold 325 is the best type moment.
- Judge 3: the recording's first frame is a blank white screen before the photo arrives.
Rating: 3.5/5
- plateau: 3.5 twice; notes left: the opening reads as a template (headline size, the plan card as a widget), the
  map should carry the close, the middle is stacked blocks with a small phone

## Judged 29 Nov 2026, round 3 (Tzvi: "do 3", after the plateau above)
Poster-sized headline; the photo there from the first frame and settling in; the plan card rises out of the photo with
a slight tilt and its visits land one by one; the map fills the last screen and its dot drives with a fading trail,
stopping at each neighbourhood while its name lights gold. First judging with burst sheets (record.mjs).
Judge 1: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 2: layout 3.5, light 3.5, colour 3.5, type 4, detail 3.5, motion 3.5, wow 3
Judge 3: layout 3.5, light 4, colour 3.5, type 4, detail 3.5, motion 3.5, wow 3
- Judge 3 saw only the recording: its contact sheet and the four burst sheets.
- Remember: "Cleaning site where a plan card builds your WhatsApp message" / "Cleaning plan card over a sunny bedroom;
  Jerusalem map route" / "Warm bedroom photo with a live booking calendar floating on it".
- All three: the middle ("Pick what fits", "Come home to clean") is a flat white card list, the template part now;
  the phone should be bigger, overlap the cards, the message the hero.
- Two or three: drop the three bullets under the opening's button (they repeat the card); the navy 325 band, the
  cream band and the white sections read as separate pages, carry the golden glow through; the 325 could count up.
- Two: the plan card covers the cleaner; let the photo have its moment or make the cleaner the focus.
Rating: 3.5/5 (type rose to 4; wow 3, one judge 3.5)

## Judged 29 Nov 2026, round 4 (the middle sections)

Changed (Tzvi: "do all 3"): the opening's three bullets gone; "Pick what fits your home" on a warm golden ground with
the WhatsApp phone big, overlapping the option cards, the message in large type; "Come home to clean" as one big photo of
a hand wiping the counter with bedroom and bathroom stacked beside it; the map's names moved clear of their stops. Every
check passes (fits, readable, photo-clear, arrival, speed, screen-light). Three fresh Sonnet judges: 1 and 2 saw
compare.jpg, screens.jpg and the four burst sheets, 3 only the recording's contact sheet and the bursts.

Judge 1: layout 3.5, light 3.5, colour 3, type 3.5, detail 3.5, motion 3, wow 3
Judge 2: layout 3.5, light 3.5, colour 3.5, type 4, detail 3.5, motion 3, wow 3
Judge 3: layout 3.5, light 3.5, colour 3.5, type 4, detail 3.5, motion 3, wow 3
Remember: "a live booking calendar that fills in on the hero"; "live plan calendar and glowing map route"; "Jerusalem route map and WhatsApp-plan phone".
- All three: the Old City and Kiryat HaYovel tags touched (fixed the same day: the Old City label lifted 8 units).
- All three: still reads as a polished template; the map is the strongest moment and wants to be bigger, drawn as you scroll.
- Two: the phone is static in the bursts; it should type the message live as a tile is ticked.
- Two: "Come home to clean" wants a before/after wipe across the kitchen photo, not a collage.
- One: one bold ground colour for the brand instead of navy and beige.

Rating: 3.5/5 (motion fell from 3.5 to 3: the pick burst showed no tick, and the price had finished counting; wow 3).

## Judged 29 Nov 2026, round 5 (typing phone, kitchen wipe, map drawn by scroll, 2-hour option)
Judge 1: layout 3.5, light 3.5, colour 4, type 3.5, detail 3.5, motion 4, wow 3.5
Judge 2: layout 3.5, light 3.5, colour 4, type 4, detail 3.5, motion 4, wow 3.5
Judge 3: layout 3.5, light 4, colour 3.5, type 3.5, detail 3.5, motion 4, wow 3.5 (recording only)
Remember lines: "the phone typing out the WhatsApp message is the most memorable idea"; "the drawn orange route with glowing stops is the strongest and most unusual moment"; "the hero is the strongest moment".
Common notes: the kitchen wipe barely registers in its burst (make it bolder: a cloth-swipe mask, or the photo crossing the navy curve); the price band reads as a standard pricing slab (give it a dramatic scale treatment, a giant 325 bleeding off the edge; the count-up one judge asked for is not done, since a price never counts up, Tzvi 29 Nov 2026); the phone should be larger and its background change with each choice; the map could carry street texture and a bigger size; the palette is coherent but safe, with no oversized typographic set piece. The dark label bars showing ahead of "Old City" were fixed after this judging (its bar now fades in with its name).
Rating: 3.5/5
