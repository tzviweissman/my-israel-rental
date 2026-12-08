# What the judges keep asking for

Written by `node scripts/judge-lessons.mjs` from docs/judge-notes.jsonl (every judging of every site, added with
`--add <build>` at the end of each build) and docs/judge-themes.json (the themes and the words that find them). Do not
edit by hand: change the themes file and run the script. Rules 3aj.32 to 3aj.34.

## The playbook, most asked first

The top 8 go to the ideas writer, the page-plan judges (`--brief-plan`) and CONCEPT.md's `- lesson <id>:` lines.
"When answered" is how the rating moved at the next judging once the judges stopped raising it.

A lesson marked **weak** was answered three or more times and lifted the rating by under 0.1 on average: another
check or gate for it will not help either. Answer it with a planned scene (3at.1) or a section from the library
(3at.2), and propose a new rule only for a lesson that is not weak (3at.3).

1. **photos-first** (weak): Before any layout, every hero and product photo is bright, lit from one side and the product cut out or on a clean ground: re-light or generate it; no screen leans on a dim, flat, muddy or boxed photo.
   Raised in 21 judgings on 4 sites (bawk-bawk, rendrly, clean-plus, boxed-israel); when answered: +0.07 over 8.
2. **one-big-thing** (weak): Each middle section is built around one oversized object or photo that bleeds off the edge or breaks its frame; never a row of equal cards or the same photo-beside-words template twice in a row (menus go in as a plain list).
   Raised in 17 judgings on 5 sites (bawk-bawk, rendrly, clean-plus, cakes-by-tova, boxed-israel); when answered: +0.05 over 8.
3. **signature-big** (weak): The one idea only this business has (the map, the board, the platter, the ribbon) is built at least half the screen wide and given its own screen, never a small widget.
   Raised in 17 judgings on 3 sites (bawk-bawk, clean-plus, boxed-israel); when answered: +0.09 over 7.
4. **type-scale** (weak): The type scale is set before building: the headline at least twice the section headings, section headings in two sizes, prices and numbers as big type moments.
   Raised in 12 judgings on 5 sites (bawk-bawk, rendrly, clean-plus, cakes-by-tova, boxed-israel); when answered: +0.08 over 9.
5. **one-scene-opening** (weak): The first screen is one scene: the words sit straight on the picture with no panels or stacked boxes, the headline is huge and overlaps the product, and one event shows in a still.
   Raised in 12 judgings on 4 sites (bawk-bawk, rendrly, clean-plus, boxed-israel); when answered: +0.04 over 7.
6. **colour-blocks**: Colour comes in whole blocks and grounds taken from the product, not one accent on a pale ground.
   Raised in 10 judgings on 3 sites (bawk-bawk, clean-plus, boxed-israel); when answered: +0.11 over 7.
7. **strong-close** (weak): The page ends as strongly as it opens: a full-bleed photo pause before the end, a close as big as the opening, and no hard colour cut between sections.
   Raised in 8 judgings on 4 sites (bawk-bawk, rendrly, clean-plus, boxed-israel); when answered: -0.01 over 7.
8. **scene-every-section**: Every section is a photographed scene, a real place, one light and one big object, planned before the grey boxes and made in one batch; never a product card on a flat ground.
   Raised in 6 judgings on 2 sites (clean-plus, boxed-israel); when answered: -0.02 over 2.
9. **visible-motion** (weak): Each moving moment is planned so it shows in a still too (the end state of the event is a picture worth stopping on), and the judges see final stills at the real timing, never stand-ins.
   Raised in 5 judgings on 3 sites (rendrly, clean-plus, boxed-israel); when answered: -0.06 over 3.
10. **brand-craft** (weak): Small brand pieces repeat the signature: stickers, stamps, badges or the mascot on plain areas (lists, footer, forms), so no stretch of the page is a plain utility table.
   Raised in 5 judgings on 2 sites (bawk-bawk, boxed-israel); when answered: +0.02 over 3.
11. **tactile-controls**: Choices a visitor taps are big and tactile (large tiles, not small pills), and each tap moves the product itself.
   Raised in 2 judgings on 2 sites (bawk-bawk, boxed-israel); when answered: -0.04 over 1.

## Each site: ratings by stage

Paper is ideas on paper, first is the first screens, plan is the page plan, built is the built site. A falling gap
between paper and built means the early judging is learning to predict the finished site.

