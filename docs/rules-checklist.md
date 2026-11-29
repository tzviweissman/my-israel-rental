# Rules checklist (one line per rule that can be judged on a finished site)

<!-- contents: made by scripts/contents.mjs, do not edit by hand -->
Sections (line each starts on; read with that offset):
- 26: How to use it
- 76: 1. Facts and words
- 107: 2. Opening
- 191: 3. Sections and worlds
- 334: 4. Photos and media
- 365: 5. Prices and savings
- 388: 6. Order and booking flow
- 414: 7. Motion
- 446: 8. Phone
- 461: 8b. Build habits and report (from the seven videos, part two, 29 Oct 2026)
- 468: 8c. From the ten design videos and five real sites (1 Nov 2026)
- 479: 9. Finish
- 484: Retired
<!-- /contents -->

Written 22 Oct 2026, brought in line with the cleaned rules the same day (Tzvi's decisions: percentage savings, generated food only in the opening film, headline says the result, accent for the main button only). Cause: rules in `docs/page-generation-rules.md` (the rules doc) kept being
skipped on builds because the doc is ~1,950 lines, briefs cited only some sections and only some
rules have scripts. Example: rule 8 "a set of images reads as one shoot" was never applied to the
LS Fruit Platter site. This file is the whole rulebook as a list you cannot skim: every line must
be answered for every site before anyone is shown it.

## How to use it

**Since 1 Nov 2026 a new site is built from this list, not checked against it afterwards** (page rules 0b.0):
`node scripts/blueprint.mjs scrollcraft/builds/<site>` turns every line below into a step of `BLUEPRINT.md`, in
build order, planned before each stage is built and ticked as it is built; RULES.md is then written from it.
The steps below are how sites made before then keep their RULES.md.

1. `node scripts/check-rules.mjs --template scrollcraft/builds/<site>` writes `<site>/RULES.md`
   with every id below set to `todo`.
2. Run the scripts named in the HOW column on every page of the site, and do every LOOK by
   actually opening the page (the six sizes of 3p.6 in the rules doc (laptops 1280x650, 1440x900, 1536x753, 1920x1080;
   phones 390x844 and 360x640 with touch emulation), English and Hebrew if the site has both). A LOOK names what to compare, so write
   what you compared.
3. Replace each `todo` with one of:
   - `R8.1 pass: <what was looked at, or which script passed>`
   - `R8.1 n/a: <why this site has no such thing>`
   - `R8.1 fix: <what is wrong>` (then fix it, re-check, and change the line to `pass`)
4. `node scripts/check-rules.mjs scrollcraft/builds/<site>` must exit 0 before the site is shown
   to Tzvi, the owner, or published. It fails on a missing id, a `todo`, a `fix:`, a line with no
   reason, or a RULES.md older than the newest .html/.css/.js/.py in the build (any edit means
   the rules are looked at again).
   A line added here after a site was first published is not required of that site until its
   RULES.md answers it (Tzvi, 29 Oct 2026: "new rules shouldnt affect already made sites";
   `scripts/rule-dates.mjs`). A new site answers every line.
5. The person who did not build the site also answers `docs/page-review-checklist.md` (3r.2).

**A rule added to `docs/page-generation-rules.md` (or to the skill's SKILL.md) must be added to
this file the same day, with a HOW. A rule with no way to check it is not finished.**

**A rule merged into another is never deleted.** Its line moves to `## Retired` at the end of this file as
`- R<old> -> R<new> (date): why`, and its record leaves `docs/rules-as-blueprint/rules.json`. Live sites answered
it, and the checks ignore a retired answer; a deleted one would refuse them. An id's number is not always the
rule's number (R3aa.38 is rule 3aa.35): the third column names the rule.

Ids are `R<section>.<number>` using the rules doc's own numbering (`R3g.13` = section 3g, rule 13).
Where a rule is an unnumbered paragraph its number continues after the last numbered one.
Lines are `id | rule | reference | HOW`. A HOW ending in `when:film` is a rule only for a site with video
(Tzvi, 10 Nov 2026: no need to read rules that do not apply): a site that answers `film: no` in its blueprint
(`node scripts/blueprint.mjs --has film=no <build>`) gets those lines as "n/a: not on this site (film: no)"
without reading them, and check-rules fails if the site's files show any video (`scripts/site-has.mjs`). Only a
thing a script can prove is a `when:`. Scripts, all run from the repo root against a served URL
(`scripts/serve-builds.mjs`) except where noted:

- `site` = `node scripts/check-site.mjs <every page>` (BROKEN SHIFT GLYPH STATE TAP ALIGN PHONE MEDIA FLOW; OPENING and WORLDS on the home page only)
- `fits` = `node scripts/check-fits.mjs <every page>` (sections and photos fit the screen at the six sizes of 3p.6; photo not shown over 1.35x its size; a big photo shows at least 70% of its width and height)
- `motion` = `node scripts/check-motion.mjs <every page>` (choices switch smoothly, no flash, take their colour)
- `prints` = `node scripts/check-fingerprints.mjs <build>`; `concept` = `node scripts/check-concept.mjs <build>`
- `readable`, `cutoff`, `clipped`, `scroll-finish`, `overlay-truth`, `cutout`, `brightness` = the scripts in `.claude/skills/build-business-page/scripts/`
  (`readable`: size and contrast of every word at six sizes; `clipped`: words or pictures cut by their box at seven sizes, whole scroll; `cutoff`: anything cut by a held or full-screen section at the six sizes of 3p.6 and more)

## 1. Facts and words

R0b.1 | Published under the business's real slug from the live record, not a made-up one | 0b.1 | LOOK: compare the page address with the live business record's slug
R0b.14 | The order form sends exactly the fields its listing needs (record_facts BOOKING), and every ASK FIRST line and flyer mismatch opens OWNER-QUESTIONS.md | 0b.1b | LOOK: the BOOKING line against the form's POST body; the ASK FIRST lines against the top of OWNER-QUESTIONS.md
R0b.3 | Prices and currency on the page match the owner's own menu or flyer; the real menu is loaded in their shop with fixed product ids | 0b.3 | LOOK: list every price on the page against the menu/flyer and the shop listing
R2.1 | Only facts the owner or record gave: no invented number, "since", "fresh daily", "trusted by", guest counts | 2, 3 numbers, 5a.4 | LOOK: read every sentence of every page and trace each fact to the record, listings, flyer or an owner answer
R2.2 | The owner is asked only about their own business, never how we build (no tools, credits, vendors), and never what the record already answers | 2 | LOOK: read `message-to-owner.md`
R2.3 | The message to the owner has 5 to 8 example FAQ questions written from this business's real details, plus the worry / first days / photo-in-use questions when the page does not answer them | 3 (cont.) FAQ, 3c | LOOK: `message-to-owner.md`
R3.1 | Every claim has proof: kosher needs a certificate and a food business; licensed needs a licence number; verified; reviews/stars need real reviews; years need a founding year; English needs English among their languages; best, #1, award, guarantee, insured, 24/7, emergency, fresh daily, delivery, medical words only in the owner's own words | 3 claims, 5.9 | LOOK: search every page for these words and match each to the record
R3.2 | No urgency or scarcity: only N left, hurry, today only, limited time, ends soon, countdowns without a real end date, booked N times, invented counters | 3 urgency, 3j, 3c.10 | LOOK: search every page for them
R3.3 | No sentence that fits any business (welcome to, look no further, one-stop shop, passionate about, quality you can trust, world-class, top-notch, and Hebrew equivalents) | 3 generic | LOOK: search every page
R3.4 | No exclamation marks, no long dashes, no words in capitals unless their name | 3 punctuation, 5.6 | LOOK: search every page's visible text and alt text for `!`, long dashes and capitalised words
R3.5 | The headline or the line under it names something they really sell, in the words of their own listings (a place name alone does not count) | 3 congruency, 5c.1 | LOOK: first screen against the listings
R3.6 | Everything written is in the page's language; a Hebrew page is Hebrew in every line and is written, not translated; RTL layout checked | 3 language, 5.7, 3e.17 | LOOK: open the Hebrew version of every page (n/a only if the site has no Hebrew)
R3.7 | Nothing missing is faked: no FAQ section until the owner sends questions and answers, no reviews/social proof unless real and consented, no empty section, no placeholder or "coming soon" | 3 (cont.) 4 and 5, 4, 0b.2 | LOOK: scroll every page for empty, placeholder or invented sections
R3.8 | No logo walls, "As seen on", award laurels, invented "Best match / Popular" badges, stars or counts without real reviews, "$80 of value" gifts, intro prices that renew higher | 3e rejected list, 3s Never | LOOK: scan every page
R3.9 | The page repeats the promise that brought the visitor, and its words match the ad, flyer or message that sent them | 3e.5, 5c.1 | LOOK: compare the first screen with the owner's flyer / message / listing
R3.10 | At most two strengths, each checkable and with its proof | 5.9 | LOOK: strengths listed on the page against the record
R5.1 | Their words first and specific: every line could only be about this business; a line a competitor could say is rewritten; the customer's problem comes before what they do | 5.1, 5.2, 3g.10 | LOOK: read every line aloud as the owner and ask "could a competitor print this?"
R5.2 | Professional voice: no teasing, scolding, slang or jokes; the owner would print every line on their menu | 5.10 | LOOK: read every line
R5.3 | Short labels are full phrases ("Kosher, hechsher from Rabbi Weiner", "Made in Jerusalem, delivered across Israel") | 5.11 | LOOK: every badge, proof line and tag
R5.4 | The visitor is "you"; the business is "we" or its name, never "they", "them" or "their" about itself, in labels, errors, captions, alt text and footers; every English line makes sense said by the owner | 5.8 | LOOK: search visible text of every page for they, them, their
R5b.2 | One button, one label: the main button has the same words and the same destination in the header bar, hero, selling sections, phone bar and footer (over a photo the bar's version may be the outline style) | 5b.2, 3b.3, 3e.3, 3t, 3k.2 | LOOK: list every main button's label and destination on every page; they must be identical
R5b.8 | A finish or closing line names what the customer gains, never "done" or "complete"; every line makes sense where it sits; "or" and "prefer" only when the other choice is visible | 5b.2 | LOOK: closing moments, contact lines, anything starting "or"
R3.11 | The headline says what the customer gets (their result, in the owner's words), and the order of the page follows the visitor's questions: what is it, can I trust it, what does it cost, what do I do; prices come before any enquiry form | 3 hero, 5.3, 3e.1, 3e.4 | LOOK: read the page top to bottom in order
R3o.4 | Every contact is labelled by what it does ("WhatsApp or call", "Call only, no WhatsApp"); the owner said which number takes what | 3o.4 | LOOK: header, footer, contact page, order message; check `message-to-owner.md` asked it
R3e.22 | The owner stays visible as a person: name, real photo, direct WhatsApp | 3e.22 | LOOK: first two screens after the opening and the footer
R3s.19 | The same promise line and photos on the link preview, home page and shop (each page's own head tags: R3x.8) | 3s.19, 3k.5 | LOOK: view source of the home page and shop and compare their preview tags
R6.1 | The category playbook's lead block comes first and its must-have blocks are there | 3 playbook, 6 | LOOK: the business's playbook in section 6 against the page's order
R4.1 | Missing data reads as deliberate ("Ask for a quote" instead of a missing price) and is listed as a content gap, never invented | 4 | LOOK: every place data is missing

## 2. Opening

R3g.13 | The first screen holds a picture, a headline of 2 to 5 words that says what the customer gets, at most one short line (where the business is: the line or the small label, not both; trust goes there or right under the button) and one button; the header does not count | 3g.13, 3 hero, 5b.1, 3b.1, 3e.2, 3t | LOOK: 1440x900 and 390x844 screenshots of every page's first screen, counting the pieces of text
R3g.18 | The first screen shows what the business offers before any scroll: one kind may be shown by the picture or the words; two or more different kinds are each named in the headline or big words, or the line directly under it (3ah.1); the home page lists them in <meta name="offers"> | 3g.18 | script: check-says-offer plus LOOK: with one kind, a stranger can say what is sold from the 1366x800 and 390x844 first screens
R3b.2 | Proof (price, credential or rating) touches the main button; for food a kosher band sits just after the opening, not crowding the button, and the certificate is stated at most twice as a sentence or band (a small identical kosher tag on items does not count) | 3b.2, 3b, 3s.9 | LOOK: first screen and the next; count the kosher sentences and bands on every page
R3b.3 | One solid action per screen: header button and phone bar repeat it; the header button is outline when the hero shows a solid one; everything else is outline, link or tile | 3b.3 | LOOK: every screen position while scrolling
R3h.20 | A scroll-driven opening runs at 60 fps, is at least 3 screens long, shows the product on a plain ground of its own world (never on a photo of the same kind of product), keeps the product and photos whole, and loads the first screen first | 3h (smooth, slow enough, clean) | script: check-opening-scroll (SMOOTH, SLOW); LOOK at the sheet for ground, cut-offs and late pictures
R3h.21 | Effects, never too much: the opening film may hold the page for its length; any other section that holds the page while the scroll changes it is at most a screen and a half, at most three in all; longer turning becomes a tap; nothing stands between a phone visitor and the products or the order | 3h.20 | script: check-one-scroll
R3h.22 | A film starts as one storyboard sheet of rough line drawings (one row per concept, 3 to 4 panels), approved by Tzvi before any photoreal still; only the chosen concept is made as stills | 3h.6 (Sketch first) | LOOK: gen/storyboard.png named in the film brief, Tzvi's pick quoted; n/a for a site with no generated film when:film
R3h.23 | Every film clip passes check-clip (no JUMP, RUSH, BLANK, VANISH or APPEAR), its brief has "How it really happens" from a real reference and a "Key moment" with its own clip, and each numbered step was ticked off against the clip at 8 fps | 3h.21 | script: check-clip (check-build runs it on gen/film/opening.mp4); film-gate hook; n/a if no film when:film
R3h.24 | A scroll film is real video tied exactly to the scroll (data-video, every frame a keyframe, starter/film.js): within 0.4 s of the scroll and never still over 400 ms or on over 15% of frames while scrolling, laptop and phone, in real Chrome | 3h.22 | script: check-film-video; n/a with no scroll film when:film
R3h.25 | Nothing covers a scroll film while it plays: at 20, 40 and 60% of the film, on a laptop and a phone, words, cards and names cover at most 3% of it (the site's menu bar aside); the words wait for its end or sit beside or under it; a word set into the still behind the object (3aa.9) is part of the picture | 3h.5, 3h.17 | script: check-film-clear; n/a with no scroll film when:film
R3aa.1 | A scroll-led opening changes the whole screen as the product's journey (camera travels, product crosses, layout grows), never a small change on a still | 3aa.1 | LOOK: the opening at 20, 50 and 80%, laptop and phone
R3aa.2 | The opening is one continuous story with no cuts or fades between scenes, joined one way named in CONCEPT.md "- join:"; clips start on the last frame of the one before | 3aa.2 | script: check-clip FADE; LOOK at each seam
R3aa.3 | One ground, the page's own colour, and one light through the whole film; every clip prompt carries the same world line | 3aa.3 | LOOK: first and last frame of each clip side by side; n/a with no film when:film
R3aa.4 | Whatever carries the product stays the same object from the first frame to the last; nothing swapped between scenes | 3aa.4 | LOOK: each seam; n/a with no film when:film
R3aa.5 | One or two huge words per step in the clear space of the picture, at most one short line under them; the step's own word is never a small label (a small chapter line at an edge, 3h.5, may sit with it) | 3aa.5 | LOOK: each step, laptop and phone
R3aa.6 | One large subject, each step held about a screen of scrolling, three to five steps | 3aa.6 | LOOK: scroll the opening at a steady pace
R3aa.7 | REFERENCES.md names every saved source, Inspo, Mobbin, 21st and Pinterest, with what was taken and why, 3 to 5 real screens of the same kind of business among them; kept pictures saved to docs/inspo | 3aa.7, 3c.1 | script: check-references (concept runs it) plus LOOK: REFERENCES.md has a pinterest line
R3aa.8 | Every film step shows its object whole and large on a plain ground of the page colour, about half to two thirds of the frame height; never a close-up of one part for a whole clip, never a far room photo; a frame line per chain.json step | 3aa.8 | LOOK: each step at laptop and phone size; n/a with no film when:film
R3aa.9 | A step's big word is huge, nearly the frame width, behind the object with one part in front so they interlock, set into the still in code (never painted by the image model); never a small label in a box | 3aa.9 | LOOK: each step; n/a with no film when:film
R3aa.10 | Where the product has parts or a process, one step shows it taken apart or opened in the air | 3aa.10 | LOOK; n/a when the product has no parts or process
R3aa.11 | The film's last step turns into the next section's ground and that section is the shop: the product in the middle, the items round it, Add on each; not a still photo at the end | 3aa.11 | LOOK: the end of the film into the next section; n/a with no film when:film
R3aa.12 | One palette and a little life: props from their world in the site's two or three colours, one small movement in each scene beside the main one | 3aa.12 | LOOK: each scene
R3aa.13 | Every sketch, still and clip for approval is shown as a laptop frame beside a phone frame | 3aa.13 | LOOK: the approval pictures in gen/
R3aa.14 | A phone never gets a cut-down film: the whole width on the page ground with the words above it, or a tall clip made for it, whose tall stills hold the object at about half the phone frame's height (never the wide still shrunk to the width) | 3aa.14 | LOOK: the film on a phone; n/a with no film when:film
R3aa.15 | A journey keeps where it is a secret until the pull-back: the frame before the reveal shows nothing that names the place | 3aa.15 | LOOK: the frames before the last; n/a with no journey film when:film
R3aa.16 | The closing words come once the last picture has landed and take the last step word's place; on a phone step words sit on the ground above the film | 3aa.16 | LOOK: the end of the film, laptop and phone; n/a with no film when:film
R3aa.17 | Clips that meet on the same frame carry on in place; a slide push only for a change of scene; every edited still keeps only the asked change (scrollcraft/starter/keep_change.py) | 3aa.17 | LOOK at each seam; n/a with no film when:film
R3aa.18 | An Add says Added in the basket button and the phone bar, which becomes the basket; never a message floating over the products | 3aa.18 | LOOK: add one item at laptop and phone size; n/a with no basket
R3aa.19 | Every saving is worked out from the live prices of the smallest size of the same thing; a dashboard price change reaches every card, saving and total | 3aa.19 | LOOK: change one price locally; n/a with no prices
R3aa.20 | Every word shown with a scene names what happens in that scene; a later step's word never stands on an earlier one; a word line per chain.json step | 3aa.20 | LOOK: each step's word beside its frames; n/a with no film when:film
R3aa.21 | The start picture of every clip is looked at edge by edge before it is sent; nothing the film is about touches an edge; a start_seen line per step | 3aa.21 | LOOK: each start still; n/a with no film when:film
R3aa.22 | Each clip's start still shows the moment before its action; start_seen says so | 3aa.22 | LOOK: each start still beside its step; n/a with no film when:film
R3aa.23 | No floor the model slipped in under anything that keeps falling (clipchain floor check, floor_ok for a planned one); a planned floor that becomes the next scene's ceiling is welcome | 3aa.23 | LOOK: the clips' frames; n/a with no film when:film
R3aa.24 | chain.json has a phone_plan, decided before any clip | 3aa.24 | LOOK: chain.json; n/a with no film when:film
R3aa.25 | Plain links in the site's ink and underlined; link targets clear of the menu bar | 3aa.25 | LOOK: a text link and a jump link at laptop and phone size
R3aa.26 | Tzvi was asked how phones get the film before any paid generation; his words quoted | 3aa.26 | LOOK: the brief's Phones asked line and phone_plan; n/a with no film when:film
R3aa.27 | Each clip lands on a planned end still made first (or an end_free reason); its last frame looked at, an end_seen line per step; a step that did not happen remade | 3aa.27 | LOOK: chain.json end_seen lines; n/a with no film when:film
R3aa.28 | Each step says what still moves in its start and when it stops (carries) | 3aa.28 | LOOK: chain.json carries lines; n/a with no film when:film
R3aa.29 | The opening's first event plays on arrival (opening_slides intro, or 0 when already still) | 3aa.29 | RUN: check-iphone (INTRO, FROZEN); n/a with no film when:film
R3aa.30 | Every page passes check-iphone: no script error, nothing wider than the screen, the film moves | 3aa.30 | RUN: check-iphone
R3aa.31 | The brief has an Enough line: each cause's amount and why it is enough for its effect | 3aa.31 | LOOK: the brief's Enough line; n/a with no film when:film
R3aa.32 | The whole film read in order by someone who did not write the prompts; story_seen matches the clips | 3aa.32 | RUN: clipchain.py encode (refuses without it); n/a with no film when:film
R3aa.33 | The product shot like a premium product photo: close, low hero angle, one hard side light, its thickness and one hero part, the ground falling off; a Shot line from the inspo, each still beside it; each object's shape designed (not a plain default block), the idea taken, never copied | 3aa.33 | RUN: check-light-pool on the opening stills; LOOK: the brief's Shot and shot_seen lines, the inspo-beside sheet, each object's shape; n/a with no product picture in the opening
R3aa.34 | The approved still's framing kept in every still of its scene; room for the words made in the words, never by reframing | 3aa.33 | LOOK: each still beside the approved one at the same size; n/a with no film when:film
R3aa.35 | Every still of one scene from one base picture: the board, walnut and edges pixel for pixel the same | 3aa.17 | LOOK: the scene's stills blended in pairs, nothing but the asked change moves; n/a with no film when:film
R3aa.36 | Every hero object real and premium up close: clean surfaces, crisp edges, one hard light on the edges, real materials, detail at a maker's scale; a mark matches the tool that made it in design and size, the tool at its mark | 3aa.34 | LOOK: each hero object cropped close beside its inspo at the same size, the shot_seen line answering the six, a mark beside its tool; n/a with no product picture in the opening
R3aa.37 | The hero object fills a third of its frame, or a product step gets its own close frame beside the wide one, planned as two frames | 3aa.33 | LOOK: the hero's share of each still, the brief's close and wide frames; n/a with no product picture in the opening
R3aa.38 | Before any clip, Tzvi saw one sheet of the whole film as stills (each clip's start and end, laptop beside phone) and his yes is quoted in beats_seen | 3aa.35 | RUN: clipchain.py make (refuses without it); LOOK: the brief's beats_seen line; n/a with no film when:film
R3aa.39 | Words over the film are live text in the page, or a step's word inside the middle 80% of the phone film; every word whole at 390x844 | 3aa.36 | LOOK: a 390x844 screenshot of each chapter; n/a with no film when:film
R3ak.2 | Every scroll film has a scroll timeline: each chain.json step has a scroll line saying where in the scroll it starts and ends, what moves, and when its words come and go; no step's words show outside its scene | 3ak.2, 3aa.20 | LOOK: each step's scroll line against the opening at 20, 50 and 80 percent, laptop and phone; n/a with no film when:film
R3bb.1 | A choice (3ai.2): any small touch used comes from 3bb's list or the site's own references, is not one the site built before it used, and shows only true facts; a touch that is there for looks is named on the "- treatments:" line and counts as one of the three; no number is asked; n/a when none is used | 3bb, 3ai | LOOK: CONCEPT.md treatments line and each touch on the site
R3h.1 | The home page opens on a full-screen picture or film (at least 70% picture): the owner's strongest real photo, or the styled shot of it (3ag.1). It is an event from their own thing (a film, or an event built in code), proposed with the first build, never after | 3h.1, 3n | script: site OPENING (home page) plus LOOK to confirm it is an event, not a drift
R3n.2 | The peak (R5a.7), a moment only this business could have, driven by the visitor (scroll scene or a choice) | 3n.2, 5a.6 | LOOK: name it in one line and say why no other business could have it
R3n.3 | The visitor's choice changes the page (colour, hero, order), not just one picture | 3n.3, 3i.2 | LOOK that the hero itself changes (the script half is R3h.10)
R3n.5 | The one-sentence test, told to someone else and run on the first five seconds and the first full scroll: "you land and ___ happens" is about the business, not a decoration ("nothing", "the camera moves", "it fades in" fail) | 3n.5, 3n | LOOK: write the sentence; a decoration ("a cloud puffs") fails
R3g.15 | The opening is made for this business at full quality: never a flyer crop or low-resolution photo, and a generated setting is never presented as their real premises | 3g.15 | script: fits (no photo over 1.35x its size) plus LOOK
R3h.2 | A film opening goes from where the product comes from to their real product and the button, every step true | 3h.2 | LOOK: n/a if no film; walk the film when:film
R3h.3 | A film is full screen, crisp, drawn as sharp frames or near-lossless video at screen size, never shrunk, masked or in a column | 3h.1, 3h.4 | LOOK: n/a if no film; 1440x900 and 1920x1080 when:film
R3h.5 | A film's chapter lines are 2 to 6 words, small, at an edge, at most a third of the screen's height, on a soft edge shade only, never over the action | 3h.5, 3h.9 | script: readable, plus LOOK at every scene for what the words cover; n/a if no film when:film
R3h.7 | A film's seams are checked: each join compared, a jumping clip regenerated | 3h.7 | LOOK: frames either side of every join; n/a if no film when:film
R3h.8 | The section after a lit film changes the mood boldly | 3h.8 | LOOK: n/a if no film when:film
R3h.11 | Every film and generated still set is bright: middle third at least 33, whole frame at least 22, average at least 30; the subject is the brightest thing; viewed on a phone in daylight. Opening stills of a product on a ground that is dark on purpose are measured by check-light-pool instead (R3aa.33) | 3h.11, 3i.1, 3aa.33 | script: brightness.py on every film and still set (check-light-pool for the opening stills), plus LOOK on a phone screen
R3h.13 | One cause, one motion: the cause and its result are one clip, code pieces start on the cause frame and match the film's material, and the effect passes a 4 fps watch (no fall-then-fly, no pause, no blocks for flakes, no heap from nowhere, nothing wrong played backwards) | 3h.13, 3h.15, 3h.16 | LOOK: frames at 4 fps or more; n/a if no such effect
R3h.14 | The product stays recognisable through the whole effect; a moving camera never loses it; on a phone the frame widens if pieces travel past the crop | 3h.14 | LOOK: n/a if no film effect
R3h.18 | The film is physically possible: every object on screen is listed with where it comes from and where it goes (in frame, enters or leaves past an edge, cut from something seen); nothing appears, turns into something else or vanishes in a way that looks off at normal speed (something filling in naturally is fine: Tzvi, 26 Oct); list shown with the steps before generating | 3h.18 | LOOK: the object list in gen/<film>-brief.md, then every clip at 8 fps checked object by object; n/a if no generated film when:film
R3h.19 | Generate once, by choosing a physically possible story before generating (a better prompt only helps a little; a failed clip changes the story, not just the prompt): each clip's start and end frames hold the same objects (or they enter or leave past an edge), one kind of action per clip, clips chained by stills made and checked before any video, frame 1 / middle / last written in the brief first (no third roll: R3w.4) | 3h.19 | LOOK: the clip plan in gen/<film>-brief.md and the number of generations; n/a if no generated film when:film
R3h.17 | Words and film take turns: a giant name sits on plain ground, the film appears as letters part, the film moves aside before the headline arrives | 3h.17 | script: readable; n/a if the page does not use it when:film
R3x.5 | A following light is used only for a dark-world business, has an off button, sweeps once by itself on a phone and with reduced motion, and never dims the words or main button | 3x.5 | LOOK on laptop and phone; n/a if not used
R3z.2 | When the picked first screen (3aj.2) is layered, it has three layers: a real photo, the film or a soft shape of the business's colour at the back, the words and any card in the middle, the main button in front with the only soft shadow; n/a when it is not layered | 3z.2, 3aj.2 | LOOK: same screenshots
R3z.6 | The h1 or the line under it holds the words a customer searches for this business and its place, the search words named in its BLUEPRINT.md plan line | 3z.6 | LOOK: read the h1 against BLUEPRINT.md
R3ab.4 | A real rating sits on the first screen beside the headline or main button with its score, count and source; with no real rating nothing stands in its place | 3ab.4, 3b.2 | LOOK: first screen at laptop and phone; n/a with no real rating
R3u.5 | A home page with no scroll film: the first screen arrives in order (bar, headline, line, picture, button), about 1.5 s, once; all there without JS or with motion off | 3u.5 | script: check-arrival; n/a if the home page opens on a scroll film
R3u.6 | Depth on laptops: separate pieces on the first screen move at their own speeds with the scroll (near faster, far slower), laptops with a mouse only, still on phones and with motion off | 3u.6 | LOOK at 1440x900 scrolled 0 and 300 px, and on a phone; n/a if the first screen has no separate pieces
R3u.7 | At most one rotating word, in the headline, from the owner's real occasions or products; reads right with each; full list for screen readers; first word with motion off; not beside a film's moving words | 3u.7 | LOOK; n/a if none
R3w.1 | Every generated food shot has a real cause on screen (a hand, a spoon, gravity), one event of 2 to 4 s, and its end stays; nothing floats into place or appears, no smoke or flash wipes between shots; except in the opening film, where the owner's own ingredients may swirl and float round the product in advert style, marked in the brief (the product itself never changes, nothing pops in or out in the open) | 3w.1, 3w.2 | LOOK: the film's frame sheet (watched at 4+ fps under R3o.1); n/a without generated food
R3w.2 | Generated liquids and steam look real: sauces opaque and thick, no glassy drips or big glass bubbles, steam thin wisps lit from behind, never a cloud | 3w.3, 3w.4 | LOOK: frame sheet; n/a with no liquid or steam
R3w.3 | Generated food is lit from the side and behind with the camera side darker, never flat from the front; a pour or fall stays sharp when paused | 3w.4, 3w.6 | LOOK: frame sheet, pause the fastest moment; n/a without generated food
R3w.4 | The film's start and end pictures were right before any clip was made; each clip was made once at full quality (a draft only where get_cost showed it under a third of the price); simple motion (a growing crack, push-in, drift, holds) is done in code; a nearly-right clip is trimmed or dissolved from the still, not remade; the brief's Clip plan (stills by file, edges, same item, one change, credits, in code, trim) was written before the first clip and no clip was rolled a third time; two or more clips of a move not proven in docs/prompts/README.md waited for one checked test clip; every clip judged at 4+ fps | 3w.10 | LOOK: gen/ report or the generation log; n/a with no generated film when:film
R3w.5 | No bite, chew or tear is shown in motion unless Tzvi approved that take; otherwise the film cuts to the result | 3w.12 | LOOK; n/a if the film has none when:film
R3w.6 | A scroll film's scrub ends where the clip's motion ends (check-clip's figure), the last hold is short, and its last frame is the picture the next section shows | 3w.13, 3w.14 | LOOK: scroll the film's end on a laptop; n/a with no scroll film when:film
R3w.7 | Generated places and materials look photographed: no dune-smooth hills, model villages, stones in tidy equal rows or flat soft light, checked at full size beside a real photograph of that place or material before any clip | 3w.15 | LOOK: full-size crop beside the real photograph named in the brief's Looks real section; n/a with no generated place or material

## 3. Sections and worlds

R3.12 | Sections every page has: a dramatic hero, a features section (one scannable item per product or service with price and what is included), a call-to-action section of its own near the end with the proof beside the button | 3 (cont.) 1 to 3 | LOOK
R3g.17 | One study a build (its sources: R3aa.7), with a fresh search of its own only for the first screen, the showpiece and the product card; every other piece from the kit or the effects library with its source named; nothing reused from the last two pages; each effect has a reason (says what a control does) | 3g.17, 3c.1, 0b.4 | script: concept (every effect has "from") and prints (effects), plus LOOK at the sources
R3g.19 | Shops (food-shop, fashion-shop): the main buttons are in the product's own colour, taken from its photo (meta product-colour with data-from, in BRAND.md), text 4.5:1 on it, and each button stands out 3:1 from what is behind it; n/a for other categories | 3g.19, 3g.3 | script: check-button-colour
R0b.15 | The opening ideas came from the saved sources (two pictures from two sources each, opened by the builder, named in REFERENCES.md) and none is a kind of event another site uses; the chosen kind is in scrollcraft/motions.json | 0b.4 | script: check-ideas (also run by concept)
R3c.2 | No AI default look: not cream + serif + one italic word (unless their brand), no default font, purple or two-colour gradient, exactly three identical cards, frosted glass used everywhere, default "premium" palette (grounds: R3ag.3) | 3c.2, 3g.2, 5b.4 | LOOK: whole page at laptop width
R3g.3 | The accent colour is used for the main button only; prices and everything else are in the main text colour, prices bold and large; at most one emphasised word per screen, set apart by weight or style in the text colour | 3g.3, 3e.10, 5.5 | LOOK: every screen position while scrolling; computed colour of every price
R3g.7 | At most one closing signature (giant cropped name, or one playful moment in the footer/404), never in the way of the order path | 3g.7 | LOOK: footer and 404
R3g.11 | Fonts come from the approved Latin + Hebrew list, licence checked | 3g.11 | LOOK: faces in site.css against `reference/design-rules.md`
R3p.3 | Not alike: no heading face shared with another site, no shared body face plus script, no two brand colours alike, design different on at least 4 of 6, effects overlap at most 2 points | 3p.2, 3p.3, 3p.4 | script: prints
R3p.5 | One small touch only this business would have, from their product, tagline or craft; when it is something seen it is the first of the three decorations and is written first on the "- treatments:" line (3ai.2) | 3p.5, 3ai | script: concept (the `- touch:` line) plus LOOK that it works and is on the treatments line
R3q.1 | CONCEPT.md is complete: which idea was chosen and why (the ideas are in IDEAS.md), the five wow answers, an Effects line per kind, the "Not alike" line (the first screens, avoids, board and page plan lines: R3aj.2, R3aj.3, R3aj.8) | 3q | script: concept
R5a.7 | One peak per page, and at most one held scroll section that is it (R3ad.1's two signature sections are a different thing); the ending resolves on the action; not carried over from another business | 5a.6, 5a.7, 9, 3 signature | LOOK: name the one signature and the one peak
R9.1 | The page's signature section is used only when their own photos or items support it; a page without the right material stays still (the automatic page builder; a hand-built site follows 3f.2) | 9 | LOOK
R3f.2 | The effect budget is written in CONCEPT.md and ticked on captured frames: one signature moment (held where it fits 1280x650, otherwise playing as the page scrolls), the opening's arrival, the five moments of the motion line (3e.16c) and any picked treatment that moves; no number of accents is asked | 3f.2, 3ai | LOOK: CONCEPT.md list against frames
R3m.1 | A gallery place on every designed page (`data-mir-gallery` with template), and priced products inside `data-mir-catalog` with `data-mir-list`, group and item templates | 3m.1, 3m.2, 8 | LOOK: grep the html
R3m.3 | Details the owner changes (hours, areas and fees, guarantee, FAQ, reviews) sit in fixed places with length limits, never free text boxes | 3m.3 | LOOK
R3k.1 | The site is pages by kind of business; the menu and the order are ONE page (the Shop, or Book); old Menu/Order addresses forward to it | 3k.1 | LOOK: file list and addresses
R3k.2 | The menu bar (the same on every page: R3v.2) has name to Home, pages, the one Order/Book button with basket count, `aria-current="page"`; on a phone it folds into a Menu button with Close that closes on Escape or a link tap | 3k.2, 5b.2 | LOOK: every page, phone menu opened
R3k.4 | Shared `site.css` and `site.js` serve every page; a page-section class name (`.open`, `.in`) is never reused for a shared part's state | 3k.4 | LOOK: grep
R8a.1 | Nothing left over from 21st or generated components: no demo headline, name, review, star count, statistic, logo wall or stock photo; no network calls, tracking or new script tags; restyled in the business's tokens | 8a.2, 8a.3, 8a.5 | LOOK: view source for external script/img hosts; read every text
R3b.4 | With few photos, facts carry the page (offers, key facts), nothing padded; for a place, hours and where come before the description | 3b.4, 3b.5 | LOOK
R3c.3 | Proof sits where the worry is: each worry the owner named is answered beside the button or price it belongs to; no wall of one-line reviews | 3c.3, 3s.13 | LOOK
R3c.8 | If the owner told us what happens after the order or booking, the page and tracking page say it first | 3c.8 | LOOK; n/a if not told
R3e.10 | Cards have one reading order (name largest, one emphasised fact, usually the price in the main text colour, bold and large, the rest lighter), big photos; long names truncate; an icon on a photo sits on a solid circle or gradient | 3e.10, 3e.11 | script: site ALIGN (name at least 1.25x its line) plus LOOK at the longest name
R3e.14 | One body family in up to three weights and text sizes from the one scale of 3x.13; spacing on a 4 px grid, related close, unrelated apart | 3e.13, 3e.14 | LOOK: list computed font sizes and weights
R3c.9 | One quiet system: one corner radius for images and buttons, one icon set (lucide), one soft shadow (3s.3: about 3 px down, 30 px blur, no spread, tinted with the background or brand colour, never black), no two-colour gradients, no decorative arrows or outlines | 3c.9, 3e.15, 3s.3 | LOOK: list radii, shadows and icon sources
R3s.4 | One left edge: headings, text and buttons line up on the same margin | 3s.4 | script: site ALIGN
R3s.6 | Controls that do the same job look the same (height, corner, style) | 3s.6 | script: site ALIGN
R3s.7 | Buttons in sentence case, pale dividers, no "Price:" style labels, body lines 1.5 to 1.6 apart, contrast never lowered to look soft | 3s.7 | LOOK: computed line-height on body text
R3s.9 | One colour per meaning everywhere (the kosher tag looks the same on every item) | 3s.9 | LOOK
R3s.12 | The maker and their real work come right after the opening (or, when a film flows into the shop, 3aa.11, right after the shop), with at least one real photo of the product in use or a real setting | 3s.12, 3c.4 | LOOK
R3s.14 | Real numbers shown big (three times the body size) with a one-line label, only numbers the owner gave | 3s.14 | LOOK
R3s.11 | One true sentence beside the price says why it costs that (handmade, the ingredient, the time) | 3s.11 | LOOK: price on the Shop
R5b.6 | No scroll cues, no "01/06" counters, no label above every section | 5b.6, 9 | LOOK
R3.13 | Structure: no doubled contact, facts or gallery; no two dividers in a row, no ending on one; only their own photos that exist; a photo gallery has at least 3 | 3 structure, images | LOOK
R3a.1 | The page was rendered as a visitor meets it (the six sizes of 3p.6, each language, normal and reduced motion), every screen looked at, a scroll page walked at several positions per section, every payoff checked at its start and finish on a phone and laptop | 3a.1 to 3a.5, 3a | LOOK: write which sizes and states you walked
R3r.2 | Someone who did not build the page used it against `docs/page-review-checklist.md`, the builder fixed every FAIL and the reviewer looked again | 3r.2 | LOOK: note the reviewer and the result
R3g.12 | A real test went through every form and order button (to a test business, never the owner's live inbox) before the owner saw it | 3g.12 | LOOK: say what was ordered and what arrived
R0b.12 | The business's pages-list preview clip shows the current version of the page | 0b.12 (skill) | script: `node scripts/check-showcase-previews.mjs`; n/a before publishing
R3x.1 | A product to turn is made from the owner's photo through the API and compared beside it; its dots (at most four, 44 px) say only the owner's facts; buttons turn it too; it loads after the page and is their photo with no script or reduced motion | 3x.1 | LOOK: the model beside the photo, drag and swipe it; n/a if not used
R3x.2 | A counted number is a real figure from the record, counts once, ends exact, and is in the page text so it shows with no script or reduced motion | 3x.2 | LOOK; n/a if no number counts
R3x.3 | Tabs for sizes or packages change one panel in place: picture, price and facts stay in the same spot | 3x.3, 3s.27 | LOOK: switch every tab; n/a with no tabs
R3x.4 | With two or more sizes or packages, each is a card with its picture, price and the same measures in the same order | 3x.4 | LOOK; n/a with one size and no packages
R3x.11 | A product to turn passed the suitability check, was made from a grey-ground source of the owner's photo as two candidates reviewed from four angles, has two or three light buttons named for the business, and keeps touch-action pan-y on a phone | 3x.11 | LOOK: the review sheet and a phone swipe; n/a if not used
R3z.1 | A choice (3ai.2): when picked, one card the visitor would use (open slots, order card, price from, facts or a review) hangs a third to a half over the edge of the next section on the home page, the only thing that crosses an edge; on a phone it is whole and readable; n/a when not picked | 3z.1, 3ai | LOOK: laptop and phone screenshots of the edge
R3z.5 | A site on a dark ground has one light section (questions, prices or how ordering works) joined by a clean edge, not a fade | 3z.5 | LOOK; n/a on a light site
R3ab.1 | Every h1 to h3 says what the visitor gets on its own, never only a section label ("How it works", "Our services", "Why choose us" and their Hebrew); "Questions" and contact headings allowed | 3ab.1 | script: `node scripts/check-headings.mjs <urls>`
R3ab.2 | Real reviews are stacked and fully shown on a phone, never in a swiping row, moving ribbon or fold-out | 3ab.2 | script: `node scripts/check-reviews-open.mjs <urls>`; n/a with no reviews
R3ab.3 | Each review shows the first name the owner may show and where it was left (with a link when the source has one), a photo only with permission; a press mention is the outlet's own sentence, never a bare logo | 3ab.3 | LOOK: read every review; n/a with no reviews
R3ad.4 | Planned before any layout: each home section named for the business's own things, from its category in docs/inspo/awwwards-anatomy-2026-10-22 with the real site it follows, on a "- sections:" line in CONCEPT.md "## Body"; no slot names ("How it works", "Gallery", "About") | 3ad.4, 3t | LOOK: CONCEPT.md ## Body against the home page
R3ad.1 | At least two sections after the opening take a form only this business could have, shaped by its own data or main task (not a card grid in new colours), each on a "- signature:" line (its #id, what the visitor does or sees, and from: what data or task) in CONCEPT.md "## Body"; the showpiece (R3ah.5) may be one of the two | 3ad.1, 3ah.5 | script: `node scripts/check-signature-body.mjs <build>` plus LOOK that each is this business's own
R3ad.2 | The menu bar, steps and closing band are written for this site, not the starter's markup in new colours (60% or more of a part's classed elements shared with a live page fails) | 3ad.2, 3p.1 | script: `node scripts/check-body-alike.mjs <build>`
R3ad.3 | The home page has a rhythm after the opening: two or more changes of ground, one headline at least 1.6x the others, one edge-to-edge picture or film or a collage of different sizes | 3ad.3, 3v.6 | script: `node scripts/check-rhythm.mjs <urls>`
R3ae.1 | A choice (3ai.2): when picked on the "- treatments:" line, one of the business's own pictures, films or objects, marked data-cross, sits across the line between two neighbouring home sections, 48 px or more into each; n/a when not picked | 3ae.1, 3ai | script: `node scripts/check-seams.mjs <urls>` (CROSS, judged when the page has data-cross)
R3ae.2 | A choice (3ai.2): when picked, one object of the business's own, marked data-travel and planned on a "- travels:" line in CONCEPT.md "## Body", stays in view for a screen and a half of scroll and reaches another section, never covering words; n/a when not picked | 3ae.2, 3h.25, 3ai | script: `node scripts/check-seams.mjs <urls>` (TRAVEL, judged when the page has data-travel) plus LOOK that it moves well
R3af.1 | A choice (3ai.2): when picked, one drawn mark taken from the business's own logo or product (or a mascot drawn from them) appears in three or more parts of the site doing a job (bullets, pointer, chosen state, dividers, confirmation), planned on a "- mark:" line in CONCEPT.md "## Body"; never a stock icon set; n/a when not picked | 3af.1, 3ai | LOOK: the mark in each place listed on the "- mark:" line, laptop and phone
R3af.2 | Optional: owners are not asked for a note; when an owner offers a short note in their own words and a photo, it is signed with their name beside their real photos, planned on a "- owner:" line; never written for them, not a decoration | 3af.2, 2 | LOOK: the note's words against what the owner sent; n/a when none was offered
R3af.3 | A choice (3ai.2): when picked, and the site has four or more photos of their own work, one set is laid loose (tilted, overlapping, labelled by hand) and can be dragged or tapped to flip to what it is and its price; a tap is enough on a phone, still under reduced motion, planned on a "- loose:" line; n/a when not picked | 3af.3, 3s, 3ai | LOOK: tap and drag at laptop and phone, reduced motion on
R3af.4 | A choice (3ai.2): when picked, and there are three or more kinds, styles or flavours, each is on its own card in its own colour from that product, with its own cut-out picture and one line of character, planned on a "- cards:" line; n/a when not picked. Whatever is picked, kinds are never a grey list of names | 3af.4, 3g.19, 3ai | LOOK: the cards against the "- cards:" line
R3ag.1 | Product photos look shot for a shop: one plain ground, one soft light, no foil, counter, hand or flash; owner phone photos re-lit with relight_photo.py, each checked beside the original with product-match-sheet.py, all to the same ground | 3ag.1, 3c.12 | LOOK: the photo sheet beside the originals
R3ag.2 | Every product sold with its price is a card led by its photo, 200 px or wider at a laptop, never a small thumbnail beside a list | 3ag.2 | script: `node scripts/check-look.mjs <home url>` (SMALL)
R3ag.3 | The home page's sections use two grounds taking turns, three at most | 3ag.3, 3ad.3 | script: `node scripts/check-look.mjs <home url>` (GROUNDS)
R3ag.4 | The opening photo fills the screen (3h.1) with the product whole, extended on its plain side, and the words stand on that plain ground, never on a panel over the product | 3ag.4, 3h.1, 3c.12 | LOOK: 1366x800 and 390x844
R3ag.5 | Every section headline is one size; the only other size is 3ad.3's one jump. A small label above a headline is used only where it adds a fact the headline lacks (the occasion, the place), in plain small type, never on every section (5b.6) | 3ag.5, 5b.6 | script: `node scripts/check-look.mjs <home url>` (HEADINGS) + LOOK: count the labels
R3ag.6 | Before review, compare.jpg puts screens.jpg beside two top sites of the same category, at least one a live shipped site named by its address, and REFERENCES.md has a ## Compared part naming each difference and what changed | 3ag.6 | script: `node scripts/check-compared.mjs <build>` (LIVE)
R3ah.1 | The first screen has one big headline with a feeling, the offers named in the line directly under it, and one main button, on one photo; no other text of 28 px or more | 3ah.1, 3g.13, 3g.18 | script: `node scripts/check-five.mjs <page urls>` (OPENING) + check-says-offer
R3ah.8 | The opening is dramatic and premium, as Tova's, and opens on an event (one wow as it arrives, under 2 s, once, still under reduced motion); its type is chosen per business (a staged side-lit product, the film, a light reveal, a split opening, layered parallax, live art behind the words on the plain side with the photo keeping its 70%), never one look for every site | 3ah.8, 3al.7, 3t | LOOK: 1366x800 and 390x844 + check-arrival
R3ah.2 | Every product card is led by its photo edge to edge, then name, price and one short line (16 words at most besides them); choices in the item's sheet; a 3af.4 colour card's cut-out spans the card | 3ah.2, 3af.4, 3l.3 | script: `node scripts/check-five.mjs <page urls>` (CARDS)
R3ah.3 | A page selling four or more products opens on pictures (a third of the laptop's first screen or more), every product photo 240 px wide or more | 3ah.3 | script: `node scripts/check-five.mjs <page urls>` (SHOPTOP)
R3ah.4 | Paragraphs, product names and prices are 16 px or more at a laptop | 3ah.4 | script: `node scripts/check-five.mjs <page urls>` (TEXT)
R3ah.5 | One showpiece section the visitor uses, adapted from a top site of the category, in CONCEPT.md as - showpiece: ... (from: ...), working by tap on a phone | 3ah.5 | script: `node scripts/check-compared.mjs <build>` (SHOWPIECE) + LOOK
R3ah.6 | Every tier and product priced in the listings can be ordered on the site at that price, or is in not-sold.txt with why | 3ah.6 | script: `node scripts/check-listing-prices.mjs <build>`
R3ah.7 | REFERENCES.md has ## Why they are a 5 (five lines or more, each with how this site does it) before any idea; the rating itself is R3aj.4's | 3ah.7 | script: `node scripts/check-compared.mjs <build>` (NOFIVE)
R3ai.1 | Three decorations at most beyond photos, grounds and type, the one small touch (3p.5) first among them, picked from the menu of 3ai.2 and the site's references and listed on CONCEPT.md's - treatments: line; a fourth only with (Tzvi OK, date) | 3ai | script: `node scripts/check-compared.mjs <build>` (TREATMENTS) + LOOK
R3aj.1 | Each REFERENCES.md picture an idea cites says Take: and Skip: | 3aj.1 | script: `node scripts/check-ideas.mjs <build>`
R3aj.2 | Three first screens as plain HTML, the same words, fonts and photos, each a different opening type that fits the business (3ah.8), shown side by side; Tzvi's pick quoted on CONCEPT.md's - first screens: line | 3aj.2, 3ah.8 | script: `node scripts/check-concept.mjs <build>` (First screens)
R3aj.3 | docs/category-mistakes.md read for the business's kind before any idea; CONCEPT.md's - avoids: line says how | 3aj.3 | script: `node scripts/check-concept.mjs <build>` (Avoids)
R3aj.4 | Two fresh judges, given judges.mjs --brief (the look, never reviews), score seven areas with wow beside compare.jpg and the inspo; median per area plus Tzvi's calibration is 4 or more, no area under 3.5, and most judges' Remember: line names something on the first screen (from 28 Nov 2026) | 3aj.4 | script: `node scripts/judges.mjs <build>` (in check-build and publish-page)
R3aj.5 | Each opening still's colour measured against its inspo (inspo-beside.py) and quoted in shot_seen | 3aj.5 | RUN: scripts/inspo-beside.py; LOOK: the shot_seen line; n/a with no product picture in the opening
R3aj.6 | FEEDBACK.md holds Tzvi's exact corrections; none open, each done one with a proof file | 3aj.6 | script: `node scripts/judges.mjs <build>` (in check-build and publish-page)
R3aj.7 | Focus never under a sticky bar, toggles are real checkboxes or switches, prices in tabular digits | 3aj.7 | script: `node scripts/check-keyboard.mjs <page urls>`
R3aj.8 | One design board a build: gen/board/index.html published as one artifact, its link on CONCEPT.md's - board: line, and Tzvi's yes to the grey-box page plan quoted on the - page plan: line before the real site is built | 3aj.8 | script: `node scripts/check-concept.mjs <build>` (Board, Page plan)
R3aj.9 | Every file the site's gen/build.py writes is what it writes now: changes made in the source, then rebuilt | 3aj.9 | script: `node scripts/check-built.mjs <build>` (in check-build)
R3aj.10 | The three first screens and the grey-box page were each judged by two fresh judges before Tzvi saw them; gen/board/judged.md's newest judging rates 4 or more | 3aj.10 | script: `node scripts/check-concept.mjs <build>` (Judged)
R3aj.11 | Each picture with words on it was planned around where the words sit (a quiet area or their own panel), named on CONCEPT.md's - words on pictures: line; no shade hides its light | 3aj.11 | script: `node scripts/check-concept.mjs <build>` (Words on pictures)
R3aj.12 | The showpiece was drawn full size, with its motion, in the grey-box page the judges scored | 3aj.12 | look: gen/board/judged.md names the showpiece
R3aj.13 | The reviewer was given Tzvi's quoted yeses and the every-site parts; nothing he chose is failed for being chosen | 3aj.13 | look: review.md writes "PASS (Tzvi chose: ...)" where it applies
R3aj.14 | Each first screen's photo was measured for light beside the two top sites' before Tzvi picked, and the finished first screen (words and shade on it) passes check-screen-light, not DIM or FLAT | 3aj.14 | script: `node scripts/check-concept.mjs <build>` (Light) + `node scripts/check-screen-light.mjs <url> <ref> <ref>`
R3aj.15 | The signature idea returns at least twice through the page in a small form (divider, steps line, footer rule) | 3aj.15 | script: `node scripts/check-concept.mjs <build>` (Thread)
R3aj.16 | Every structure note from the page-plan judging was fixed in the grey-box page, each listed with its fix | 3aj.16 | look: gen/board/judged.md "- fixed:" lines
R3aj.17 | Each first screen's photo on a plain ground was checked for a direction of light (ground spread), and an EVEN one re-lit or kept even with the reason | 3aj.17 | script: `node scripts/check-concept.mjs <build>` (Light)
R3aj.18 | Each fix to the first screen or a section judged under 3.5 was chosen from two or three versions ranked side by side | 3aj.18 | look: gen/board/judged.md "## Versions" with "Best:"
R3aj.19 | The owner's flat main photo, in every first screen, was upgraded once through scripts/hf.py before the board and used by all three | 3aj.19 | look: CONCEPT.md - light: names the re-lit file; docs/higgsfield-log.jsonl
R3aj.20 | The three first screens each declare layout, ground, photo, type and event, and every pair differs on at least three | 3aj.20 | script: `node scripts/check-three-apart.mjs <build>`
R3aj.21 | No judged first screen holds a stand-in: a clip's key frame is a still, a code event is built as it runs | 3aj.21 | script: `node scripts/check-three-apart.mjs <build>` (PLACEHOLDER)
R3aj.22 | The strongest ideas were scored on paper by a fresh judge before they were built | 3aj.22 | script: `node scripts/check-concept.mjs <build>` (Paper)
R3aj.23 | CONCEPT.md names the product's weakest-looking item and how the ideas keep it from leading | 3aj.23 | script: `node scripts/check-concept.mjs <build>` (Weakest)
R3aj.24 | Judging stopped on a split only with every screen 3.5 or more, a - split: line and the split shown to Tzvi | 3aj.24 | script: `node scripts/check-concept.mjs <build>` (Judged)
R3aj.25 | The owner was asked for a short phone video of their hand giving the product over or using it | 3aj.25 | look: message-to-owner.md
R3aj.26 | The two top sites and our three first screens were scored blind before fixing toward 4 | 3aj.26 | script: `node scripts/check-concept.mjs <build>` (Calibration)
R3aj.27 | A mix of first screens was scored on paper beside its parents before it was built | 3aj.27 | look: gen/board/judged.md ## Ideas on paper
R3aj.28 | A film site asked how phones get the film with the first board, the answer quoted | 3aj.28 | script: `node scripts/check-concept.mjs <build>` (Phones)
R3aj.29 | After two site rounds in a row at the same Rating under 4, Tzvi was asked before a third, with a - plateau: line | 3aj.29 | look: gen/board/judged.md and the chat
R3aj.30 | A version went in only with light and wow above the page's last judged medians | 3aj.30 | script: `node scripts/check-concept.mjs <build>` (Versions)
R3aj.31 | A service business with no photos of its own had a photo plan whose first picture shows a person at work or a finished result | 3aj.31 | look: CONCEPT.md - photo plan:
R3aj.32 | The playbook's top lessons went to the ideas writer, CONCEPT.md answers each with a - lesson <id>: line, and the site's judgings were logged with judge-lessons.mjs --add | 3aj.32 | script: `node scripts/check-concept.mjs <build>` (Lessons)
R3aj.33 | The page plan, with the owner's real photos, was judged on paper by two fresh judges given judge-lessons.mjs --brief-plan before it was built | 3aj.33 | script: `node scripts/check-concept.mjs <build>` (Plan)
R3aj.34 | Each option shown to Tzvi carried the judges' notes beside it, in - judges want: lines written before his pick | 3aj.34 | script: `node scripts/check-concept.mjs <build>` (Wants)
R3ak.1 | A choice (3ai.2): when picked, live art drawn in code behind the words is seeded from the business's name, uses only the site's colours, bends round the pointer on mouse devices only, has fewer lines on a phone, holds still under reduced motion, is aria-hidden and is never on the product photo, prices or order form; n/a when not picked | 3ak.1, 3ai | LOOK: laptop and phone, reduced motion on, plus script: readable for the words over it
R3al.1 | Each clip's end still (made first: R3aa.27) names in its prompt the room for the words; a clip where only light, smoke or steam moves says "static locked-off camera, nothing moves except the light" | 3al.1 | LOOK: each clip's end still and its prompt in the brief; n/a with no film when:film
R3al.2 | The scroll film lands softly: the playback rate eases down onto a sharp resting frame with no motion blur, never a hard stop or a pause that reads as a freeze | 3al.2 | LOOK: the opening scrolled to its end, laptop and phone, the frame it holds; n/a with no film when:film
R3al.3 | Every played clip has no sound track (its poster: R3s.24), a smaller phone version, WebM with an MP4 fallback where the starter plays a file; the headline stays real HTML text | 3al.3 | LOOK: the network panel, laptop and phone, and the page with video off; n/a with no film when:film
R3al.4 | CONCEPT.md's - motion: line gives each moment its duration, distance or scale and stagger, says which step waits until the previous one has settled, and names alignments in pixels | 3al.4, 3e.16c | script: `node scripts/check-compared.mjs <build>` (MOTION: three numbers with s, ms, px or %) + LOOK
R3al.5 | Each scroll-tied effect was planned as three pictures on the design board, start, midpoint and end, before it was built | 3al.5 | LOOK: the three pictures beside the effect scrolled to 0, 50 and 100 percent; n/a with no scroll-tied effect
R3al.6 | BRAND.md has an ## Image style paragraph (light, colour, mood, three colours given to three named objects) pasted at the end of every image prompt; one image model per set of pictures; one change per edit | 3al.6, 3x.7 | LOOK: the paragraph in BRAND.md and at the end of each prompt in the brief; n/a with no generated picture
R3al.7 | A split opening, branching hero, layered parallax, video-to-layers handoff, panel wipe, light switch or cursor flashlight, custom cursor, photo sphere or made by hand is used only when picked on the - treatments: line, counted in 3ai's three and fitting the category (3t); the light switch and flashlight only for a business whose story is light or mood; n/a when none is used | 3al.7, 3ai, 3t | LOOK: CONCEPT.md treatments line against the site + script: `node scripts/check-compared.mjs <build>` (TREATMENTS)
R3al.8 | An intro (a screen shown before the page; not the opening's arrival, a film's first event or a phone opening's clock, which play on every visit) plays on the first visit only and lasts a few seconds; no intro or reveal on an information page (menu, prices, shop) (parallax on phones: R3a.5) | 3al.8, 3ac, 3ai | LOOK: a second visit, the shop and menu pages, and a phone
R3al.9 | Before each risky change the builder wrote back what it understood; each section was built from its own reference picture, still first, motion second | 3al.9 | LOOK: the build's notes
R3am.1 | Each clip whose camera travels (a fly-through, an orbit, a push through an opening) had a grey-shape camera rough (gen/board/rough-<step>.mp4) made before it was paid for, its prompt written second by second from the rough and the rough shown on part D of the board | 3am.1, 3aj.8, 3al.4 | LOOK: the rough beside the clip and its step in gen/chain.json; n/a when no clip's camera travels when:film
R3am.2 | When a film plays behind feature words, the subject stands on one half and the words on the other, crossing for the next feature; each step's end still names the half left clear | 3am.2, 3al.1 | LOOK: the opening scrolled to each feature, laptop and phone; n/a with no feature words over a film when:film
R3am.3 | The picked first screen and the part C home page loaded the tweaks panel (gen/board/tweaks.js) for Tzvi, and any values he sent back are in site.css | 3am.3, 3aj.8 | LOOK: the panel on the picked first screen
R3am.4 | A labelled exploded view, a card that grows into the next film, a paper-cut scene in code or a two-axis chooser is used only when picked (treatments line, or a signature line for the chooser), with every label and map place from the owner's own words, never on prices, order controls or the shop and menu pages; n/a when none is used | 3am.4, 3ai, 3ak.4, 3al.8 | LOOK: CONCEPT.md treatments and signature lines against the site + script: `node scripts/check-compared.mjs <build>` (TREATMENTS)
R3am.5 | When the site shows our own reviews (an option), reviews.js fills #our-reviews from the API; a review after a real site order shows "Ordered:" with item names only and "Order this" fills the basket; nothing guessed for other reviews; the section stays hidden with no review | 3am.5, 3 (cont.) 5 | LOOK: the section with the API on and off, laptop and phone; n/a when the site shows no reviews of ours
R3am.6 | A shop or order page that ends in WhatsApp loads qr.js before shop.js; after Send, a laptop sees a scannable QR of the same message, a phone never does, none over 1,500 characters | 3am.6 | LOOK: a test order sent on a laptop, the code scanned with a phone; n/a with no WhatsApp order page
R3an.1 | The wheel scrolls with weight on a laptop: the starter's site.js block is kept (html data-smooth="on"), off on touch and reduced motion, and the scroll film still passes | 3an.1 | script: `node scripts/check-award-body.mjs <urls>` (SMOOTH)
R3an.2 | No row of three or more equal boxes for facts or steps, and no grid of six or more equal photo tiles; facts and steps are ruled rows, a band or one per screen, past work a collage; product cards with a price or Add stay equal | 3an.2 | script: `node scripts/check-award-body.mjs <urls>` (BOXES)
R3an.3 | When picked (treatments line), the next section slides over the last (data-over): a sheet with a rounded top or stacked full-screen product panels; a plain stack on a phone | 3an.3, 3ai.2 | LOOK: scrolled slowly on a laptop and a phone; n/a: not picked (treatments)
R3an.4 | At most one strip moves by itself, marked data-strip, of real facts only, slow, paused on hover or focus, still with reduced motion, named on the treatments line | 3an.4, 8a.4 | script: `node scripts/check-award-body.mjs <urls>` (STRIP)
R3an.5 | A home page opening on a film arrives in steps within 2 s before any scroll: the film's first picture fades in and settles, then on a laptop the headline and line rise in (on a phone the words wait for the film, 3h.25), once, still with reduced motion; no loader or counter | 3an.5 | script: `node scripts/check-film-arrival.mjs <urls>` (STILL, LATE); n/a if the home page opens without a film (check-arrival)
R3an.6 | The section after the scroll film (data-over) slides up over the film's last picture on a laptop, never a plain cut; a plain stack on a phone and with reduced motion | 3an.6 | script: `node scripts/check-film-arrival.mjs <urls>` (CUT); n/a if the home page has no scroll film
R3an.7 | When picked (treatments line), the page lifts off its footer (.foot data-lift after main) holding the closing name, laptop only | 3an.7, 3ai.2 | LOOK: scrolled to the end on a laptop and a phone; n/a: not picked (treatments)
R3an.8 | When picked (treatments line), the opening photo shrinks into a framed picture on the next ground as the story writes in beside it; laptop only | 3an.8, 3ai.2 | LOOK: scrolled slowly on a laptop and a phone; n/a: not picked (treatments)
R3an.9 | When picked (treatments line), each product line (3 to 6) is a full-screen panel in its own product colour, same photo, name big, price and Add, wiping up over the last; stacked on a phone | 3an.9, 3ai.2 | LOOK: scrolled slowly on a laptop and a phone; n/a: not picked (treatments)
R3an.10 | When picked (treatments line), the same giant name opens and closes the page, same size, face and colour; the offer headline stays on the first screen | 3an.10, 3ai.2 | LOOK: scrolled slowly on a laptop and a phone; n/a: not picked (treatments)
R3an.11 | When picked (treatments line), a small mark of the business appears one by one down the margin as the visitor scrolls, never over words or photos, laptop only, gone with reduced motion | 3an.11, 3ai.2, 3ae | scripts/check-award-body.mjs (TRAIL); LOOK: scrolled slowly on a laptop; n/a: not picked (treatments)
R3ao.1 | When picked (treatments line), one device of the business's own advances a step a section, every step real, and its last step is the call to action; after the film when there is one, the same on a phone | 3ao.1, 3ai.2 | LOOK: scrolled slowly on a laptop and a phone, each step read against the listing; n/a: not picked (treatments)
R3ao.2 | The film's key moment is three stills A, B and C on part D of the board, Tzvi's pick tagged IN FILM, the others kept; part D gives each clip its words on screen and its sound | 3ao.2 | LOOK: gen/board part D, the pick quoted; n/a for a site with no generated film when:film
R3u.8 | A tilted label over headings, if used, is this site's own shape from its world and in fingerprints.json, never another site's | 3u.8 | LOOK: its "label" in fingerprints.json differs from every other site's; n/a if none
R3u.9 | Questions are rounded cards on `<details>`, "+" in an accent circle turning into "x", the answer opening smoothly inside the card | 3u.9 | LOOK: open two on a phone; n/a if no questions section
R3u.10 | A business with two or more places has its list beside a map in the site's colours with numbered pins, the map held on a laptop and above the list on a phone | 3u.10 | LOOK; n/a with one place or none

## 4. Photos and media

R8.1 | A set of images shown side by side (category tiles, product grids, size or flavour photos, thumbnails) reads as one shoot: same camera angle, same light from the same side, same plain background, subject at the same size and crop | 8 (first paragraph) | LOOK: put every row/grid/picker of pictures on one contact sheet at the rendered size and compare angle, light, background and crop; redo any that breaks the set
R8.6 | Every main product picture (a product card when it is a styled shot, 3ag.1; a shop-ready or re-lit card photo stays on its plain ground) is a product hero shot: one product large and sharp, eye level, slightly turned, on a plinth from its own world, its own real ingredients round it, one colour story, one warm light, still or mid-air (not both); the product is exactly theirs | 8 (The product hero shot) | LOOK: each hero, size, flavour and card photo against the eight points; compare the product with the owner's original photo piece by piece
R8.8 | Each product picture in a set is a full scene: two to four props from the business's world, never one lonely prop; plinth, props and product in the same places and height on every card, a bigger size bigger on the same plinth; one layout sketch for the set | 8 (hero shot 9) | LOOK: the set side by side at one size
R8.9 | The owner's photo goes only on the size or item it shows; asked which one when they did not say | 8 (hero shot 10) | LOOK
R8.7 | Every paid generation had a gen/<name>-brief.md first: a close crop of the one item, its traits written from the crop and kept, only the camera, light or setting changed, no idealising words, still before video, result compared beside their photo before showing | 8 (right the first time) | LOOK: the brief and the side-by-side; n/a if nothing was generated
R8.2 | The set came from the owner's own matching photos first; else the whole set generated in one pass from one style preamble (product pictures are edited from their own photo, never made again from words alone); stock only from one photographer's matching series; no cut-outs mixed from many photos | 8 (first paragraphs), 3h.12 | LOOK: sources of every image in the set
R3p.7 | Similar items are shown the same way: if one flavour's thumbnail is one jar, every flavour's is one jar; a list where pointing at an item changes a big photo does so for every item | 3p.7, 3r | LOOK: hover/tap every item
R3p.8 | Optional: if the site's touch lives on its buttons, every button doing that job carries it in the same shape, small, moving only when pointed at or pressed, words still readable, reduced motion respected; n/a when the touch is elsewhere | 3p.8 | LOOK: point at and press every order button on a phone and a laptop
R3h.12 | One look per product everywhere: film frame, close-up, picker, tile, card and order form show the same object, cut or edited from one master; a name with unknown look gets no picture | 3h.12 | LOOK: all appearances of each item on one sheet; two that could pass for different products fail
R3h.10 | Choosing an option changes its picture, words and button; one photo per option, from one shoot, sharp at the size shown | 3h.10, 3i.2, 3s.15 | script: motion plus LOOK at every option
R3g.14 | One colour grade across every image and clip on the page | 3g.14 | LOOK: all images on one sheet
R3o.1 | Generated food in motion appears only in the full-screen opening film (advert style, checked frame by frame at 4 fps or more: no food from nowhere, no glass or neon look, pieces never fade or vanish); everywhere else on the page food is the owner's real photo; outside the film generate only scenery, light, steam or a plain drawing | 3o.1, 3h.13 to 3h.16, 8 | LOOK: every moving food outside the opening film; n/a if not food
R3o.2 | A generated liquid (opening film only) is opaque, satin, with specks, not glass or neon | 3o.2 | LOOK; n/a if none
R3o.3 | Product colours look true (no cast from cloth or light) | 3o.3 | LOOK
R3o.6 | One photo per kind, from everything the owner sent, duplicates skipped, unclear kinds asked about; screenshots cropped at their real resolution | 3o.6, 3o.7, 0b.2 | LOOK: the numbered sheet of the owner's photos against the page
R8.3 | Generated media only of items they really sell; no generated person shown as their staff or customer; no made-up premises; no text baked into an image; nothing non-kosher in a kosher business's images; approved (Tzvi on the board) | 8 (policy) | LOOK: every generated image
R8.4 | Any moving real material (ribbon, fabric, steam, a pour) is a generated clip made in Higgsfield (kie.ai only if Higgsfield cannot), showing cause then effect, never SVG or CSS; food in motion only per R3o.1; reduced motion shows the still | 8 | LOOK; n/a if none
R3c.13 | Nothing cut off: every label, number, ruler and photo sits wholly in its section at every size (only things marked `data-clip-ok` may be cut while travelling) | 3c (paragraph after 3c.12), 3a | script: clipped on every page
R3c.14 | A cut-out is one subject: no stray garnish, specks or pale fringe, looked at on a dark and a light ground | 3c (paragraph after 3c.12) | script: cutout.py --check on each cut-out; n/a if none
R5b.3 | Text over imagery: words sit on the picture with a soft edge shade (or a small solid card), never big dark pools, full-frame darkening or frosted glass, and meet contrast at the brightest frame; on a phone they cover at most 40% of the opening picture's detail; a plain strip under the photo only where the picture is too busy | 5b.3, 3e.12, 3g.8, 3t | script: readable on every page; check-photo-clear (publish-page runs it)
R3e.8 | Every word is at least 12 px (14 px for a sentence on a phone) and 4.5:1 contrast (3:1 large), button text 4.5:1 on its fill | 3e.8, 5b.3 | script: readable on every page
R3s.24 | Media is light and sized: no photo over 600 KB, every `<img>` has width and height, every video has a poster, nothing stays hidden with motion off | 3s MEDIA | script: site MEDIA
R3p.6 | Fits on one screen: every section fits below the menu bar at the laptop sizes; no photo taller than the screen at any of the six sizes; no photo shown over 1.35x its own size; a big photo of another shape than its box is extended to the box's shape (padded, the new edges generated, the original pasted back), never zoomed or framed (3c.12, Tzvi 27 Oct) | 3c.12, 3p.6, 3a | script: fits on every page
R3o.5 | Every special character (₪, arrows, Hebrew, dots) renders in the font used for it | 3o.5, 3s GLYPH | script: site GLYPH
R3x.7 | BRAND.md in the build folder (colours with their uses, two fonts, one radius, motion limits, logo on light and dark, textures, Design bans) was written before any picture was generated, and every section follows it; CONCEPT.md points to it | 3x.7, 3g.1 | LOOK: BRAND.md against the CSS and the page's computed styles
R3ak.3 | BRAND.md has a "## For ads" part (the colours an ad uses, the two fonts, the logo file, the bans an ad keeps), and every ad for the business names it in its blueprint (ad step A27.1) | 3ak.3, 3x.7 | LOOK: BRAND.md's For ads part; the ad side is checked by `node scripts/ad-blueprint.mjs --check <name> 1`
R3z.4 | No dark layer or gradient over a whole photo or film; a shade only behind the words where measured contrast needs it | 3z.4 | LOOK: every photo and film with words on it
R3z.7 | Card pictures generated without owner photos were made as one set from a saved screenshot of a real site's grid (path in docs/inspo), each tile checked as R8.1 | 3z.7 | LOOK; n/a when every card has the owner's photo

## 5. Prices and savings

R3c.5 | Choices (sizes, flavours, tiers) are tiles to tap, never a dropdown ("Most popular": R3j.6) | 3c.5, 3j.6 | LOOK: grep `<select>`; check badges
R3c.6 | The button says what happens next with a real number where there is one ("Order 4 buns, ₪55"), never "Submit" or "Buy now"; price, unit and action sit together | 3c.6, 3e.3, 3e.6, 3e.7, 3s.17 | LOOK: every button
R3c.7 | Offers are contained: a time-limited offer shows its real end date, a first-order offer says so (standing discounts: R3j.4), "ends soon" without a real date is banned; no permanent sale, no discount on their famous item unless they say | 3c.7, urgency, 3j.4 | LOOK; n/a if no offers
R3j.1 | A guarantee the owner offers sits beside the main button in their words and states its limit; none offered means none shown | 3j.1, 3s.13 | LOOK; `message-to-owner.md` asked it
R3j.2 | One real relevant add-on before ordering, with Add and "No thanks", not pre-ticked, gone once added or declined | 3j.2 | LOOK; n/a if none fits
R3j.3 | A free taster, sample, consultation or quote the owner really offers is the headline offer beside the main button | 3j.3 | LOOK; n/a if none
R3j.4 | Group discounts (students, soldiers, first order, olim) only when the owner offers them, said once near the price; they are standing, so no end date is needed | 3j.4 | LOOK; n/a if none
R3j.5 | Come-back features only if real: a stamp card the owner runs, a Reorder button; no streaks, valueless points, or reminders for something not started | 3j.5, 3c.10, 3e.21 | LOOK; n/a if none
R3j.6 | The natural pick among three sizes/packages is shown, but no invented option to make another look good | 3j.6 | LOOK
R3j.7 | Never: a struck-through or "was" price that is not real, prices changed to .90/.99 endings, an endorsement they do not have | 3j Never, 3j (Show the deal) | LOOK: every struck-through price traced to the same items bought separately at real prices, or a price really charged before
R3j.8 | A saving is shown only when true like for like: same contents, same product line, worked out per unit in a table of every option, and the bigger option's unit price is lower than EVERY smaller option, measured against the cheapest | 3j (Show the deal) 1 to 4 | LOOK: write the per-unit table into RULES.md or CONCEPT.md and check each badge against it
R3j.9 | A lone saving among many products is not shown, but each small group (single/double pack, 4/8 box, service with its add-on) shows its own | 3j (Show the deal) 5 | LOOK: judge each saving by its group
R3j.10 | A saving is shown as a percentage badge of two or three words ("25% off") with the real separate price struck through beside the new price; percentage = (separate minus new) / separate, rounded DOWN to a whole number; the button carries the offer and its price and no sentence explains it again; never how much more the bigger one costs | 3j (Show the deal), 3s Prices | LOOK: recompute every badge from the per-unit table; n/a if no saving
R3j.11 | A combined service against its parts, and basket lines a package would make cheaper (one line with the saving and a Switch button), are shown when real | 3j (Show the deal) | LOOK: build a basket that qualifies
R3j.12 | An owner's own savings claim the prices contradict is not printed; the owner is asked | 3j (Show the deal) | LOOK
R3j.13 | With three or more sizes, every saving is against the smallest size bought as many times as it takes to feed the same (Large = 2 Mediums, Kiddush = 4 Mediums), never the size below, so the saving rises with the size; only the struck price and the percentage show, no line naming the sizes | 3j (Every size against the smallest) | LOOK: work each saving out against the smallest size
R3j.14 | Every price shown and every total sent comes from the listing: prices.json names each price the page shows, an order total reads window.MIR_PRICES first, a saving is worked out from those prices, never typed | 3j (Every price comes from the listing) | LOOK: change a price in the local listing; every place it shows, each saving and the order total follow
R3.14 | Loud prices only when prices exist, never on a premium or quote-based business | 3 prices | LOOK
R3ak.4 | Prices and order controls stay calm: no tilt, 3D turn, parallax or scroll-tied effect on a price, a total, a quantity stepper, Add or the order button; a hover highlight behind a price is fine, and B5 flips to its price on a laptop only, the price also on the card | 3ak.4, 3e.16b | LOOK: point at, press and scroll past every price and order control, laptop and phone
R3z.3 | Where the answer depends on a choice, a free taste of at most three questions ends on a real answer and price from the record and carries it into the order; no contact details asked | 3z.3 | LOOK: answer every path; n/a with one product at one price

## 6. Order and booking flow

R3k.7 | The order is in steps after choosing: Step 1 basket, Step 2 when and where, Step 3 details; a three-line "Step N: name" bar; order and total beside every step (under it on a phone); the button names the next step and, last, what happens with the total; a Back button; the browser back button goes back one step (#order-2); each step checks only its own fields; empty, it sends nothing and shows what is missing; filled, the WhatsApp message carries the total the page shows | 3k.1 | script: site FLOW (walks the steps, empty form says what is missing, total in the message) plus LOOK at the names, Back and browser back
R3k.8 | Every basket line, packages included, has a remove button (40 px, "Remove X from the basket") beside its stepper | 3k.1 | script: site TAP (size) plus LOOK on a basket with a package
R3k.6 | The basket lives between pages: an Add on any page puts the item in and opens the order page with it there | 3k.6, 3k.7 | LOOK: add on one page, arrive on the order page
R3k.9 | Every order or booking is POSTed to MyIsraelRental (the business's order form) before WhatsApp opens, with a tracking link, and reaches the owner complete; every product on the site is a product of the listing with the same name and price | 3k | check-site SAVE (also fails product ids the live shop does not list); LOOK: the saved order in the owner's dashboard names real products
R3k.10 | The order form arrives filled in: the day field holds the first day the business can do (lead time, closures), quantity 1, the owner's most common choice pre-chosen; all changeable, a customer's pick never overwritten | 3k.8 | script: check-prefill
R3.15 | What the brief asks visitors to do has a place to do it (book or order needs the services block, message needs contact, visit needs hours and address) | 3 action | LOOK
R7.1 | Three options are for the automatic page builder only; a hand build picks one direction itself and says why in one line in CONCEPT.md, with no options page put to Tzvi or the owner unless asked, except the three first screens of 3aj.2 | 3, 7, 3c.1, 8a | LOOK: CONCEPT.md names the pick and the reason
R8.5 | Every main button goes to the quickest route to a finished order the business has: its order page, then its price list, only then WhatsApp; WhatsApp stays the quiet secondary; the how-to-order steps describe the real path | 8 (The quickest way to order) | LOOK: follow every main button
R3l.1 | For every family of similar items the owner was asked what a customer can choose and how many | 3l.1 | LOOK: `message-to-owner.md`
R3l.2 | Each item says on itself what it allows ("Up to 4 kinds of chicken · 3 sauces", "1 kind"), in the same words on the tile, the order line and the order message | 3l.2 | LOOK: three places for each item
R3l.3 | Choices belong to the item: options appear once it is added, only for items that allow them; one choice is radio; a limit greys out the rest; an item needing a choice cannot be sent without it, with the reason beside it | 3l.3 | LOOK: order every package/option once and choose everything it allows
R3l.4 | Three or more alike items are compared at a glance: only what differs, side by side | 3l.4 | LOOK
R3l.6 | A picture is of the item as it is sold now; no picture beats a misleading one | 3l.6 | LOOK
R3l.7 | Read each item alone: a customer can tell what they get and what they can choose without reading another item | 3l.7 | LOOK
R3e.9 | Buttons have a disabled state (rest, hover and pressed: R3s.1); fields have focus and error states with a message; every action confirms ("Sent", "Copied"); anything hover-only has a phone version | 3e.9, 3s.1 | script: site STATE and FLOW plus LOOK at disabled, focus and confirmation
R3e.19 | Every flow has a visible end: a clear "Done" screen after ordering, lists that end, "Save and finish later" on long forms; progress shows only true numbers | 3e.19, 3e.20 | LOOK: finish a test order
R3s.16 | Fewer choices first: a plain question ("How many people?") before a long list; the sensible option is chosen on purpose | 3s.16 | LOOK
R3s.18 | Not available shows the nearest real alternative; every choice list has a way out ("None", "Other", "I'm not sure") | 3s.18 | LOOK
R3x.9 | A request-type business's form builds a plain summary beside it as the fields fill, sends that summary, and states no price or promise the record lacks | 3x.9 | LOOK: fill the form on laptop and phone; n/a for a shop with a basket
R3x.10 | The prices or running total stay in view beside the order or booking form on a laptop, and a total line sits above the send button on a phone | 3x.10 | LOOK: fill the form on laptop and phone; n/a with no prices
R3x.14 | The order page has the gift card section (SITE.gift_section, gift.js): hidden until the owner switches gift cards on, bought in place with no sign-in, and it shows only the owner's amounts, note and payment links | 3x.14 | script: check-web-basics (GIFT)
R3u.2 | A day the business cannot do (closed, full, inside the lead time) or a quantity over its limit gets one plain line under the field naming the next possible one, with a button to choose it; the form never quietly refuses or changes the pick | 3u.2 | LOOK: pick a closed day and an over-limit quantity on the order page; n/a if the site takes no day or quantity
R3u.3 | Price per portion beside each size ("about ₪25 a person") when the owner gave servings or pieces, rounded down; without figures the question is in message-to-owner.md | 3u.3 | LOOK: every size against the owner's figures; n/a if nothing is sold by size

## 7. Motion

R3f.1 | A scroll effect plays while its subject is wholly on screen (held on a stage that fits, or started only when all in view); captured at 0, 25, 50, 75 and 100 percent on laptop, short laptop and phone, the whole subject is visible and the effect is mid-way where it should be | 3f.1, 3f.10 | LOOK: those frames
R3f.8 | A scroll-tied effect finishes while its subject is mid-screen (top on screen, centre no higher than 40%) at six sizes | 3f.8 | script: scroll-finish on each scroll-tied effect; n/a if none
R3f.9 | A list that stacks on a phone runs item by item (each item lights at about 80% down) | 3f.9 | LOOK at 390x844; n/a if none
R3f.5 | Text widths are in em or rem, never `ch`; a text shimmer is an overlay, never background-clip on the letters | 3f.5, 3f.6 | LOOK: grep css for `ch` and `background-clip`
R3f.4 | A motif from the logo (a bow) never lands on the logo that already has it | 3f.4 | LOOK; n/a if none
R3g.4 | Every motion has one job (guide, confirm, reveal); loops start and end on the same frame; text settles soft to sharp without bounce; list rows about 100 ms apart; menu hover under 300 ms | 3g.4 | LOOK
R3e.16 | No linear easing (ease-out or a spring); a transition grows from what was tapped and finishes under 0.5 s | 3e.16 | LOOK: grep css/js for `linear`, check durations
R3e.26 | Controls answer in 300 ms or less, ease out, never grow from scale(0), never bounce, and a pressed button shrinks a little (scale 0.97) | 3e.16b | script: `node scripts/check-motion-feel.mjs <page urls>`
R3e.27 | With a very long name, a four-digit price and a missing photo on its first six cards, no page scrolls sideways, nothing runs out of its card or into its price or Add, and a card keeps its shape | 3e.11b, 3e.11 | script: `node scripts/check-break-ui.mjs <page urls>`
R3e.28 | The motion plan (CONCEPT.md's - motion: line, R3al.4) covers the opening arriving in order, cards in turn, chooser swap, sheet growing from 0.96 and Add's pop; hover only under (hover: hover); reduced motion keeps fades | 3e.16c | script: `node scripts/check-motion-feel.mjs <page urls>` (STAGGER) + LOOK hover on a phone
R3e.17 | A carousel shows a sliver of the next card, with visible buttons or dots (mirrored in Hebrew); a bottom sheet closes by swipe-down AND a close button | 3e.17 | LOOK; n/a if none
R3e.18 | Ambient background video only: camera locked, subtle, seamless loop of about 6 s, still poster, still for reduced motion | 3e.18 | LOOK; n/a if none when:film
R3a.2 | Nothing moves without a reason: a clip behind text holds still except its subject; text never re-wraps while its container animates; no in-between state looks unfinished (checked at the middle of every transition) | 3a table, 3h.5 | LOOK: frames mid-transition
R3a.3 | Anything placed on a spot in a photo/video is placed by measurement and lives inside the media's element; a label never covers what it labels; a caption stays until the next replaces it | 3a table, 3a Overlays | script: overlay-truth (at most 4 px off at six sizes); n/a if no overlay
R3a.4 | A held (pinned) section is designed to fit its content at 1280x650; if it truly cannot, it plays as the page scrolls without holding the screen and is still the signature; the order section is never held | 3a table, 3a Cut off | script: cutoff at the six sizes of 3p.6 on every page; n/a if no held section
R3a.5 | Pinning and scrubbing yes, taking the scroll's speed or direction no, no parallax on phones, reduced motion shows a still | 9, 3e settled | LOOK: reduced-motion pass; phone pass
R3s.2 | Nothing jumps: late photos fade in over 200 to 400 ms into space kept for them; choosing something never moves the layout | 3s.2 | script: site SHIFT and motion (JUMP, FLASH, COLOUR; two quick taps)
R3s.1 | Everything pressable answers within 100 ms with a hover and a pressed state | 3s.1 | script: site STATE
R3s.8 | Buttons over a photo sit in a soft container, checked on a light and a dark photo | 3s.8 | LOOK
R3s.10 | The picture appears the moment a thing is named | 3s.10 | LOOK
R3s.27 | Same thing, same place: a repeated kind of thing (each size, step, card, slide, scroll state) is written in the same place and style every time, and a growing block hangs from a fixed top so its heading never moves | 3s.27 | LOOK: step through every state on a phone and a laptop; the label's top must not change; n/a if nothing repeats
R3s.29 | Same button, same shape: no button's words break onto a second line at any size, and a repeated button (each card's) is the same height every time; the text beside it gives way, never the button | 3s.29 | script: check-same-button
R3s.30 | Cards of one kind side by side on different grounds have words and buttons all one colour or in a mirrored pattern (white, black, white), never two of one and one of the other; order the grounds to get it, never force a colour that fails contrast | 3s.30 | LOOK: each row of three or more cards, laptop and phone
R3s.31 | Words fit inside their button: at 320 and 360 wide no button, link, label, pill or chip has words running past its edge | 3s.31 | script: check-text-fits
R3s.28 | No blank screen anywhere in the scroll: at every stop something is there to look at (words, a picture, the film), never a screen of plain ground | 3s | script: check-blank
R3i.3 | A live readout tied to the scroll shows only a true fact of their process, small mono at a corner, never a made-up number | 3i.3 | LOOK; n/a if none
R3s.21 | No script errors, console errors, 404s or dead links between the site's pages | 3s BROKEN | script: site BROKEN
R3x.6 | At most one sentence lights up word by word, and the site built just before does not have one | 3x.6 | LOOK; n/a if none
R3x.12 | A progress line is used only on a page of six screens or more, 2 to 3 px in the accent, aria-hidden, never over the menu or phone bar | 3x.12 | LOOK; n/a if none

## 8. Phone

R3b.6 | On a phone the action is pinned to the bottom with the price or proof beside it, from after the first screen until the order section; a bar that carries a counter or clock is there from the first screen and only its button waits | 3b.6, 3a payoff row | LOOK: 390x844 and 360x640 with touch emulation, whole scroll
R3ac.1 | On a phone the opening is one screen that plays by itself from page load in about 4 to 8 s and holds its end, one swipe from the next section; a laptop may follow the scroll | 3ac.1 | script: `node scripts/check-phone-opening.mjs <urls>`; n/a with no scroll opening
R3f.7 | The bottom bar fits at 360 px: its label shrinks or wraps, its button never | 3f.7 | LOOK: 360x640
R3a.6 | A fixed bar never covers content (room is kept for it, including the last line and the end of the page) | 3a table | script: site PHONE
R3s.22 | Everything to tap is at least 40 px on a phone and no two taps overlap | 3s TAP | script: site TAP
R3s.23 | The page never scrolls sideways on a phone | 3s PHONE | script: site PHONE
R3s.26 | No words sit on other words anywhere on the page, pinned scenes included, on short laptops (1366x768, 1280x720), 1440x900 and a phone | 3s OVERLAP | script: check-overlap
R3t.1 | The site declares its category (CONCEPT.md and a site-category meta on every page) and follows that category's row of the 3t table: ground and colour, pictures, how it sells, type | 3t | check-site CATEGORY; LOOK: compare the home and shop pages with the category's screenshots in docs/inspo/awwwards-anatomy-2026-10-22/
R3t.2 | food-shop and fashion-shop: a price and an Add or Order control within the first two screens; every product card has photo, name, size or servings, price and a button | 3t | check-site BUY; LOOK: every card
R3t.3 | trainer: at least a third of sections are picture, never three plain sections in a row | 3t | check-site WORLDS
R3a.7 | Every state is checked on the device that shows it (touch emulation for phones, never a narrow desktop window; hover-only looks have a touch version) | 3a table, 3e.9 | LOOK: record which emulation was used
R3a.8 | A line of items separated by dots never wraps | 3a table | LOOK at 360x640

## 8b. Build habits and report (from the seven videos, part two, 29 Oct 2026)

R3u.11 | The page passed its checks with a still where the film goes before the film went in | 3u.11 | LOOK: the build's report or commits; n/a with no film when:film
R3u.12 | Every moving piece not in the kit was tried on a test page with buttons for each state before it went in | 3u.12 | LOOK: the test page in gen/ or the kit
R3u.13 | gen/report.md ends with "Not done yet" and "For your call" (at most two) | 3u.13 | LOOK: gen/report.md
R3u.14 | gen/copy-pass.md holds a shorter version of every line over 20 words and paragraph over three lines; the shorter is used unless it drops a fact | 3u.14 | LOOK: gen/copy-pass.md against the pages

## 8c. From the ten design videos and five real sites (1 Nov 2026)

R3v.1 | A full footer, the same on every page: who they are (name, one line, a quiet link to the main action), every page, how ordering works or Visit, Reach us, and a base line with © year, the MyIsraelRental line and a Privacy link; parts only when the record fills them | 3v.1 | script: check-footer
R3v.2 | The menu bar lists the site's pages, the same on every page; a site with other pages has no #jumps in the bar; order and booking steps may keep a quieter bar | 3v.2 | script: check-menu
R3v.6 | Sections of different heights: at least two sizes on a page, never three in a row the same height | 3v.6 | script: check-heights
R3v.7 | Layouts (bento, zigzag steps, callouts, picture beside four facts, peek row) chosen by what the business has, never the same layout twice in a row on a page | 3v.7 | LOOK: name each section's layout in CONCEPT.md; n/a if none of these is used
R3v.8 | Effects from 3v (light on cards, fanned photos, rolling letters, circle reveal, curtain between pages, picture buttons, statement band) are chosen for this business, not the set of the site built before it, each with its phone and reduced-motion version | 3v.8-16 | LOOK: CONCEPT.md names the effects and the previous site's set; n/a if none
R3v.14 | Three true facts from the record right under the main button on the home page (class btn-facts) | 3v.14 | script: check-facts
R3x.8 | Web basics on every page: skip link first, one h1 and no skipped levels, focus rings, labelled fields with type and autocomplete, live basket count and form messages, opening picture first and far ones lazy, two font families at most, title 60 and description 155 at most, og:title and a 1200x630 share picture, JSON-LD for the business on the home page | 3x.8 | script: check-web-basics
R3x.13 | One type scale and one spacing scale: every text size is a step of --t-1 to --t5 and every gap of --s1 to --s10, recorded in BRAND.md; at most 10 text sizes on a page | 3x.13 | script: check-web-basics (SCALE)

## 9. Finish

R3r.3 | check-build passes after the last edit (it runs every script on every page, then check-rules), and a fix was checked on the screen it was for | 3a.4, 3r | script: check-build (runs check-rules, this file)
R3r.4 | A rule Tzvi had to point out twice has a script or a line in this file the same day | 3r.3 | LOOK: any new Tzvi correction since the last build is in this file

## Retired

Merged into another line on the date shown. A site's RULES.md may still answer one; check-rules, the commit check
and the push check ignore that answer. A retired id is never used again.

- R3n.1 -> R3h.1 (22 Nov 2026): the strongest photo, big. 3h.1's 70% picture is the stricter measure, and a script.
- R3n.4 -> R3ag.6, R3aj.4 (22 Nov 2026): beside a reference. The compare sheet and the two judges do it once.
- R3b.1 -> R3ah.1, R3v.14 (22 Nov 2026): what, where, trust, next. The one statement and the three facts say them.
- R3c.1 -> R3aa.7, R7.1 (22 Nov 2026): references first. REFERENCES.md is their one home.
- R3g.1 -> R3x.7 (22 Nov 2026): the style sheet. BRAND.md is its one home.
- R3r.1 -> R3r.3 (22 Nov 2026): every script on every page. check-build runs them all.
- R3t.4 -> R3v.1 (22 Nov 2026): the footer. check-footer measures it.
- R0b.13 -> R3k.9 (22 Nov 2026): the order is saved before WhatsApp opens. check-site SAVE checks it.
- R3s.25 -> R3k.7 (22 Nov 2026): the empty form says what is missing, the total in the message. site FLOW checks it.

Renumbered 22 Nov 2026, because the scripts cannot read an id that ends in a letter: R0b.4i is now R0b.15, R3e.16b is
R3e.26, R3e.11b is R3e.27, R3e.16c is R3e.28. An id always ends in a number.
