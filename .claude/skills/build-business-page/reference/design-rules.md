# MyIsraelRental — AI Page Builder Design Rules (v3)

<!-- contents: made by scripts/contents.mjs, do not edit by hand -->
Sections (line each starts on; read with that offset):
- 27: Part 1 — Non-negotiables (from v2, unchanged)
- 44: Part 2 — Why pages come out bland (diagnose before you build)
- 63: Part 3 — Give every business its own identity
- 124: Part 4 — Hero media: the three tiers
- 153: Part 5 — Page rhythm and the showstopper
- 179: Part 6 — Motion and micro-interactions
- 250: Part 7 — Page recipes by business type
- 270: Part 8 — Copy
- 281: Part 9 — Quality gate (score before returning a page)
- 352: Part 10 — From the design and persuasion study (Tzvi, 7 Oct 2026)
- 418: Appendix: worked example (L.A. Cholent)
- 442: Approved fonts (Latin and Hebrew)
<!-- /contents -->

These are instructions for the AI that builds business and listing pages on MyIsraelRental.

v2 made pages **correct**: real content, one clear action, no duplicates, nothing broken. v3 keeps all of that and adds what v2 was missing: **art direction**. A correct page on a generic template still looks bland. Award-winning pages look like they were designed for one business.

The rules are in priority order. When two rules conflict, the earlier one wins.

---

## Part 1 — Non-negotiables (from v2, unchanged)

1. **Real content only.** Use only the facts, photos, prices and reviews the business gave you. Never invent ratings, review counts, years in business, customer numbers, awards, quotes, menu items or delivery terms. If something is missing, hide that section and add it to the owner's "Improve your page" checklist. No placeholders, no "coming soon".
2. **Never fake the product.** Don't generate or alter an image so it looks like the business's actual food, room, staff, vehicle, work or results. (Allowed AI uses are in Part 4.)
3. **One page, one job.** There is one primary action (Order, Book, Message to order, Check dates). It appears in the hero, after the offer, and in a sticky bar on mobile, and nothing else is styled like it.
4. **Say it once.** A fact or badge appears at most once above the fold and at most twice on the page.
5. **Borrow layouts, never assets.** Reference sites give you structure and pacing. Never copy their text, images, logos or illustrations.
6. **Accessible and bilingual.**
   - Contrast: at least 4.5:1 for body text and 3:1 for large text.
   - Tap targets: at least 44px.
   - Visible focus rings.
   - `prefers-reduced-motion` turns off non-essential motion.
   - CSS logical properties so Hebrew/RTL mirrors correctly.
   - Numbers, prices and phone numbers stay left-to-right inside RTL text.

---

## Part 2 — Why pages come out bland (diagnose before you build)

Check the draft against these. Each one is a common cause of a bland page:

| Bland signal | What to do instead |
|---|---|
| The platform's chrome (header, badges, footer banners) is louder than the business | Shrink MyIsraelRental to a thin top bar and a one-line footer. The business owns the page. |
| Every business page uses the same colors and fonts | Give each page its own identity from the business's logo and photos (Part 3). |
| Hero headline around 40–60px | Wordmark or headline at **96–160px** on desktop and **56–72px** on mobile. Scale it up until it's almost too big, then back off one step. |
| Hero is text on a plain background | The hero always has media: real photos, a brand film or a typographic brand panel (Part 4). |
| Everything is centered | Put the hero copy left or bottom-left over media, and use split layouts. Center only short statements. |
| Every section is a white card in a grid | Alternate a set piece, then a quiet section, then another set piece (Part 5). |
| Equal visual weight everywhere | One showstopper per page. Everything else stays calm. |
| Flat colors, no texture | Add one texture treatment: film grain, paper, stone, linen or soft light falloff. |
| Default fonts (Inter, system, Arial) | Name a specific pairing from the preset library (Part 3). |
| Pale, generic buttons ("Message") | A filled accent button with a verb and object: "Order on WhatsApp", "Check dates". |

---

## Part 3 — Give every business its own identity

### 3.1 Write a design brief first

Before generating any layout, output this brief. Build only from it.

