# Kit options and effects

Options moved out of docs/page-generation-rules.md (1 Dec 2026). The rulebook keeps the rule (when it applies, the check, the honesty limit); the description of each piece lives here. Pieces are built once in kit.css and kit.js and tried on test.html before a site copies the part it uses.

**Files (7 Dec 2026).** Each piece is its own pair in `pieces/` (`ground.css` + `ground.js`; some are CSS only),
and every piece's script needs `base.js` first (it gives `kit.still`, reduced motion asked for; `kit.mouse`, a
mouse; `kit.seen(els, fn)`, once in view). A site copies `base.js` once and only the pieces it uses; `test.html`
loads them all, in the order of its list. A new piece is a new pair plus one line in that list, so two chats adding
pieces no longer edit the same file. Older notes that say "kit.css" or "kit.js" mean the matching file in `pieces/`.
**The kit list (9 Dec 2026).** `pieces.json` gives each piece its part in `docs/parts/parts.tsv` (role and categories
live there), its demo on test.html and what the business must have for it (`_needs` says what each word means). A new
piece adds its entry, and its part row as `kit`; `check-kit` fails until it does. `node scripts/kit-list.mjs --fits
food --has products,prices,cutout` lists the pieces that suit a business, by role, and what each still needs; `--business <build folder>` reads the categories and what the business has from its record (+ ready, ~ the build makes the pictures, - ask the owner). The commit check runs the list check whenever pieces/, pieces.json, test.html or parts.tsv change.
To try a piece alone before it joins test.html: `node scripts/check-kit.mjs <section id> --page _try-<name>.html`.
**Lifting a piece from a site** (7 Dec 2026, after two wrong labels and a wrong currency in one batch): first find
the code in that site's files (`git grep` the effect's class or function in `frontend/public/pages/<slug>/` or
`scrollcraft/builds/<slug>/`, or its branch if not merged); if it is not there, the piece is new code, so say so. Any
piece that shows a price takes the currency from `data-currency` (the business's own, as its site shows it), never a
symbol written into the script, and a brief to a helper says "the business's own currency", not a symbol.
A picture path a script puts in a CSS variable (`--x: url(...)`) is read from the stylesheet's folder, not the page's,
so make it absolute first (`new URL(src, location.href).href`); build-order's outlines 404'd until it was. check-kit's
ERROR line names the missing file.
**Reuse the idea, never the exact effect** (Tzvi, 8 Dec 2026: "for the motion effects and wow moments make sure we
can reuse the idea but it won't be the exact idea"). When a site uses a motion piece or a wow moment from this kit,
it keeps the idea and changes how it shows: at least its look (the site's own motif, colours, type, picture) and one
behaviour (what lights or moves, its order or path, its timing, or what starts it), so no visitor sees the demo or
another site's version. Example: light-switch lit bulb by bulb for a salon, candle by candle on scroll for a
restaurant, window by window for a hotel. That is why pieces take settings (data- attributes, CSS variables) rather
than fixed looks. CONCEPT.md's `## Effects` line names the piece and what changed ("light-switch, candles on scroll").
Quiet pieces (a tab, a price strip) may stay as they are; the rule is for what a visitor notices (3c.17).

Every part, in the kit or not, has its record in `docs/parts/README.md` (sites using it, judge scores, what live
visitors did), written by `node scripts/parts.mjs`; this file says how each kit piece works.

## Pictures each piece needs (8 Dec 2026)

Tzvi (8 Dec 2026, "Yes" to a pictures line per piece): a piece picked for a site comes with its shot list, so the
Higgsfield pictures it runs on are made right the first time (through `scripts/hf.py`, price read first). Pieces not
listed need no picture of their own. Every shot follows the build's light and `- shots:` rules (one light direction,
a real shadow, no two neighbours the same kind of shot); the demo files named are examples, not the look to copy.

| Piece | Pictures it needs | Demo |
| --- | --- | --- |
| light-switch | the same room twice from one locked camera, dark and lit, wide 16:9 and tall 9:16 (four files). Make the lit one first, then ask for the same frame with the lights off, so nothing moves. For spot-by-spot lighting, measure each light's x%, y%, radius% on both pictures (`data-ls-spots`, `-tall`) | Hadassah Prys room-wide / room-wide-off |
| huge-word, name-behind, build-order, cutouts | the product cut out with no ground (transparent webp), whole, nothing cropped, lit from the same side as the page; for cutouts and build-order one per item, all at one angle and scale | Blazin' Boards board-cut, Cakes by Tova cut-* |
| plan-real | the finished product, cut out or on a plain ground, the same shape and angle as the drawn plan it builds up from | Cakes by Tova e-cake |
| size-scale | each size shot straight from above at the same height, so the sizes compare truthfully | Blazin' Boards board-top |
| ground | one product photo per block on a plain ground whose colour the page fades to (pick `data-ground` from it) | Bake Away dn-p* |
| swap, worlds, occasion | one photo per choice, the same framing and light, so only the product changes when a button is tapped | Gift Boutique gift-1 to 3 |
| stack-cards, tabs-numbers | one wide scene per card or tab, people or places in use, different kinds of shot | Clean Plus room-day-wide, clean-kitchen |
| inset, pixels, card-grow | one strong wide photo, its subject away from where the words sit | Gift Boutique gift-4, gift-5 |
| row-pics | one small square per menu row, same angle and ground | Bake Away babka, challah |
| reels | 3 to 5 short tall clips (4 to 8 s, 9:16, loop cleanly, no words in the clip), one action each | Aidy Yaniv pour-* |
| motif-cursor | no photo: a 24 to 48 px SVG of the brand's motif with a dark outline | The Whipped Cup cloud |
| gl-pic | one strong photo from the site's own address, its subject in the middle (the ripple and lens play there); for lens a cut-out on a plain ground works best | Bake Away challah, Gift Boutique gift-4, Blazin' Boards board-cut |
| scroll-list | one photo per line, the same framing and light, sized for a tall frame (about 4:5) | Bake Away challah, babka, buns, trays; Gift Boutique gift-1 to 3 |
| pull (scene) | the product cut out (transparent webp) over a ground of its own; no photo for buttons | Blazin' Boards board-cut |
| turn3d | the product's front, straight on, cropped to its edges, no background (a card, a board's top, a box lid, a book cover); a back photo if it has one, or the back is made in HTML; its edge colour | Bake Away card, Blazin' Boards board-flat |

A new piece that runs on pictures adds its row here when it joins test.html.

## Piece word (8 Dec 2026)

- **Piece word** (`pieces/piece-word.js`, script only): `kit.pieceWord(host, word, {full})` draws a word in the
  business's own product pieces (cut-outs listed in the host's `data-src`), packed close, each with its own shadow; a new
  word settles in left to right. `kit.pieceWordPair(left, right, word)` cuts the word in two and draws both halves at
  one letter size, so a product can drop into the gap between them. Lifted from Boxed Israel's name in treats; a site
  changes the pieces, the face (`data-font`) and what the gap holds. Pictures: the product cut out with no ground,
  three to eight pieces, all lit from one side.

