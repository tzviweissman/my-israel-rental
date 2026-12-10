---
name: build-business-page
description: Tzvi's complete method for building a website or landing page for a business (any site, any stack), including scroll cinematic pages. Use when building, redesigning or reviewing a business's home page, landing page, scroll page or AI-generated page, before showing it to the owner. Points to the same tools (design-kit skills incl. scroll-craft, Inspo, Mobbin, Higgsfield) and covers facts and honesty, copy voice, the category checklist, motion and video build rules, a worked cinematic example, and the review loop.
---

# Building a page for a business

The job in one line: **arrange what the business told you into the clearest
page for someone deciding whether to use them, without adding a single fact
of your own.**

This file is the steps, in order. The rules live in side files and are read
when a step names them; open the named section every time, never work from
memory of it. Every rule there is a defect that once reached Tzvi.

- `reference/rules-digest.md`: the short version of every rule, by the full rulebook's section
  number (0, 0b, 2, 3, 3a to 3al, 5, 5a). "§3h" below means that section there.
- `reference/full-rules.md`: the complete rulebook (`docs/page-generation-rules.md`),
  for anything the digest does not settle.
- `reference/design-rules.md`: the page builder's design rules (v3); `reference/playbooks.md`:
  per kind of business; `reference/media-and-video.md`: generating, steadying,
  masking, encoding, recording.
- `examples/la-cholent/` (a finished cinematic page), `examples/effects-library/index.html`
  (35 tested effects), `examples/FINGERPRINTS-myisraelrental.md` (looks already used).
- `docs/rules-checklist.md` in the repo: every rule a finished site is judged on.

## Tools

Check what is connected first. The site and its opening are built with the
starter (`scrollcraft/starter`); `design-kit:scroll-craft` is read for ideas
and used only for a scroll scene the kit does not have. This file is the
router: no other skill runs a whole build (§0). Before designing: Inspo,
Mobbin, 21st, Pinterest and our own `docs/inspo/`, one study a build (§3g.17).
Generation: Higgsfield through the API only, `get_cost` first; standing OK to
generate what looks significantly better than code, spend in the report (§0,
§2). Every 3D object or film (a product that turns, strands, a machine, a
scene) is first asked "would Blender render this better?" (Tzvi, 2 Dec 2026:
"if blender is better then always do it in blender"): when real shadows between
parts, depth of field, real materials or an exact multi-stage story matter, it is
made in Blender (Cycles, free, rendered in the background), its frames encoded
all-keyframe and scrubbed by the scroll; live code only where reacting to the
mouse is the point, Higgsfield only for what Blender cannot model (real food,
people, places). The answer goes on CONCEPT.md's `- motion:` line. Before any of it, write the page's one scroll story
(§3aa.38): `- scroll story: <story>; carried by <act, traveller, film, slide-over, card grow or story to button>;
made ours by <what changed>`, so the whole page is one immersive journey to the order button, never blocks plus an effect. Before proposing any new piece, run `node scripts/piece-usage.mjs`: it lists every starter and kit piece we already have and how many sites use it, unused ones first. A live piece
over a rendered film (a pupil that follows the mouse) gets its spot from the render,
never by eye: `write_anchors()` in `scrollcraft/starter/blender_anchors.py` writes
`anchors.json` and the page reads it. Check a scroll film with
`node scripts/film-check.mjs <url> <dir>` (laptop and phone sheets at set points,
the mouse moved at the end), not in the browser pane, where its scroll never catches
up. Worked example: `mir-rendrly/scrollcraft/builds/fibre-test-2/`.
Browser pane for previews, always with `?as=owner`, never a sign-in.

## Models (Tzvi, 15 Nov 2026)

