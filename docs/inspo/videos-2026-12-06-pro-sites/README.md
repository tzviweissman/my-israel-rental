# What makes a site look professional, which effects suit which business, and what they cost on a phone (6 Dec 2026)

Tzvi asked: "go through many different YouTube videos to learn how to make more professional looking sites. Make sure
that any of these additional ideas, features or effects will load quickly on phones. Try to get an in depth
understanding of how websites should look and feel and what types of effects work best for which types of businesses."

## How it was done

- **23 videos**, none studied before (checked against every video id in `docs/inspo`). They were found by 15
  YouTube searches and picked for views and relevance. All were downloaded and read from frame sheets
  (`scripts/video-frames.mjs`), never played in a browser.
- **Four groups**, each studied by its own helper:
  - **A** pro vs amateur (6 videos), notes in `notes-A.md`;
  - **B** premium sites and effects (6), `notes-B.md`;
  - **C** what works for each kind of business (7), `notes-C.md`;
  - **D** phone speed (4), `notes-D.md`.
- **Transcripts:** 21 of 23 were fetched. Stripe's review (DY5Z-uZ6ZMc) and the $50m roofer site (7ATtLmd6xqE) got
  HTTP 429, so their notes rest on frames only.
- **Then our own work was measured against the findings:**
  - the headings and paragraphs of all 28 built sites that open (`type-audit.mjs`);
  - how fast 6 live sites show their first screen on a slow phone (`measure.mjs`: phone screen, 4x slower
    processor, Slow 4G at 1.6 Mbps and 150 ms delay).
- Evidence marks in the notes: **F** seen on a frame, **N** narration only, **M** measured.

| Group | Videos |
|---|---|
| A | DesignSpo PRO vs AMATEUR design (x8Vp8k3jXaA) and layouts (L0Pk3OVbxRU), Chainlift spacing (9ElrcTtAxzA), BONT 15 typography rules (273iUvw2ljw), Obys grid mistakes (D3WzD9IVSYM), Nicolai Palmkvist "next level" (YvLgZiwoT3U) |
| B | Flux $500 / $5k / $50k sites (GFTDR8_q63M), BONT award keys (9TUzpQujYHA), Lytbox award vs practical (lxVVWKfLZz0), Olivier Larose top 5 animation techniques (9eHEOAn2FOA), Stripe's head of design reviews startups (DY5Z-uZ6ZMc), the 6 web design styles (N1Cl5cYmegE) |
| C | Restaurant sites, best ones (qBZhHtD9Ea0) and 10 examples (xe6xcF1Zchk), 10 bakery sites (7Ovq2epDDZY), $50m home-service site (7ATtLmd6xqE), vacation rental makeover (HyJGVd0sb0Q), uxpeak product page redesign (oYskl2ZBoBc), Flux small-business redesigns (LfGEBqV6K28) |
| D | Fireship web performance (0fONene3OIA), WP Rocket Core Web Vitals (S9ToWt5lqds), Shruti Kapoor image optimisation (uNR28b8fgpg), "only animate these 2 properties" (jThUZBRKx_g) |

**Round two, same day (Tzvi: "look through more videos ... add whatever is applicable"):** 16 more videos, again
none studied before (79 found by 10 searches, 13 already in `docs/inspo`). Transcripts were fetched one at a time
first: 14 of 16, no 429s. What they add is section 6; notes in `notes-A2.md` to `notes-D2.md`, frames prefixed A2- to D2-.

Discount, said once: most of these are funnels (courses, templates, an affiliate link, an agency pitch). No video
measured conversion: figures like "2% to 7%" or "seven seconds" are claims. Most of the restaurant, bakery,
home-service and rental advice rests on one host each.

## 1. What makes a site look expensive (counted across the 23)

1. **Huge headline against small text, with lots of empty space.** 4 of 6 premium videos call this most of the
   "expensive" feel: BONT, Flux, the six-styles video and Lytbox. The headline is 1 to 5 words. DesignSpo's five
   redesigns all used 72 to 128 px headlines at 95 to 100% line height.