```
business:        L.A. Cholent by Rabbi Samuels
category:        food / catering
feeling_in_50ms: warm, candlelit, Friday night          ← one feeling the hero must produce
preset:          Candlelight                             ← from 3.3
brand_source:    logo ring gold + flyer script           ← where the colors/type came from
palette:         ground #0F0C0A · text #F2EBDF · muted #A99F92 · accent #D9A54A · surface #191411
type:            display Oswald 200 caps · accent Pinyon Script · body Figtree
texture:         film grain + candle bokeh
hero_media:      tier 2 brand film (no food shown)       ← from Part 4
showstopper:     hero film
signature_detail: crock-pot "How it works" with leader-line callouts
primary_action:  Order on WhatsApp · from ₪100
missing_content: food photos, serving sizes, order deadline, delivery terms → owner checklist
```

### 3.2 Palette rules

- Pull the **accent** from the business's logo or strongest brand color. If the logo is a gradient (like gold), take its mid-tone.
- Build the rest around that accent: a **ground** (background), **text**, **muted text**, one **surface** tint and a **rule** (hairline) color. That's 5–6 colors total.
- Neutrals lean slightly toward the accent's hue; never pure mid-grey.
- The accent fills only the primary button. Elsewhere it's used for small details: a dot, a numeral, one word in the headline.
- Avoid these overused AI looks unless the brand really is one of them:
  - cream background + serif + terracotta
  - purple-to-blue gradient on white
  - near-black with one acid-green pop
  - rounded cards everywhere

### 3.3 Preset library

Presets are starting points. Always swap in the brand's accent, and change at least one other element so no two businesses look identical.

| Preset | Use for | Ground / feel | Display + body fonts (Google Fonts) | Hero treatment |
|---|---|---|---|---|
| **Candlelight** | Shabbos catering, bakeries, evening food, wine | Near-black warm, bone text, metallic accent | Oswald 200 caps (tracking 0.04em) + script accent (Pinyon Script) · Figtree | Full-bleed dark film or photo, copy bottom-left |
| **Bold Pantry** | Daytime food, groceries, cafés, packaged goods | Saturated brand-color blocks, white type | Bricolage Grotesque 800 · DM Sans | Product on a solid color field, giant word over it (Graza/Mooala pacing) |
| **Jerusalem Stone** | Premium stays, villas, boutique hotels | Pale limestone, charcoal ink, brass accent | Cormorant Garamond 300 caps (tracking 0.3em) · Manrope | Edge-to-edge gallery, thin tracked caps, big negative space (Belmond pacing) |
| **Studio** | Beauty, wellness, fitness, classes | White, black and one vivid accent | Archivo at width 125, weight 700 · Archivo | Split hero 55/45 with the person or tool bleeding off the edge |
| **Field** | Tours, experiences, drivers, outdoor | Landscape photography, dark overlay | Anton caps · Work Sans | Full-bleed landscape, one factual line, date picker in view |
| **Workshop** | Trades, movers, cleaners, repair | Off-white, deep navy or green, safety-yellow accent | Barlow Condensed 700 · Barlow | Work-in-progress photo, price-per-job anchor, quote button |

### 3.4 Type rules

- **At most 3 faces:** display, body, and one optional accent (script or italic) used for 1–3 words per page.
- **Scale in px (desktop / mobile):**
  - Hero wordmark or headline: 96–160 / 56–72, line-height 0.85–0.95.
  - Section headings: 40–60 / 30–36.
  - Body: 17–18 / 16, line-height 1.6.
  - Labels: 11–13 uppercase, tracking 0.2–0.32em.
- Mixed-face accent: a heavy or thin caps headline with **one** word in the script or italic accent (for example, "Three steps to *Shabbos*").
- Body text in muted color, not full white or black. Lines 45–65 characters wide.
- Numerals that matter (prices, step numbers) use the display face and tabular figures.

---

## Part 4 — Hero media: the three tiers

Always use the highest tier the business's content allows.

**Tier 1: real photos.**
- The best real photo, full-bleed, with a gradient scrim behind the text.
- Allowed edits: crop, straighten, exposure, white balance, color grade to the page's palette, background cleanup, upscaling.
- Grade every photo on the page the same way so the page reads as one shoot.
- If a photo has baked-in text (flyer, poster, menu board), it is never the hero. Show it whole in a "From the business" slot.

