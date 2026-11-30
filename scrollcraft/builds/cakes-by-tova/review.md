# Cakes by Tova: independent review and judges (25 Nov 2026, after the fifth "do all 4")

## Judges, 28 Nov 2026 (the E is the cake and the icing line): two fresh Sonnet judges, each given only judge/BRIEF.md
## (scripts/judge-pack.mjs, with main's judges.mjs --brief: seven areas with wow, and the Remember line)
Judge 1: layout 3.5, light 3.5, colour 4, type 3.5, detail 3.5, motion 3.5, wow 3
Remember: Cream letter-cake E spells CAKES, then bakes into view.
Judge 2: layout 3.5, light 3.5, colour 4, type 3.5, detail 3.5, motion 3, wow 3
Remember: a letter E made of cake spells out CAKES.
Both remember the opening (the round before, the opening was "a wait, not an event"). What both still name: the hero after
the intro is small and static (a larger headline, the cake bigger or bleeding off the frame, keep it moving on scroll);
the occasion picker's thumbnails are small beside its big photo; the shop and gift pages are even grids of equal cards;
By special order's dark ground feels thin; the raspberry Chanukah band is the strongest screen and could lead more.

## Judges, 29 Nov 2026 (the cake stays big after the opening: photo 1.3x past the right edge, headline up to 7.6rem,
## stronger scroll drift): two fresh Sonnet judges, each given only judge/BRIEF.md (opening frames at exact page times)
Judge 1: layout 3.5, light 3.5, colour 3.5, type 3.5, detail 3.5, motion 3.5, wow 3
Remember: Cake letter E grows from the CAKES logo.
Judge 2: layout 3.5, light 4, colour 4, type 3.5, detail 3.5, motion 3.5, wow 3.5
Remember: Letter-E cake spells out the name, with a strawberry E.
Both still remember the cake-E. Neither now calls the hero small; one still calls it still after the intro, the other "a
conventional left-headline, right-cake split" (keep the E as an oversized letterform the headline tucks behind). What
both name next: the occasion picker's thumbnails are tiny (make big tactile tiles, the photo changing with each); the
pinned "Decorated for your celebration" photos swap flatly (depth, overlap, larger photos); the menu and shop cards are
even grids (vary sizes, one full-bleed photo moment); the footer wordmark could carry the E-cake photo.

## Judges, 29 Nov 2026, second round (What's the occasion? as four photo panels, the chosen one opening wide): two fresh
## Sonnet judges, each given only judge/BRIEF.md
Judge 1: layout 3.5, light 3.5, colour 4, type 3.5, detail 3.5, motion 3.5, wow 3.5
Remember: Cakes spelled out with a real iced cake as the E
Judge 2: layout 3.5, light 4, colour 4, type 3.5, detail 3.5, motion 3.5, wow 3.5
Remember: Her name's E is a real strawberry cake.
Both call the occasion panels the most original layout on the site and want the open panel larger and more dramatic. Both
still name: "Decorated for your celebration" swaps photos flatly on a flat dark ground (overlap, tilt, a warm light pool,
parallax); the menu and shop are even card grids (scale variety, one featured item); the hero holds still after the E
lands (a slow push-in or pointer reaction). Ideas: the WhatsApp chat typing itself, the "Far away?" prints tilting in.

