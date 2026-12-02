# Professional build prompts (kept from 2 Dec 2026)

Whole prompts, word for word, that rebuild a finished award-style page from nothing. They are kept for two things: what
they do on the page, and how they are written. Read one before writing a film or scroll plan, or a brief for a builder.

| Prompt | The page | File |
|---|---|---|
| Helio & Co, Solar Hot Sauce | One 3D glass bottle pinned mid-screen through four sections; chillies pass faster than the page; the hero switches flavour with a liquid wipe | [helio-solar-hot-sauce-bottle.md](helio-solar-hot-sauce-bottle.md) |
| Melli, Master 3D Artistry | A 3D bee that holds beside each section and flies, dipping, to the next; flowers at their own scroll speeds | [melli-3d-bee-flight.md](melli-3d-bee-flight.md) |

## How they are written (use this shape for our own plans and briefs)

1. One paragraph first that says what the page is and what the one moving thing does, in plain words.
2. Then numbered parts in build order: stack, assets (exact addresses and what each is for), fonts, colours as named
   tokens, the scaling rule, the page top to bottom with the exact words, the motion, phones, reduced motion.
3. Every place and size is a number on one design frame (1440 x 900 for a laptop, 390 x 844 for a phone).
4. Motion that follows the scroll is a table, never a sentence: Helio gives tilt, roll and yaw each as a formula of
   the scroll; Melli gives one keyframe a section (x, y, size, yaw, pitch, roll), a laptop set and a phone set, then
   how it crosses between them (holds for the first 12% and last 12% of each screen, dips 22% and grows 12% mid-way).
   This is rule 3al.4's pose table.
5. Timed motion is a timeline table: window in seconds, what happens, the easing.
6. It ends with an acceptance list a builder can tick: what stays put, what passes behind, what must match to a frame.

## What we took from them (2 Dec 2026)

Each is an option for a new site or a kit piece, not a rule for sites already made.

- **The whole page glides under a mouse wheel** (Helio runs Lenis): `scrollcraft/starter/glide.js`, `<body data-glide>`.
  A travelling object then follows the page exactly.
- **Small real pieces pass faster than the page and turn a little** (Helio's chillies at 1.5 times; Melli's flowers by
  `data-speed` and `data-rot`): `glide.js`, `data-drift="1.5" data-spin`.
- **It holds, then flies, dipping and coming nearer on the way** (Melli): `travel.js` already held and arced; `swell`
  makes it up to 12% bigger mid-move.
- **It is alive at rest** (Melli's hover and lean to the pointer; the jellyfish of 30 Nov): `travel.js`, `idle: true`.
- **Words in two layers round the object** (Helio): outline headlines pass behind it, solid ones and their buttons
  sit in front.
- **A hero that switches product by itself** every 4 s with a wipe, the whole first screen changing colour (Helio).
  Not built; an opening idea for a shop with two or three clear flavours.
- **The object waits for its files** (Melli's loader, and its canvas fading in over 1.2 s once the model is in).

## What does not carry over

Both objects are real 3D. Helio's bottle is a turned shape built in code; Melli's bee is a 19 MB model. Our products
are the owner's own photographs, so ours turn through generated frames (`travel.js`). A generated 3D model of a
product has not been priced or tried, and would have to pass the product match sheet like any generated copy.

## Making one of these from a website

`node scripts/watch-site.mjs <outdir> <url> --fps 60` records a site and measures what follows the scroll, what moves at
its own speed, what slides, fades or grows; `scripts/video-frames.mjs --burst` reads one movement frame by frame. With
the page's own source (its fonts, colours, sizes and asset addresses) that is enough to write a prompt in this shape.
What can only be approximated: a 3D model or a shader that the site ships squeezed into one unreadable file.