## Light switch, receipt, price strip, motif cursor, pluck (7 Dec 2026, second batch)

Lifted from the effects guide's checked "on a site" list (O9, C3, H5, T2, T3). Each was tried alone on its
`_try-<name>.html` page, then joined test.html. The markup to copy is in each CSS file's first comment.

- **Light switch** (`section.light-switch` with `.ls-room` holding `picture.ls-off` and `picture.ls-lit`, `.ls-words`,
  `button.ls-switch[aria-pressed][data-on][data-off]`): needs the same room photographed dark and lit. Laptop: the
  room starts dim and a soft light follows the mouse; the switch lights or dims the whole room. Phone: one light sweep
  by itself, then lit; the room is 52svh so the switch is on the same screen. Reduced motion or no script: lit, still.
  When: salons, bars, restaurants by night, anything whose light is the point (O9). Optional spots (8 Dec 2026):
  `data-ls-spots` (and `data-ls-spots-tall` for the phone picture) on `.ls-room`, `[[x%, y%, radius%], ...]` measured on
  the picture in lighting order, light it spot by spot on laptop and phone (Hadassah Prys's mirror), then fully; the
  switch plays it backwards. Picture position follows the img's object-position.
- **Receipt** (`section.receipt[data-currency][data-title][data-empty]` with `.rc-choices` of `fieldset.rc-group`
  holding radios, checkboxes or buttons with `data-rc-name` / `data-rc-price`, and `aside.rc-slip > a.rc-go`): a paper
  slip writes each pick as a line with the total (aria-live), fires `receipt` with the lines and total, and only
  links onward. Laptop: the slip sticks beside the choices. Phone: a compact slip pinned at the section's foot. When:
  food built from choices (sandwich, bowl, platter); a set number of items is Fill the tray instead. The slip takes the
  brand's look from `--rc-paper`, `--rc-ink`, `--rc-font`, `--rc-head-font`, `--rc-edge`, `--rc-tilt`, `--rc-radius`,
  `--rc-shadow` (8 Dec 2026): a deli slip, a bakery tag on kraft paper and a florist's card should not look alike. Its words too: `data-title`,
  `data-empty`, `data-total` and `data-foot` (a sign-off above the button, laptop only), in the site's voice.
- **Price strip** (`.price-strip[tabindex=0] > .ps-track > ul.ps-list` twice, the second `aria-hidden`; CSS only):
  real items with prices run in a loop, `--ps-time` sets the pace, it stops on hover and focus. Reduced motion: still
  and wrapped. When: food and shops, once per page, real prices in the business's own currency (H5).
- **Motif cursor** (`.mc-cursor` on body or a section, `--mc-cursor` and optional `--mc-cursor-link` holding a
  `url("data:image/svg+xml,...") x y, auto` value; CSS only): the mouse pointer is the business's motif, fields keep
  the text cursor, phones untouched. Use a data: SVG (a file path in a variable is read from the stylesheet's folder).
  At least 24 px with a dark outline. When: a strong, simple motif (T2), at most one per site.
- **Pluck** (`section.pluck[data-lines][data-dir="h|v"]` with `canvas.pl-cv` and `.pl-text`; `--pl-color`,
  `--pl-width`): lines on a canvas ring when the mouse or a dragging finger crosses them, then settle; vertical scroll
  is never blocked, nothing draws off screen. Reduced motion: still lines. When: playful brands, music, crafts (T3).

## Stack cards, tabs with figures, sizes to scale, occasion chooser, fill the tray (7 Dec 2026)

The first batch lifted from the effects guide's "on a site" list (`docs/inspo/effects-desktop-phone.md` S3, M8, P12,
M5, M4). Two of those labels were wrong (no such code on the named sites), so stack-cards, tabs-numbers and
build-order are new code; size-scale and occasion come from Blazin' Boards and Cakes by Tova. Shown to Tzvi as the
artifact "Five more kit effects". Every price stays in the business's own currency.

- **Stack cards** (`section.stack-cards > ol.sc-list > li.sc-card > .sc-pic + .sc-body`, CSS only): each card sticks
  a little lower and slightly turned, landing on the one before. 3 or 4 cards. Phone: the picture under the words, so
  the next card lands on words. `--sc-top`, `--sc-step` tune it.
- **Tabs with figures** (`.tabs-numbers` with `.tn-tabs[role=tablist]`, each tab `data-tn='{"price":"₪325",...}'`
  and optional `data-glow`, figures in `dd[data-tn-field]`): digits count to the new figure, words fade in, the glow
  under the picture changes colour. A figure in words is set small. Arrow keys, Home, End.
- **Sizes to scale** (`section.size-scale[data-currency][data-img]` with `ol.ss-data > li[data-w][data-h][data-price]
  [data-short]`): one picture drawn at each size's true width, with a 10 cm ruler. Laptop: pinned, the scroll steps
  the sizes, a list beside it. Phone and reduced motion: size chips with the price.
- **Occasion chooser** (`section.occasion` with `.oc-tabs` buttons, `.oc-fig` images and `.oc-panels` lists, the Nth
  of each belonging together): a tap changes the photo, the products with prices and the button. Whole without JS.
- **Fill the tray** (`section.build-order[data-slots][data-cols][data-currency]` with `ul.bo-list > li[data-name][data-price]
  [data-img][data-max]` and `a.bo-go`): + and - fill the tray's slots with cut-out pictures (an empty slot shows a faint grey outline of a bake, the list in
  turn, so the empty tray already looks like an order); the total is in the
  button (spoken politely to screen readers), which stays dimmed until something is picked. Fires a `build-order`
  event with the items and total. Needs cut-out pictures of each item. When (kit option, any site): the business sells a box, tray
  or platter of a set number of items (bakeries, gift boxes, catering), so the empty tray already shows the finished
  order and each tap fills it in (effects guide M4). Not for open-ended shops; they keep the starter shop.