2. **Few ingredients**:
   - 1 or 2 typefaces (some award sites use only Helvetica), 2 or 3 colours, 2 to 4 sizes that clearly differ;
   - the display face only for big text.
   - Said by BONT, Self-Made Web Designer and DesignSpo (3).
3. **Real photos of the real thing, never stock.** 7 videos agree: DesignSpo twice, Nicolai, BONT, plus restaurant,
   bakery and rental hosts. The photo shows what people come for, such as the patio or the bread's crumb.
4. **Spacing follows meaning.** Related things sit closer, so: title to subtitle < subtitle to paragraph < paragraph
   to next section. Every gap comes from one scale, never by eye. 4 videos: Chainlift, BONT, Obys, DesignSpo.
5. **One or two alignment lines held all the way down.** Headings, text and cards start on the same 1 or 2 left
   edges. Amateur pages jump between columns. 3 videos: Obys, Nicolai, Chainlift.
6. **Sections vary their mix on purpose.** One screen all photo, the next type only, then 80% photo and 10% words.
   Never text, picture, text, picture. 2 videos: BONT, Obys.
7. **Motion has one focus.** Something big moves as the page opens, small things reveal as you scroll, buttons
   answer a touch, and **not everything moves**: keep the words still while a film moves. 2 videos: BONT, Lytbox.
   Easing (how a move speeds up and slows down) is "mostly what separates amateur from pro" (Larose): slow for
   luxury, bouncy for playful.
8. **Proof straight after the first screen.** Logos, a rating with its count, named reviews. 4 videos: DesignSpo
   twice, Stripe frames, the roofer frames. Flux adds that it goes after who you are, never before.
9. **Every section gets the same care**, the FAQ, contact form and footer too ("the last impression").
   2 videos: DesignSpo twice.
10. **Fit beats show.** Award-style art sites "load slowly, are hard to read, and you can't tell what the business
    is" (Lytbox). Wild effects only with a purpose. 4 videos: BONT art direction, Lytbox, six styles, Flux.

### The type numbers (BONT's slide, frame-verified, `A-bont-size-vs-letterspacing-4m05.jpg`)

| Size | Line height | Letter spacing |
|---|---|---|
| 16 px | 22 px (1.375) | 0% |
| 24 px | 28 px (1.17) | -1% |
| 48 px | 56 px (1.17) | -2% |
| 96 px | 96 px (1.0) | -4% |

- Bigger text gets tighter line height **and** tighter letter spacing.
- Below 16 px, add 1 to 2% letter spacing. Bolder faces get tighter spacing.
- Long text runs about 13 to 15 words a line (roughly 70 to 90 characters).
- Exception: wide letter spacing (up to 50%) on small capitals is a deliberate premium style.

**How our 28 sites measure** (laptop width, `type-audit.mjs`):
- Line height: every big headline is already at 0.9 to 1.08.
- Line length: no paragraph runs over 90 characters a line.
- Letter spacing: **9 of the 22 headlines of 48 px or more have 0 or wider letter spacing**, e.g. Michal Yodaiken
  84 px at +1%, Gift Boutique 73 px at +1%, Burnt Meatboards 73 px at 0%. At that size the videos say -2 to -4%.
  Some are capitals, where wide is a choice. But a choice should be written in BRAND.md, not left at the default.

## 2. Effects: what each is for, who it suits, what it costs on a phone

Cost key:
- **light**: CSS `transform` or `opacity` only, almost no download;
- **medium**: script tied to the scroll;
- **heavy**: video, canvas frames, WebGL or a big library.

Only `transform` and `opacity` are safe to animate. Moving `width`, `height`, `top`, `left` or `margin` makes the
phone redo the whole layout every frame (frame-verified in jThUZBRKx_g).