**Tier 2: brand film (when there are no usable photos).**
- A 6–10 second seamless loop made with Blender and/or Higgsfield.
- It may show the **setting and props**: table, candles, stone, light, packaging, equipment, the business's logo and brand motifs (for example, the steam heart from the L.A. Cholent logo).
- It may **not** show the product as if it were theirs: no generated dishes, rooms, haircuts or results.
- Specs:
  - 1920×1080 H.264, 3–4 MB max, muted, `playsinline`, loop, with a poster frame.
  - A pause button is required.
  - The loop seam must be invisible (the difference between the last and first frames is no bigger than a normal frame-to-frame step).
  - Leave empty space for the headline: subject on the right third for left-aligned copy.
- On phones, stack the layout: film on top (about 70% of screen height, cropped to the subject) and the copy below. Don't put text over the subject.

**Tier 3: typographic brand panel.**
- The wordmark at full hero scale on the brand ground, with the preset's texture (grain, paper, stone) and one brand motif drawn in line art.
- It's better than a weak photo and far better than a cropped flyer.

The page footer says when tier 2 media was used (for example, "Film rendered in 3D").

---

## Part 5 — Page rhythm and the showstopper

- Alternate the sections: **set piece → quiet → set piece → quiet**. Never put three sections with the same structure in a row.
- **One showstopper** per page, usually the hero. Everything else is calm and precise.
  - When the page carries a signature scroll section (page-generation-rules section 9), that section is the showstopper and the hero stays calm: the orchestrated load sequence, never the ambient loop, and a brand film shows its poster still. Two showstoppers cancel each other out. (Decided 5 Oct 2026, Tzvi delegated.)
- **Quiet sections:** big type with lots of space. An occasion list set as large display text separated by accent dots works better than small chips.
- **Palate cleanser:** one full-width image or film still with **no text**, between two copy sections.
- **Signature detail:** one element only this business would have. Tie it to their world. Examples:
  - The crock pot with leader-line callouts ("Into your crock pot · Our raw ingredients, plus water").
  - A kashrut certificate shown as a document.
  - Walking times from a rental to the Kotel.
  - A dial showing Low/High settings.
- **End on the offer**, not a contact form: price, what's included, supervision, service area, then the button and copyable phone and email.
  - **Contact details stay, for now** (Tzvi, 7 Oct 2026). This clashed with the chat-only rule for store pages (no phone or email shown to customers); Tzvi's ruling: "for now keep store details". A page keeps the business's own phone and email in its offer section. Revisit before changing either rule.
- Section padding: 96–140px on desktop and 64–80px on mobile. Use generous space; tight spacing makes a page look cheap.

### Layout patterns to reach for

- Split hero at 55/45 or 35/65, with the subject bleeding off the edge.
- A sticky left column with steps, while the visual stays on the right.
- A photo with leader lines to small uppercase callouts and a value under each.
- A large numbered step list, used only when the order really matters.
- A spec block with label/value pairs separated by hairlines, instead of cards.

---

## Part 6 — Motion and micro-interactions

Premium comes from small, finished moments.

- **Hero:** one ambient loop (the film) or one orchestrated load sequence: eyebrow, then headline, then button, 80ms apart, rising 12px. Not both.
- **Buttons:** 1px lift and color shift on hover (200ms); a visible press state.
- **Copy buttons:** "Copy" changes to "Copied" for 1.5s.
- **Sticky mobile bar:** it slides up when the hero button scrolls away and hides once the offer section is on screen.
- **Don't:** use scroll-jacking, parallax on phones, autoplaying carousels, or animate text while someone is reading it. (Terms defined 5 Oct 2026, Tzvi delegated.)
  - **Scroll-jacking** is taking the scroll away from the visitor: cancelling wheel or touch events, a smooth-scroll library that replaces the browser's own scrolling, snapping between sections, or changing scroll speed. Pinning a section with `position: sticky` while the page scrolls normally, and stepping a picture or a video along with the scroll position, are not scroll-jacking. The signature scroll sections work that way and are allowed.
  - **On phones** means a touch-only pointer, or a screen 860px wide or less. Layers there sit still in their resting position; the pinned and scrubbed parts keep working. The design-kit scroll engine does this by itself from version 2.2.0.