## Reviewer (docs/page-review-checklist.md; 1366x800, 1280x650, 1024x768, 900x800, 390x844)
Fourth look (25 Nov 2026; #how and #menu-more, with the whole home page glanced at 1366x800, 1280x650, 1024x768, 900x800
and 390x844): no sideways scroll anywhere. #how is three numbered steps in large type beside a chat window; at 1366x800
and 1280x650 it fits the screen under the menu bar, and at 390 the steps stack above the chat with no overlap. The reply
bubble claims only what the site already says (Tova confirms the day and the delivery fee in Jerusalem). #menu-more is three
equal tiles at 1366, 1280, 1024 and 390 with Add on each photo's corner; Add opens the item's flavour sheet on the shop page,
as the weekly menu does. Notes: the pie photo is cut at its rim on the sides at laptop widths; the tiles drop the one-line
description (shown only at 390) that the weekly-menu cards carry; at 390 a cream gap of about 95 px sits between #how and
the closing band.
FAIL 1 (item 7, home #how, every size): the basket message (id wa-l) never updates. It is static text in index.html and no
script (site.js, home.js, catalog scripts) writes to it; adding Babka, Linzer or the box on the home page left it showing
Challah and Chocolate Babka. Its caption does say "An example", so this is honest, but the brief was that it follows the
basket. Fix: write the basket into #wa-l from the stored basket (cbt-basket-v1) on load and on each Add, with the example
as the empty-basket default; or drop the id and call it a fixed example.
FAIL 2 (item 1/2/10, home #menu-more, 900x800): the three tiles are not alike. 'Decorated cakes' wraps to two lines, so
its photo is 341 px tall against 359 px for Pies and Cookies, and its price sits beside a wrapped name. Fix: let the caption
keep the same height for all three (shorter name such as 'Cakes', or a smaller caption size from 861 to 1000).

Fifth look (25 Nov 2026; both FAILs above re-tested at 1366x800, 1280x650, 1100, 1024x768, 900x800, 861 and 390x844): both
fixed, nothing new fails, no sideways scroll. The basket message (wa-l) shows the challah-and-babka example while the basket
is empty, then follows the basket: Add Linzer gives one line, a second Add makes it 2 x (120), the half-dozen jelly box and
the babka add their lines, a reload keeps it, and clearing the basket returns the example; the lines match the shop's own
wording and prices. The three #menu-more tiles are now the same height at every width from 861 to 1366 (341 px photos at 900
and 861, 337 at 1100, 306 at 1024), with the price under the name from 861 to 1100. Note: with seven items in the basket the
chat is taller than a 1280x650 screen under the menu bar, so the reply bubble sits below the fold; the section grows and
nothing is cut off.

Seventh look (25 Nov 2026; the opening, the rebuilt #chanukah and the small occasion tabs at 1366x800, 1280x650, 1100, 1024x768,
900x700, 861, 390x844, 360 and 320): the opening and the occasion tabs pass, but #chanukah and the footer fail.
Opening: sampled every frame in the page. Her name is at opacity 0 (1366 at 2.33 s, 390 at 2.44 s) before the dark ground
starts to fade (2.39 s and 2.50 s), so no frame shows her name over the cake, a strip or a void; the words reach full opacity
at 3.28 s (1366) and 3.70 s (390) and the final frames are clean. Occasion tabs: 12.5 px at 320 and 15 px at 360 and 390,
every name whole, 'A gift from abroad' on two lines, all four tabs work. In #chanukah the four cookie cards' Add buttons add
to the basket (header 'Added', count correct), and the box, fillings, half dozen and dozen, price and saving lines update.
FAIL 1 (home #chanukah, 861 to 1366, every filling and both sizes): the price tag sits over the box's title and the top-right
doughnut. At 1366 '12 Lemon Meringue do[ughnuts]' and '12 doughnuts, assorted flavours' are covered; at 1280 '6 doughnuts,
assorted flavours' loses 'flavours'; at 1024, 900 and 861 even '12 Jelly dough[nuts]' and '6 Jelly dough[nuts]' are cut by the
tag. At 1366 with Jelly the tag also covers the top edge of the top-right doughnut. Screenshots: scratchpad/review/r6/ov-1366.png,
ov-861.png, ch-1024-D-Assorted.png, ch-900-D-Jelly.png, ch-1280-H-Assorted.png. Fix: put the tag under the title from 861 up
(as it is below 861), or give the title the full width and the tag its own row.
FAIL 2 (all four pages, 320 px wide): sideways scroll, the page is 351 px wide. The footer's brand block is 333 px in a 207 px
column (the grid gives it 207.75 + 101.25), so its text runs 31 px past the screen. Fix: let that block wrap (min-width 0, or
one column under 360). At 360 and up there is no sideways scroll. Note: at 320 the menu bar's 'Cakes by Tova' wraps to three
lines and touches the Order button; the gifts page's chips also run past 320.

Eighth look (25 Nov 2026; both FAILs of the seventh look and the changes since, at 1366x800, 1280x650, 1100, 1024x768,
900x700, 861, 390x844, 360 and 320): both fixed, nothing new fails. #chanukah from 861 up: the title sits alone on a line at
the top of the box and the price tag under the doughnuts; for the half dozen and the dozen with every filling at 1366, 1280,
1100, 1024, 900 and 861 the title, the tag, the doughnuts and the 'Pictured: her jelly doughnuts' line never overlap and stay
inside the box (screenshots scratchpad/review/r7/ch-*). Footer: no sideways scroll on all four pages at 320, 340 and 359.
Cookie cards: the photo runs edge to edge with name, price and Add under it; at every size all four Add buttons add to the
basket ('Added', count 4) and nothing spills. 'See the menu': it is the topmost element at its centre 0.6, 1.2 and 2 s after
load at 1366 and 0.6 and 1.5 s at 390, and clicking it goes to the shop. Notes: on a phone the basket bar's 'View basket'
wraps to two lines; the saving line is readable at 16 px.

Ninth look (25 Nov 2026; the phone opening and the 16 px footer at 1366x800, 1024x768, 820, 390x844, 360x640 and 320): the
opening passes; the footer fails at 360 to 390. Phone opening (860 and narrower): her name sits over the cake from the first
frame on a half shade, in cream with a shadow, readable at 390, 360 and 820; the headline, line, button and facts are there at
once under the photo with nothing overlapping; 'See the menu' is the topmost element and opens the shop when tapped 0.3, 1 and 3 s
after load at 390 and 360 (on a 360x640 screen the button's top is at 620 px, so it shows only just above the bottom edge until
the visitor scrolls). At 860 and 820 the button is below the first screen (1033 px at 820x1000) and works after a scroll. Laptops
still dissolve as before (the button is the topmost element at 0.3 s and fully visible by 3 s).
FAIL 1 (all four pages, 360 to 390 px wide, footer): sideways scroll, the page is 410 px wide on a 390 px screen. The grid is
two columns of 249 and 118 px (367 px plus the gap) with the 18 px text, so the 'Ordering' column runs past the right edge and its
text is cut off ('an extra fee', 'Gluten-free', 'ingredients'). Screenshot: scratchpad/review/r8/foot-390.png. 320 (one column), 420, 600,
1024 and 1366 have no sideways scroll. Fix: one column up to about 420 px, or narrower columns (grid-template-columns:
minmax(0,1fr) minmax(0,1fr)) so the text wraps.
Notes: the footer paragraphs measure 18 px, not the 16 px asked for; a cream frame shows before the first paint (a screenshot
taken at the moment of navigation).

Tenth look (25 Nov 2026; the footer fix on all four pages at 320, 360, 390, 420, 440, 441, 600 and 760): the footer FAIL of the
ninth look is fixed, nothing new fails. No sideways scroll and no cut-off or overflowing footer text at any of those widths on
home, shop, gifts and contact. Under 440 px the footer is one column (324 px at 360, 354 at 390, 384 at 420): brand line and
Order, then Pages, Ordering and Reach us, each whole, the big name band and the small legal lines; from 441 to 760 two columns
(264 px each at 600) with wrapped text and Reach us below. Screenshots: scratchpad/review/r9/ftall-390.png, ftall-600.png. The
one-column footer reads well and is not absurdly long: about 1,115 px at 390, a little over one screen, of which the name band
is 64 px. Notes: the footer text measures 18 px, not 16; below the legal lines there is about 90 px of empty ground, room for
the phone order bar.

Eleventh look (26 Nov 2026; #special, the gifts and contact openings, the 320 to 360 changes, at 1366x800, 1280x650, 1024x768,
900x700, 820, 390x844, 360x640 and 320; Tzvi's picks, the opening name and cake and 'Her photos, code only', are not faulted).
#special: scrolled through in steps at 1366, 1280, 1024, 900, 390 and 360; her words stay still on the left and never overlap a
photo, leave the section or touch the next section; the four photos come forward one at a time (opacity and scale follow the
scroll); the lede and the 140 shekel price are in her record; under reduced motion the animation is off and all four photos sit
at full strength. On phones it is a sideways swipe row: a touch swipe moves it (0, 253, 472, 695 px at 390), all four photos are
reachable, the page itself never scrolls sideways, and the button opens WhatsApp with 'Hi Tova, I would like to ask about a
decorated cake'. Gifts opens on the cookie cake and the cake pops beside the title (stacked above the tabs on a phone); contact on
her challah beside the title, the scan is gone, the list is in two columns on a laptop and one on a phone; no sideways scroll
at any size and every picture loads. The menu name is 15 px at 320 to 360 and 18 px from 361, with no overlap in the bar. The
shop's QR appears after Send on a laptop (1366, 1024; 220 px, with 'No WhatsApp on this computer? Scan this') and never on a
phone (390, 320). The Chanukah box and its price line fit at 320, 340, 360, 361 and 390.
FAIL 1 (home, 320 px wide, the phone order bar): the bar is 64 px tall but its text is 79 px: 'Challah from ₪25' wraps to two lines
and 'Babka, cookies, pies and cakes' is pushed under the bottom edge and cut off (screenshot scratchpad/review/r10/bar2-320.png). At 340
and 360 it fits (59 and 39 px). Fix: shorten the line or the font under 340 px, or let the bar grow.
Notes: the gifts chips run past the screen edge as a scroller, as before; the contact photo's challah is cropped a little at the
bottom at 1280x650.

Twelfth look (26 Nov 2026; the phone order bar at 320, 330, 340 and 360 on home and shop, with an empty basket and with items):
the eleventh look's FAIL is fixed, nothing new fails. With items ('4 items' and the total, with 'View basket') both lines sit
well inside the 64 px bar at every width, on both pages. With an empty basket the home bar shows 'Challah from ₪25', then
'Babka, cookies, pies and cakes' wrapped to two lines at 320 to 340, and the text now stays inside the bar, no longer cut at the
bottom edge (scratchpad/review/r11/bar-320-home-empty.png, bar-320-home-items.png); at 360 it is one tidy block. On the shop page the
empty-basket bar stays hidden, as designed. No sideways scroll at any of the widths. Note: at 320 to 340 the empty bar is snug, the
first line within 2 px of the bar's top edge.

Thirteenth look (26 Nov 2026; the shekel sign now 86% of its price, on home and shop at 1366x800, 390x844 and 320): the sign now
reads as a shekel in every price I looked at (the three facts, menu cards, bento tiles, Chanukah box and price tag, cookie row, 'from
₪140' in By special order, the shop cards), level with the digits; all 35 signs on home and 14 on the shop measure 0.86 of their price
(the dollar signs on the gifts page are untouched). At all three sizes no price wraps away from its sign, runs out of its box or
makes the page scroll sideways (scratchpad/review/r12/ck.png, sp.png, bento.png, top.png, c320-chan.png).
FAIL 1 (shop, 320 px wide, the featured item's Add button): 'Add Chocolate Babka, ₪55' now wraps to two lines inside the 44 px pill,
with 2 px above and below the text, and the sign and number sit far to the right (scratchpad/review/r12/c320-shop.png); at 340, 360 and 390
it is one line with 11 px above and below. Fix: shorten the label under 340 px (for example 'Add, ₪55') or let the button grow.

Fourteenth look (26 Nov 2026; the shop's featured Add button at 320, 339, 340, 360 and 390): the pill now grows at 320 (75 px tall,
10 and 11 px above and below the words, no sideways scroll) and is one tidy line at 339 (54 px), 340, 360 and 390; one tap adds the
babka to the basket at every width (basket {1efa433907d9: 1}, label unchanged).
FAIL 1 (shop, 320 px wide, the featured Add button): the label breaks between the shekel sign and its number. Line one ends
'Add Chocolate Babka, ₪' and line two is the lone '55' (scratchpad/review/r13/st-320.png). The sign must stay with its digits. Fix: keep
the sign and the number together (a no-break space or white-space: nowrap on the price) so the price drops to line two whole.

Fifteenth look (26 Nov 2026; the shop's featured Add button at 320, 330, 339, 340 and 360): the fourteenth look's FAIL is fixed, nothing
new fails. Under 340 px the button is plain block text, 54 px tall, and 'Add Chocolate Babka, ₪55' sits on one line with the sign
joined to its number (scratchpad/review/r14/st-320.png); at 340 and 360 it is the 44 px flex pill as before. A tap adds the babka at every
width (basket {1efa433907d9: 1}), and the page never scrolls sideways.

Sixteenth look (26 Nov 2026; #special in two staggered columns, at 1920x1080, 1366x800, 1280x650, 1024x768, 900x700, with the
phone row at 390 and 360): nothing fails. Scrolled in quarter-screen steps: her words stay still on the left and never overlap a
photo, leave the section or touch the Chanukah section (words end at 512 px and the photos begin at 568 px at 1366; 789 and 842 at
1920). The four photos keep their 3:4 shape at every width (no cut or squeeze); the even ones start lower; each comes to full
strength, scale 1, when its centre is mid-screen (measured at 1280 and 1366), and the section is 1,481 px at 1366 and 1,200 at 900,
about half as long as before. On phones it is the same swipe row: touch swipes move it (0, 253, 545, 798 px at 390; 0, 233, 434,
735 at 360) and the page never scrolls sideways. Note: in a headless run after jump-scrolling, one lower photo painted as a dark
panel until it was decoded; it paints once loaded (every image complete at 900 px) and is the same lazy-image quirk noted before.

Seventeenth look (26 Nov 2026; the photo in the Chanukah box and the closing block #card, at 1366x800, 1280x650, 1024x768, 900x700, 390x844,
360x640 and, for the card, 320 on all four pages): nothing fails. Box: the half dozen and the dozen with all five fillings (ten
combinations at every width) show her jelly photo (dd7d9ca93aac), swapping to her assorted photo (5efa44c5b8e4) for Assorted; the
'Pictured: her jelly doughnuts' note shows for Cookies N Cream, Custard and Lemon Meringue only; the photo is whole at its 3:4 shape
(240x320 at 1366, 300x400 at 390), inside the box, never under the title or the price tag; the title, tag and note do not overlap; on
a phone the photo sits under the title. Add the box puts the chosen box in the basket (assorted dozen: 5efa44c5b8e4::n12) and the page
never scrolls sideways. Card: on home, shop, gifts and contact at 1366, 1024, 390, 360 and 320 the loaf cakes photo sits beside the
words on a laptop and above them on a phone, the heading, WhatsApp, e-mail and where read at full size, 'Message Tova on WhatsApp'
(wa.me link, 380 px wide on a laptop, 284 at 320) and 'or see the menu' (to the shop) fit, nothing overlaps or runs out; the contact page
drops the list from its card, so it does not repeat the page above it. Notes: the picture shows about fifteen doughnuts whichever box
size is chosen (6 or 12), and at 1366 the card photo is cropped about 7% at the sides (0.81 against its 0.75).

Eighteenth look (26 Nov 2026; the Chanukah box led by its photo, at 1366x800, 1440x900, 1920x1080, 1536x753, 1280x650, 1024x768, 900x700,
390x844 and 360x640): one FAIL, at about 900 px wide on a short screen; everywhere else it passes. Passing: on screens taller than
760 px (1366, 1440, 1920, 1024) the box is as wide as its photo, the photo square across the top (324 to 346 px, cropped top and
bottom from the upright picture), then the title and tag side by side and the note under them; at 1536x753 and 1280x650 the photo
stands upright at the left with the title, note and price beside it; phones are unchanged. All ten filling and size combinations at
each of those sizes: the photo swaps to the assorted one for Assorted, the note reads 'Pictured: her jelly/assorted doughnuts. Your
box holds 6/12.' and follows the size, the tag never covers the title, nothing is cut or overlaps, no sideways scroll, and Add the
box adds the chosen box (assorted dozen: 5efa44c5b8e4::n12). The closing block is fine on the shop at 1366, 900 and 360 (wa.me
button, no overflow).
FAIL 1 (home #chanukah, 900x700 and 861x700, the short-laptop layout): the title column is only about 82 px wide inside the 355 px
box, so the title runs off the box and is cut: '6 Lemon Meringue doughnuts' shows as '6 / Lemon Meringue / doughnut' (the last letters of
'Meringue' and 'doughnuts' are clipped by the box edge), the note wraps to five short lines and the tag's 'about ₪8 each' to four
(scratchpad/review/r17/box900-HLM.png). It happens for every title that does not fit, in both box sizes, below about 980 px wide at 700 px
high (at 1000x700 the title fits). Fix: from 861 to about 1000 px wide use the stacked layout (photo on top) whatever the height, or
make the photo narrower there.

Nineteenth look (26 Nov 2026; the Chanukah box at 861x700, 900x700, 960x700, 999x700, 900x900, with 1000x700 and 1024x768 either side):
the eighteenth look's FAIL is fixed, nothing new fails. From 861 to 999 px wide the box is one column, 252 px at 700 high and 280 at 900:
her photo square across the top, then the title, the price tag under it, then the note. All ten filling and size combinations at each size:
the longest titles ('12 Lemon Meringue doughnuts', '12 doughnuts, assorted flavours') sit whole inside the box, the tag never covers the
title, the note reads 'Pictured: her jelly/assorted doughnuts. Your box holds 6/12.', nothing is clipped or overlaps, no sideways scroll,
and the photo swaps for Assorted. Add the box works (assorted dozen: 5efa44c5b8e4::n12). At 1000x700 the upright layout is whole
as before and 1024x768 the wide one (scratchpad/review/r17/box-861-H-Assorted.png, box-900-D-Custard.png).

Twentieth look (28 Nov 2026; the new opening with the cake-E and the icing strokes, in this copy only, at 1366x800, 1280x650, 390x844, 360x640
and with reduced motion): one FAIL on laptops; the rest passes.
Opening, in real time (screencast frames): 0.9 s name 'CAKES by Tova' fades in on the chocolate ground with the cake as its E; 1.1 to 1.5 s the pink
icing line draws under it; the name holds until about 1.75 s; CAK and S part and fade from 1.8 s while the E grows into the photo, landing by about 2.2 s; the
words arrive from 2.2 s and are all there by 3.0 s, the icing under 'your table' draws by 3.6 s. At rest the E sits exactly on the photo's E at all four sizes
(position and size equal the target to the pixel; only about 1% of the pixels differ, at its edges), no jump and no double image at rest. At 390 and 360 the E
reads as an E, taller than the capitals; at 360 and 320 the name stays inside the screen (35 to 325 and 32 to 288). Reduced motion skips the opening: photo, words
and the drawn strokes at once. The strokes: one short pink stroke under each of the ten home headings, drawn as each is reached, the same size; visible on the
cream, the dark and the raspberry Chanukah grounds (faint on cream); no sideways scroll or clipping from them; the loop round 'Message Tova on WhatsApp' draws in and
sits inside the screen at 1366 and 390.
FAIL 1 (home, laptops from 861 px, no reduced motion; double image on scroll): after landing the cake-E is never taken away (its opacity stays 1 at z-index 5: '.rack.ready
.eo-e.placed {opacity: 1}' outranks '.rack.open .eo-e {opacity: 0}') and it does not move with the photo, which drifts and scales as you scroll (rk-drift). By 150 px
of scroll 7% of the pixels around the E differ and it shows as a second, offset, slightly larger cake over the photo's cake (scratchpad/review/n1/side-1366-150.png, edge150.png);
at 300 px it is 4 px lower and 10 by 14 px smaller than the photo's E. Phones do not drift, so they are unaffected. Fix: fade the E out once it has landed (a rule that beats the ready
rule), or keep the E under the photo's drift.
Notes: (a) for about 0.5 s before the name there is a cream frame, then an empty chocolate panel, because the name waits for the page load and the font; on a slow connection that
void is longer. (b) At 390 the E touches the K and S of the name. (c) The icing line under 'your table' sits tight above the line of words with reduced motion. (d) On a phone the
WhatsApp loop leaves the button's lower right corner just outside it. (e) The cream-ground strokes are low contrast.

Twenty-first look (28 Nov 2026; the fixes to the twentieth look, at 1366x800, 1280x650, 390x844, 360x640, with 320 to 860 for the name): FAIL 1 is fixed, nothing
new fails. The cake-E now fades out after it lands: its computed opacity is 0 at rest, and at 150 and 300 px of scroll at 1366, 1280, 390 and 360 it is still 0, so no second cake sits over the photo's cake as
the photo drifts. In real time the E lands at about 2.1 s (1366) and 2.0 s (390), the dark ground is gone at the same moment, the E fades out over the next 0.3 s while the words arrive (full by about 2.5 s), and no frame
shows a double image, a jump or a void. The opening now starts earlier: on a laptop the name is up at 0.7 s (before 0.9 s) and the blank-brown moment before it is shorter, on a phone at 0.4 s; the cream frame at the very start is
still there. 'See the menu' is the topmost control and opens the shop at 0.4, 1.2 and 3 s at 1366 and 390 (at 360x640 the button is below the first screen and the tap works), and the page logs no errors. Phones: up to 560 px the E has
5 to 8 px either side (it touched the K and the S before), no sideways scroll from 320 to 860; at 561 to 860 the gaps are only 2 to 4 px. The heading strokes in #E09AB0 now read on cream (contrast 2.0, up from 1.6), stay clear on dark (6.9)
and on the brown, and on the raspberry Chanukah ground they are lower than before (2.4 against 3.1) but still visible (scratchpad/review/n4/st-1366-*.png); no clipping or sideways scroll from them. Notes: the E's gaps at 561 to 860 px are narrow;
the cream strokes are still pale.

Twenty-second look (29 Nov 2026; the first screen after the opening at 1366x800, 1280x650, 1536x753, 1920x1080, 390x844,
360x640, 320x640, and the opening slowed to a quarter): PASS. Text sits on the brown at every size (nearest: "table" about
25 px from the board at 1366), no sideways scroll, the icing line clears the sub-line. The cake-E lands exactly (best match
at 0 px shift and scale 1 against the photo after it fades, laptop and phone). Reduced motion shows photo and words at once.
The drift never shows the ground past the photo's edge. Notes: the cut-out E is a touch softer than the photo under it
(250 ms fade, reads as a slight sharpening); while scrolling 100 to 200 px the underline's end touched the board edge
(builder: the drift now runs straight down, no leftward move); the 2400 px wide photo is about 1.5x soft on a retina laptop.
(Builder, after this look: the ₪ and $ beside 26 px prices and the chat avatar letter set to 21 px, so the home page keeps
ten text sizes with the bigger headline (check-web-basics).)
(Builder, after this look: check-fits found the 1.3x CSS scale made the photo's box taller than the screen, so the same
framing is now cropped into the photo itself (assets/hero-drama-near.webp, gen/near.py) and held at 46% across, which
keeps the board clear of the words at 1440x900 too; the E's place comes from the crop (data-wide), and home.js reads
object-position instead of assuming "right". Measured after: the E lands at 0 px shift at 1366x800, 1280x650 and
390x844, 1 px at 1440x900; the judges saw the scaled version, which looks the same.)
Twenty-third look (29 Nov 2026; #occasion, the photos as the picker, at 1366x800, 1280x650, 1440x900, 1920x1080, 390x844,
360x640, 320x640, touch, keyboard and reduced motion): FAIL 1: at 320x640 the three narrow panels were 38 px wide, under a
44 px tap. Everything else passed: each panel opens the right occasion with its bakes, prices ($ for abroad) and button;
no sideways scroll or errors; names fit inside their panels; arrows move and select, focus shows; a tap never zooms; the
open panel hangs 96 px into the menu clear of its text and the narrow ones end above the curve. Notes: Home and End did
nothing; a hovered name was underlined.
(Builder, after this look: at 340 px and under the gap is 4 px and the open panel takes 3 parts, so the narrow ones are 45 px
at 320; Home and End go to the first and last; no underline. Then for the site checks: the open panel's photo leans in 4%
under the pointer (check-site STATE), the panels open in 300 ms (check-motion-feel), the open name uses --t4 (ten text
sizes) and the shade behind the upright names is darker (readable).)
Verdict: PASS
Rating: 3.19/5
(Builder, after the eighth look: the phone basket bar keeps "View basket" on one line, the one note the reviewer left.)
(Builder, 26 Nov 2026: check-build's check-built rebuilt the site in place after the fifteenth look; check-built confirms every file is what gen/build.py writes, so nothing changed since this PASS.)
(Builder, 27 Nov 2026: after merging main, the pages differ from the nineteenth look only by one hidden, empty size picker (#sh-sizes) the new starter adds to the shop and gifts item sheets; nothing a visitor sees changed.)

Tzvi approved: 29 Nov 2026, "she likes it which is most important so push"

## Judged 30 Nov 2026 on the new scale (scored anchors 5, 4, 3 in docs/judge-anchors; quarter points; each section scored), the live site unchanged
Judge 1: layout 3.5, light 3.5, colour 3.75, type 3.75, detail 3.5, motion 3.5, wow 3.25
Versus 1: anchor-5 worse, anchor-4 worse, anchor-3 better
Sections 1: menu 3.25, menu-more 3.25, special 3.5, chanukah 3.75, how 3.5, abroad 3.75, footer 3.75
Alike 1: menu and menu-more, the same cream ground, heading, squiggle and three rounded cards with an Add pill
Remember: A cake shaped like the letter E spells the name.
Judge 2: layout 3.75, light 3.75, colour 3.75, type 3.75, detail 3.5, motion 3.5, wow 3.25
Versus 2: anchor-5 worse, anchor-4 worse, anchor-3 better
Sections 2: menu 3.5, menu-more 3.25, special 3.75, chanukah 3.75, how 3.5, abroad 4, footer 3.75
Alike 2: menu and menu-more, a cream page with a heading, squiggle and a row of three rounded photo cards
Remember: The cake shaped like the letter E.
Both: keep the cake E longer (build or travel it through the page), break the two card rows with one oversized
product section, tighten the dark Special screen, carry the raspberry into bolder blocks mid-page.
Rating: 3.57/5
