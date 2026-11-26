# Cakes by Tova: independent review and judges (25 Nov 2026, after the fifth "do all 4")

## Judges (two fresh Sonnet judges, each given only judge/BRIEF.md, written by scripts/judge-pack.mjs from
## docs/judge-brief.md: the strips (told they are shrunk, a pinned section's further screens labelled), real-size
## close-ups, compare.jpg, the opening's eight labelled moments, seven sections and the scroll frames) (26 Nov 2026, ninth round)
Judge 1: layout 3.5, light 4, colour 3.5, type 3.5, detail 3, motion 3
Judge 2: layout 3.5, light 4, colour 3.5, type 3.5, detail 3, motion 3
An earlier pair this round was given a Chanukah section shot before three cookie photos were drawn (section-shot now
waits for the paint, as screen-strip does) and read a pinned section's two screens as "the same section twice" (now
labelled); these two judged the corrected pictures. What both name: the contact band and footer thin, with small
underlined links and a heavy name band; By special order still leaving dark space around the photos; the raspberry
Chanukah block heavy, its cut-out doughnuts flat; the same few photos repeated across the home page; a plain fade
opening and plain scrolling.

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

Verdict: PASS
Rating: 3.5/5
(Builder, after the eighth look: the phone basket bar keeps "View basket" on one line, the one note the reviewer left.)
(Builder, 26 Nov 2026: check-build's check-built rebuilt the site in place after the fifteenth look; check-built confirms every file is what gen/build.py writes, so nothing changed since this PASS.)