- Everything must be readable with motion off. Reworded 6 Oct 2026 to its intent: **nothing is invisible with motion off, without the script, or before it runs.** An entrance may hold a block back only once the page has marked itself ready and is watching it (`fx-ready`), never with reduced motion, and the scroll engine's captions start visible rather than at `opacity: 0`.

### 6.1 The effects catalog (Tzvi, 6 Oct 2026)

Generated pages pick their motion, touches, still treatments and entrances from
a closed catalog (`backend/utils/page_effects.py`, mirrored in
`frontend/src/components/pagebuilder/v3/effects.js`), so pages stop looking
alike. Rules only, no AI: the same business and seed always give the same page.
Asked for: "one main bold moment but there can be more subtle boldish additions
... buttons can do something cool or words can fade into the page or pages can
start moving horizontally".

- **The "no lively" ruling is overturned for generated pages** (Tzvi, 6 Oct). The
  comment in `page_composition.py` is rewritten, not deleted: it still holds for
  the v2 motion dial.
- **One bold moment per page, at most three accents and four quiet touches,
  eight in all.** Bold moments: the hero held while its photo dims, a push-in on
  the hero photo, a brand film driven by scroll, a sideways rail of their photos,
  of their occasions or of their steps, and steps stacking like cards. Without one
  the hero is the bold moment, as before.
- **Material decides.** An effect appears only when the business has what it
  needs: a rail of photos needs five real photos (never a flyer), a counter needs
  a price already proven to be theirs, letters animating need a name of twelve
  characters or less. **A bold moment built on a list they wrote needs it in both
  languages** (7 Oct), or the Hebrew page has no bold moment.
- **A brand film is the looping hero or the scrubbed film, never both.**
- **The order section is never pinned.** `pin-offer-count` was retired on 7 Oct
  for that reason; a page saved with it loads, with the hero as its bold moment.
- **Held sections fit or are not held.** Nothing is held below 700px of window
  height or with reduced motion; the film hero is not held on phones (held at one
  screen tall it pushed the copy off the bottom). A rail ends with its last item
  whole on screen at every width, travels rightwards in Hebrew, and with reduced
  motion is an ordinary sideways scroll.
- **Parallax rests on phones** (860px or less, or a touch pointer) and with
  reduced motion. Magnet, tilt and spotlight answer a mouse only.
- **The catalog has 52 effects, not the 67 first planned.** Left out: a scrubbed
  frame sequence (no business has one), the camera flight through their places
  (it needs a world v3 pages do not build), leader-line callouts (they need
  measured placement on each photo), and effects that duplicated behaviour the
  page already had.