| Site | Judgings | Paper | First screens | Plan | Built |
|---|---|---|---|---|---|
| bawk-bawk | 11 | - | 2.66 to 3.25 | - | 3.5 to 3.5 |
| rendrly | 16 | - | 3.07 to 3.93 | 3.61 to 3.71 | - |
| clean-plus | 22 | - | 3.49 to 4 | - | 3.25 to 3.5 |
| cakes-by-tova | 4 | - | - | - | 3.46 to 3.57 |
| boxed-israel | 24 | 3.55 to 3.64 | 3.29 to 3.36 | 3 to 3.75 | 3.61 to 3.69 |

## How close the forecasts came

Each judging's `Forecast:` line (the score the judges promise once their gaps are done, or for a plan, once it is
built as drawn) against the next built judging of the same site. judges.mjs adds the mean miss of the newest eight of
a kind to every new forecast of that kind once three are known. A miss below zero means the judges promised too much;
the changes of the worst misses are the kind of change that looks better in words than on the screen.

None yet: the first forecasts were asked on 8 Dec 2026.

## Not yet a theme

Notes that match no theme. File each under a theme (add its words) or add a theme to docs/judge-themes.json.

- rendrly, First screen A, Follow the money, take 2 still (26 Nov 2026): Rated: 3.89/5 Decision: C passes. A is fixed again in code (labels tied to their strands with lines, a bigger headline, more fibre on the phone) and judged once more.
- rendrly, First screen A, Follow the money, take 3 still (26 Nov 2026): Rated: 3.93/5 Decision: A held back after six judgings (3.07, 3.96, 3.89, 3.86, 3.86, 3.93); layout stays at 3.5 in every one. Tzvi sees B (4.0) and C (4.29), which passed, on the board; A is listed there as held back, w
- rendrly, Grey-box page, fifth judging (29 Nov 2026): After: one card beside the slab (the working note folded into "You keep"); the saving on a glass card lit like the 0.45%; the questions beside the clean ribbon, faded on every edge. Two fresh judges.
- clean-plus, First screens A, B and C, first judging, 23 Nov 2026: Both ranked A first. All three: the shekel sign showed as a box on laptops (fixed site-wide: .sym in Noto Sans).
- cakes-by-tova, stronger scroll drift): two fresh Sonnet judges, each given only judge/BRIEF.md (opening frames at exact page times): Remember: Cake letter E grows from the CAKES logo. Remember: Letter-E cake spells out the name, with a strawberry E. Both still remember the cake-E. Neither now calls the hero small; one still calls it still after the in
- cakes-by-tova, Sonnet judges, each given only judge/BRIEF.md: Remember: Cakes spelled out with a real iced cake as the E Remember: Her name's E is a real strawberry cake. Both call the occasion panels the most original layout on the site and want the open panel larger and more dram
- boxed-israel, Ideas on paper, 27 Nov 2026 (rules 3aj.22): One fresh Sonnet judge, the brief from judges.mjs --brief, Levain and Milk Bar, a coded layout sketch of each idea (gen/board/paper/a.png, b.png, c.png) with the re-lit photos and the stone stills, and each idea's motion
- boxed-israel, The page in grey boxes, round 3, 29 Nov 2026 (after the round 2 changes): Stopped here and shown to Tzvi (3aj.24: 3.5 and up, and this round moved it by less than half a point). Open notes both share: #find has empty space and the card is cut at the edge; #inside and #boxes are both on blue in
- boxed-israel, Grey-box v5 round 2, 29 Nov 2026 (five defects fixed, two hero photos in: the lit opening and the Classic on apricot): Both, to a 5: every showpiece fills its screen (huge picked box on the map, huge exploded box, huge stamp); the box visibly flies the whole way; every box photo and the kitchen re-lit to match the opening. Also: the rest
- boxed-israel, Grey-box v5 round 4, 29 Nov 2026 (scaled up; first judging from full-size screens): Both, to a 5: #soon a real set-piece (lit stone step, boxes landing with shadows, readable prices, buttons clear); #inside sharp real photos of each piece, not zoomed crops, and phone labels fixed; the cream + card scree
- boxed-israel, On paper v4, 7 Dec 2026 (SAVTA across the top with the box over its foot, no 7, kosher sticker, Boxes name under the heading and an apricot Add, the route around the text): Sections 3: a 3.75, b 4, c 4 / Sections 4: a 4, b 3.75, c 3.5 Both: the box and the word should interlock (box breaking into the letters); the $32 reads as "$ 2"; the route is a short squiggle with no start or end; loose
- boxed-israel, On paper v5, 7 Dec 2026 (the box over SAVTA's foot, the whole $32 above the Basic Box, lit grounds, a longer route with You and Her door): Sections 5: a 3.5, b 4, c 3.5 / Sections 6: a 4, b 4, c 4 Both: SAVTA still reads as a strip, make it taller with the box overlapping it; bigger thumbnails; the route should cross the whole screen; detail stays the lowes
