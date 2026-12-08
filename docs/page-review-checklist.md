# Page review checklist (page rules 3r)

Read by a reviewer that did NOT build the page (a Sonnet subagent), before
Tzvi or the owner sees it. The builder fixes every finding, then the reviewer
looks again. Written 20 Oct 2026 after Tzvi found five things on The Whipped
Cup that the rules already covered or should have, and asked why the rules
did not prevent them: the builder was grading its own work, and none of them
was measured.

The scripts catch what can be measured (cut off, contrast, fits the screen,
photos blown up, effects alike, concept sheet). This list is for what a
person notices. Use the page for real: click, hover, tap, order.

For each item answer PASS or FAIL with where and what you saw.

## Consistency (Tzvi: "part of a great website is consistency")
1. Items of the same kind are shown the same way: every flavour, size or
   service thumbnail shows the same kind of picture (one jar each, not one
   jar for one item and four for another), cropped alike, the same size.
2. Prices, units and buttons sit in the same place on every item.
3. One wording per purpose: the same action says the same word everywhere.

## Things respond the way they look
4. Anything that looks pressable responds (cursor, hover, press state).
4a. Use every interactive piece in every state at laptop, tablet and phone
    size: open, flip, turn, choose and close each one (cards that turn over,
    box choices, sheets, menus), and look at the result. Its words fit, nothing
    overlaps it or is cut off, and it closes again (Cakes by Tova, 19 Nov 2026:
    the backs of the turning photos overflowed on phones, found only on the
    fourth look).
5. A list beside a big photo changes the photo when you point at or tap an
   item (if the photo shows one item, it shows the one you are on).
6. Every choice the visitor must make appears right under the thing it
   belongs to, the moment they pick it (rules 3l). Order each package or
   option once and check you can choose everything it allows.
7. The order or booking message comes out complete and correct.
7a. Every saving shown is true from the owner's prices (work it out), and
    a real one is not missing: packs against singles, bigger sizes against
    smaller, combined services against their parts (rules 3j).

## Photos
8. No photo looks soft, stretched or zoomed in; each shows its subject whole
   (the jar, the nails, the food), not a slice of it.
9. Photos of one product look like the same product everywhere (3o, one
   look per product).

## The screen
10. Wherever you stop scrolling, what you see makes sense on its own: a
    photo with its words and price, never half of one.
11. Nothing blank: no empty band where a reveal did not run, on laptop or
    phone.
12. The phone order bar never covers the thing you need to press.

## Their business
13. Every fact on the page is theirs. Read their own sources first (the build's
    `src/` folder: record, listing, menu card or flyer pictures) so their own
    words are not flagged; then flag anything not in them, and any of their
    own claims the page's prices contradict (ask the owner, don't print it).
14. The page has at least one small touch only this business would have
    (rules 3p.5), and it works.

## Calm (20 Nov 2026: a blind judge held Cakes by Tova back for "many different treatments side by side")
15. Count the decorations beyond photos, grounds and type (edges, ribbons, badges, tinted cards, tilted prints,
    patterns, a mark used as ornament, a travelling object, hover flourishes). More than three fails (rules 3ai).
16. Name the loudest thing on each screen that is not a product or the main button. If it pulls the eye from the
    product, it fails: say what to tone down.
17. Name anything a visitor would not miss: a line repeating a heading, a second way to the same place, a decoration
    with no job. Each is a FAIL with "remove".

## Professional finish (6 Dec 2026, from 39 videos: docs/inspo/videos-2026-12-06-pro-sites; sites started from 6 Dec 2026)
18. The five-second test: from the first screen alone, say what is offered, how it helps and what to do next. If
    any of the three takes a scroll or a guess, it fails. "Whether you're X or Y, we've got you covered" fails.
19. Proof (a rating with its count, a named review, a number of jobs) sits on the first screen or the one after it,
    when the owner has any.
20. Nothing makes the visitor wait or hunt: no loader or splash before the page, nothing reachable only by hover,
    no lone icon as the only way to a page, no hamburger menu on a laptop when the links fit.
21. None of the effects the videos count as amateur: a restyled or hidden scrollbar, the page taking over the
    scroll (scroll-jacking or a sideways take-over; the starter's weighted wheel of 3an.1 and a pinned scroll film
    are not this), the background colour changing on every scroll, sound that
    plays by itself, effects on nearly everything.
22. The site's category row of rule 3t is there (the 3t table): for example the menu as text for a place, a short
    request form near the top for a service, details that open and a true-size picture for a shop. Name what is
    missing.
23. Side-by-side cards end level: their prices and buttons sit on one line.
24. In each section, the headings and text start on one or two left edges (a second column counts as one more);
    a third edge that is not a column fails. (Not a script: a script cannot tell a column from a stray edge.)
25. The squint test: blur the first screen (squint, or a 10px blur in DevTools). Three spots stand out, in this order:
    the headline, the main button, the proof. Anything brighter than the button fails (Tzvi, 8 Dec 2026).

Report: a numbered list of FAILs only, each with page, screen size, what you
saw and what would fix it. Say "all pass" if none.