- **Not too similar** (Tzvi: "they dont need to all be completely different ...
  i just dont want them to look too similar"). A page differs from each of the ten
  newest **live** pages of its category on at least 2 of 7 axes, and does not
  reuse the bold moment of the five newest. Live means its check passed; a page
  nobody can see does not count. Checked when versions are made (a near miss is
  never offered), when one is published, and again at the moment it would go live.
  The three numbers are constants in `page_effects.py`. The hand-built scroll-craft
  registry (`scrollcraft/FINGERPRINTS.md`) is separate: it scores six hand-design
  dimensions a generated page does not have.
- **Owners choose** (Tzvi, 6 Oct: "owners pick from three versions, from the
  start"), once an admin has switched their business on. Up to three versions,
  each a different bold moment (fewer when the business has fewer); publishing
  runs the visual check, and only a pass replaces the live page. The owner reads
  why a version failed in plain words.
- **The default hero scrim was darkened** (Tzvi, 7 Oct): measured over a bright
  photo, the tagline was 3.7:1 on a phone. On phones every scrim gives way to one
  measured wash.

---

## Part 7 — Page recipes by business type

Choose the preset in Part 3, then use this section order. Skip any section without real content.

- **Food / catering** (Candlelight or Bold Pantry; Part 10.2 applies to both):
  1. Hero with media, wordmark, one line, the order button and a fact strip (from ₪X · kashrut · area).
  2. Occasions as big type.
  3. How it works with the signature detail.
  4. Menu with photo cards, only if there are real photos. Each shows serving size, price and unit, and lead time.
  5. Palate cleanser.
  6. Offer block and contact.
- **Stays** (Jerusalem Stone): gallery hero; key facts (sleeps, bedrooms, Shabbos features); short story; amenities; map with walking times; booking card; house rules; reviews.
- **Services** (Studio or Workshop): work photo hero; service menu with duration and price; portfolio from real photos; how booking works; credentials; reviews.
- **Experiences** (Field): action hero; highlights; itinerary timeline; included / not included; meeting point; dates; cancellation policy.
- **Restaurants** (Candlelight or Bold Pantry): mood hero with today's hours; menu highlights; location and hours; kashrut; events.

Reviews appear only if they're verified and there are at least 3. Otherwise the section is hidden.

---

## Part 8 — Copy

- Write as the owner talking to one customer: short, warm, specific.
- **Reuse the owner's own taglines** from their flyer, logo or description before writing new ones. ("Our secret recipe, your new Shabbos favorite" beats anything you invent.)
- **Specific beats superlative.** Drop "best in town" even if the owner wrote it.
- **Banned phrases:** "look no further", "elevate", "unparalleled", "world-class", "one-stop shop", "we pride ourselves", "game-changer", and more than one exclamation mark per page.
- Buttons say exactly what happens: "Order on WhatsApp", "Check dates", "Get a quote".
- Contact details are shown as selectable text with a copy button, not only as links.

---

## Part 9 — Quality gate (score before returning a page)

**Must pass** (any failure blocks the page):

| # | Check |
|---|---|
| 1 | Real content only; nothing invented; nothing faked |
| 2 | A design brief (3.1) exists and the page follows it |
| 3 | The hero has media from tier 1, 2 or 3; no cropped flyer |
| 4 | The hero headline or wordmark is at least 96px on desktop and 56px on mobile |
| 5 | One primary action style; it's the highest-contrast element in the hero |
| 6 | Nothing is repeated more than twice; no empty sections |
| 7 | Works at 360px with no sideways scroll; the phone hero doesn't cover the subject |
| 8 | Contrast, focus rings, reduced motion and RTL all pass |

**Scored 1–5 each** (aim for 4+ on every row):

| # | Check |
|---|---|
| 9 | **Identity:** could this page belong to any other business? (5 = no) |
| 10 | **Hierarchy:** one clear focal point per section |
| 11 | **Typography:** a named pairing, a real scale, one accent word |
| 12 | **Rhythm:** set piece and quiet sections alternate; one showstopper |
| 13 | **Texture and finish:** grain or material, hover states, a finished sticky bar |
| 14 | **Signature detail** that is specific to this business |
| 15 | **Performance:** LCP under 2.5s; hero video under 4MB with a poster |

**Look through it, fix it, then show it** (Tzvi, 5 Oct 2026). The owner never
sees a first draft. Before returning, render the page as a visitor meets it
(laptop and phone, English and Hebrew, reduced motion; a scroll page at several
positions per section), look at every screen for anything that reads as broken
or unfinished even when no check above names it, fix it, and render again until
a full pass is clean. Then return the finished page with a short note of what was
fixed, and say plainly what could not be (it needs their content or a real
device). Full procedure: `docs/page-generation-rules.md` §3a.

Five build rules come with it (same section, with the defect each one prevents):
anything placed on a spot in a photo or video is placed by measuring the real
frames, never by eye; an overlay that must stay on moving media lives inside the
media's own element; text never re-wraps while its container animates; no
in-between state may look unfinished (an emptied area goes to the page's ground,
never a bare panel); text over imagery is checked at the brightest frame and the
narrowest screen. A script measures every overlay-on-picture at five scroll
positions on a laptop and a phone: more than 4px off fails the page.

Also from L.A. Cholent (6 Oct 2026): a section that holds the screen still must
fit its content at 650px tall or it does not hold the screen, checked for
anything cut off at nine sizes including short laptops; and every page is held
to the category checklist from the Inspo study (four questions on the first
screen, proof at the button, one solid button, facts over padding, hours first
for places, a pinned phone action, and for food a small kosher band after the
opening). Both in `docs/page-generation-rules.md` §3a and §3b.

**Checked by machine** (6-7 Oct 2026). One module, `page-check/check-core.mjs`,
renders a page at 1440, 390 and 360 wide, a 1280x720 laptop and a 1280x650
screen, English and Hebrew, motion on and reduced, and fails on: a page error, an
effect no element carries, sideways scroll, any text hidden, hero text under 4.5:1
(3:1 when large) against the brightest pixels actually behind it, a counter that
does not end on the real price, and any engine effect that does nothing where it
should or moves where it should not. It runs locally as the effects gate
(`scripts/check-page-v3-effects.mjs`, every effect on prepared pages) and on the
server as the page-check service, before any version an owner picked goes live.

Return:
- the page;
- the design brief;
- the score table, with one sentence on anything below 4;
- the owner checklist, for example: "Add 3 food photos → unlocks the menu cards and a photo hero".

---

## Part 10 — From the design and persuasion study (Tzvi, 7 Oct 2026)

Six videos Tzvi chose, watched frame by frame: AI design with and without
real references, habit psychology, premium e-commerce, beginner UI mistakes,
a product page taken from 2% to 7%, and Claude making video in code. The
full text, with what each rule prevents, is `docs/page-generation-rules.md`
section 3c; this is how each one applies to a generated page. They add to
Parts 1 to 9; where one seems to clash, the note says how they fit.

1. **References first.** A preset (Part 3.3) is a reference: it gives
   structure and pacing, never the business's colours, which still come
   from their logo and photos (3.2). A hand-built page names the 3 to 5 real
   screens it studied in its brief.
2. **No AI default look.** Banned unless it is their brand: a cream ground
   with a serif headline and one italic word. This is the same family as the
   looks in 3.2. The one-word accent in 3.4 stays allowed on a ground that is
   not cream; it is the combination that reads as machine-made. Every page
   has at least one section on a contrasting ground (Part 5's set pieces
   usually are).
3. **Proof sits where the worry is.** A worry the owner names ("will it
   arrive hot", "do I need to be home") is answered beside the primary
   action or the price it belongs to, in their words, and counts toward
   "say it once" (1.4). Never a wall of one-line reviews.
4. **Show it in use.** A tier 1 photo of the product being used, served or
   delivered beats one of the product alone. A tier 2 film may set the scene
   around their own picture, never stand in for it (Part 4 already says so).
5. **Choices are tiles.** Sizes, flavours and tiers are tiles to tap, never
   a dropdown. "Most popular" only when the owner marks it or orders show it.
   A bundle shows its real saving.
6. **The button says what happens next** ("Order, delivered Friday"), the
   same words everywhere (1.3). Under the offer's button, up to three icons of
   the owner's real guarantees (delivery area, kosher, returns).
7. **Offers are contained.** An offer has an end date or is for a first
   order; free delivery over an amount or a bundle before a percentage off;
   never a permanent sale.
8. **Name the first days.** If the owner says what happens after the order
   (reheat before serving), the page and the tracking page say it first.
9. **One quiet system.** One corner radius, one icon set, one soft shadow,
   no two-colour gradients, no arrows or outlines that do nothing; every
   button visibly reacts when pressed (Part 6) and shows when it is working.
   The effects catalog (6.1) is the only source of extra motion.
10. **Come-back features only where they help the customer:** saved items,
    reorder, order updates. Never fake urgency, endless feeds, random rewards
    or guilt streaks.
11. **Video is drawn, then checked.** Owner preview videos are rendered frame
    by frame (`.claude/skills/build-business-page/scripts/record.mjs`) and
    checked on their contact sheet before sending. Paid generation (tier 2
    films, stills) waits for the owner's yes on two or three style frames.

12. **Everything fits on one screen** (Tzvi, 7 Oct 2026): no block (hero
    copy and button, heading, tile, list, offer) is taller than the screen at
    1280x650, 1440x900 or 390x844; photos and display type are capped by
    `svh`, a main tile sets its photo beside its words. Measured, not judged.
    Full text: `docs/page-generation-rules.md` 3c rule 12.

**Questions for the owner**, asked with the FAQ request, before the site
goes live, and only when the page does not already answer them: what do
customers worry about before ordering; what happens in the first days after
they get it; do you have a photo of it being used, served or delivered; the
practical facts (payment, each delivery area and its fee, order cutoff and
days, minimum, changes and cancelling); three to five customer messages with
who each came from. Full text: `docs/page-generation-rules.md` 3c. Missing answers go on the
owner checklist (Part 9), like any other missing content.

---

## Appendix: worked example (L.A. Cholent)

A preview built by following these rules. It shows the target quality for the food category.

- **Brief:** the one in 3.1.
- **Hero:** a dark, candlelit tier 2 film. A closed steel crock pot with "LA CHOLENT" on it; steam rises and curls into the heart from their logo. No food is shown. The copy sits bottom-left:
  - gold script "Rabbi Samuels' Famous";
  - "L.A. CHOLENT" in thin caps at about 150px, with gold dots;
  - script "Israel Branch";
  - their own tagline;
  - one gold "Order on WhatsApp" button;
  - a fact strip: From ₪100 · Kosher · Rabbi Weiner · Jerusalem · All of Israel.
- **Quiet section:** their occasions set as large caps with gold dots (Shabbos meals · Thursday nights · Kiddushim · Shalom zachors · Simchos of any size · Family visiting).
- **Signature detail:** "Three steps to *Shabbos*", with a still of the pot and leader-line callouts.
- **Palate cleanser:** the steam-heart frame, full width, no text.
- **Offer:** "Any size, any occasion", ₪100 in large display numerals, a hairline spec list (supervision, based in, serving, you add), the button, and copyable phone and email.
- **Owner checklist:**
  - food photos;
  - serving sizes and prices per size;
  - Shabbos order deadline;
  - delivery terms;
  - confirm "Jerusalem · All of Israel".


## Approved fonts (Latin and Hebrew)

Page rule §3g.11 (Tzvi, 14 Oct 2026). A page's faces come from this list, so
the Hebrew page is as designed as the English one and every licence allows
commercial web use. All below are on Google Fonts under the SIL Open Font
License (free for commercial use, self-hosting allowed). Before using one,
open its Google Fonts page and confirm the Hebrew subset is listed: if it is
not, it is not on this list. Add a face here, with its licence, before it is
used on a page. Never a "free for personal use" font.

| Face | Kind | Feel | Hebrew |
|---|---|---|---|
| Frank Ruhl Libre | serif | classic, editorial, bookish | yes |
| David Libre | serif | traditional, warm | yes |
| Noto Serif Hebrew | serif | neutral, many weights | yes (Hebrew only; pair with a Latin serif) |
| Suez One | display serif | bold, poster | yes |
| Bona Nova | serif | elegant, old style | yes |
| Bellefair | display serif | luxury, thin, high contrast | yes |
| Heebo | sans | clean, modern, the safe default | yes |
| Assistant | sans | light, friendly, the site's own Hebrew body | yes |
| Rubik | sans | rounded corners, soft, approachable | yes |
| IBM Plex Sans Hebrew | sans | technical, precise | yes (Hebrew; pair with IBM Plex Sans) |
| Noto Sans Hebrew | sans | neutral, many weights | yes (Hebrew only) |
| Secular One | display sans | heavy, confident headlines | yes |
| Varela Round | sans | soft, children, sweets | yes |
| Alef | sans | plain, readable | yes |
| Fredoka | rounded sans | playful | yes |
| Amatic SC | handwritten | crafty, market chalkboard | yes |
| Karantina | condensed display | loud, street, big numbers | yes |

Pairing: one face for headlines, one for text; at most a third for a single
label style. A Latin display face with no Hebrew (Playfair, Cinzel, Jost)
may lead the English page only if the Hebrew page names its own face from
this table in the same feel (Cinzel with Bellefair, Jost with Heebo,
Playfair with Frank Ruhl Libre).