| Effect | What it is for | Suits | Wrong for | Phone cost and the phone-safe version |
|---|---|---|---|---|
| Huge type, little else | Hierarchy, the "expensive" look | Everyone | (none) | light |
| Full-bleed real photo, layout pushed to the edges | Being there; kills the template look | Restaurants, rentals, jewellers, bakeries with good photos | Businesses with weak photos | light if the photo is under ~250 KB in WebP, sized for the phone, `fetchpriority="high"` and not lazy |
| Fade or rise as a section comes into view | Calm reveal; "about half of all award-site animation" (Larose) | Everyone | Not on the first screen's words (a blank first screen) | light: IntersectionObserver plus transform and opacity; our `.js-reveal` fail-safe |
| CSS sticky pinning | Hold a scene while the steps or menu change | Process steps, a menu, a product story | Long text | light, native, no library |
| Scroll-tracked progress (a van opens its door as you scroll) | Product reveal, a 3 to 5 stage story | Food shops, products, showpieces | Pages people read for facts (services, rentals) | medium: one script writing transform; few triggers |
| Smooth-scroll library (Lenis) | Smooths wheel steps on a laptop | Laptop-only, with scroll effects | Phones, which scroll smoothly already; it can make taps feel slow | medium: laptop only |
| Headline built line by line or word by word | Hero headline arriving | One headline per site | Hebrew letter-by-letter (it breaks joined letters), screen readers | light to medium: split by word or line, never letters in RTL |
| Easing choice | Mood | Everyone: slow for luxury and beauty, springy for kids and sweets | (none) | free |
| Button and menu micro-motion | Polish, a feeling of quality | Everyone | (none) | light |
| Looping video behind the headline | Atmosphere, "being inside" (Green Rebel) | Restaurants, cafes, rentals, events | Any page where words sit on it under a dark veil (qBZ: a veil "hides what people came for") | heavy: under 4 MB, 720p or less on phones, poster image in the markup as the first thing seen, muted, playsinline, starts after the first screen |
| Scroll-scrubbed film / image frames on canvas | Our signature openings | Food shops, products | Service businesses (facts first) | heavy: on Burnt Meatboards 9 MB of phone frames plus a 13 MB video. Phone frames should be about 40 to 60, not 150, with the poster first |
| WebGL / 3D object | The "wow object" | Showpieces only | Almost every small business | heavy: three.js about 600 KB before models. Load after the first screen, one canvas, pause off-screen |
| Lottie animation | Small illustrated loops | Kids, playful brands | Anything a CSS move or short WebP can do | medium to heavy (player plus JSON) |
| Custom cursor | Playful detail | Creative, beauty, events | Phones (no cursor) | light, laptop only (`hover:hover`) |
| Marquee of words or logos | Energy, a logo strip | Food, events, fitness | Calm luxury | light as a CSS transform; pause off-screen |
| Carousel / slider on the home page | Shows several things in one space | (disputed) | Flux "just show it"; restaurant and bakery examples use them anyway | light, but hides content: a taste call per site |

## 3. By kind of business, mapped to our categories (page rules 3t)

Our rule 3t already covers ground, pictures, how each category sells and density, from 543 real sites. Below is only
what the videos **add** to it.