- **Ideas on Fable.** Phase 3's ideas (opening ideas, the "Own:" idea,
  film stories, headlines) are written by one subagent with `model: "fable"`,
  given the record, the photo sheet, CONCEPT.md's `- weakest:` line (§3aj.23), `REFERENCES.md`, the output of
  `node scripts/brand-pairs.mjs` (the fonts and colours other sites already use, so no idea starts from a taken pair;
  Wholesale Meat, 9 Dec 2026, was offered KasherMyBnB's fonts) and the digest's §3g, §3h,
  §3n, §3t, §3ag and §3ah, with REFERENCES.md's `## Why they are a 5`, `docs/what-makes-a-5.md` (what every site our judges scored 4 or more does; each idea says what the product does on each screen, at what size, and which giant words it meets, 3ae.3) and `node scripts/unused-carriers.mjs` (the carrier actions our sites used least, to plan from the top), the pro-sites guide's row for the site's category and its two effects tables (`docs/inspo/videos-2026-12-06-pro-sites/README.md` sections 2, 3, 6.3 and 6.4; 6 Dec 2026), so every idea names the category points it serves and each effect's phone cost and phone version, plus the section rules a plan most often breaks (3b.3 one
  solid button a screen, 3z.1 a card over an edge, 3u.3 the price a piece,
  check-fits' one screen a section). It writes them; you check them with the step's scripts as usual.
  This is the one exception to "subagents run on Sonnet".
- **Building on this session's model** (Opus, medium effort). Searches, and
  phase 9's reviewer and judges, stay on Sonnet.
- **Every brief to a subagent ends with three lines** (from Anthropic's "Rethinking Claude Code Best Practices"
  talk, 27 Nov 2026): *Done when:* the finish in plain words (a script's last line, a file that exists, a count);
  *Check:* one check per piece of the job, named; *Show:* the real output of each check pasted back, never
  "passed". You then read the output yourself before ticking the step.
- **The one who did the work is not the one who judges it.** Phase 9 already does this for a page (the judges and
  the checklist reviewer did not build it). Do the same for any other change that goes to Tzvi or main (a script,
  a rule, backend or app code): a fresh Sonnet subagent gets the request and the diff, not your reasoning, and
  lists what does not match; fix, then it looks again. A typo or a one-line text change skips this; anything
  that touches customers' pages, money, contracts or the live database does not.
- **Never switch the model mid-chat.** It pays for the whole chat again and a
  smaller model loses the bigger one's thinking. A new kind of job gets a
  handoff and a fresh chat.
- **A weak result:** fix the brief first, then compare against a reference and
  list the differences, then one effort level up, then a bigger model at a
  lower effort.

## Keep going until it passes (/goal)

When the build starts, give Tzvi this one line to paste (fill in the folder
and slug):

`/goal node scripts/publish-page.mjs <folder> <slug> --check prints "every check passes"; no other site in scrollcraft/builds or frontend/public/pages changed; stop after 25 turns`

The judge reads only the chat. So after each run, put the check's last line in
your reply, either "every check passes" or the problems it listed.

## The steps

Twelve phases, in this order (Tzvi, 22 Nov 2026: "the order is just as important as the rules themselves").
The cheap things come first: words, sketches, grey-box HTML. A paid picture waits for his pick of the first
screen. A paid clip waits for his yes to the film as stills. He says yes four times, each just before the next
costly thing. Every phase ends at a gate: a script, or his quoted words, never the builder's own opinion.

**The design board (§3aj.8).** One artifact a build, "Design board: <business>", made from
`gen/board/index.html` (written by the build; the starter has no template for it) and republished from that same
file each time, so its link never changes. Put the link
on CONCEPT.md's `- board:` line. Four parts, filled as the phases pass: A the references (phase 2), B three
first screens (phase 4), C the grey-box page, the film sketch and each scroll-tied effect as start, midpoint
and end pictures (phase 5, §3al.5), D the film as stills (phase 6). Tzvi answers in his own words, and they are copied to the line each gate names. A "no" or a change goes into
FEEDBACK.md first. Before he sees a part, the free scripts for that part have passed.

| Phase | Cost | Tzvi |
|---|---|---|
| 0 to 3 | free | none, except his OK to the live-site writes in phase 1 |
| 4 | free | yes 1: the first screen |
| 5 | free | yes 2: the page plan and the film sketch |
| 6 | paid, small (pictures and stills) | yes 3: the film as stills |
| 7 | free | none |
| 8 | paid, the largest (clips) | none |
| 9 | free | none |
| 10 | free | yes 4: the finished site |
| 11 | free | none |

Prices are read with `get_cost` at the time, never from memory.

0. **Set up and fetch (free).** A new worktree of origin/main (§0b.1a), then `node scripts/setup-worktree.mjs
   --site <slug>` inside it (keeps this site's pictures and videos; a copy leaves out other sites'). `scrollcraft/starter/fetch_business.py`: the real slug from the live record, every photo on one
   numbered sheet. Read everything they already told us; never re-ask it (§2, §0b.1). Read the last lines
   (`record_facts.py`): what the order form must send and what to ask first (§0b.1b). Create FEEDBACK.md with
   `- none yet` (§3aj.6). `node scripts/blueprint.mjs <build>`, then `--has film=yes|no <build>`. Answer yes when any idea could be a film. It is
   set for good after his pick of the first screen.
   A site that is already live (a redesign or a new round) starts from what its visitors did (Tzvi, 7 Dec 2026):
   from the main checkout, `backend/.venv/Scripts/python scripts/site-results.py <slug>` prints its taps per 100
   visitors against all sites, each of its parts above or below the average, its last change before and after, and
   any site test, and how far visitors got section by section (the biggest drop is the section to fix first). Copy
   those lines into FEEDBACK.md as `- results:`; the plan keeps the parts that are above and
   reworks the ones below, unless the script says FEW VISITORS (then a hint, weighed beside the judges). A part the
   plan is unsure of can go live as a site test: both versions on the page, `data-ab="<test>"` on any element and
   `data-variant="a"` / `"b"` on the two; half the visitors see each, and Super Admin, Site results names a winner
   (kit README, Site test). Every new site also runs the first queued test in `docs/parts/tests.tsv` that fits its
   category, named by its id so it pools with the other sites running it (`site-results.py --tests` lists them;
   7 Dec 2026). An approved live site gets a test only with Tzvi's yes.
   When a build carries on in a new chat or a new day, and before each of Tzvi's four yeses, run
   `node scripts/rules-since.mjs <build>`: it lists the rule and check changes made on main since the build started,
   and each one that applies is answered before going on (Wholesale Meat, 9 Dec 2026: three CONCEPT.md lines and two
   photo checks landed mid-build in another chat and were seen only because Tzvi said so).
   **Gate:** the record, the photo sheet, FEEDBACK.md and BLUEPRINT.md exist.
1. **Look, ask once, start the working parts (free).** Look at every photo: duplicates, screenshots, small
   sizes, kinds (§3o.6, §3o.7). Mark each one shop-ready, re-light or styled shot (§3ag.1), and note any big
   photo of the wrong shape (§0b.2b). Name the product's weakest-looking item and how the ideas keep it from leading on CONCEPT.md's `- weakest:` line (§3aj.23). These are decisions only. Nothing is paid for yet. Send the owner one
   message, only about their business: missing facts, more photos, guarantee (§3j.1), FAQ with 5 to 8 example
   questions (§3 (cont.) 4), per-item choices for similar products (§3l.1), which number takes WhatsApp (§3o.4),
   prices against their menu (§0b.3), the worry questions (§3c), reviews and the name each may show (3ab.3), servings
   per size (3u.3), every length, size or package a service sells and its price, beyond the one the listing shows (Clean Plus, 26 Nov 2026: the site showed only the listing's 4-hour visit and the owner wrote back that they sell 2-hour visits too), lead time, closed days and the usual choice (3k.8), which size each photo shows (rules 8), the
   originals of any screenshot (§3o.7), a photo of themselves (3e.22) and a 10 to 20 second phone video of their hand giving the product over or using it (§3aj.25); only what the record does not already
   answer: every `OWNER SAID` line fetch_business.py prints (their six page answers, socials, facts, reviews) is
   answered, so it is used, never asked again. List every live-site write the build needs (loading products, delivery settings) and ask Tzvi for all of
   them in one go before the first one (§0b.3). Then build what never changes
   with the design: load the products, the order form, the basket, and run
   `node scripts/check-order-data.mjs <form page>` the day the form first sends (§0b.2a, §0b.8a). Plan
   blueprint stages 1 to 3 (facts and words, order flow, prices).
   **Gate:** `message-to-owner.md` is sent, OWNER-QUESTIONS.md holds every ASK FIRST line, and
   `node scripts/blueprint.mjs --check <build> 3` passes.
2. **Study the kind of business (free).** Name the category (§3t). Read `docs/category-mistakes.md` first, the
   "every kind" part and the business's own (§3aj.3). Start our own inspo from `docs/inspo/by-look.md` (or
   `by-look.html`): the look families with their category, and the look words to reuse in REFERENCES.md.
   `node scripts/unused-looks.mjs <category>` lists the looks our sites of this category have not used yet, each
   with three real sites of the category in it: open them and keep two or three in REFERENCES.md, so the site starts
   from a look we have not built before. `node scripts/unused-moves.mjs <category>` does the same for the opening
   move: open its MotionSites sheets and keep one as CONCEPT.md's `- move: <move> (from: <sheet>.webp)`, with its
   phone version (§3aq.2). `node scripts/inspo-local.mjs all <words>` searches everything we saved, ads and video
   lessons too. Whatever the category, `node scripts/inspo-local.mjs <category>
   <words>` searches only its saved sites and notes: name three of them on REFERENCES.md's `- category:` line, and give
   every Inspo search its industry filter, saying so on the `- inspo:` line (§3ao.5).
   Then `reference/playbooks.md`, `docs/inspo/`, Inspo,
   Mobbin, 21st and Pinterest, then Lapa Ninja, Refero Styles and Fontshare (§3ao.3), and MotionSites' free previews of the category for how
   an opening moves: one study a build (§3g.17,
   §3aa.7). Write REFERENCES.md: the `- own site:` line and `## Features` (what the owner's own site does, and five tools of the category marked have, kit or gap, §3t), a line for every source, `Take:` and `Skip:` on each kept picture (§3aj.1), and `## Why they are a 5` from the two best
   sites of the kind, one of them a live site named by its address (§3ah.7, §3ag), and `## Built from`: those two as the
   model sites, with every home section's model and its reference screen saved in the build, so each section is built
   beside it (§3ah.7). Start the board with part A.
   **Gate:** `node scripts/check-references.mjs <build>` passes, and `node scripts/check-compared.mjs <build>` prints no
   NOFIVE or BUILTFROM line (its other lines wait for the judging).
3. **Ideas in words, and the brand sheet (free).** One Fable subagent (see Models) writes the opening ideas,
   the "Own:" idea, the film stories, the headlines and the return hook (§3ap: what brings this business's
   customers back, in its own products, e.g. a Rosh Hashana row of their real boxes from three weeks before; it
   becomes CONCEPT.md's `- returns:` line) into IDEAS.md; its brief includes
   `node scripts/judge-lessons.mjs --top`, what our judges asked for most on past sites, and CONCEPT.md answers each
   with a `- lesson <id>:` line (§3aj.32). Run the one-sentence test on the words:
   "you land and ___ happens" must be about the business (§3n). When the product has a shape of its own (a letter or
   number cake, a knotted challah, a round pie), the brief asks for one idea where that product, cut from the owner's
   own photo, stands as a letter or mark of the business's name and grows into the opening photo. It is an option to
   weigh, not a gate, and needs no film (Cakes by Tova, 28 Nov 2026: her letter cake as the E of CAKES, after ten
   rounds of polish left the opening "decent, basic"). When the business sells several groups (a butcher's beef, chicken and deli; a bakery's ranges), the brief also asks for one idea that ends with the photo becoming the menu: the products laid on coloured papers, plates or boards whose last frame is the group cards, each paper in its card's colour (from Bucks Sauce's coloured group cards; the meat site's counter film, 9 Dec 2026). Also an option, not a gate. Write BRAND.md (new builds from 25 Nov 2026), opening
   on a `- look:` line: one family from `docs/inspo/by-look.md` and the 3 to 5 look words most repeated among
   REFERENCES.md's kept pictures of it ("warm paper ground, thin serif, round plate photos"). The colours, fonts
   and image style below follow from those words. When another build of the same category already took that
   family (`node scripts/unused-looks.mjs <category>` shows which), pick another family that suits the category, so
   two bakeries do not come out alike. Run `node scripts/brand-pairs.mjs` and pick fonts and a ground and ink no
   other site has (§3ao.4; check-concept refuses a clash). Then: colours with their uses, two
   fonts (the heading face at weight 600 or more, set large, unless the business's own look rules it out: thin light
   headings scored 3 for type beside CRAV and Banh Mi, Boxed Israel 7 Dec 2026), one radius, motion limits, the design bans taken from `docs/category-mistakes.md` (§3x.7), its
   `## For ads` part, which every ad for the business will read (§3ak), and its `## Image style` paragraph
   (light, colour, mood, three colours given to three named objects), pasted at the end of every image prompt
   of the build (§3al.6).
   When a build generates product pictures: each prompt shows one or two kinds of product, never a spread of five,
   which came back with malformed pieces twice (Wholesale Meat, 9 Dec 2026: five chicken cuts on one tray). When the
   business is kosher, every food prompt also says "no ham, bacon or pork-like pink slices" and each picture is checked
   for it before use (the same day's first chicken tray read as ham).
   Write the fonts and colours into `scrollcraft/fingerprints.json` (§3p). Its hero, layout and effects entries are
   finished with the page plan. Start CONCEPT.md: the category and the `- avoids:` line. The three
   strongest ideas go forward as the three first screens; none is chosen yet.
   **Gate:** `node scripts/check-ideas.mjs <build>` passes and `node scripts/check-fingerprints.mjs <build>` shows no
   font or colour clash (its EFFECTS lines wait for the page plan).
   The hooks block any paid generation until check-ideas does (§0b.4).
4. **Three first screens (free, except one shared photo upgrade, then Tzvi).** Read the blueprint's Opening stage
   first. Score the strongest three ideas on paper before building them: for each, a coded layout sketch (boxes for
   the photo, the headline and the button) and its motion steps, given with `judges.mjs --brief` and the two top
   sites to one fresh Sonnet judge; change any under 4 first, and when the best is under 4 score the changed ones on paper again before building (`## Ideas on paper` in `gen/board/judged.md`, §3aj.22).
   When the owner's main photo is flat and in every screen, re-light it once through `scripts/hf.py` (price first,
   a few credits, checked beside the original) and use it in all three (§3aj.19). Build the first screen
   three times as plain HTML in `gen/board/` (`first-a.html`, `first-b.html`, `first-c.html`), one per
   reference. Same fonts and colours from BRAND.md, same words; so is every later prototype or idea page (3x.7). Each is a different opening
   type that fits the business (§3ah.8: a staged side-lit product, a light reveal, a split opening, a film,
   layered parallax...), each as dramatic and premium as Tova's, so Tzvi picks between real alternatives: each
   declares `<meta name="first-screen" content="layout=...; ground=...; photo=...; type=...; event=...">`, every pair
   differs on at least three, each has one bold move (a giant word, a jump in scale), and
   `node scripts/check-three-apart.mjs <build>` passes (§3aj.20). No stand-in on a judged screen: a clip still to be
   made shows a still of its key frame, a code event is built as it runs (§3aj.21). A photo of the wrong shape
   sits whole, extended by its own ground. Show each as a laptop frame beside a phone frame (§3aa).
   Plan each picture that words will sit on around where they sit (a quiet area or their own panel, never a shade
   over the light), on CONCEPT.md's `- words on pictures:` line (§3aj.11).
   Run `check-says-offer.mjs`, `check-five.mjs`, `readable.mjs <url> --first-screen` (the settled first screen at a laptop and a phone; the full run takes over ten minutes on these one-screen pages) and `scripts/check-opening-photo.mjs` on each; fix or drop one that fails.
   The last measures how much of the settled first screen is photo (3h.1 asks 70%): a screen under it is changed
   before the board, or shown on the board with its share written beside it, so Tzvi picks knowing (Bawk Bawk, 26 Nov
   2026: all three were 27 to 42% and it was found only after the build). Measure each screen's photo with `python scripts/check-light-pool.py <photo> [--soft]` beside the two top sites' first screens (`gen/compare/`); one more than 8 under them is re-lit or replaced, or shown on the board with both numbers, and CONCEPT.md's `- light:` line keeps them (3aj.14). Once the words and their shade sit on it, `node scripts/check-screen-light.mjs <screen url> <ref> <ref>` measures the finished screen too; DIM or FLAT is fixed before judging. The same run prints a photo's ground spread; one EVEN (no direction of light) is re-lit or kept even with the reason, written on that line before the board (3aj.17). Then two
   fresh Sonnet judges score each screen with `judges.mjs --brief` beside the two top sites; fix any under 4 and
   judge again before Tzvi sees them (first score Levain-level references and our three blind, the references' wow is the target, §3aj.26; a mix of screens is scored on paper beside its parents before it is built, §3aj.27; a film site asks how phones get the film in the same message, `- phones:`, §3aj.28; when every screen is 3.5 or more, the judges pick different winners and a round moved each by half a point or less, stop and show him the split, §3aj.24), the lines in `gen/board/judged.md` (§3aj.10). They are part B of the board, each screen with the judges' notes beside it, including what they would still change in it, and a `- judges want: <screen>:` line in CONCEPT.md, before Tzvi picks (§3aj.34). Each line and each screen on the board also gives its ceiling: its photo share from `check-opening-photo.mjs` and the judges' `Film:` answer (`photo: laptop N%, phone N%; film: yes|no, <why>`), and a screen that reaches a 4 only with a film the build cannot have says so beside it (§3ar.3). On the next new site (Tzvi, 22 Nov 2026), one of the three tries the split
   opening and one the panel wipe (§3al.7), both free code, set beside Ruben Stom's frames
   (`docs/inspo/videos-ruben-stom-2026-11-22/Op5kncXOL-A-split-intro-halves-opening.png`,
   `MJojygFwGjA-panel-rises-wipes-over-image-labels-up.png`), to see whether they stop our openings looking alike.
   **Gate, yes 1:** CONCEPT.md has
   `- first screens: gen/board/first-a.html gen/board/first-b.html gen/board/first-c.html; Tzvi: "<his pick>"`
   (§3aj.2). Then write `## Chosen` in IDEAS.md and CONCEPT.md, add its kind to `scrollcraft/motions.json`, and
   set `--has film=yes|no` to match his pick.
5. **The page in grey boxes, and the film in sketches (free, then Tzvi).** Write CONCEPT.md `## Body`: the
   `- sections:` line (§3ad) with its `- ready:` line naming the starter piece each section begins from
   (`big_object`, `photo_pause`, `block`, or `own: <why>`; §3ar.5), two `- signature:` lines, one of which may be the showpiece (§3ad, §3ah), the
   `- showpiece:` line, the `- treatments:` line, three at most, picked from the menu (§3ai, which lists
   3ak.1 and the choices of §3al.7), and the `- motion:` line (§3e), written with numbers: each moment's
   duration, distance or scale and stagger, what waits until the previous step has settled, alignments in
   pixels (§3al.4). No intro on a menu, prices or shop page, intros on the first visit only, parallax off on
   phones (§3al.8). Each scroll-tied effect gets a start, midpoint and end picture on the board (§3al.5).
   Write `## Effects` with its `- touch:` line (§3p). Write the five wow answers (§3n); the fourth names the two sites
   and is finished at the judging. Build the home page from the starter with real words and real prices, and a plain grey picture, at the final shape, wherever a picture is
   still to be made. Draw the showpiece at its final size and place, with its motion written beside it, never a small
   placeholder (§3aj.12). Run the sameness checks now, while a change costs nothing: `check-body-alike.mjs`,
   `check-rhythm.mjs`, `check-heights.mjs`, `check-signature-body.mjs`, `check-fits.mjs`. Then
   `CHECK_BASE=<preview> node scripts/check-build.mjs --plan scrollcraft/builds/<folder>`, the structure checks: they pass
   before the grey-box page goes to its judges, and a fix made after the judging means judging it again (§3ar.1). Every
   section that sells is drawn led by its big picture, at its final size (§3ar.4: no price list beside one picture).
   With a film (`film=yes`): `node scripts/blueprint.mjs --check <build> film`, then the sketch sheet
   `gen/storyboard.png`, a row per concept, drawn to those rules (§0b.5b); the motion as numbered steps
   (§0b.5); every object's source and end (rules 3h.18); how it really happens, from a real reference, and the key moment with
   its own clip (rules 3h.21); the Enough line (3aa.31); the scroll timeline, a line for each scene saying
   where in the scroll it starts and ends, what moves, and when its words come and go (§3ak); and the
   question of how phones get the film (3aa.26). Before any grey box is built, two fresh Sonnet judges read the written `## Body` with `judges.mjs --brief-plan` and the two top sites; every "To a 5" change goes into the plan, and the plan is judged again until both give 4.5 or more (Tzvi, 29 Nov 2026: "make it a 5 before we even build anything"). Grey boxes for photos are rough stand-ins in the photo's own colour and light (a blurred crop of the owner's photo, or a gradient of the brand colours), never flat grey, so light and colour can be judged. A plan's paper score leaves out light, so expect the built page to judge up to half a point lower until real photos exist (Boxed Israel, 29 Nov 2026: plan 4, built 3.5, light 3). So before the built grey-box page is first judged, make the one or two hero photos it hangs on (the first screen's product and the showpiece's), paid through `scripts/hf.py` with the price read first. Plan one oversized product per screen, each in a different shot, with a single light direction and a real cast shadow on its ground (from Kervan's product on its disc and Bramble's backlit bottle), never a flat cut-out pasted on a gradient. The `## Body` carries a `- shots:` line: each section's kind of shot (close-up of the texture, in hand, angled on a table, where it is eaten, the people who make it, from above), no two neighbours the same kind and no photo used more than twice; a shot that changes the angle of the owner's photo says how the product sits (lies flat on its base, never standing on its edge like a print), and with `product=` the saved item's `view` adds this (Boxed Israel's overhead Family Box came back on its edge, 30 Nov 2026); the plan judges check it (Tzvi, 29 Nov 2026, Boxed Israel: one overhead box photo used 8 times read as "a bit repetitive"). Before judging the built page and before publishing, `node scripts/check-photos.mjs <page url> --record <build>/src/record.json` passes: no product featured in more than two sections (cut the third, make the page shorter; 3aj.36), no style left from a removed section (3aj.37), no photo more than twice, no product photo cropped by more than 15% (it caught Boxed Israel's cut-off Chanukah boxes, which every box-measuring check had passed). Every judge gets each screen at full size, one picture per screen at the real width, beside the contact sheet; scale is judged only from the full-size screens (Tzvi, 29 Nov 2026: "is everything too small only because it's a phone view?": on a five-across sheet a 320 px box reads as tiny). The grey-box page and the sketch sheet are part C of the board.
   The grey-box page uses the owner's real photos wherever they will be used, grey only for pictures still to be
   made, and its two judges get `node scripts/judge-lessons.mjs --brief-plan` (`## Page plan on paper`, §3aj.33); a
   section that misses a lesson is redrawn before building. Every moment the `- motion:` line names (the arrival,
   the signature moving) goes to those judges as start, midpoint and end pictures (`node scripts/moment-frames.mjs` into `gen/board/moments/`, a
   `Moments:` line, §3aj.35); one that reads as a widget, not an event, is redrawn before building. A scroll story (`- scroll story:`) is
   drawn first as one plain-HTML board, `gen/board/moments.html`, a start, middle and end frame per scene with the real photos, and
   judged before any code; once built, each pinned scene is shot again with `moment-frames.mjs <url> <out> --through <#scene>`
   (and `--size 390x844` for the phone), and the whole story every half screen with `screen-strip.mjs --flow` at both sizes
   (Boxed Israel, 8 Dec 2026: the board caught a name running off the screen and a box with no shadow before any code).
   Two fresh judges score the grey-box page (told which part is the showpiece) before Tzvi sees it; under 4 is
   fixed and judged again (§3aj.10, `gen/board/judged.md`, its newest judging 4 or more). Every structure note (two things fighting for the eye, small or alike cards, an empty area, a hard cut, a showpiece too small) is fixed here, in grey boxes, and listed as `- fixed: <note>: <change>`; only finish notes wait for the pictures (3aj.16). Plan the page as one journey first: CONCEPT.md's `- journey:` line names the one thing that carries the visitor from the opening to the footer (travel, world or grow) and each section says what it takes from the one before (3ae.3). Write CONCEPT.md's `- thread:` line: the signature idea and at least two places it comes back small, a divider, the steps line, a footer rule (3aj.15). Give the page-plan writer `node scripts/section-library.mjs` and start each section from the nearest entry (`- ready: #<id> library:<entry>`, §3at.2). Write one `- scene: #<id>: <place>; <light>; <the one big object>` line per section and put every scene's picture in the one shot list, made before the grey-box page is judged, so no section is judged as a card on flat cream (§3at.1). Judges get the anchors `judges.mjs --brief` lists and the page every half screen (`screen-strip.mjs --flow`); a judging made by hand first passes `scripts/judge-fresh.mjs` (§3aj.4). A kit option for a product with one clear outline is `route.js` (starter README). Before the grey boxes are built, write CONCEPT.md's `## Scroll script` (one `- screen <n>:` line per laptop screen of the home page saying what arrives, moves, swaps or hands over, none "nothing"; build the grey boxes to it) and its `- detail: <one small interaction>; on: <three places>` line, one hover, handover or number effect done the same way everywhere (§3as.1, 3as.2). Kit options for the opening and the handovers: photo in the name (`.nameslot`), pixel dissolve (`.pixels`) (§3as.3, 3as.4). A site whose order goes out on WhatsApp uses the kit's WhatsApp phone (`.waphone`, `waPhone(el).set(lines)`), never a lone bubble.
   **Gate, yes 2:** CONCEPT.md has `- page plan: Tzvi: "<his words>"` (§3aj.8). With a film, the brief quotes
   his picked row and its "Phones asked:" line. `node scripts/check-concept.mjs <build>` and
   `node scripts/blueprint.mjs --check <build> 6` pass, `check-compared.mjs` prints no SHOWPIECE, TREATMENTS or MOTION
   line, and `check-fingerprints.mjs` passes in full.
6. **The pictures, then the film as stills (paid, small, then Tzvi).** Plan the Photos stage first
   (`node scripts/blueprint.mjs --check <build> 7`). Only then are pictures paid for: re-light
   (`scrollcraft/starter/relight_photo.py`), extend to the shape the picked layout needs
   (`scrollcraft/starter/extend_photo.py`), and the styled shots (§3ag.1). A brief before every paid picture
   (rules 8), `get_cost` first, one made and checked before the rest. A service business with no photos of its own plans them on CONCEPT.md's `- photo plan:` line,
   the first screen's a person at work or a finished result in bright light, never an empty room (3aj.31). `scripts/product-match-sheet.py` for
   every re-lit or styled product. Run `check-button-colour.mjs --suggest` on the picture the page will use, and
   correct BRAND.md and the meta if the colour moved.
   With a film: make each clip's start and end still, all of one scene from one base picture
   (`scrollcraft/starter/keep_change.py`, 3aa.17). The end still first, its prompt naming the room for the words;
   a clip where only light, smoke or steam moves says "static locked-off camera, nothing moves except the light"
   (§3al.1). One image model for the set, one change per edit (§3al.6). Check each still alone, in this order:
   `scripts/check-light-pool.py` (for stills it is the brightness check); `scripts/inspo-beside.py` with its
   colour grid and the `shot_seen` line (§3aj.5); a close crop of each hero object beside its inspo (3aa.34);
   then read the picture's `Skip:` line again against the still. A generated place or material is put beside its
   real photograph (`## Looks real`, rules 3w.15). Then write the brief's `## Clip plan` from the finished stills
   (rules 3w.10). Then one sheet of the whole film as stills:
   each clip's start and end, laptop beside phone, what moves (3aa.35), the words on screen and `sound: silent`,
   and the key moment as three stills A, B and C, his pick tagged `IN FILM` and the others kept (§3ao.2). It is
   part D of the board. Before that sheet goes to him, the flow sheet (Tzvi, 9 Dec 2026, after Boxed's cloud film
   "feels a bit random... doesnt flow like these other sites"): the whole story from the settled first screen to
   the film's last frame as one strip, one still per scene, beside the scroll sheet of a 4+ reference of the
   category (`scripts/watch-site.mjs`), given to one fresh Sonnet judge with `node scripts/judges.mjs --brief-flow`.
   Every cut needs an answer to "what carries from this scene into the next?" A cut with none is replanned before
   any clip is paid for; the lines go in `gen/board/judged.md` under `## Flow`. The story is planned short, with
   words: one pinned stretch under 7 screens and one short line per scene in one fixed place (Tzvi, 10 Dec 2026:
   "this is a lot to scroll"); `node scripts/check-story-length.mjs <url>` passes once it is built. Before a clip
   is paid for, `python scripts/hf.py compare <seconds>` prices every start-and-end-frame model (fal beside
   Higgsfield); draft the cheapest two and keep the better (10 Dec 2026: HappyWan on fal matched MiniMax H3 on
   Boxed's box dive at a fifth of the price, $0.15 against $0.78).
   **Gate, yes 3:** `beats_seen` quotes his yes to every setup; `clipchain.py make` refuses a clip without it.
   A site with no film has no part D and no yes here: its gate is the product-match sheets.
7. **Build the real site, with the stills where the film goes (free).** Plan the last stages first
   (`node scripts/blueprint.mjs --check <build>`), and tick lines as they are built. A tick counts only once a fresh
   Sonnet checker who did not build the site has seen it (§3ar.2): after the sections, after the motion, after the
   phone pass and at the finish, it gets the stages' lines since the last check and the served pages and writes
   `gen/verify-<stage>.md`, one `<id> PASS|NA-OK|FAIL|CANT <what it saw>` line each; fix each FAIL, then it looks again
   at those only. Start the body on `<body class="kit-base">` (starter site.css, kit README "Kit base"): no sideways
   scroll, 44 px controls, wrapping names and screen-height sizes in svh come built, and blueprint ticks the rules it
   answers; reach for a proven kit part (scalloped edge, swipe draw-in, and the rest of kit README; a picked piece's Higgsfield shots are in kit README "Pictures each piece needs" and go into the build's one shot list) before writing a new
   one. After every change, not only at the end, run `node scripts/section-shots.mjs <build>` (about a minute, five
   sizes, no server): it fails on a page wider than the screen or a laptop band taller than its screen, and writes one
   sheet per size to look at (Tzvi, 5 Dec 2026: "keep the more custom way but still have a way to build faster").
   Pick each section from the parts library (`docs/parts/README.md`, best record for this kind of business first; an
   idea there is built once and joins the kit) and mark it `<section data-part="<id>">`; a new idea is a new row in
   `docs/parts/parts.tsv`. `node scripts/parts.mjs --check <build>` fails on an id not in the library (Tzvi, 5 Dec
   2026: "tracking what has worked and saving it so each build gets faster and better than the last").
   Build from the starter
   (`scrollcraft/starter`, §3p.1) as a website, not a page. A site made by `gen/build.py` is changed in `gen/build.py`,
   `gen/own.css` or `gen/*.js` and rebuilt, never in the files it writes (§3aj.9, check-built): pages by kind, one menu bar, full footer, Shop with
   steps, basket between pages, orders saved before WhatsApp (§3k, §3v). While building, follow: facts and
   claims (§2), copy (§5), the first screen (§3g.13, §3ah), the category checklist and the sections every page has (§3b, §3), design and
   persuasion (§3c, §3e, §3g, §3i, §3s), honest deals and calm prices (§3j, §3ak), similar products (§3l),
   owner-filled places
   (§3m; and the owner's own switches: `kit.holidays()` on the home page and `kit.listing(<id>)` on every seasonal
   section, tab and panel, starter README), design and story (§5a), build rules (§3a). The approved stills sit in the real opening
   (`kit.opening_slides`, `slides.js`), so the film can be scrolled as stills before any clip exists (§0b.6a).
   New motion is tried on `scrollcraft/starter/kit/test.html` first. Two habits (§3al.9): before a risky
   change (a new layout, a scroll effect, anything touching the order flow), write back in two or three lines
   what you understood, then build; and build each section from its own reference picture, still first, motion
   second. Hold the built first screen to the mockup Tzvi picked with the repo's `visual-diff` skill. No grey picture is left on any page.
   While building, after each round of changes run `node scripts/page-checks.mjs <url> <build>`: the seven quick checks, and it
   prints only what newly fails since its last run, so the cause is what you just changed (29 Nov 2026).
   **Gate:** with `scripts/serve-builds.mjs` running, `node scripts/check-build.mjs scrollcraft/builds/<folder>`
   passes every line except `independent review`, `check-compared`, `check-rules` (its only `todo` lines are those of
   the clips, the judging, the report and the publish) and, with a film, the film checks. A real test order went
   through (§3g.12). Then `compare-sheet.mjs <build> <pic 1> <pic 2>`, with the same two sites as `## Why they are a 5`, and
   `## Compared` on the site with its stills; fix what it shows before
   the film goes in.
8. **The clips (paid, the largest spend; film only).** May start once yes 3 is in and the opening passes
   `check-photo-clear.mjs`, `readable.mjs` and `check-fits.mjs` with the stills in place. It runs in the
   background while phase 7 goes on. `scrollcraft/starter/clipchain.py`, one clip first. On every clip:
   `scripts/check-clip.mjs`, `brightness.py`, and its `end_seen` line. Two tries at most (§3w). A clip that
   fails changes the story, not only the prompt (rules 3h.19). Then `clipchain.py story`, read by someone who
   did not write the prompts (3aa.32), and encode: a poster for every clip, no sound, a smaller phone version,
   WebM beside the MP4 where the starter plays a file, the headline real HTML (§3al.3). Put the film in. At its
   end the film eases its playback rate down onto a sharp resting frame, never a hard stop or a freeze (§3al.2).
   Two pictures from different camera angles are joined by a generated camera move from the page's own two
   screenshots, never a code fade (rules 3at.1).
   **Gate:** `check-film-video.mjs`, `check-film-clear.mjs`, `check-opening-scroll.mjs`,
   `check-phone-opening.mjs` and `check-iphone.mjs` pass, and `check-transition.mjs <url> <dir> --to <where>` passes
   on every hand-over (a picture becoming another, a box opening, items appearing), run twice.
9. **Judged by people who did not build it (free).** Run the build's own build script first, since a hand edit
   to the built page is lost at the next build (Burnt's sizes change was, 25 Nov 2026), serve it with
   `node scripts/serve-builds.mjs` (a server that cannot jump inside a video leaves the film on its first frame), then
   record the preview with the skill's `scripts/record.mjs` (with
   `--expect "<business name>"`, so a wrong site on that port stops it; `--opening <seconds>` when the opening is an
   event, so it plays at real speed) and look at its contact sheet. Record each size as its own background command,
   never two chained: stopping a stuck one then stops only that run (Cakes by Tova, 29 Nov 2026: the chained laptop
   take ran on and wrote the same files as the retry). Render at the six sizes of §3p.6, both languages, reduced motion, phones as phones
   (§3a). Run `node scripts/compare-sheet.mjs <build> <pic 1> <pic 2>` again, with the same two sites as
   `## Why they are a 5`, only if the page changed since phase 7, and bring REFERENCES.md's `## Compared` up to
   Also make the side-pane strip, `node scripts/screen-strip.mjs <url> <build>/gen/screens-narrow.jpg --size 1000x700`, and give it to
   judges 1 and 2 beside screens.jpg (Tzvi, 29 Nov 2026: a layout that looked right at 1440 was wrong in his side pane).
   date (§3ag). When Tzvi sends references of his own (screen recordings or pictures of sites he wants the site to
   reach), the round is one command: `node scripts/judges.mjs --refs <folder of them> <page url> --owner "<his words>"`
   records our page on a laptop and a phone (watch-site.mjs, --phone), makes each video a contact sheet, and writes brief.md and judge-1.md / judge-2.md
   with the anchors, his references and his words; send each to its own fresh Sonnet subagent, put their two answers
   in one .md and rate it with `node scripts/judges.mjs <file>` (30 Nov 2026, Homespread: "compare with the videos i
   sent until we are at a similar standard", run by hand that day). Every picture a judge sees comes from `node scripts/judge-pack.mjs <build>` (or `--refs`), never a sheet cut by hand: a
   hand-cut sheet left Boxed Israel's phone opening out and a judge marked the phone down for it (7 Dec 2026). Two Sonnet judges, each given only the brief `node scripts/judges.mjs --brief` prints
   (the look, never reviews or how much content; seven areas with wow), compare.jpg, the build's kept inspo and
   Pinterest pictures and
   that did not build it score layout, light, colour, type, detail and motion from compare.jpg and the preview's
   contact sheet, one `Judge N:` line each in review.md; the median plus Tzvi's calibration is the `Rating:`, 4 or
   more with no area under 3.5 (§3aj.4). A third Sonnet judge is given only the contact sheet record.mjs writes beside the video (`<name>-sheet.jpg`; wait for the recording to finish, never make one by hand) and the motion notes, never the stills, and adds its own `Judge 3:` line (26 Nov 2026: two judges on the same stills gave identical scores and notes). Every judge also gets the burst sheets record.mjs writes (`<name>-burst-*.jpg`: six frames of the opening and of each `--stop`, a fraction of a second apart), so motion is seen, not only described (29 Nov 2026: Clean Plus's moving dot and live-filling phone fell between the contact sheet's frames and motion stayed at 3); put a `--stop` on each moving part. After each judging, run `node scripts/parts.mjs` so the section scores land on the parts (and, from the main checkout, `backend/.venv/Scripts/python scripts/parts-live.py` for what visitors did on the live sites); a fault the judges or a check find in a part is fixed in the part, so every later site has the fix. A judge's ask for a film, video or clip on a page with none is never swapped for a cheaper code effect: one Fable subagent writes three or more film ideas, Tzvi gets them as numbered steps, and judged.md gets `- film ask: shown <date>, Tzvi: "<his answer>"` (§3aj.10, check-compared FILMASK; 9 Dec 2026). Before the next round, run `node scripts/judges.mjs <build>`: from 4 Dec 2026 the judges write exact `Gap:` lines for every section under 4.5 and a `Reach:` score per section, and it prints one fix list, weakest first (Tzvi, 3 Dec 2026: "we need a way to get the exact instructions needed to reach above a 4"); do every gap in one round, ask a judge again for any it marks VAGUE, list in judge.json `built` what already moves (with `bursts`, six frames 150 ms apart) and in `declined` what Tzvi said no to, so no gap asks for either; a section whose gaps change its layout or cannot reach 4.5 is first tried as two or three mockups judged with `judges.mjs --brief-variants` and read with `judges.mjs --variants <file>`, and only a best that reaches 4.5 is built (3aj.4, 3aj.30); each fix to the first screen or a section under 3.5 is built as two or three versions and ranked side by side (`scripts/variants-sheet.mjs`, `judges.mjs --brief-variants`, 3aj.18), never one change judged alone; a version goes in only if its light and wow beat the page's last judged medians (3aj.30); a returning note changes that section's structure, not its styling (Clean Plus sat at 3.5 for five rounds, 24 to 26 Nov 2026), and a note on something Tzvi chose is asked of him first; two rounds in a row at the same Rating under 4 stop for his answer before a third (`- plateau:`, §3aj.29). A page that shows a time, a date, a price or words that can change with the visitor's place is run through `node scripts/check-places.mjs <url>` (a visitor in Israel and one in New York): what differs must be right for each place, and a switch whose choices show the same thing in a place is hidden there (SAME fails; Homespread's "Jerusalem time / My time" showed identical hours in Israel, 1 Dec 2026, rules 3aj.38). After each section change run check-fits.mjs, check-speed.mjs and readable.mjs before judging again, readable at the six sizes of §3p.6 before comparing any screenshot by eye (Cakes by Tova, 29 Nov 2026: four rounds of screenshots missed the headline over the cake board at 1440x900, which readable caught at once). Then a Sonnet subagent that did not build the site uses it against
   `docs/page-review-checklist.md`; fix every FAIL, it looks again (§3r.2). Its brief lists CONCEPT.md's quoted
   yeses, FEEDBACK.md's done items and the every-site parts (three facts, full footer, menu): an item that only
   repeats one of those is "PASS (Tzvi chose: ...)", never FAIL (§3aj.13). Finish the wow-gate answers (§3n). Do not also run
   `design-kit:design-loop` or `design-kit:page-conversion-review`: the reviewer and the judges do their job.
   **Gate:** `node scripts/check-build.mjs scrollcraft/builds/<folder>` prints "all N checks pass". It runs
   every script on every page, writes RULES.md from the blueprint, and runs check-rules, the judges and the
   feedback check, so none of them is run by hand.
10. **Tzvi sees the site (Tzvi).** Send the link to the local preview and the video already made in phase 9, at
    1.5x with an HTML link (§3c.11). New words from
    him go into FEEDBACK.md first, then the work goes back to the phase they belong to. A change to the home page's
    look (section grounds, heading weight, joins, a signature piece such as a word made of the product) reaches every
    other page in the same round, in the site's shared CSS and script, never a later one (Boxed Israel, 7 Dec 2026:
    Boxes and Delivery still had the old look a round after the home page changed). Each time he gives a
    verdict on a judged site, add it to `docs/judge-calibration.json`. When the judging is done, `node
    scripts/judge-lessons.mjs --add <build>` logs it and rewrites the playbook; file any "Not yet a theme" note (§3aj.32).
    Every section all judges scored 4 or more goes into the library: `node scripts/section-library.mjs --add <build>
    <section> <picture> "<what makes it work>" --code <file#marker>` (§3at.2). A "How we can do better" point that
    proposes a look rule first looks its lesson up in docs/judge-lessons.md: a lesson marked weak gets a scene, a
    library section or a kit change, never another check, and every improvement rewrites the rule it changes instead of adding one (§3at.3).
    **Gate, yes 4:** his yes to publish, quoted in the report.
11. **Publish, check it live, report (free).** `node scripts/publish-page.mjs <folder> <slug> --check` lists
    every problem. Commit with `node scripts/commit-site.mjs "<message>" <paths>`: it merges a main that moved
    first and fails if any changed file was left out (Cakes by Tova, 29 Nov 2026: three refused commits and one
    half commit by hand). Then publish in the background (`run_in_background`), never in the foreground: re-recording
    the preview passes 10 minutes on long sites (The Gift Boutique, 16 Nov 2026). Pushing is Tzvi's call; before asking him, `git fetch` and look for the change on
    `origin/main` (`git log origin/main -S"<a line of it>" -- <file>`): another session may have pushed it already
    (the recorder fix, 29 Nov 2026, was asked about after it had landed). Pushing it
    runs `check-push-rules` (.githooks/pre-push), so push a new rule together with the sites whose RULES.md
    answer it, then `node scripts/wait-deploy.mjs`. On live: `check-showcase-previews.mjs` and
    `check-business-pages` (§0b.12). The owner's video comes last, from the live page, at normal speed
    (`--speed 1`); send its `-whatsapp.mp4` copy. The report is written only after the change is seen live. It
    ends with "Not done yet", "For your call" and "How we can do better", after a shorter-version pass on every
    long line (§0b.10a), and it states the credits spent.

## A layout idea, shown before it is built

When a new layout for a section is put to Tzvi (a "How we can do better" point, a judge's want, his own question),
show it beside what is there before asking. Mock it up in `gen/board/<idea>/index.html` with the site's own photos,
colours and fonts; screenshot the live section and the mock-up at 1440x900 and 390x844; join them into one
picture labelled NOW and IDEA (`gen/board/<idea>/side-by-side.jpg`) and send it. Under it, say what the mock-up
shows that the build cannot keep as it is: soft photos, a font beyond BRAND.md, a fact still to confirm. It is
free and takes minutes; Tzvi decided the Bawk Bawk tray counter from one such picture (29 Nov 2026).

## A preview or a new round, before Tzvi sees it

When: any page put in front of Tzvi outside the twelve phases (an idea preview, a test page, a round of changes to
one), and every change he asks for on one. Why: the mir-meat preview (9 to 10 Dec 2026) grew round by round, each
round fixing only his last words (salt looks fake, so out; the colours, so a film; buy quicker, so a list), and no
round went through the five questions or a judge, so it ended as three unrelated parts and he said "this doesnt look
award winning". Two steps, every time:
1. **Plan the whole page again before editing.** Write the five answers of `docs/what-makes-a-5.md` for the whole page
   (the object and what it does on each screen, type as picture, the size on each screen, grounds and edges, voice
   and end) in `gen/board/<preview>/PLAN.md`, with his request folded in and one line saying which earlier answers it
   changes. A change to one section that breaks an answer elsewhere changes that section too. The planner's brief
   carries the limits a plan most often breaks, so the plan is right before the build (10 Dec 2026: a plan gave the
   film 1.8 screens and check-one-scroll caught it only after building): after the opening each scroll scene at most
   1.6 screens and at most three in all; a shop's price list starting by screen 4 (3h.20); the first screen showing
   every kind the business offers, in big words and, for a shop of several groups, in the picture round the hero
   (3g.18).
2. **Judge it beside its inspo before sending.** First run `check-says-offer.mjs` (with `<meta name="offers">` on the
   page) and `check-one-scroll.mjs` on it; both pass before any judge. Two fresh Sonnet judges, each alone and told its
   number (Judge 1, Judge 2; each writes its own file, judged-1.md and judged-2.md, then join them, as two writing one
   file at once lost a judge on 10 Dec 2026), get `node scripts/judges.mjs --brief`, our
   page's laptop and phone sheets beside the inspo it borrows from, and nothing of our reasoning; write their lines to
   `gen/board/<preview>/judged.md` and run `node scripts/judges.mjs gen/board/<preview>/judged.md`. Under 4, fix
   what it names and judge again; it goes to Tzvi at 4 or more, with the rating in the message.

## Fixing a fault on a site already live

After the edit and the publish, run the check that found the fault again on the
published page (served from `frontend/public`, or live after the deploy) and
look at it at that size. The edit alone proves nothing: an older, more specific
rule in the same file can win (The Gift Boutique, 16 Nov 2026: `body .brand span`
beat the new `.brand span` fix, and only `check-text-fits` caught it). Keep the
fix to the sizes that were wrong, so every other size stays as approved, and add
a dated line to that site's RULES.md saying what changed.

## When Tzvi gives a new rule

Follow "How a rule is added" at the end of §3a (cont.): find every line it touches,
say **when** it applies (which pages, which part of the picture, which situation) and compare it with the
rules on the same subject, giving each a "when" where two could seem to clash; call it a contradiction only
after tracing both rules' sources (his words, the cited inspo or notes, the commit that added them) and only
when one real situation cannot satisfy both;
show a before and after picture and get his yes, try it on every live site it
covers, make its check fail before and pass after. Then, the same day, in this
order: the full text in `docs/page-generation-rules.md` (its one home), a short
version in the section of the same number in `reference/rules-digest.md` (what
builds read, so keep it short), and its line in `docs/rules-checklist.md`
naming that section. Run `node scripts/check-rule-copies.mjs --sync` (copies the
full rulebook into `reference/full-rules.md` and this skill to the loaded copy)
and `node scripts/check-rule-homes.mjs`; the commit is refused until both pass.

A rule merged into another is never deleted: its checklist line moves to `## Retired` at the end of
`docs/rules-checklist.md` (`- R<old> -> R<new> (date): why`) and its record leaves
`docs/rules-as-blueprint/rules.json`. Live sites answered it, and the checks ignore a retired answer.
