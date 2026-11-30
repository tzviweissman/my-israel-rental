# What the judges keep asking for

Written by `node scripts/judge-lessons.mjs` from docs/judge-notes.jsonl (every judging of every site, added with
`--add <build>` at the end of each build) and docs/judge-themes.json (the themes and the words that find them). Do not
edit by hand: change the themes file and run the script. Rules 3aj.32 to 3aj.34.

## The playbook, most asked first

The top 8 go to the ideas writer, the page-plan judges (`--brief-plan`) and CONCEPT.md's `- lesson <id>:` lines.
"When answered" is how the rating moved at the next judging once the judges stopped raising it.

1. **photos-first**: Before any layout, every hero and product photo is bright, lit from one side and the product cut out or on a clean ground: re-light or generate it; no screen leans on a dim, flat, muddy or boxed photo.
   Raised in 19 judgings on 4 sites (bawk-bawk, rendrly, boxed-israel, clean-plus); when answered: +0.13 over 6.
2. **signature-big**: The one idea only this business has (the map, the board, the platter, the ribbon) is built at least half the screen wide and given its own screen, never a small widget.
   Raised in 15 judgings on 2 sites (bawk-bawk, clean-plus); when answered: +0.01 over 5.
3. **one-big-thing**: Each middle section is built around one oversized object or photo that bleeds off the edge or breaks its frame; never a row of equal cards or the same photo-beside-words template twice in a row (menus go in as a plain list).
   Raised in 14 judgings on 4 sites (bawk-bawk, rendrly, clean-plus, cakes-by-tova); when answered: +0.03 over 6.
4. **one-scene-opening**: The first screen is one scene: the words sit straight on the picture with no panels or stacked boxes, the headline is huge and overlaps the product, and one event shows in a still.
   Raised in 11 judgings on 4 sites (bawk-bawk, rendrly, boxed-israel, clean-plus); when answered: +0.07 over 6.
5. **type-scale**: The type scale is set before building: the headline at least twice the section headings, section headings in two sizes, prices and numbers as big type moments.
   Raised in 9 judgings on 5 sites (bawk-bawk, rendrly, boxed-israel, clean-plus, cakes-by-tova); when answered: +0.02 over 7.
6. **colour-blocks**: Colour comes in whole blocks and grounds taken from the product, not one accent on a pale ground.
   Raised in 7 judgings on 3 sites (bawk-bawk, boxed-israel, clean-plus); when answered: +0.04 over 6.
7. **strong-close**: The page ends as strongly as it opens: a full-bleed photo pause before the end, a close as big as the opening, and no hard colour cut between sections.
   Raised in 6 judgings on 3 sites (bawk-bawk, rendrly, clean-plus); when answered: +0.05 over 5.
8. **visible-motion**: Each moving moment is planned so it shows in a still too (the end state of the event is a picture worth stopping on), and the judges see final stills at the real timing, never stand-ins.
   Raised in 4 judgings on 3 sites (rendrly, boxed-israel, clean-plus); when answered: -0.09 over 2.
9. **brand-craft**: Small brand pieces repeat the signature: stickers, stamps, badges or the mascot on plain areas (lists, footer, forms), so no stretch of the page is a plain utility table.
   Raised in 2 judgings on 1 sites (bawk-bawk); when answered: -0.03 over 1.
10. **tactile-controls**: Choices a visitor taps are big and tactile (large tiles, not small pills), and each tap moves the product itself.
   Raised in 1 judgings on 1 sites (bawk-bawk); when answered: not yet answered.

## Each site: ratings by stage

Paper is ideas on paper, first is the first screens, plan is the page plan, built is the built site. A falling gap
between paper and built means the early judging is learning to predict the finished site.

| Site | Judgings | Paper | First screens | Plan | Built |
|---|---|---|---|---|---|
| bawk-bawk | 11 | - | 2.66 to 3.25 | - | 3.5 to 3.5 |
| rendrly | 16 | - | 3.07 to 3.93 | 3.61 to 3.71 | - |
| boxed-israel | 6 | 3.55 to 3.5 | 3.29 to 3.68 | - | 3.61 |
| clean-plus | 22 | - | 3.49 to 4 | - | 3.25 to 3.5 |
| cakes-by-tova | 4 | - | - | - | 3.46 to 3.57 |

## Not yet a theme

Notes that match no theme. File each under a theme (add its words) or add a theme to docs/judge-themes.json.

- rendrly, First screen A, Follow the money, take 2 still (26 Nov 2026): Rated: 3.89/5 Decision: C passes. A is fixed again in code (labels tied to their strands with lines, a bigger headline, more fibre on the phone) and judged once more.
- rendrly, First screen A, Follow the money, take 3 still (26 Nov 2026): Rated: 3.93/5 Decision: A held back after six judgings (3.07, 3.96, 3.89, 3.86, 3.86, 3.93); layout stays at 3.5 in every one. Tzvi sees B (4.0) and C (4.29), which passed, on the board; A is listed there as held back, w
- rendrly, Grey-box page, fifth judging (29 Nov 2026): After: one card beside the slab (the working note folded into "You keep"); the saving on a glass card lit like the 0.45%; the questions beside the clean ribbon, faded on every edge. Two fresh judges.
- boxed-israel, Ideas on paper, 27 Nov 2026 (rules 3aj.22): One fresh Sonnet judge, the brief from judges.mjs --brief, Levain and Milk Bar, a coded layout sketch of each idea (gen/board/paper/a.png, b.png, c.png) with the re-lit photos and the stone stills, and each idea's motion
- clean-plus, First screens A, B and C, first judging, 23 Nov 2026: Both ranked A first. All three: the shekel sign showed as a box on laptops (fixed site-wide: .sym in Noto Sans).
- cakes-by-tova, stronger scroll drift): two fresh Sonnet judges, each given only judge/BRIEF.md (opening frames at exact page times): Remember: Cake letter E grows from the CAKES logo. Remember: Letter-E cake spells out the name, with a strawberry E. Both still remember the cake-E. Neither now calls the hero small; one still calls it still after the in
- cakes-by-tova, Sonnet judges, each given only judge/BRIEF.md: Remember: Cakes spelled out with a real iced cake as the E Remember: Her name's E is a real strawberry cake. Both call the occasion panels the most original layout on the site and want the open panel larger and more dram