| Our category | What the videos add | Sources |
|---|---|---|
| `place` (restaurant, cafe, bakery counter) | Colour and type say what kind of place it is: dark and dim for steak, heavy capitals and bright colours for burgers and fried food, light serif for fine dining, playful for ice cream (`C-restaurant-mabuho-bold-yellow-fried-chicken`, `C-restaurant-steakhouse-dark-hero`). **The menu is real text, never a PDF or a picture.** Never darken or cover the photo to fit words on it (`C-restaurant-MISTAKE-video-darkened-under-text`). Plain readable menu bar, no spaced-out capitals or hover-only icons. Story lines must be specific ("only place serving..."), never "made with love". | qBZ, xe6, 7Ov (3) |
| `food-shop` (bakeries that sell boxes, platters) | A very big photo showing the texture; warm cream or brand pastel ground (`C-bakery-bravica-warm-cream-product-grid`); a product grid by category; one button ("Order", "Find us"). A tinted square behind each product is a cheap premium touch. | 7Ov (1, one host) |
| `service` (home services, pros) | First screen: a plain claim with the place ("Top-rated roofer in Florida"), stars and badges under it, and a **short request form (about 5 fields) on the first screen** beside it (`C-homeservice-neal-roofing-hero-form-above-fold`). Then press and awards, video reviews, a service-area map, service cards with real truck and team photos. Effects kept to a minimum. Stripe's frames add: 3-step "how it works" cards and a logo strip straight after the hero. | 7AT frames, DY5Z frames, LfG (3) |
| `rental` | Big destination or property photo with a search or request form beside it; best properties on the home page; the request form says which property it is about. One short showreel, not many videos. | HyJ (1, a 2016 site: weak) |
| `fashion-shop` and product pages | The product **in use** beside the pack, never a lone pack on an empty ground (`C-shop-nourish-lifestyle-hero-image-vs-plain-tub`); the exact rating and count (4.9, 221 reviews), not rounded; colour swatches, not drop-downs; a badge for the best seller. | oYs (1, a mock-up) |
| `beauty`, jewellers, luxury | The "Steve Jobs" style: thin type, large empty space, slow easing, studio photos on one ground (`B-style-steve-jobs-airform-whitespace`), or the editorial "Zendaya" style: small type, a modular grid, one film. Close crops of real work, nothing busy. | N1Cl, BONT (2) |
| `events`, `trainer` | The "Drew Barrymore" warm style suits families and parties: real phone-style photos, rounded corners, a playful tap effect. Trainers and energy brands take marquees and fast easing. | N1Cl (1) |

The rule for every category, 4 of 7 business videos: **the one main button shows in the menu bar and on the first
screen, and the first screen says plainly what the business is**: qBZ, xe6, LfG, 7AT.

## 4. Phone speed: the rules and how we measure

The videos' numbers:
- **LCP** (the time until the biggest thing on the first screen shows) should be **under 2.5 s; over 4 s is bad**.
- Shruti's demo took a hero image from **8.8 s to 2.3 s** with four changes:
  - compressing it (380 to 185 KB);
  - serving WebP;
  - `<picture>` with a 640 px phone version;
  - `preload` plus `fetchpriority="high"`.
- Every other image `loading="lazy"`; **never lazy-load the hero**.
- Every image and video has a width and height.
- As few fonts as possible.
- No script that must run before the first screen.
- Only `transform` and `opacity` move.

**Ours, measured on the live sites** (6 Dec 2026). The profile is a harsh one: 4x slower processor and Slow 4G.
Real phones on Wi-Fi are faster, but every site faced the same test, so they compare fairly.

| Site | First paint | LCP | LCP element | Bytes before LCP | Bytes in 20 s |
|---|---|---|---|---|---|
| Cakes by Tova | 3.2 s | **3.6 s** | hero photo | 331 KB | 1.3 MB |
| The Brown Box | 4.9 s | 4.9 s | headline | 113 KB | 2.2 MB |
| KasherMyBnB | 5.7 s | 5.8 s | kitchen photo | 215 KB | 0.4 MB |
| Michal Simkin | 5.6 s | 7.2 s | client photo | 532 KB | 1.1 MB |
| American Crust | 5.2 s | 7.3 s | phone loop video | 407 KB | 0.7 MB |
| Chicken Munch | 5.7 s | **12.8 s** | backdrop photo | 1.46 MB | 2.7 MB |
| Burnt Meatboards (local copy, notes-D) | 4.3 to 6.8 s | **16 to 17 s** | film poster | 2.2 MB | 9 MB of frames + 13 MB of video in all |

What it shows:
- **Even text takes 3 to 6 s to appear.**
  - The Brown Box's first paint is its headline at 4.9 s after only 113 KB, so size is not the cause.
  - Its four Google Fonts files took about 2.8 s each (two extra connections to fonts.googleapis.com and
    fonts.gstatic.com).
  - Hosting the fonts ourselves would save those connections. That needs testing before it becomes a rule.
- **Two sites lose the most on one thing:**
  - Chicken Munch fetches 1.46 MB before its backdrop shows.
  - Burnt Meatboards' poster waits behind the film frames.
