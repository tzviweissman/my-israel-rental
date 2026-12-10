# Starter for a designed site

Learned from Chicken Munch, The Whipped Cup and Nails by Elisheva (19 Oct 2026),
which each rewrote the same skeleton by hand. The starter holds **how a site
works**, never **how it looks**: every business still gets its own brand,
opening and signature moment, and `scripts/check-fingerprints.mjs` fails a
build that comes out too close to another.

**Its look is a placeholder, not a design** (rules 3ad, 17 Nov 2026). The menu
bar (`header.top`, `a.mark`, `nav.nav`, `div.top-r`), the `.sec` heading and
card grid, the numbered steps and the dark `.close` band shipped on 15 live
sites almost unchanged, so every site matched after its opening
(`docs/inspo/sameness-2026-11-17/`). Keep what they DO (phone menu, basket
count, footer facts); rewrite their markup and look for each site, from its
category and its references. `scripts/check-body-alike.mjs` refuses a new site
whose menu bar, steps or closing band shares 60% of its classed elements with a
live one; `check-signature-body.mjs` wants two sections only this business
could have; `check-rhythm.mjs` wants grounds that change, one headline jump and
one edge-to-edge section.

## Steps

1. **Fetch the business** (one command, writes nothing live). From `backend/`:

   ```bash
   PYTHONIOENCODING=utf-8 railway run --service "my-israel-rental Backend" "$(cygpath -w .venv/Scripts/python.exe)" ../scrollcraft/starter/fetch_business.py <slug> <folder>
   ```

   It writes `src/record.json`, every photo as `src/owner/pNN.jpg` and a
   numbered `sheet.jpg`. Read the sheet first (rules 3o.6). Draft the
   owner's questions now and start building while they answer (rules 0b.2a).

   **Extend any big photo that is not the screen's shape** (rules 3c.12,
   27 Oct 2026). Run it with the backend venv python; `extend_photo.py -h`
   has the full steps:

   ```bash
   python ../../starter/extend_photo.py pad assets/<photo>.webp gen/ext
   # one nano_banana_2 fill (2k, canvas as image_references) per canvas -> gen/ext/fill-wide.png, fill-tall.png
   python ../../starter/extend_photo.py paste gen/ext/canvas-wide.json gen/ext/fill-wide.png assets/<photo>-wide.webp --width 3600
   python ../../starter/extend_photo.py paste gen/ext/canvas-tall.json gen/ext/fill-tall.png assets/<photo>-tall.webp --width 1200
   python ../../starter/extend_photo.py ultra gen/ext/canvas-wide.json assets/<photo>-wide.webp assets/<photo>-ultra.webp --width 4200
   ```

   Serve the three with `<picture>` as RS Modest's doors do.

   **A new still with several products in set places (a counter from above, a row of boxes), wide and tall:** draw the
   layout in code first, `python ../../starter/layout_still.py gen/layout.json gen/film` (coloured sheets with each
   product's cut-out, 3 across wide, 2 across tall), then give `_layout-wide.png` and `_layout-tall.png` to an image-edit
   model through `scripts/hf.py` as Image 1, with a real photo of the set as Image 2 ("Image 1 is a rough layout seen from
   straight above ... each item in the layout's place, its exact colour"). The meat site's counter came out right first
   time both ways (9 Dec 2026, builds/mir-meat/gen/film_stills.py).

   **Layers of one picture** (rules 3at.1, 9 Dec 2026): `layer_split.py`, called from a build's `gen/` script (the
   hook allows paid calls only there). `split(photo, "remove", "Remove the ...", out_dir, name, why=...)` gives
   `<name>-back.jpg` and `<name>-front.png` cut to the pixel; `luma(black_picture, out)` turns mist or steam made on
   black into a see-through layer. Look at `<name>-check.jpg` each time. Worked example: Boxed Israel's mist over
   her rooftops (`builds/boxed-israel/gen/layers.py`). Self-check: run the file with no arguments.
   An opening to offer among the three first screens: a soft layer that rises over the product as you scroll
   (steam over a bakery's bread, mist over a city, cloud over a drink), from KUMO's cloud bank
   (`docs/inspo/videos-2026-12-09/kumo-yuzu-hero.jpg`). None of our sites has it yet.

   **Cut one part out of a busy photo, free** (a letter cake off its board, a bottle off a shelf; 28 Nov 2026):
   `cut_part.py photo.png --grid` writes a gridded copy to read a rough outline off, in percent; then
   `cut_part.py photo.png --outline "x,y x,y ..." --not "<ground between bars>" --out assets/part.webp --find
   assets/<photo>-wide.webp --find assets/<photo>-tall.webp` cuts it (GrabCut), writes `<out>-check.jpg` to look at
   for leftover ground, and prints where the part sits in each picture as fractions, ready for `data-*` attributes.
   One product on a plain ground needs no outline: `backend/utils/cutout.py` (ISNet). Several separate things in one
   photo (a row of slices, scattered herbs), one cut-out each: `split_row.py photo.png out_dir [--name s]` (ISNet on
   the whole photo to find them, then on each one's crop for a clean edge; `--boxes` when two touch), and look at
   `<name>-check.jpg` (10 Dec 2026, the mir-meat slices).

1a. **Write the blueprint before anything else** (page rules 0b.0): `node scripts/blueprint.mjs <folder>` (from the
   repo root) writes `BLUEPRINT.md`, every rule as a step with what the record decides filled in. Plan each
   stage, `node scripts/blueprint.mjs --check <folder> <stage>`, then build it and tick its lines.

2. **Copy the skeleton** into `scrollcraft/builds/<folder>/`: `site.css`,
   `site.js` and a `gen/build.py` that imports `sitekit` (example below).
   In `site.js` set `BASKET_KEY`. In `site.css` replace every CHANGE token
   with this business's brand, from its own logo, photos and menu.
   The web basics (rules 3x.8, `scripts/check-web-basics.mjs`) come with the kit: the skip link, the
   live basket count, footer headings as h2, and the business for Google (set `ld_type`, e.g. `Bakery`,
   and `ld_extra` from the record). The build still owes: a 1200x630 share picture, `fetchpriority="high"`
   on the opening picture, `loading="lazy"` far down, labelled fields with type and autocomplete, and a
   `role="status"` line for the form's errors and sent message. A build made before 4 Nov that is
   regenerated adds `.foot.full h2` to its own site.css (its footer headings were h4).
   Gift cards (rules 3x.14): copy `gift.js` beside `site.js`, put `SITE.gift_section()` on the order page and
   `<script src="gift.js"></script>` in its tail. It stays hidden until the owner switches gift cards on.
   Owners change the site from their dashboard (Cakes by Tova, 29 Nov 2026; `public/pages/mir-listings.js`):
   put `kit.holidays()` on the home page after the product or seasonal sections, so a new holiday listing gets its
   own section, and give every seasonal section, its picker tab and panel `kit.listing(<listing id>)`, so switching
   that listing off hides them. Products, photos, sold out, pauses and deals need nothing from the build.
   Ready sections from what the judges asked for most (docs/judge-lessons.md, 30 Nov 2026), so a site starts from
   them instead of rows of equal cards: `kit.big_object()` (one oversized object bleeding off the screen, words in their
   own column; alternate `end=True`), `kit.photo_pause()` (a full-bleed bright photo with one line, before the close),
   `kit.block(ground, ink, ...)` (a whole section on a colour from the product), and the type scale's `--t6` for the
   opening headline (`.hero-h`, over twice the section headings) and `.big-num` for prices and numbers.

3. **Write CONCEPT.md first** (page rules 3q): three ideas from saved effects in `docs/inspo` (cite the pictures), one from the business's own words, the choice, the wow gate. `node scripts/check-concept.mjs <folder>` checks it, and publishing a new page refuses without it.

4. **Choose the look before writing any section**, and write it into
   `scrollcraft/fingerprints.json`: hero, signature, nav, close, layout,
   ground, `own_colours` (colours from their logo or menu), and `effects`
   (one id per kind from `_effects`, each found by a fresh search, rules 3p.4). Then run:

   ```bash
   node scripts/check-fingerprints.mjs scrollcraft/builds/<folder>
   ```

   A clash means changing the new site's fonts, colours or design. Never
   change an existing site to make room. Run it again before publishing.

5. **Build the business's own parts** below the marked line in `site.css`
   and in `gen/build.py`: the opening, the signature moment (rules 3n), the
   sections, the Shop (or Book) page: menu and order on ONE page, built as a
   product page (rules 3k; copy the shape of builds/whipped-cup/gen/shop.py and
   shop.js), each item's rules (3l), and the deal shown where the owner's
   prices make it real (3j).

   Since 6 Dec 2026 (new sites; Baymard's product-page research): a catalog item's `details`
   ([[title, text], ...]) show in its sheet as sections that open, never tabs, and
   `shop_page(free_over=250)` puts the owner's free-delivery threshold in the sheet and the
   basket ("₪130 more for free delivery", then "free"). The sheet's Add already shows the price.

   The starter's shop (`shopkit.shop_page()`, `shop.js`, `catalog.js`) lays
   itself out by the number of products (shop research, 13 Nov 2026): up to 6
   are big cards, 7 to 40 are rows like the food apps, more than 40 sit two to
   a row with sort, "hide sold out" and Show more after 24. From 20 products
   there is a search box; past 4 kinds an "All" button lists every kind with
   its count; the kinds row stays at the top and lights up where you are. A
   card's Add turns into − 1 +, the phone bar appears only once something is
   in the basket, and an empty basket is one line. "Most ordered" shows only
   when the page carries real order data in `#mir-popular` (nothing supplies it
   yet). Sites built before this keep their own copies and do not change.

6. **Check in the background, all pages at once**, from the first draft:
   `clipped.mjs` and `readable.mjs` per page, run in parallel. Then the wow
   gate (3n) before anything is shown.

## gen/build.py

```python
import sys; sys.path.insert(0, '../../starter'); import sitekit as kit

SITE = kit.Site(
    name='The Whipped Cup', short='The Whipped Cup', slug='rena-lipschitz',
    pages=[('index', 'Home'), ('shop', 'Shop'), ('contact', 'Contact')],  # menu and order are one page (rules 3k)
    contacts=[kit.Contact('whatsapp', '+1 929 993 6768'), kit.Contact('email', 'thewhippedcup@gmail.com')],
    fonts='family=Fraunces:wght@500;700&family=DM+Sans:wght@400;700',
    cta=('shop.html#order', 'Basket'), bar=('From ₪40 a jar', 'Each jar makes 3 to 4 coffees'),
    place='Ramat Eshkol, Jerusalem', close_title='Your cup, your cloud.')

SITE.write('index', 'The Whipped Cup · ...', 'description', 'og.webp', OPENING + SECTIONS + kit.gallery('From our kitchen'), OPENING_JS)
SITE.write('contact', 'Contact · ...', '...', 'og.webp', SITE.page_head('Say hello', '...') + CONTACT + kit.faq('Your questions'))
```

`kit.Contact` kinds: `whatsapp` (WhatsApp or call), `whatsapp-only`, `call`
(call only, no WhatsApp), `text`, `email`. Ask the owner which number takes
what (rules 3o.4). `kit.price(90)` sets the ₪ in the body face (3o.5).

**Shops with sizes, or in dollars** (from Burnt Meatboards, 18 Nov 2026). Give
each catalogue item `currency: 'USD'` (one currency per business; ILS when
absent) and `kit.catalog_js()` writes the sign for `catalog.js` and every
price `shopkit` writes. A product whose listing has options gets
`sizes: [{id: '<product id>::<option id>', name, price, out}]`: its card says
"from" the cheapest size in stock and "Choose size", the sheet picks the size
(sold-out sizes off), the basket line is the size, and the order is saved with
its `option_id`. `price_kind: 'quote'` shows "Ask for the price" and opens
WhatsApp; `w: 0` (no photo) gives a one-column sheet.

## Ready parts and the one check (24 Oct 2026)

- **The builder brief**: every build or rework starts from `docs/build-brief-template.md`, filled in, nothing deleted. Each line is a mistake that already reached Tzvi.
- **`choices.js`**: three of the 3ai.2 choices from the Awwwards study, used only when CONCEPT.md picks one: the opening photo shrinking into a frame (3an.8, `data-shrink`) and the trail down the margins (3an.11, `<body data-trail>`); the colour panels (3an.9, `.panel`) and the giant name opening and closing (3an.10, `.giant`) are site.css only. Markup at its top; `choices-test.html` shows all four with Gremier Coffee's photos (open it as a file, at a laptop size and a phone size).
- **`film.js`**: the opening film that follows the scroll (frames on a canvas, chapters by scroll point, passes so it scrubs at once). Copy it into the build, include it after `site.js`; the markup and CSS are at its top. `american-crust/gen/film.sh` makes the frames from a joined film. A film narrower than the screen fades its edges into the page (a generated clip's ground never matches the page's; Boxed Israel, 3 Dec 2026); a full-bleed one keeps hard edges, and `data-edge="fade"` or `"bleed"` on the section decides it.
- **`travel.js` and `turn360.py`** (30 Nov 2026, Homespread's loaf): one object that travels down the home page turning as it goes (3ae.2, `data-travel`). Copy `travel.js` into the build and call `Travel({...})` with its stops; the markup, CSS and the meaning of a stop are at its top. It is built the way the award sites do it (a smoothed scroll, every frame of the turn blended on a canvas, size by transform, the shadow in the canvas, a lean and a forward tip from its speed), each against a glitch our first version had, and check-seams drives it with a real mouse wheel (SMOOTH: no move over 150 px in a frame, no stretch under 50 fps). For a real 360 of the owner's product: `turn360.make_clip()` from a build's gen/ script (one paid Kling clip, price read from the API), then `backend/.venv/Scripts/python scrollcraft/starter/turn360.py frames gen/pics/turn.mp4 scrollcraft/builds/<site>/assets/turn`, which cuts every frame and prints the canvas size and any SHAPE line (a clip that reshapes the object instead of turning it); look at the flagged frames before using them.
  - Since 30 Nov 2026 (Homespread, after Tzvi's six reference sites): `Travel({ spin: 2 })` turns it at one steady rate, and a stop with `face: true` lands it front first. Stops hold their place on the screen while the page moves past, and only `ride: true` stops (a photo it sits in) move with the page. `clear()` fades it out before the menu bar. Every instance is in `window.TRAVELS` for `scripts/check-travel.mjs`, which publish-page runs: never cut off, no words over it, no stop without a place.
  - Since 3 Dec 2026 (Boxed Israel's box, carried from the opening to a doorstep): one still picture instead of turning frames, `Travel({ el, still: 'assets/box.webp' /* or an <img> */, stops })`, no count or src; `travel.swap(picture)` changes it later (the visitor picks another box). The canvas width and `data-frame-h` give the picture's shape.
  - `turn360.py frames` now picks frames at even steps of the movement (Kling eases in and out, which made the loaf all but stop once a turn) and writes `box.json` (the frames' box in the clip's pixels), so a page can lay one clip's frames exactly on another's. `--once` cuts a movement that does not come back round, such as two halves closing into the loaf. Played backwards, the same frames are the opposite movement: Homespread's opening closing clip is also the loaf breaking open on the table, one paid clip for both ends.
- **`slice.js`** (30 Nov 2026, from the mushroom site Tzvi sent): a giant word with `data-slice` builds from five level strips sliding in from alternate sides (`data-slice="inout"` also breaks apart as it leaves; `data-slice="on"` builds each time it gains `.on`, a tab's word). The CSS is in site.css (`.sliced`). Load `slice.js` after the page; under reduced motion the word stands whole. Give a backdrop word `aria-hidden="true"`. Another script cuts its own words with `window.Slice(el)` and `data-slice="manual"` (it sets `--slp` itself), as act.js does.
- **`route.js`** (1 Dec 2026, from OHM's drawn bike, docs/inspo/videos-2026-12-01, and Boxed Israel v18): the product's own line drawing rides a winding route down the left edge for the whole page on laptops, leaning into its turns, and changes with the story, one beat per section: `Route({ el, beats: [{ id, word, state, dark }], start, on })`. The site draws the product as an inline SVG and moves its parts per `[data-state]` in its own CSS; the words keep `--route-gutter` (150 px). It reads the first section still reaching past the middle of the screen, so a pinned section over the next counts until it has gone. CSS in site.css (`.route-ride`), test page `route-test.html` (four sections, a box that opens, is stamped and gets a note). Laptops only, off under reduced motion; a kit option, never a default.
- **`act.js`** (1 Dec 2026, from Homespread's story act after Tzvi's six reference sites and two judges): the story act, one stage that sticks under the menu bar for a number of screens while its scenes run round the object in its middle. The scenes are data: `Act({ el, scenes: [{ to, ground, ink, word, line, side }], end, handover, drive })`. Each new ground grows as a circle from under the object, each giant word builds from slice.js's strips and breaks as the next one comes, and each scene has one line on the other side. Pieces are the site's own `.act-piece` elements with `data-act-in="a,b"` / `data-act-out="c,d"` (screens). An optional `handover` moves a piece into the next section's picture box as the stage lets go. travel.js holds the object at `act.centre()` with stops at `act.at(t)`; `drive: 'travel'` lets Travel's `each(y)` call `act.run(y)`, so the two share one smoothed scroll. Laptop only, off under reduced motion, CSS in site.css (`.story-act`, never `.act`, which is the button row on many of our sites). `act-test.html` is the starter's test page for it: three scenes, two pieces and a hand-over, with a stand-in object.
- **`turn360.py edges <file or folder> [--fix]`** (1 Dec 2026): a cut from a light ground keeps a light rim, invisible on a light page and a halo on a dark one. FRINGE flags an edge lighter than the object just inside it, in the worst of 8 sectors round it (owner cut-outs measured 0 to +26, Kling frames +64 to +114, the limit is 40), and SOFT flags a frame of a clip far under the clip's median sharpness. `--fix` takes the edge in 1 px and feathers it 0.7 px, again up to 4 px while it is still light, and writes `<name>-e` beside each file. `frames` reports the same lines and fixes with `--fix`; a build's own frames script can call `turn360.edge_notes(cuts)` and `turn360.fix_edge(rgba)`.
- **`phone_loop.py`**: the phone opening that plays by itself on repeat, from the build's phone frames: `python ../../starter/phone_loop.py assets/film/m assets/film/phone-loop.mp4`. Run it again whenever the frames change. The 250 scroll frames at 15 fps squeeze any film into about 17 s; to keep the film's own pace, cut a 24 fps set of phone frames into a scratch folder and pass `24` (american-crust/gen/film.sh does this). An option for new sites: `--tail 1.5` plays the film once, then rocks its last 1.5 s back and forth so the opening rests on the finished product (the page snippet is at the top of the script). Every video it writes is yuv420p, the only format publish-page accepts (iPhones play nothing else).
- **`hf.py`, `still.py`, `clip.py`** (23 Nov 2026): paid Higgsfield API pictures and clips. `hf.py` loads the key from this checkout or, in a worktree, the main one, and holds the model names that work on our account (`IMAGE_EDIT`, `VIDEO`): change a name there, never in a build's copy. `python ../../starter/still.py gen/out.png <picture> "<prompt>"` edits a picture (the result is often square: cut through plain background or extend it; to keep a whole object in frame, pad the 16:9 picture to a square with grey bands first, `ffmpeg -i in.png -vf pad=1920:1920:0:420:color=0x808080 pad.png`, and ask for the bands to be filled: the model keeps the middle as it was, where a plain edit cropped the tray twice on American Crust, 25 Nov 2026); `python ../../starter/clip.py <start.png> gen/clip.mp4 6 "<prompt>" [end.png]` makes a clip landing on a chosen frame, `--resume` picks one up.
- **State classes a script toggles carry the part's name** (4 Dec 2026, Rendrly): `.wordsoff`, `.film-on`, `.pupil-live`, never a bare `.away`, `.on`, `.done` or `.hidden`. A site's own stylesheet often already has a bare one with `!important` (Rendrly's `.away{opacity:0!important}` hid the eye's overlay at the film's hand-over, and it took a frame-by-frame hunt to find). Before adding a class, `grep -n "\.<name>\b" site.css` in the build; a match means pick another name.
- **`node scripts/check-build.mjs scrollcraft/builds/<folder>`**: every check in one command (site, fits, motion and readable on every page; concept, fingerprints and rules for the site), four at a time. Nothing is shown to Tzvi or published until it passes.

## The kit (rules 3u, 29 Oct 2026)

Start every new site on `<body class="kit-base">` (the end of site.css; kit/README.md "Kit base"): proven phone and
laptop sizes, no sideways scroll, 44 px controls. Run `node scripts/section-shots.mjs <build>` after every change.

`kit/pieces/` holds the tested moving pieces, one .css and .js file each after `kit/base.js` (split 7 Dec 2026), starting with from the seven videos: the first screen
arriving in order (`data-arrive`), laptop-only depth (`data-depth`), one rotating headline word
(`.rot`), a tilted label (`.tilt`) and question cards (`details.faq-q`). Copy the parts a site uses
into its own site.css and site.js. `kit/test.html` has buttons that replay each piece; a new moving
piece is tried there first (3u.12), then added to the kit.
To show an owner a site or an idea, send a video, never a recording made while testing: `node scripts/record-owner-video.mjs <url> --out <name> [--type "<selector>=<text>"] [--scroll "<selector>"]` lets the opening play, types into a field letter by letter if asked, scrolls slowly to the end, and writes `<name>-laptop.mp4` and `<name>-phone.mp4` (upright, a touch phone; most owners watch on one) at full quality with no cursor (2 Dec 2026).
The kit also has a WhatsApp phone (26 Nov 2026): the order as it will arrive, each choice its own message landing after typing dots (`.waphone` in kit.css, `waPhone(el).set(lines)` in kit.js, tried in test.html). Use it on any site whose order goes out on WhatsApp, in place of a single bubble.

`glide.js` (2 Dec 2026, from the Helio & Co and Melli prompts, docs/inspo/prompts): two options, off until asked for. `<body data-glide>` makes the page itself ease under a mouse wheel on a laptop (phones keep their own scrolling), and a `travel.js` object then follows the page exactly. `data-drift="1.5" data-spin` on a real cut-out placed in the page makes it pass 1.5 times as fast as the page, turning a little. Load it before `travel.js`. `travel.js` also takes `swell: .12` (up to 12% bigger mid-move) and `idle: true` (it hovers and leans to the pointer at rest). Its frames are held decoded (`Travel.bitmap`), which is what made it smooth on a phone (1 Dec 2026).

`treatword.js` (7 Dec 2026, from Boxed Israel): an option for a product that comes in small pieces (treats, beads, flowers). `treatWord(host, word, full)` spells a word in the owner's own cut-outs, each with a soft shadow, on a canvas in `host`; a new word builds up left to right in about half a second. Set `window.TREATWORD_SRC` (4 to 8 cut-outs) and `window.TREATWORD_FONT` (the heading face, heavy) before loading it. Copy it into the site's `assets/` at the start, so every page that shows a name (the customer's, the chosen item's) uses the same file.

## The tweaks panel (rules 3am.3, 25 Nov 2026)

`tweaks.js` is for the design board only, never a published page. Copy it into `gen/board/` and add
`<script src="tweaks.js"></script>` to the picked first screen and the part C page. A "Tweaks" button opens a
control for every `:root` value (colours, sizes, fonts; a Google font typed in is loaded). Tzvi presses
"Copy values" and sends the `:root` block back; paste it into site.css.

## Our reviews and the phone QR (rules 3am.5 and 3am.6, 25 Nov 2026)

- `reviews.js` (an option): add `<section id="our-reviews" data-business="<business id>" data-order="shop.html#order"
  hidden><h2>…</h2><div class="rv-list"></div></section>` and the script. It shows our own reviews and, for one
  written after a real site order, "Ordered: …" with an "Order this" link that fills the basket. Style `.rv-card`,
  `.rv-stars`, `.rv-text`, `.rv-by`, `.rv-ordered` and `.rv-again` for the site.
- `qr.js` (every new WhatsApp order page): load it before `shop.js`. After Send on a laptop, the thank-you line shows a
  QR of the same WhatsApp message to scan with the phone.

## Making a product to turn (3x.11)

11. **Making a product to turn** (3x.1), from the 3D site's build file:
    - **Suitability first.** Use 3D only for a solid, opaque item: a box, a cake, a jar, a bottle, a
      board. Thin or see-through parts (strings, balloons, glass, wire, hair, foliage), people and places
      get the film instead.
    - **The source picture.** Made from the owner's photo: the whole item, a three-quarter view, on a
      plain mid-grey ground with even light. A long, thin item gets a side view.
    - **Two candidates, reviewed.** Make two, from two 3D models, through the API with the cost checked
      first. Look at each from four angles. Keep one only if its outline matches the photo, the key detail
      is crisp, the back and base are believable, nothing of the ground is fused on, and no letters are
      smeared on it. If neither passes, use the photo.
    - **Lights.** Two or three light buttons named for the business's own world ("Kitchen light",
      "Shabbat table"), each checked for readable words.
    - **On a phone.** The drag area keeps `touch-action: pan-y`, so a swipe up or down still scrolls. A dot
      hides when its side turns away.

## 3x.14 gift cards

14. **Gift cards are bought on the page** (Tzvi, 5 Nov 2026: "add gift card purchases straight from the page and
    not through a separate link"). Every paid site has `SITE.gift_section()` and `gift.js` on its order page. The
    section stays hidden until the owner switches gift cards on in the dashboard, so turning them on later needs
    no rebuild. The buyer never leaves the page or signs in. When it is sent, the section says how to pay and
    shows the owner's own payment links; the card goes out once the business confirms payment. It uses only the
    amounts, note and links the owner set. Standard business pages open the same order in place.

## 3am.3 tweaks panel

3. **A tweaks panel on the design board** (Chase AI's tweaks bar, `7FU98O0JLHs-tweaks-panel.png`; the same idea as Tae
   Online HD's hand edits on the canvas). Once Tzvi has picked a first screen (3aj.2), that screen and the part C home
   page load `scrollcraft/starter/tweaks.js`, copied into `gen/board/`. Every custom property of the site's `:root`
   becomes a control (colours a picker, sizes a slider, fonts a text box that loads the named Google font), and "Copy
   values" gives the changed lines as a `:root` block. Tzvi moves the sliders himself and sends the block back instead
   of describing the change in words; the builder pastes it into site.css. `gen/` is never published, so the panel
   never reaches a visitor. Why: corrections like "too zoomed" or "the heading should be heavier" took a round each,
   and a slider settles them in one. Checked by LOOK: the panel on the picked first screen.

## 3am.5 reviews that say what was ordered

5. **Reviews that say what was ordered** (Nate Herk's coffee site, `DByAR5Su1Yw-reviews-with-their-order.png`; Tzvi, 25
   Nov 2026: "do all 3"). An option for a new site whose business has our own reviews (written after a real order or
   booking, 3 (cont.) item 5). `scrollcraft/starter/reviews.js` fills `<section id="our-reviews"
   data-business="<id>">` from `/api/businesses/<id>/reviews`: a review written after a real site order shows
   "Ordered: <the item names>" and an "Order this" link that puts the same items in the basket. The API sends the
   item names only (no quantities, prices or customer details, `routes/reviews.py` `_attach_ordered`), and nothing is
   ever shown or guessed for a Google review or one without an order. The section stays hidden until there is one
   real review, so a new business never shows an empty box. Its look is written for the site (3ad.2). Checked by
   LOOK: the section with the API on and off, laptop and phone; `tests/test_reviews_business.py` checks the API.

## 3am.6 send the order to your phone

6. **Send the order to your phone** (Nate Herk's coffee site, `DByAR5Su1Yw-qr-send-order-to-phone.png`). Every new
   shop or order page that ends by opening WhatsApp loads `scrollcraft/starter/qr.js` before `shop.js`. After "Send",
   on a laptop (`hover: hover` and `pointer: fine`) only, the thank-you line also shows a QR code of the same
   WhatsApp message, "No WhatsApp on this computer? Scan this with your phone", for people not signed in to WhatsApp
   on their laptop. It is skipped for an order whose link is over 1,500 characters, too dense to scan. Phones never
   see it. Checked by LOOK: send a test order on a laptop and scan the code with a phone.

## The phone and delivery on an order form (2 Dec 2026)

Nothing to build: the server adds `public/pages/mir-order.js` to any page with a `type="tel"` box, and it puts a country dropdown (Israel first) in front of the phone, sends the full number, and refuses a number it cannot place. Keep the phone a plain `<input type="tel">`; never add a country box of the page's own, or there are two. A page that adds up its own delivery fee next to the code box (`mir-code`) starts `fee()` with `if (window.MirCode && MirCode.freeDelivery && MirCode.freeDelivery()) return 0;` so a free-delivery code takes the fee off; check-rules fails a page without it (`scripts/check-phone-kind.mjs`).

## Blender, the camera rough (moved from rulebook section 8)

**Blender** (Tzvi, 23 Sep 2026), for three jobs:
1. **Product motion from real items:** their own product turning or rolling as the
   page scrolls, made from their photos or a quick scan.
2. **Polishing generated video:** stabilising, timing to the scroll, clean edges.
3. **Reusable 3D scenes** for the scroll sections in section 9, each made once to
   our standard.
4. **The camera rough** before a paid clip whose camera travels (3am.1, 25 Nov 2026): grey shapes and a keyframed
   camera, rendered as a short low-quality video. Blender 5.3 was installed on 25 Nov 2026 (winget,
   `BlenderFoundation.Blender`). `blender -b -P scrollcraft/starter/camera_rough.py -- plan.json` renders the rough
   from a short plan (grey boxes, camera points with times) without opening Blender; the plan's shape is at the top
   of that script. Never through Higgsfield's Blender plugin
   or bridge: paid generation goes only through `scripts/hf.py`.

No page reuses another business's scene as it is. Blender hasn't been used in the
project yet, so the first jobs write their lessons here.

## A page with a product list reads the shop (moved from rulebook section 8)

**A page with a product list reads the shop** (Tzvi, 14 Oct 2026: owners mark
items out of stock and back, and add or remove them, from the dashboard). Any
designed page that lists products with prices wraps the list in
`[data-mir-catalog]` with `data-mir-list` (the typed-in list, shown when live
data is missing) and two templates, `data-mir-group` and `data-mir-item`
(worked example: The Gift Boutique). The site then redraws it from their store
products (`frontend/public/pages/mir-catalog.js`): sections from each
product's section name, price ranges, and out of stock shown greyed with "Out
of stock" and no link. Mark the wrapper `data-mir-skip` so the page editor
leaves it to the shop. Load the products into their store listing (a dry run
first) so the page and the dashboard agree from day one.

## 8a. 21st.dev components (moved from rulebook section 8a, 1 Dec 2026)


21st.dev is a library of community React components (heroes, pricing, testimonials,
FAQ, forms, galleries, shaders) built on Tailwind and shadcn/ui, the same stack as
our frontend (`frontend/components.json`, shadcn "new-york", lucide icons). It is
connected as the `21st` MCP connection with four tools: **inspiration** (browse
existing components, writes nothing), **builder** (generates a new component),
**refiner** (improves one of ours) and **logo search**.

**Where it fits.** The AI does not write code per business: it fills a brief that
our fixed v3 sections render (`components/pagebuilder/v3/`). So 21st is used by us,
at build time, to add or improve a section type, never at page time and never
fetched for visitors. Standalone scroll pages (plain HTML) can use it only as a
reference, since its output is React.

**On every page, not only for new section types** (Tzvi, 7 Oct 2026). Search
21st beside Inspo and Mobbin for the page's sections and effects (Buttons,
Calls to action, Cards, Features, Testimonials, Pricing); the fresh-search rule
is 3g.17. For a plain HTML page the chosen piece is rebuilt in plain CSS from
its code, in the business's colours, with nothing loaded from outside. The
builder chooses and names the choice and its source (3c.1). An options page
(several versions side by side) is made only when Tzvi asks for one.

**The effects library** (Tzvi: "we should have many different options for
different businesses"): `~/.claude/skills/build-business-page/examples/effects-library/index.html`
holds 35 options, each rebuilt in plain CSS from a named 21st component and
switchable between five business palettes (trainer, bakery, cleaner, tour guide,
handyman): 12 buttons, 6 links and arrows, 7 tiles, 6 prices, 4 headings, each
marked with the businesses it suits. Choose per business so two pages in a row
never share the same set; a piece Tzvi likes but did not choose is kept for
another business. B5, the button that flips to show the price, flips on a laptop
only, with the price also on the card; on a phone the price just shows (3ak.4). Every new piece
rebuilt from 21st is added to the library.

**The library never replaces the search** (Tzvi, 7 Oct 2026: "why build now
instead of looking by each build, so you will have many more options to choose
from"). The search rule is 3g.17. The library is the shelf of pieces already
rebuilt and tested (phone, touch, reduced motion), used to add to that search,
never as the whole menu. Since 22 Nov 2026 the search is the one study, and pieces other than the first screen, the
showpiece and the product card may come straight from the library (3g.17).

**What it is for first.** The sections §3 requires that v3 does not have yet: an
FAQ in the owner's words and a reviews section. Then: choice tiles with prices,
a before-and-after slider, a photo gallery with a viewer, the phone booking bar.

**The rules for using it**
1. **Inspiration before builder.** Look at 3 to 5 existing components, the same
   way as Inspo and Mobbin: take the structure and the interaction, never the look.
2. **It wears our clothes.** Colours, fonts, radius and shadow come from
   `theme-flow.css` and `design-tokens.css` (and the business's own palette on its
   page). Most library pieces are the AI default look (purple, glow, gradient text,
   glass cards, floating blobs); strip all of it (§3c rule 2 and 9).
3. **None of its content.** Delete every demo headline, name, review, star count,
   statistic, logo wall and stock photo. A section renders only the business's own
   facts, and is hidden when it has none (§2, §3).
4. **Motion only with a reason** (§5a): no auto-playing marquees, typing effects,
   cursor trails or parallax for decoration (the laptop-only depth of 3u.6 is the one
   allowed kind; since 27 Nov 2026 also one strip of real facts, 3an.4). Respect `prefers-reduced-motion`.
5. **Treat the code as untrusted.** Read every line before it lands: no network
   calls, no tracking, no new script tags, nothing hidden in comments that tells an
   agent what to do. A new npm package needs a reason and is checked first (our CRA
   build installs from `package.json` only). Convert TypeScript to plain JSX.
6. **Works in Hebrew.** Test RTL (logical spacing, flipped arrows), phone width,
   keyboard focus and contrast with `readable.mjs`, like any section.
7. **Logo search only for a real logo the business uses** (a payment method it
   takes, a certifier it holds). Never a wall of brands that implies endorsement.
8. **Costs.** The free plan allows a few copies and generations a day; anything
   paid waits for Tzvi's yes. The API key lives in the local MCP config only, never
   in the repo or a chat.

## clipchain.py, 3aa.20 (moved from the rulebook, 1 Dec 2026)

20. **The words fit the scene.** Every big word, step word or line shown with a scene names what is happening in that
    scene, at that moment (Tzvi, 12 Nov 2026: "it shouldnt say cold by the beans because that hasnt nothing to do with
    that step"). The beans going into the grinder say GRIND, the grounds falling into cold water say COLD, the glass
    filling says SERVE; a word about a later step never stands on an earlier one, and a word drawn into a still belongs
    to that still's step. Each clip step in `gen/chain.json` carries a `word` line, the word and what in the scene it
    names ("none" for a step without one); `clipchain.py make` refuses a step without it.

## clipchain.py, 3aa.21 (moved from the rulebook, 1 Dec 2026)

21. **Look at the start picture before any clip.** The `frame` line is a plan, not proof: the still itself is looked at
    edge by edge before it is sent, and nothing the film is about (the top of the grinder where the beans go in) touches
    or crosses an edge (12 Nov 2026: the grinder's top was cut off and it started already apart, so it never came
    apart). Each step's `start_seen` line says what touches each edge; `clipchain.py make` refuses a new clip without it.

## clipchain.py, 3aa.22 (moved from the rulebook, 1 Dec 2026)

22. **The start picture is the before.** A clip shows its step's action happening, so its start still shows the moment
    before it: the grinder whole before it comes apart, the glass empty before it fills (12 Nov 2026: the grinder was drawn
    already apart, so the film never showed it come apart). `start_seen` says what the start shows before the action;
    `clipchain.py make` refuses a new clip whose line does not.

## clipchain.py, 3aa.23 (moved from the rulebook, 1 Dec 2026)

23. **Nothing under a fall.** When the story goes on downward (grounds falling into water, a drop into a cup), the still
    has no floor, table or ground line under the falling thing; the model lands it there and piles it up (12 Nov 2026:
    the grounds heaped on a floor the still had). Where one slips in, cut the clip before the landing, never keep it. `clipchain.py make` looks for one for free before every paid clip: a straight line across nearly the whole width in the lower half of the start picture is refused unless a `floor_ok` line says why it belongs (an ocean's waterline, the table in the business's own photo). The check runs on every start picture, so the last frame of each clip is checked before the next clip is paid
    for. Every still prompt for a floating object ends with "an endless plain ground, no table, floor, shelf or horizon"
    unless the plan wants one.
    **A planned floor is welcome.** The rule is against a floor the model slipped in, never against one the story uses:
    the floor of one scene becoming the ceiling of the next (Tzvi, 12 Nov 2026, a Wix Studio parallax site: the mountain
    ground the figure stands on becomes the cave roof with icicles hanging down as you scroll into the next section,
    "it looked professional"). Plan it as its own step, built in code as layers or as one clip planned from the start,
    and give that step a `floor_ok` line ("the mountain ground becomes the cave's ceiling, the join between scenes").

## clipchain.py, 3aa.24 (moved from the rulebook, 1 Dec 2026)

24. **The phone is planned with the film.** Before any clip, `gen/chain.json` says how phones get the film: tall 9:16
    clips (their cost from get_cost) or the whole width on the ground, and whose choice that was. Gremier's review found
    each phone screen about 60 percent empty only after all the clips were paid for. `clipchain.py make` refuses a chain
    without a `phone_plan` line.

## clipchain.py, 3aa.26 (moved from the rulebook, 1 Dec 2026)

26. **Phones are always asked before any generation** (Tzvi, 13 Nov 2026: "make a rule so phones are always asked before
    generating"). Before the first paid still or clip of a film, ask Tzvi in plain words how phones get it: tall 9:16
    clips (their get_cost credits) or the whole width on the cream ground (free, about a third of the screen), and write
    his answer in his own words. Never decide it alone, never "for now": Gremier's phones were given the wide film on
    cream without asking, and five more clips (60 credits, 78 with a remake) were made a day later. The film brief has
    the line `Phones asked: <date>, Tzvi: "<his answer>"` and the film gate refuses any paid video without it;
    `clipchain.py make` refuses a `phone_plan` that does not quote him. Ask it in the same message as the motion steps
    (3h, confirm motion before generating), so it costs no extra round.

## clipchain.py, 3aa.27 (moved from the rulebook, 1 Dec 2026)

27. **Each clip did what its step promised** (Tzvi, 14 Nov 2026, Gremier's phone film: "it shows the coffee dropping twice
    and theres no whirlpool"). check-clip measures smoothness, not whether the step happened: the phone Steep clip moved
    smoothly, passed by eye, and never turned the sea brown or made the whirlpool. Before the next clip is paid for, the
    last one's final frame (`<name>-last.png`) is looked at full size and the step gets an `end_seen` line saying what it
    shows against its `frame` line ("the whole brown whirlpool in the middle, edge to edge"). If the step did not happen,
    that clip is remade, never patched by the next. Every new clip also lands on a planned end still (`end` in
    chain.json), made first and looked at full size, so the model has to land there (Tzvi, 15 Nov 2026: "if you had a
    reference to create off of would that help prevent mistakes?"; the Grind clip remade without one lost the ocean and
    became a thin sheet of water on cream). Only a step that may truly end anywhere says why in an `end_free` line.
    `clipchain.py make` refuses the next clip without these; `make --dry` runs every check and stops before paying.

## clipchain.py, 3aa.28 (moved from the rulebook, 1 Dec 2026)

28. **What is moving at a join stops in its own clip** (same day: slide 2 ended mid-pour, so the next clip poured on and the
    drop was seen twice). A chained clip starts on the last frame of the one before, so whatever is still moving there (a
    falling stream, a turning whirl) carries on unless the step says when it stops. Each new step has a `carries` line:
    what is still moving in its start picture and by when it stops ("the falling grounds: the last lands by 1 s"), or
    "nothing"; its prompt says it too. `clipchain.py make` refuses a new step without it.

## clipchain.py, 3aa.29 (moved from the rulebook, 1 Dec 2026)

29. **The first event plays as the page opens** (Tzvi, 14 Nov 2026: "i dont see the beans dropping"). A scroll-led film
    stands on its first frame until the visitor scrolls, so an opening that starts with something happening (beans
    pouring in) showed it frozen in mid-air. `kit.opening_slides(intro=<seconds>)` plays that much of the first clip by
    itself, muted, then hands over to the scroll from that point (Gremier: 2.6, the beans in and the grinder opening);
    `intro=0` when the first picture is already a still moment. The starter refuses an opening without `intro`. Never
    added to a site already live.

## clipchain.py, 3aa.31 (moved from the rulebook, 1 Dec 2026)

31. **The cause is big enough for what it does** (Tzvi, 15 Nov 2026, Gremier: "the amount of coffee that falls doesnt
    seem enough to turn all that water to coffee"). 3h.18 lists where each object comes from and ends; it never asked how
    much of it there is, so one thin trickle of grounds turned a whole sea brown and every check passed. The brief has a
    line `Enough: <each cause, its amount, and why that much does what the step shows>` ("a torrent as wide as the
    burrs, pouring the whole clip, and a brown cloud reaching both sides before the sea turns"), and the prompt says the
    amount in those words. The film gate refuses a paid clip until the brief has it.

## clipchain.py, 3aa.32 (moved from the rulebook, 1 Dec 2026)

32. **The whole film is watched as one story before it reaches the page** (same day: the grounds still fell twice, over
    the join from Grind to Cold, after every clip had passed on its own). Each check looked at one clip; nobody read the
    film in order the way a visitor sees it. `clipchain.py story` puts every clip in order on one sheet
    (`gen/world/story.jpg`, laptop and phone rows, 2 frames a second); someone who did not write the prompts (a Sonnet
    reviewer) reads it beside the approved numbered steps and writes what happens: each event, in order, how many
    times. Every step's event happens once, nothing falls or starts again over a join, and each cause is enough for its
    effect (31). The answer goes in chain.json as `story_seen` with the clips' fingerprint, so a remade clip needs a new
    reading; `clipchain.py encode` refuses until it matches.
