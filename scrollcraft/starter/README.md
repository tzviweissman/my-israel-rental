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

   **Cut one part out of a busy photo, free** (a letter cake off its board, a bottle off a shelf; 28 Nov 2026):
   `cut_part.py photo.png --grid` writes a gridded copy to read a rough outline off, in percent; then
   `cut_part.py photo.png --outline "x,y x,y ..." --not "<ground between bars>" --out assets/part.webp --find
   assets/<photo>-wide.webp --find assets/<photo>-tall.webp` cuts it (GrabCut), writes `<out>-check.jpg` to look at
   for leftover ground, and prints where the part sits in each picture as fractions, ready for `data-*` attributes.
   One product on a plain ground needs no outline: `backend/utils/cutout.py` (ISNet).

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
- **`film.js`**: the opening film that follows the scroll (frames on a canvas, chapters by scroll point, passes so it scrubs at once). Copy it into the build, include it after `site.js`; the markup and CSS are at its top. `american-crust/gen/film.sh` makes the frames from a joined film.
- **`travel.js` and `turn360.py`** (30 Nov 2026, Homespread's loaf): one object that travels down the home page turning as it goes (3ae.2, `data-travel`). Copy `travel.js` into the build and call `Travel({...})` with its stops; the markup, CSS and the meaning of a stop are at its top. It is built the way the award sites do it (a smoothed scroll, every frame of the turn blended on a canvas, size by transform, the shadow in the canvas, a lean and a forward tip from its speed), each against a glitch our first version had, and check-seams drives it with a real mouse wheel (SMOOTH: no move over 150 px in a frame, no stretch under 50 fps). For a real 360 of the owner's product: `turn360.make_clip()` from a build's gen/ script (one paid Kling clip, price read from the API), then `backend/.venv/Scripts/python scrollcraft/starter/turn360.py frames gen/pics/turn.mp4 scrollcraft/builds/<site>/assets/turn`, which cuts every frame and prints the canvas size and any SHAPE line (a clip that reshapes the object instead of turning it); look at the flagged frames before using them.
  - Since 30 Nov 2026 (Homespread, after Tzvi's six reference sites): `Travel({ spin: 2 })` turns it at one steady rate, and a stop with `face: true` lands it front first. Stops hold their place on the screen while the page moves past, and only `ride: true` stops (a photo it sits in) move with the page. `clear()` fades it out before the menu bar. Every instance is in `window.TRAVELS` for `scripts/check-travel.mjs`, which publish-page runs: never cut off, no words over it, no stop without a place.
  - `turn360.py frames` now picks frames at even steps of the movement (Kling eases in and out, which made the loaf all but stop once a turn) and writes `box.json` (the frames' box in the clip's pixels), so a page can lay one clip's frames exactly on another's. `--once` cuts a movement that does not come back round, such as two halves closing into the loaf. Played backwards, the same frames are the opposite movement: Homespread's opening closing clip is also the loaf breaking open on the table, one paid clip for both ends.
- **`slice.js`** (30 Nov 2026, from the mushroom site Tzvi sent): a giant word with `data-slice` builds from five level strips sliding in from alternate sides (`data-slice="inout"` also breaks apart as it leaves; `data-slice="on"` builds each time it gains `.on`, a tab's word). The CSS is in site.css (`.sliced`). Load `slice.js` after the page; under reduced motion the word stands whole. Give a backdrop word `aria-hidden="true"`. Another script cuts its own words with `window.Slice(el)` and `data-slice="manual"` (it sets `--slp` itself), as act.js does.
- **`route.js`** (1 Dec 2026, from OHM's drawn bike, docs/inspo/videos-2026-12-01, and Boxed Israel v18): the product's own line drawing rides a winding route down the left edge for the whole page on laptops, leaning into its turns, and changes with the story, one beat per section: `Route({ el, beats: [{ id, word, state, dark }], start, on })`. The site draws the product as an inline SVG and moves its parts per `[data-state]` in its own CSS; the words keep `--route-gutter` (150 px). It reads the first section still reaching past the middle of the screen, so a pinned section over the next counts until it has gone. CSS in site.css (`.route-ride`), test page `route-test.html` (four sections, a box that opens, is stamped and gets a note). Laptops only, off under reduced motion; a kit option, never a default.
- **`act.js`** (1 Dec 2026, from Homespread's story act after Tzvi's six reference sites and two judges): the story act, one stage that sticks under the menu bar for a number of screens while its scenes run round the object in its middle. The scenes are data: `Act({ el, scenes: [{ to, ground, ink, word, line, side }], end, handover, drive })`. Each new ground grows as a circle from under the object, each giant word builds from slice.js's strips and breaks as the next one comes, and each scene has one line on the other side. Pieces are the site's own `.act-piece` elements with `data-act-in="a,b"` / `data-act-out="c,d"` (screens). An optional `handover` moves a piece into the next section's picture box as the stage lets go. travel.js holds the object at `act.centre()` with stops at `act.at(t)`; `drive: 'travel'` lets Travel's `each(y)` call `act.run(y)`, so the two share one smoothed scroll. Laptop only, off under reduced motion, CSS in site.css (`.story-act`, never `.act`, which is the button row on many of our sites). `act-test.html` is the starter's test page for it: three scenes, two pieces and a hand-over, with a stand-in object.
- **`turn360.py edges <file or folder> [--fix]`** (1 Dec 2026): a cut from a light ground keeps a light rim, invisible on a light page and a halo on a dark one. FRINGE flags an edge lighter than the object just inside it, in the worst of 8 sectors round it (owner cut-outs measured 0 to +26, Kling frames +64 to +114, the limit is 40), and SOFT flags a frame of a clip far under the clip's median sharpness. `--fix` takes the edge in 1 px and feathers it 0.7 px, again up to 4 px while it is still light, and writes `<name>-e` beside each file. `frames` reports the same lines and fixes with `--fix`; a build's own frames script can call `turn360.edge_notes(cuts)` and `turn360.fix_edge(rgba)`.
- **`phone_loop.py`**: the phone opening that plays by itself on repeat, from the build's phone frames: `python ../../starter/phone_loop.py assets/film/m assets/film/phone-loop.mp4`. Run it again whenever the frames change. The 250 scroll frames at 15 fps squeeze any film into about 17 s; to keep the film's own pace, cut a 24 fps set of phone frames into a scratch folder and pass `24` (american-crust/gen/film.sh does this). An option for new sites: `--tail 1.5` plays the film once, then rocks its last 1.5 s back and forth so the opening rests on the finished product (the page snippet is at the top of the script). Every video it writes is yuv420p, the only format publish-page accepts (iPhones play nothing else).
- **`hf.py`, `still.py`, `clip.py`** (23 Nov 2026): paid Higgsfield API pictures and clips. `hf.py` loads the key from this checkout or, in a worktree, the main one, and holds the model names that work on our account (`IMAGE_EDIT`, `VIDEO`): change a name there, never in a build's copy. `python ../../starter/still.py gen/out.png <picture> "<prompt>"` edits a picture (the result is often square: cut through plain background or extend it; to keep a whole object in frame, pad the 16:9 picture to a square with grey bands first, `ffmpeg -i in.png -vf pad=1920:1920:0:420:color=0x808080 pad.png`, and ask for the bands to be filled: the model keeps the middle as it was, where a plain edit cropped the tray twice on American Crust, 25 Nov 2026); `python ../../starter/clip.py <start.png> gen/clip.mp4 6 "<prompt>" [end.png]` makes a clip landing on a chosen frame, `--resume` picks one up.
- **`node scripts/check-build.mjs scrollcraft/builds/<folder>`**: every check in one command (site, fits, motion and readable on every page; concept, fingerprints and rules for the site), four at a time. Nothing is shown to Tzvi or published until it passes.

## The kit (rules 3u, 29 Oct 2026)

`kit/kit.css` and `kit/kit.js` hold the tested moving pieces from the seven videos: the first screen
arriving in order (`data-arrive`), laptop-only depth (`data-depth`), one rotating headline word
(`.rot`), a tilted label (`.tilt`) and question cards (`details.faq-q`). Copy the parts a site uses
into its own site.css and site.js. `kit/test.html` has buttons that replay each piece; a new moving
piece is tried there first (3u.12), then added to the kit.
The kit also has a WhatsApp phone (26 Nov 2026): the order as it will arrive, each choice its own message landing after typing dots (`.waphone` in kit.css, `waPhone(el).set(lines)` in kit.js, tried in test.html). Use it on any site whose order goes out on WhatsApp, in place of a single bubble.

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