- **Nothing in our checks measures any of this.**
  - `check-speed.mjs` measures smoothness while scrolling, without a slow network.
  - `check-site.mjs` flags single photos over 600 KB.
  - `check-page.mjs` limits only the hero film to 4 MB.
- Another chat is working on the starter's film and photo sizes right now (team room, 6 Dec). These numbers are for
  that work too.

## 5. What it means for us

**Already have:**
- one type scale and one spacing scale (rule 3x.13 and check-web-basics SCALE);
- headings at tight line height (measured above);
- line length;
- a style for each category (3t);
- proof near the button;
- the `.js-reveal` fail-safe;
- 40 px tap targets;
- smoothness (`check-speed`);
- the film plays by itself on phones (3ac);
- "not everything moves" (memory).

**New, in order of what helps every later build:**

1. **A load check, `scripts/check-load.mjs`, run by publish-page beside check-speed.** It uses the profile above
   and two runs on a quiet computer, like check-speed. It would:
   - fail an LCP over 4 s and warn over 2.5 s;
   - warn when more than 1 MB arrives before the first screen;
   - flag any video over 4 MB, a phone frame folder over 5 MB, or the laptop film loading on a phone;
   - flag a hero that is lazy or lacks `fetchpriority="high"`;
   - flag a PNG over 100 KB;
   - flag animations that change layout properties.
   - Six of our seven sites would fail today. Most of the limits are first guesses to tune on all sites (notes-D).
2. **Letter spacing that tightens with size.** Add it to the type scale in the starter (`--t3` up: -1% to -4%), and
   have check-web-basics warn on a heading of 48 px or more at 0 or wider unless BRAND.md says it is a chosen style.
3. **Spacing in meaning order and one or two alignment lines.** Add both to the existing checks: heading to its text
   < text to the next section; left edges in a section on at most 2 positions.
4. **Additions to 3t by category:**
   - `place`: menu as text, no darkening veil over photos;
   - `service`: a short request form on the first screen;
   - shops: product in use, exact rating counts, swatches;
   - luxury and beauty: slow easing.
5. **Phone-safe versions written beside each effect** in the kit README: the table in section 2, so an idea is
   chosen with its cost known.

**Done since (6 Dec 2026):** 1 (`check-load.mjs`, built by another chat and run by page-checks on new builds), 2
(starter headings -1% to -3.5%; check-web-basics TRACK note) and 4 (rule 3t table, new sites). Open: 3 and 5.

## 6. Round two: 16 more videos

| Group | Videos |
|---|---|
| A2 premium look | Web Design Lab 5 premium principles (3Sae3XKm21g), Jesse Showalter 4 ways (B2rRD6h5V0M), Jennie Lakenan 7 boring details (TcfZ7MoLCJs), Create a Pro Website "always look premium" (qTw-HvYF-DM) |
| B2 type | Kole Jain "mathematically perfect" type (7sUUzOCv47U), Sajid "80% of UI is type" (9-oefwZ6Z74), Web Design Lab 8 type rules (ScmLC7Zr-Io), By Huy type guide (rLTvSiKt0vk) |
| C2 kinds of business | Steve Builds Websites restaurant site (BK2_kBro2Zc), Celebrity Maid cleaning-business sites (a3oAi4C1JwA), The Website Architect 50 mistakes (JiY9ZroekRk), AI-site speed under 2 s (pEUTaKcTKt0, no transcript) |
| D2 shops and award process | Baymard 15 product-page practices, from user research (vv74GmBXxHE), Flux 12 e-commerce elements (ssKDYWYN_V8, no transcript), Gil Huybrecht award process (3yZ3ifVsh74), Finn Dollimore Awwwards site in a day (YJ3QuPUeqmU) |

Only Baymard's figures come from research (its own user tests); the rest are one designer's view. Counts are out of
the videos in that group.

### 6.1 Look and feel (every category)

- **The first screen passes the "caveman test"** (Lakenan, `A2-jennie-caveman-test-three-answers`): what you offer,
  how it helps, what to do next, readable in five seconds. Never "whether you're X or Y, we've got you covered".
  Our 3g.13 asks the same; this is the quick test to say it in.