## Ground colour, name behind, card grows, row pictures (7 Dec 2026)

From the inspo recipes (`docs/inspo/effects-desktop-phone.md` P3, O7, P15, M2). Shown to Tzvi as the artifact
"Four new kit effects".

- **Ground colour follows the product** (`data-ground="#hex" data-ink="#hex"` on any block): while the block crosses
  the middle of the screen, the page colour and text colour fade to its own (0.6 s; instant under reduced motion), and
  go back once no such block is in the middle. Written as inline body colours, not CSS variables, because sites
  already use `--ground` and `--ink` for their own colours. Pick colours from the product photo; the ink must pass
  contrast on its ground.
- **Name behind the product** (`section.name-behind` with `p.nb-word` (aria-hidden: the name is also in real text),
  `img.nb-obj` (a cut-out picture), `div.nb-words`): a word about a fifth of the screen wide sits behind the
  product; the button sits under it. On a laptop the word drifts slightly with the pointer; still on phones.
- **Card grows into the next scene** (`section.card-grow > .cg-pin > .cg-before + .cg-card > img + .cg-after`): a
  pinned photo card opens to fill the screen as the visitor scrolls; the words before it fade out first, and the
  words on it appear only once it is mostly open, so words never sit on a half-open picture. Under reduced motion it
  is a plain full photo with its words.
- **Menu rows with pictures** (`ul.row-pics > li[data-pic][data-alt]` inside `.row-pics-wrap`, plus
  `img.rp-preview`): on a phone each row gets a 56 px thumbnail; on a laptop with a mouse the thumbnails hide and one
  large preview beside the list changes as the pointer moves over the rows.

The pencil plan (3as.8) is now drawn once on a canvas when its photo loads, instead of by a live SVG filter: the
filter was redrawn on every frame and a slowed phone dropped half its frames (STUTTER below).

## Kit base, scalloped edge, swipe draw-in (5 Dec 2026)

Tzvi, 5 Dec 2026: "keep the more custom way but still have a way to build faster like of certain things we know work
or certain sizes for phones". Custom sites stay custom; what is already proven is not solved again.

- **Kit base** (end of starter `site.css`, opt in with `<body class="kit-base">`; a site without the class is
  unchanged). No sideways scroll (body and every `main > section` clip sideways, so a turned stamp or a disc that
  hangs over cannot widen a phone page; sticky and vertical overhangs still work); buttons, menu and footer links,
  selects and summaries 44 px tall; names wrap inside their card, prices stay on one line. Sizes by screen height in
  `svh`, never a max-height media query (Bawk Bawk's short-laptop rules were written for 700 px and missed a 753 px
  laptop): `--hd-h` the menu bar, `--fit-pad` a band's top and bottom room, `--fit-h` what is left; `.fit` makes a
  band one screen tall, `.fit-media` keeps a picture inside it with `--fit-words` of room for its words. `--t-lbl`
  sizes labels on pictures, tapes and badges so they fit a 360 px phone. blueprint.mjs ticks R3s.23 and R3s.22 for a
  site with the class (rules.json `built_by: kit-base`); section-shots and check-site still confirm them.
- **Scalloped edge** (`.scallop-t`, `.scallop-b`, both; `--s` the bite, 13 px): a coloured band meeting a cream one
  gets a paper tray-liner edge; the band overlaps its neighbour by `--s` and the neighbour shows in the bites. From
  Bawk Bawk (judges, 3 Dec 2026: hard edges between sections). Test: `#scallop-demo`.
- **Huge word** (`.huge-word` section, `.hw-word` behind, `.hw-obj` the cut-out product, `.hw-word.hw-line` the
  outline in front, `.hw-words` the headline; `data-word` the word (drawn, not text), `--hw-letters` its letter count, `--hw-ink` its colour): an opening
  where the product lands on one giant word the width of the screen, letters reading through it. The parts library's
  most-named idea (7 videos), first done by hand on Blazin' Boards. CSS only; needs a cut-out (no ground) product
  picture. Test: `#huge-word-demo`.