- **Pictures show what the words beside them say** (2 of 4 A2): a section about delivery shows the box arriving, not
  a mood photo.
- **One brand element repeats** (2 of 4 A2): a logo shape or the accent colour comes back in buttons, photo corners
  and small marks. Cheap; it is what our "one unique touch" (3p) should be, used three or more times.
- **Reviews trimmed to the 3 best sentences, a few words highlighted** (Lakenan, `A2-jennie-testimonial-trim-9-to-3-highlight`),
  always the customer's own words, never rewritten.
- **Side-by-side columns end together** (Lakenan, `A2-jennie-aligned-edges-equal-word-count`): write cards to the
  same length so prices and buttons sit on one line. Ours: give card prices and buttons `margin-top: auto`.
- **No splash screen, preloader or long menu animation** (2 of 3 C2): they hang on slow phones and hide the page. Our
  openings arrive with the page (3u.5), never behind a loader.
- **Menus work without hover:** nothing hover-only, words not lone icons, no hamburger on a laptop when the links fit
  (2 of 3 C2).
- **Effects the 50-mistakes video counts as amateur:** a restyled or hidden scrollbar, scroll-jacking, a horizontal
  take-over of the vertical scroll, smooth-scroll libraries, background colour changing on every scroll, effects
  everywhere, autoplay sound. Disagreement: Finn and the award sites use several of these; for a small business,
  the mistakes list wins (same as Lytbox in round one).
- **Disagreement:** Fabio (Web Design Lab) holds that a crowded page can still look premium on a strict grid; the
  other three ask for more space. Both agree the grid is what makes it work.

### 6.2 Type (adds numbers to section 1)

| Point | Videos | Our starter today |
|---|---|---|
| Body line height 1.2 to 1.5, headings 0.85 to 1.3 | 3 of 4 | body 1.6, headings 1.04, opening 0.95: fine. Keep 1.6 for Hebrew body, which needs the room |
| Secondary text lighter: 40 to 70% opacity or about 60% lightness, main text full ink; contrast still 4.5:1 | 3 of 4 (Kole, Sajid; Huy on contrast) | `--soft: #555` on white is about 7.5:1: fine |
| Fewer sizes: 3 to 5 (Huy), or 3 plus weight and colour (Sajid) | 2 of 4 | we allow 10 (check-web-basics SCALE). A page that uses 5 or 6 looks calmer; keep 10 as the limit, aim lower |
| Weight drops as size grows; no ultra-bold or ultra-thin | 2 of 4 | `.count` badge is 800, fine at its size; opening headings should be 400 to 600, not 800 |
| Display fonts only for headings, never paragraphs | 2 of 4 | already the rule (two families, labels only by meta) |
| Body at least 18 px, buttons and labels at least 16 px on a laptop | 1 (Lakenan) | body 18 px; `--t-1` labels 15 px: one step under her line |
| Centred text: headings 2 to 3 lines, body 3 lines at most | 1 (Huy) | not checked; left-align longer text |
| Scale ratio about 1.17 to 1.27 | 1 (Kole) | ours (15, 18, 21, 26) is about 1.17 to 1.24: fine |

Letter spacing tightening with size: 3 of 4 again (now in the starter). Huy alone tightens body text by up to -1%;
not taken, it hurts Hebrew.

### 6.3 By category (adds to section 3 and rule 3t)