- **Swipe draw-in** (`.swipe-draw` on a list, an `svg.smear` in each item, `--d` its delay): each item's smear draws
  out once it is in view. The drawn state is `clip-path: inset(0 0 0 0)`, never `none`, which jumps. From Bawk Bawk's
  sauces, one swipe per sauce out of its cup in its own colour (after Olipop's colour per flavour); fits any site
  selling sauces, spreads, paints or drinks. Test: `#swipe-demo`.
- **Proven parts still in their site** (copy and restyle, keeping their phone and fit rules): Bawk Bawk's platter
  builder (wedges fill a round plate as flavours are picked), order slip (a receipt that writes each choice), tray
  counter (each product in a foil pan with a taped label, the lead one twice the size). Each joins this kit through
  3u.12 when a second site wants it.

## 3u items 6 to 10 (page pieces)

6. **Depth on laptops** (m491R3ewNgE): where the first screen shows separate pieces (cut-out products,
   scattered ingredients, balloons), each moves at its own speed as the page scrolls: sharp near pieces
   faster (`data-depth` 1.1 to 1.25), soft far ones slower (0.8 to 0.9), each shadow with its piece.
   Laptops with a mouse only; phones and motion off stay still. Never on a whole photo.
7. **One rotating word in the headline** (DCwh7SIfWL4), at most one per site: a word changes among three
   or four of the owner's real occasions or products every 2.4 seconds on a soft pill ("Cakes for
   birthdays / weddings / Shabbat"); the sentence reads right with every word; screen readers hear the
   whole list; motion off shows the first word. Not on a first screen that already has moving words
   (a film's chapter lines).
8. **A small tilted label over section headings** (m491R3ewNgE), as one site's own repeated touch: two
   to four words, its accent colour, turned 3 to 5 degrees, its shape from the business's world (a price
   tag, a stamp, a ribbon). A unique touch (3p), so never the same shape on two sites; written in
   fingerprints.json.
9. **Question cards** (ncQUil5c2Gw): each question is a rounded card; its "+" in a small accent circle
   turns into "x"; the answer opens inside the same card, its height growing smoothly; several can be
   open at once; built on `<details>` so it works by keyboard and without JS.
10. **Branches beside a map** (m491R3ewNgE), only for a business with two or more places to buy or
    collect: the list (name, street, town, what is there) beside a simple map in the site's colours with
    numbered pins; on a laptop the map stays while the list scrolls, on a phone the map sits above it.

**How a site is built**

## 3D picture, scroll list, pointer pull (8 Dec 2026)

Tzvi, 8 Dec 2026 ("Do all 3"), after the Awwwards counts (`docs/inspo/awwwards-2026-11-27`, `-12-08`): WebGL on 36 of
60 winners, a list that swaps a picture on about 10 of 57, and none of it in the kit. Each has two demos that look
different on test.html; a site changes the look and one behaviour (3c.17).

- **3D picture** (`gl-pic`): `<figure class="gl-pic" data-gl="ripple|bend|lens" data-gl-strength="1"><img></figure>`.
  One small WebGL shader, no library. ripple: rings spread from the pointer; lens: the picture swells under it; bend:
  the picture bends and splits its colours a little with scroll speed. A laptop runs all three; a phone runs bend only,
  at half size (ripple and lens follow a pointer, and a full-size canvas stuttered on a slowed phone), and keeps the
  plain photo otherwise. The `<img>` stays for its alt text and shows with no WebGL or less motion. The picture must
  be on the site's own address. Settings: `data-gl-strength`, `--gl-radius`.
- **Scroll list** (`scroll-list`): `<section class="scroll-list" data-sl-swap="fade|wipe|rise"><div class="sl-frame">
  imgs, one per line</div><ol class="sl-list"><li>…</li></ol></section>`. Laptop: the picture holds still while the
  lines pass it, and the line crossing the middle of the screen picks it (no mouse needed, unlike row-pics). Phone
  and less motion: each line shows its own picture above it. Settings: `--sl-side` (-1 puts the picture left),
  `--sl-dim`, `--sl-speed`, `--sl-radius`.
- **Pointer pull** (`pull`): `data-pull="0.3"` on a button leans it toward a nearby pointer (`data-pull-r` px,
  default 90), `data-pull-in` on its words leads it, `data-pull-tilt="14"` tips it in 3D; `data-pull-scene` with
  `data-pull-depth="26"` / `"-14"` layers moves them with the pointer, opposite signs read as near and far. Mouse
  only, never with less motion; everything eases back when the pointer leaves (`--pull-ease`).

## Turning object, pointer check (8 Dec 2026)

**turn3d** (`pieces/turn3d.css/.js`). It is for a flat product: a card, a board, a box lid or a book. The product is built in CSS 3D from its photo: a front, a back and edges as thick as `--t3-d`. It is held on screen while the steps beside it scroll, and it turns with the scroll. Each face darkens as it turns away from the light, and a soft gloss slides across the front.
- This is the Awwwards pattern of one 3D object as the page's constant. It appears on 6 of the 20 Sites of the Day studied 8 Dec: Agrumea, premotio, Continuance, Seasats, Warm and Fuzzy, Sobha.
- It needs no generated clip and no library. For a round or sculpted product (a loaf, a bottle) that travels across the whole page, use `travel.js` with a turn360 clip instead.
```html
<section class="turn3d" [data-t3-axis="flat"] [data-t3-flip] [data-t3-turns="1"] [data-t3-start="-24"]
  style="--t3-w:420px;--t3-h:240px;--t3-d:4px;--t3-r:10px;--t3-edge:#1B1714;--t3-card:#fff">
  <div class="t3-stage"><div class="t3-obj">
    <div class="t3-face t3-front"><img src="front.webp" alt="..."></div>
    <div class="t3-face t3-back" aria-hidden="true">optional: a photo or the name in the brand's type</div>
  </div></div>
  <div class="t3-steps"><div class="t3-step"><h2>...</h2><p>...</p></div> ...</div>
</section>
```
- **Axis.** `y` (the default) turns it like a card held up. `flat` lays it down at 60 degrees and spins it like a board on a turntable; the edge nearest the viewer is lit.
- **Turns.** `data-t3-turns` sets how many whole turns it makes over the section (`.5` for a board), and `data-t3-start` its first angle.
- **Side.** `data-t3-flip` puts the object on the left and the steps on the right.
- **Settings.** `--t3-gloss: 0` for a matte product. `--t3-scale` is set at .78 on a small laptop and .6 on a phone. Phones get no gloss, because moving it repaints every frame, which made the slowed-phone check stutter.
- **Phone.** The same story, not a cut-down one: the object holds the top 46% of the screen on the section's own ground, and the step cards (`--t3-card`) slide up under it.
- **Less motion.** It rests at its first angle.
- **Ours.** The object must be this business's own product, never a stock shape. The back face is where a site becomes its own: the best award objects show something new when they turn (Seasats' boat, premotio's cards). So the back carries something only this business has, from its real facts, never only its name in another colour. For example:
  - a cake box lid with the baker's handwritten note;
  - a business card with what it bakes and who bakes it (the Bake Away demo);
  - a board's underside with its brand mark burned into the wood;
  - a gift card with the shop's price list.
  Write it in CONCEPT.md's scroll story line as "made ours by ..." (3aa.38).
- **Demos.** `#turn3d-demo` (Bake Away's card on cream, turning on its upright axis) and `#turn3d-demo-2` (Blazin' Boards' board lying flat, half a turn, on dark green).

**POINTER in check-kit.** On a laptop, the mouse crosses every piece that should answer it, and the check fails if under 0.5% of the piece's pixels change. The pieces it tests are fan, glow-cards, name-behind, light-switch, pluck, gl-pic ripple or lens, pull, and anything marked `data-kit-pointer`. Before this, a ripple too faint to see passed every check. A new mouse piece is added to `POINTER_PIECES` in `scripts/check-kit.mjs`, or its demo gets `data-kit-pointer`.

## 3u.12 how a new piece joins the kit

12. **New motion is tried on a test page first** (ncQUil5c2Gw): any moving piece not already in the kit
    is built on its own small page with buttons that fire each state (add, remove, open, close, replay)
    and watched at 4 fps or more before it goes into a site; then it joins the kit. Before it is built, the
    rules it touches are looked up (search this file for what it is: review, button, photo, video, menu, price)
    and named in a comment at the top of its test section, so a clash is found on paper (Tzvi, 30 Nov 2026: "Do
    all 3", after a customer-video row was planned as a swiping row against 3ab.2). It joins the kit only when
    `node scripts/check-kit.mjs <its section id>` passes (no script error, no sideways scroll, no words under a
    picture, phone taps 44 px and no zoom on tap, check-overlap and check-reviews-open on the test page, and since
    7 Dec 2026: JUMP, the page does not scroll itself on load; STUTTER, smooth on a phone slowed 4 times (no more than a quarter of frames over 50 ms, none over
    250 ms); MOTION, nothing moves for a visitor who asked for less motion; PHONE, what the section's
    `data-kit-expect` says the phone and laptop show and hide; IPHONE, no error or sideways scroll in Safari's engine
    on an iPhone 13 size, with a picture) and its pictures from that check, at laptop, phone and iPhone size, have
    been looked at. Before a site uses it for a real business, Tzvi looks at it on his own phone.

## 3v layouts (7) and effects (8 to 13, 16)

**Layouts to choose from (7).** Pick by what the business has, never the same layout twice in a row on a
page. They are in scrollcraft/starter/kit/pieces/layouts.css, tried on kit/test.html.
- **bento**: boxes of mixed sizes with the key one biggest and first. Suits shops, beauty, events.
- **zigzag steps**: a picture and the words change sides each step, labelled "Step 1". Suits services,
  events, rentals ("how booking works"). It is one of the few places two lanes are right; one left edge
  (3s.4) still holds inside each lane.
- **callouts**: one product in the middle, its true facts around it. Needs a clean product shot.
- **pic-facts**: a picture beside four short facts. Suits rentals, salons, trainers.
- **peek-row**: a row of cards whose last one is cut off at the edge, swiped sideways. It says there are
  more. Suits flavours, rooms, past events.

**Effects to choose from, never on every site** (Tzvi: "there are many other mouse and scroll affects we
can choose from"). They join the kit pieces of 3u, the effects library and docs/inspo as options. A site
takes the ones that suit its business, never the same set as the site built before it, within the
budget of 3h.20.
8. **Light on the cards** (`.glow-cards`): a soft light follows the mouse across a row of price or
   treatment cards and the borders glow, the neighbours' too. Mouse only, plain on a phone, best on a dark
   ground. Salons, trainers, home services; wrong for photo menus.
9. **Fanned photos** (`.fan`): five or more of the owner's own photos under the headline, spread by the
   mouse; on a phone they spread once in view. Salons, decorators, trainers.
10. **Rolling letters** (`.roll`): the letters of a link or button roll up on hover. Hebrew rolls word by
    word. Any category.
11. **Circle reveal** (`.iris`): a second photo opens in a circle where the mouse enters; a tap on a
    phone. Before and after, closed and open. Galleries.
12. **Curtain between pages** (`.curtain`, kit.js): slabs of the brand colour sweep up on a link to
    another of the site's pages, and the next page opens as they leave. Never for #spots, new tabs, other
    sites or downloads; links work normally without JS or with motion off. Multi-page sites only.
13. **Picture buttons** (`.chips[data-for]` and `.swap`): buttons on the first screen change the big
    picture (Cakes / Boxes / Platters, Hair / Nails, rooms).
16. **Statement band** (`.statement`): one big line in the owner's words between groups of sections, the
    business's own words drifting slowly behind it. A pause, short, never holding the scroll.
    **Three to remember** (`.statement.remember` with an `h2` and an `ol` of three; 8 Dec 2026): the closing band
    for 3af.5, CONCEPT.md's three things each on its own card in heading-size type (3ab.7), leaning a little each way
    on a laptop, straight on a phone. Change the lean, card colour and type per site (3c.17).

## 3x.1 the product you can turn

1. **The product you can turn.** A shop with one main item may let the visitor turn it: a 3D model, dragged
   or swiped round, with up to four small dots on its parts, each opening one line of the owner's own facts
   (the hashgacha, what is inside, the size). The model is made from the owner's photo, through the API
   (Higgsfield API rule, cost checked first), and compared beside that photo before it stays; it looks
   the same as the item in the film and tiles. Two buttons turn it too. It loads after the page, and with
   no script or reduced motion it is their photo. The dots are 44 px to tap. ("Turn it over. Look
   closer.", video 3.)

## 3x.2 numbers that count

2. **Numbers that count.** A real number the business wants to impress with (five-star ratings, clients
   served, years, pieces in a box, minutes to deliver) may count up once when it is reached, ending on the
   exact figure; the figure is in the page's text, so with no script or reduced motion it simply shows.
   Never a number we made up or rounded, and never a price, least of all one on the high side: a price
   does not count up (Tzvi, 29 Nov 2026, Clean Plus). (Video 3.)

## 3x.5 and 3x.6 occasional touches

5. **A light that follows the visitor**, only for a business whose own world is dark (a night tour, a
   bar, candles): the opening photo is dim and a soft light follows the mouse, with a button to turn it
   off. On a phone, and with reduced motion, the light sweeps once by itself, then the photo is lit. It
   never dims the words or the main button. This is a cursor effect 8a.4 allows, as a unique
   touch. (Video 2.)
6. **One sentence that lights up as you read**, word by word from grey to ink as it scrolls past: at most
   one per site, and not on the site built just before. It is common on AI-built sites. (Video 4.)

## 3x.12 progress line

12. **A thin progress line** may run down the edge of a long single page (six screens or more). It is 2
    to 3 px, in the accent colour, hidden from screen readers, and never over the menu bar or the phone
    bar. (Video 3.)

## 3an.1 wheel with weight

1. **The wheel scrolls with weight on a laptop** (30 of 40 winners use Lenis; none of ours did). The starter's
   `site.js` eases the wheel to a target and moves the real scroll position, so `film.js` and every scroll listener
   read it as before. Off on touch screens and with reduced motion; the keyboard, the scrollbar, links and pinch zoom
   stay the browser's own; a wheel over a box that scrolls itself is left alone. A build keeps the starter's block;
   `check-film-video.mjs` must still pass with it. Checked by `scripts/check-award-body.mjs` (SMOOTH).

## 3an.3 slide over

3. **A choice (3ai.2): the next section slides over the last.** Marked `data-over`, the section rises over the one
   before it as a sheet with a rounded top edge, or product panels stack one over the other as you scroll, each a
   whole screen in its own colour (MyFrida's flavour panels, Polpharma, Grail, LPAS; about 8 of 37). On a phone it is a
   plain stack. Counts as one of the three decorations. Checked by LOOK: scrolled slowly on a laptop and a phone.

## 3an.7 lift footer

7. **A choice (3ai.2): the page lifts off its footer** (5 of 37). The closing giant name (3ai) sits in the footer
   (`.foot` marked `data-lift`, right after `main`), which stays put while the page above it rises away, so the end
   is revealed rather than scrolled to. Laptop only, the footer shorter than the screen; a plain footer on a phone.
   Counts as one of the three decorations. Checked by LOOK: scrolled to the end on a laptop and a phone.

## 3an.8 to 3an.11

8. **A choice (3ai.2): the opening photo shrinks into a frame** (Vineyard Hotel). As the visitor scrolls past the
   opening, its full-screen photo or film's last picture scales down into a framed picture (a portrait or a rounded
   card about a third of the screen) on the next section's ground, and the story or the first fact writes in beside or
   under it. One picture, no generation needed; a laptop only, a plain photo then the text on a phone. Counts as one
   of the three decorations. Built by the starter's `choices.js` and `site.css` (`[data-shrink]`).
9. **A choice (3ai.2): one colour panel per product line** (MyFrida). A business with 3 to 6 lines (flavours, cakes,
   cleaning types) shows each as a full-screen panel in its own colour, the same product photo or tub with that
   line's own things around it, the name big, its price and Add on the panel; each panel wipes up over the last with a
   curved or torn edge (3an.3's `data-over`). The colours come from the products themselves (3g.19), not a rainbow.
   On a phone the panels stack. Counts as one of the three decorations. Built by the starter's `site.css`
   (`.panels` of `.panel`, each with its own `--panel` colour). **Each line gets its own photo** (Tzvi, 28 Nov 2026):
   when the owner has one photo for all the lines, each line's picture is made with `scripts/hf.py` (`product=`,
   the owner's photo as Image 1, that line's own fruit, flavour or tools around it, on a ground of the panel's colour),
   as MyFrida shows the same tub with different fruit; generated by the standing OK of section 8, checked against the
   owner's photo piece by piece.
10. **A choice (3ai.2): the same giant name opens and closes the page** (ESR). The business's name is set huge in the
   opening (a third of the screen wide or more, the photo or film beside or under it) and comes back the same size,
   face and colour as the closing name (3ai), so the page reads as one piece. The headline that says the offer stays
   on the first screen (3g.18). Counts as one of the three decorations. Built with the starter's `.giant` class, the
   same element in the opening and the footer.
11. **A choice (3ai.2): a trail that follows the visitor** (House of Giants' footprints). A small mark of the business
   (crumbs, paw prints, sparkles, the logo's own shape) appears one by one down the side of the page as the visitor
   scrolls, and something of the business rises at the end (the product, the mascot). Marks are small, sit in the
   margin, never cross words or a photo, laptop only, gone with reduced motion. Counts as one of the three
   decorations, and as 3ae's object that travels with the visitor. Built by the starter's `choices.js`
   (`<body data-trail="assets/<mark>.svg">`, `.trail-end` on what rises at the end), which skips any spot over words,
   a photo, a control or a section with something sticky. Checked by `scripts/check-award-body.mjs` (TRAIL: a mark on
   words, a photo or a control on a laptop; any mark on a phone or with reduced motion).

## 3as.3 to 3as.8 kit options

3. **Photo in the name** (kit option; site-specific). The opening photo fills the screen, then shrinks into a slot
   between the words of the business's name and keeps changing photo there (`.nameslot`, `.nameslot-pic` in
   `scrollcraft/starter/kit`). For a short name with three or more strong photos of what it offers. From
   paulkalkbrenner.net and Form Studio ("SHOW [photo] CASE").
4. **Pixel dissolve** (kit option; site-specific). A full-bleed photo breaks into blocks of the next section's ground as
   it leaves the screen (`.pixels[data-pixels]`, `--to: <next ground>`). A hand-over with no shared object, for a
   business with nothing to pour or carry. A phone gets half the columns. From paulkalkbrenner.net.
5. **Pinned inset photo** (kit option; site-specific). A full-bleed photo with its words over it holds still while the
   words rise away and the photo draws in to a rounded inset, and the next words appear under it (`.inset`,
   `.inset-pin`, `.inset-pic`, `.inset-over`, `.inset-under`). The photo is cut, never scaled, so it stays sharp. A
   hand-over out of any big photo; the most repeated pattern in the second batch (Apple, and two other videos).
6. **Cut-out tiles** (kit option; site-specific). Each service or product cut out with no ground of its own, on tiles
   of one flat brand colour, the object breaking the tile's top edge and lifting on hover (`.cutouts`, `.cutout`,
   `--tile`). A category grid that reads as one set. Needs real cut-outs of the owner's own products (a photo shot on
   white can stand in: `.cutout.on-white`). From Jack Roberts' AnyVan site.
7. **Customers' videos** (kit option; site-specific). Upright 9:16 clips customers sent the owner, the first name and
   area under each, each playing muted while on screen, a round button for sound (`.reels`). They are reviews, so 3ab
   holds: all in view (two side by side on a phone, never a swiping row), only clips the owner may show, the name the
   owner was allowed to give. From AnyVan's "Word on the street" and Blaze Smith's shop videos.
8. **Plan to real** (an opening move, the 15th; site-specific). The business's own plan becomes the finished thing as
   you scroll: a cake drawing becomes the cake, a floor plan the cleaned room, a table plan the set hall. The best
   version is a scroll film from a matched pair of stills (the plan, then the real thing made from it; 3ae). The code
   version (`.plan-real`, `.pr-pin`, `.pr-real`, optional `.pr-plan`) builds the real photo up from the bottom over
   the drawing, and draws a pencil sketch from the photo when no drawing is given. `unused-moves.mjs` lists it as
   `plan-to-real`, with Nate Herk's architect site (a blueprint grows a steel frame, then becomes the tower) and
   MotionSites' Rooftop Dining. The film is made as a matched pair (Jack Roberts' method): the finished picture first
   (the owner's photo, or one made from it), then the plan made from that same picture ("the same view, as a pencil
   drawing" or "as a blueprint"), so every line of the plan sits where the real thing will be; then one clip from
   the plan as its first frame to the real picture as its last. When: choosing the opening of a maker's site (cakes,
   events, cleaning, building, gardens), it is one of the options put forward, first when the owner has a real
   drawing, plan or sketch of their own (none of our sites opens this way yet, 30 Nov 2026).

## 3am.4 more choices

4. **More choices for the menu** (3ai.2; each counts as one of the three decorations and is never required):
   - **The labelled exploded view** (Kyle Skelly's VR headset, `mvfo3pUiCCA-exploded-product-on-scroll.png`; Matt
     Penny's headphones, `aD9X6Lc3dVk-exploded-headphones-blender.png`): the product comes apart as the page scrolls
     and each part is named with a real fact from the owner. Only for a product with real layers or parts (a layer
     cake, a sandwich, a ring's stones, the parts a repair shop replaces). The parts and labels come from the owner's
     own photos and words, never guessed. Never on prices or order controls (3ak.4), and not on the shop or menu pages
     (3al.8).
   - **The card that grows into the next film** (`mvfo3pUiCCA-card-grows-into-next-film.png`): a small clip in a
     section grows to fill the screen and becomes the next scene. Only on a site with two or more films; the handoff
     of 3ae.
   - **The paper-cut scene drawn in code** (Matt Penny's Lemo Opuscar style, `aD9X6Lc3dVk-paper-cut-style.png`):
     layered cut-paper shapes with one soft light, in the site's own colours, for a business with a story to tell (a
     guide, a family bakery). Free; the same care as 3ak.1 (aria-hidden, still under reduced motion, never behind
     prices).
   A signature section may also take the form of **a chooser on two axes** (Nate Herk's "Find your drink",
   `DByAR5Su1Yw-find-your-drink-map.png`), on a `- signature:` line of 3ad.1 like any other: the visitor drags a marker
   onto a map whose axes are the business's own (strong to gentle, sweet to savoury) and the nearest real item shows
   with its real prices and Add button. Only for a menu of eight or more items, each placed on the map from what the
   owner says about it, never guessed.
   Checked by LOOK, and the count by check-compared TREATMENTS as for every decoration.

## 3al.7 new choices for the menu

7. **New choices for the menu.** These join the menu of 3ai.2, where they are listed: each counts as one of its
   three, is chosen by the category fit of 3t, and is never required.
   - **The split opening:** the business name splits along a hairline and opens into the hero photo (videos 2 and
     1; `Op5kncXOL-A-split-intro-halves-opening.png`). Code only.
     When it applies: every split opening, on every size. On a phone the halves stack top and bottom, so the product
     is placed on the line itself and stands on both grounds there too, never wholly on one (Tzvi, 27 Nov 2026, Bawk
     Bawk); `check-opening-photo.mjs` fails it as SPLIT.
   - **The branching hero,** for a business with two offers: two clips from one start picture, one per half of the
     screen (video 5; `V16Yhbu2eKg-branching-hero-two-halves.png`).
   - **Layered parallax from one photo,** with the business name behind the subject; the layers are cut as
     transparent PNGs (video 15; `OoRjBPxKN24-solenne-wordmark-behind-model.png`). Off on phones (8).
   - **The video-to-layers handoff:** at its last frame the clip is swapped for the same picture as layers in the
     same place and size, so the page can respond to the pointer (video 24).
   - **The panel wipe:** a panel rises over a still picture; the picture itself does not move (video 27;
     `MJojygFwGjA-panel-rises-wipes-over-image-labels-up.png`).
   - **The light switch and the cursor flashlight,** only for a business whose story is light or mood (a restaurant,
     a hotel, a lamp shop) (video 21; `SLnGJ9iezYo-sommers-toggle-dark-start.png`).
   - **A custom cursor** (Tzvi, 22 Nov 2026, "add them to the menu"; The Whipped Cup's cloud pointer is the worked
     example): a pointer drawn from the business's world. Its pointing spot is plain and sits where the eye expects
     it, so buttons are as easy to hit as with the arrow; it becomes the normal text cursor in fields; laptops only
     (phones have no cursor, so nothing depends on it); off under reduced motion if it moves on its own (video 26).
   - **The photo sphere** (same day): a ball of the business's own photos that turns as you drag it, cards facing
     the viewer, the logo inside (video 23; `mRYHgnnrCks-clares-photo-sphere-around-logo-a.png`). Only for a business whose work is many good photos
     (events, decor, balloons); never on the shop or near prices; a plain grid of the same photos on phones and under
     reduced motion.
   - **Made by hand** (Tzvi, 23 Nov 2026, Burnt Meatboards: "Option b with hand setting it up like the inspo",
     "Gloved"; Burnt is the worked example): when a film has to bring a product's pieces onto the scene (a board,
     a cake, a bouquet, a tray), hands lay them into place in a few short moves instead of the pieces falling or
     appearing. The hands reach in from the far side of the frame (from behind the table, like someone serving
     across it), so they stay small and the product stays in view; each piece is seen as it touches down; each move
     is one clip between two stills of the arrangement (made by lifting groups off the finished still with an image
     edit, keeping only what the edit took away). Gloves (matte black for meat and grill) unless the owner's own
     hands are filmed. Only for a business that makes things by hand; never as a decoration on a page that has no
     film (pin `docs/inspo/pinterest-burnt-reveal-2026-11-23/08.jpg`; `docs/inspo/product-films-2026-10-21/platter-build-9.jpg`).
   Checked by LOOK, and the count by check-compared TREATMENTS as for every decoration.

## 3ak.1 live art

1. **Live art drawn in code, behind the words: a choice.** A field of lines or dots drawn on a canvas behind the
   first screen or one section (`cwai-flow-field-hero.png`). It is on the menu of 3ai.2 and counts as one of the
   three decorations. When picked:
   - It is seeded from the business's name, so no two sites get the same pattern, and it uses only the site's own
     colours (BRAND.md).
   - It bends round the pointer on a device with a mouse (`hover: hover`) only. A phone gets fewer lines and no
     pointer effect. Under reduced motion it is drawn once and holds still.
   - It is `aria-hidden`, stops drawing when it is off screen, and the words over it still pass `readable.mjs`.
   - It is never on the product photo, the prices or the order form (4).
   - Planned on the `- treatments:` line. Checked by LOOK at laptop and phone with reduced motion on, plus
     `readable.mjs` for the words. Free to make: code, no generation.

## 3ao.1 story to button

1. **A choice (3ai.2): the story ends at the button** (Ben AI's own landing page, frames 6:12 and 6:26). The page's
   one device advances one step a section as the visitor scrolls, and its last step is the call to action itself.
   Ben's is a to-do list. Each section ticks one item, and the last screen reads "One task left." with "Join the
   Accelerator" circled and the Join button under it. For a cleaner, a room checklist ticks off and its last line is
   "Book us"; for a bakery, a box fills one slot a section and the last slot is the order button; for a mover, a
   route passes its stops and the last stop is the quote. Every step is something the business really does or sells
   (section 2, only the facts it may use), and the device is the business's own thing (3af.1, 3aj.15's thread), never a stock checklist icon.
   **When:** after the opening, through the body. With a scroll film, the film keeps its own story (3aa.2) and the
   device starts where the film ends. On a phone the steps read the same, one per section, with no pinning needed.
   Counts as one of the three decorations, written on the `- treatments:` line as `story to button: <device>`; a
   device drawn from their own mark (3af.1) still counts once, not as two.

## 3ai.2 menu items (sliced word, ending backwards, story act, thread object)

   - the sliced word: a giant word of theirs (their name, a product line) built from five level strips that slide in
     from alternate sides as it arrives, broken apart as it leaves or re-formed when a tab picks it (`data-slice`,
     `scrollcraft/starter/slice.js`; from the mushroom site Tzvi sent on 30 Nov 2026, "i like how the letters form and
     unform"; Homespread's GRAINHAUS, dip names and HOMESPREAD); a backdrop word is aria-hidden and may sit behind a
     travelling object, never behind words that are read;
   - the ending is the opening run backwards: the page closes on the movement it opened with, played the other way,
     from one clip (Homespread's halves close into the loaf in the opening, and the same clip backwards breaks it open on
     their table at the end: one paid clip for both; from the DRIP bottle, whose cap comes off and goes back on,
     30 Nov 2026);
   - the story act: one stage pinned under the menu bar for a few screens while the object stays big in its middle and
     each scene does one thing to it, with one giant word and one line a screen and each new ground grown as a circle
     from under it (`scrollcraft/starter/act.js`; Homespread's crust, crumb, dips and Shabbos spread, 1 Dec 2026, after
     Tzvi's six reference sites, `docs/inspo/videos-2026-11-30-flow`, and two judges who asked for the object as the
     hero); laptop only, every word on it said again below;
   - the thread object lands in every section down to the footer: it travels on after the opening and becomes part of
     each section's own picture, landing on something in it, never only passing by, and is still there at the close
     (Honey Lab's bee landing on the flower and then on the jar; the mushroom site's discs, which stay through every
     scene; `docs/inspo/videos-2026-11-30-flow`, 1 Dec 2026); built with `starter/travel.js` stops that ride in each
     picture, checked by check-travel;

## Order sheet and site test (7 Dec 2026)

Both from the Super Admin "Site results" tab (Tzvi, 7 Dec 2026: "Do all 3"). Options for new sites, never added to an
approved live site without Tzvi's yes.

1. **Order sheet** (kit option; universal for sites with a shop page). Over 30 days, 229 opens of a shop or order
   page became 8 orders, the biggest drop of the funnel; Bramble keeps the order on the page the visitor is on. With
   `<body data-order-sheet>` every link to the site's shop page (`data-order-sheet="order"` when the page is called
   order) opens it in a sheet over the page instead of loading it: the full screen on a phone, a tall sheet rising from
   the bottom on a laptop, a strip at its top with the close button so it never covers the shop's own buttons. Back,
   Escape and the close button close it, the page keeps its scroll place, and the basket count shows what was added.
   The shop page, opened with `?sheet=1`, drops its menu bar (`#top`), footer and phone bar and its header gap
   (`html.in-sheet`). Copy `pieces/order-sheet.js` into the site's site.js (every page: the opener runs on
   the others, the in-sheet part on the shop) and `pieces/order-sheet.css` into site.css. The starter shop sends WhatsApp
   through `top.location` when the new tab is blocked, so it leaves the sheet. Shop page opens still count in the
   funnel (the frame's page is a visit like any other). Tried on Gifted Israel at phone and laptop size.
2. **Site test** (universal; nothing to copy). Two versions of one part on a page: `data-ab="<test>"` (letters,
   digits and dashes, up to 30) on any element, and `data-variant="a"` and `data-variant="b"` on the two versions.
   The server (frontend/server.js) shows each browser one of them, the same one on every visit and page, and tags its
   visits and taps; Super Admin, Site results, "Site tests" compares their taps per 100 visitors and names a winner
   only when both have 150 visitors and the gap is too big to be chance (`ab_verdict` in
   backend/routes/admin/site_results.py). One test per site at a time; a new test name starts a fresh split. Opened
   as a file or in the owner's editor both versions show. When it is decided, keep the winner, delete the other and
   the `data-ab` mark, and write the result into the part's record (`docs/parts/README.md`).
   **Pooled** (7 Dec 2026): a test name used on two or more sites is also judged on all of them together, so quiet
   sites reach 150 visitors a version between them. New sites take their test from `docs/parts/tests.tsv` (the first
   queued one that fits) and use its id as the name; `scripts/site-results.py --tests` reports them every week and
   marks the decided ones for Tzvi (rule 3at.3). The first one is built into the starter shop: `shop_page(..., test="costs-in-basket")` (version a shows
   the delivery line in "Your order" from step 2, version b from the first item; best with `delivery_fee` or `free_over`). The second, for any site: `again(href, label)` in
   sitekit, put after each proof section, repeats the main button for version b only (repeat-action). `shop_page(...,
   delivery_fee=25)` copies the owner's fee from their order settings: the basket shows it and the total includes it,
   as the server's saved total does. publish-page warns when a new site has no test. Every page also reports how far each page view got (mir-taps.js, the
   `seen` call): Site results, "Reached" per part, and `site-results.py <slug>` section by section.