| Our category | What round two adds | Sources |
|---|---|---|
| `place` | A "Visit us" block or page: phone, street, hours (repeated in the footer), parking, a photo of the storefront from the street and of the room. A thin announcement bar for a closure or holiday hours. Gift cards sold like a product (we have this: 3x.14). Ask for email at order or booking, never in a pop-up box. | Steve Builds Websites (1) |
| `service` | A starting price or a first-visit offer on the page ("from ₪350"). About the owner, with a face and why they started. One sentence per service on what to expect, written for a first-time customer. Proof in this order: Google reviews, a short video, a screenshot of a real client message, then before and after, then badges. One page per town and service only when the business really serves them. Simple contact form by default; instant book-and-pay only for a business that is full. Disagreement: the cleaning video praises a video hero under a dark veil; our rule (5b.3) stays. | Celebrity Maid, 50 mistakes (2) |
| shops (`food-shop`, `fashion-shop`) | Product details in **stacked sections that open** (`<details>`), never tabs: in Baymard's tests 27% missed tabbed details, 8% missed stacked ones (`D2-baymard-tabs`). A picture **in scale** (in a hand, beside a mug, worn): 42% judge size from photos. Customer photos on the product page (67% of shops have none). The cost before the basket: "Delivery ₪30, free over ₪250" on the product and in the basket. The price inside the Add button ("Add, ₪120"); sizes as outlined buttons; "from ₪X" on cards when sizes differ. A basket drawer with two or three "goes well with" items and their own small Add. Return and gift lines beside the button. A no-sign-up wishlist (heart). | Baymard (research), Flux frames (2) |
| all | The forms: one "Full name" field, real labels above fields, wide buttons. | 50 mistakes (1) |

Phone cost of all of 6.3: cheap (HTML and a few lines of script), except customer videos (load on tap, poster first).

### 6.4 Effects from the award videos (adds to section 2)

| Effect | What it is for | Suits | Phone cost and the safe version |
|---|---|---|---|
| Hero shrinks and fades as the next section rises over it | A soft hand-over from the opening | Everyone | light: transform and opacity only, no blur (blur is heavy on phones) |
| A picture window opening over a giant heading as you scroll (burst-verified, `D2-finn-reveal-burst`) | A product or room revealed | Food shops, rentals, beauty | low to medium: `clip-path` on one element; laptop size only, a plain photo on phones |
| Review cards sliding sideways over a giant heading (`D2-finn-cards-burst`) | Proof with drama | Showpieces | medium to high, and it broke on Finn's own phone: laptop only |
| Marquee of words over a photo | Energy | Food, events, fitness | light as a CSS transform; pause off-screen |
| Radial glow behind a cut-out product (dark edges, light centre) | A studio look without a photo shoot | Food shops, products | free: one CSS gradient |
| Picture breaking out of its panel, with a soft shadow | Depth | Shops, beauty | free: negative margin, one shadow |

**Gil Huybrecht's process** (2 of 4 D2 agree on the first two): grey wireframes before any colour, questions to the
owner in three groups (the business, the customer, the look), and replacing a "generic" first photo with a bolder
one before polishing anything. Ours already plans before building (BLUEPRINT.md, CONCEPT.md); the "is the first
photo generic?" question is worth asking at the concept stage.

**Speed numbers seen on screen** (`C2-speed-72`): a fast page on a Moto G over slow 4G scored 96 with first paint
0.9 s, LCP 2.3 s, blocking time 140 ms, layout shift 0.064. "Never go for perfect scores" (`C2-speed-96`): run it a
few times, and fix what moves LCP. This is the same phone and network as `check-load.mjs`.

### 6.5 What it means for us (round two)

Already have: the caveman test as 3g.13, gift cards (3x.14), labels and phone-fillable fields (check-web-basics
LABEL), no loader before the opening (3u.5), one main button (5b.2), proof after the hero, details on `<details>` in
the kit (question cards, 3u).

New, future builds first:

1. **Shop pieces in the starter's shop** (`shop.js`, `shopkit.py`): price inside the Add button, details as stacked
   `<details>`, "free delivery over" in the basket, a "goes well with" row in the basket drawer. None exist today
   (searched the starter for wishlist, free over, upsell). All cheap on a phone.
2. **Rule 3t additions for `service` and `place`:** a starting price or first-visit offer, about the owner with a
   face, what-to-expect lines, the proof order; a "Visit us" block with parking and a storefront photo, and an
   announcement bar for closures.
3. **Card bottoms line up:** prices and buttons pinned to the bottom of cards in the starter (`margin-top: auto`).
4. **Opening headings at 400 to 600 weight** when the font is large; a note in check-web-basics like TRACK.

