# Making our sites perfect: nine YouTube videos, 30 Nov 2026

Tzvi, 30 Nov 2026: "Look at YouTube to learn how we can make our sites perfect", the day after the MotionSites flow
study ("these sites flow from one to the next, ours are sections stacked on top of each other").

**Method.** Nine new videos (none was in our notes; five other search results were, and were skipped). All nine
transcripts were read (yt-dlp captions), except kBsS5313BmY, which had no captions. Five design videos were downloaded
and put on frame sheets (`scripts/video-frames.mjs`). The one live site worth it, paulkalkbrenner.net, was recorded with
`scripts/watch-site.mjs --fps 60`, and its page change was screenshotted every 120 ms. Each claim is marked
**frame** (seen in a sheet here), **live** (our own recording of the site) or **said** (narration only).

| Video | Channel | Worth |
|---|---|---|
| [Mc2QP_mJQ2Y](https://www.youtube.com/watch?v=Mc2QP_mJQ2Y) Breaking down my Awwwards winning project | Ilja van Eck (Osmo) | high: a real Site of the Day, detail by detail |
| [ICUdJUiEZRI](https://www.youtube.com/watch?v=ICUdJUiEZRI) 12 award winning layout techniques | BONT | high: 12 named sites |
| [-LE3aUVU608](https://www.youtube.com/watch?v=-LE3aUVU608) GSAP Flip: images move between sections | Ecem Gokdogan | high: the "carry" flow, built |
| [lL_xZt0mkGY](https://www.youtube.com/watch?v=lL_xZt0mkGY) Awwwards winning websites gone wrong | DesignCourse | high: what not to copy |
| [UvOlx6V9kLU](https://www.youtube.com/watch?v=UvOlx6V9kLU) 6 principles every award winning website uses | Blaze Smith (Shovel) | medium: shops only |
| [f2mGqlLLqok](https://www.youtube.com/watch?v=f2mGqlLLqok) The psychology of premium websites | Sam Crawford | low: theory we already apply |
| [Fog8WpdTnYU](https://www.youtube.com/watch?v=Fog8WpdTnYU) 7 styles that make a website look expensive | Web Design Lab | low: one useful test |
| [BPgZAUHVzdU](https://www.youtube.com/watch?v=BPgZAUHVzdU) Top 10 small business web design mistakes | Aaron Fletcher | low: old SEO advice, discount |
| kBsS5313BmY 8 psychological tricks premium | ThrillX | not read: no captions |

## The one idea

**A site feels made by hand when its details are carried through, not added once.** The Kalkbrenner site has very
few kinds of effect, but each one is reused everywhere with care. The same text hover is on every link. The same pixel
dissolve hands over at every big photo. The same rolling number runs the hero year, the gallery count and the video
count. Ilja's own word for each of these is "a little detail". The four videos that show real award sites agree that
consistency beats quantity: BONT on Followart, "they consistently used 3D transforms throughout", and DesignCourse
says the opposite (an effect used once, loudly) is what goes wrong.

## Scene handovers (the flow from yesterday's study)

1. **Pixel dissolve (live, frame).** A full-screen photo breaks into square blocks that fall away into the next
   section's ground (`kalkbrenner-pixel-dissolve-scroll.jpg`, 2 s and 9 s). This is a handover that needs no shared
   object, so it suits a business without a pourable product (a cleaner, a trainer). Built with a grid of cells
   whose count is set per screen width (said).
2. **The photo travels between sections (frame).** One framed photo slides from one side to the other as the text
   changes, and the picture inside swaps as it lands (`flip-photo-travels-between-sections.jpg`, 2.0 to 2.9 s). It
   is built with GSAP Flip and ScrollTrigger: `Flip.fit` moves image 1 into image 2's place, then hides 1 and shows 2.
   **The tutorial switches it off below 551 px** "because this animation can cause stutter or flicker on mobile" (said),
   so the phone gets a plain stack. That matters for us, since most of our visitors are on phones.
3. **Colour flood (frame).** Panton by Vitra (BONT, 2:26): rings of orange and red grow until they fill the screen,
   then open onto the timeline. This is the "flood" from yesterday, made in plain shapes, not a liquid film.
4. **The page change shows two pages at once (frame, live).** Kalkbrenner: the old page shrinks to a card and slides
   away as the new page arrives, "like shuffling through records" (Mc2QP 3:20 to 3:55; `kalkbrenner-page-change.jpg`,
   frame 2). Built with Barba.js, which keeps both pages in the document during the change (said). Our kit's
   curtain (3v.12) covers the old page first; this one shows both, which is why it reads as one continuous site.
5. **Photos fly into place (said).** On the gallery, clicking a year makes its thumbnails flip into their places on
   the gallery page.

## Openings

- **The photo inside the name (live, frame).** Kalkbrenner opens on a full-screen photo that shrinks within 2 s into a
  small slot between "Paul" and "Kalkbrenner", then keeps changing photos there
  (`kalkbrenner-photo-in-the-name-opening.jpg`). Form Studio does the same ("SHOW [photo] CASE", BONT 5:19, frame).
  That makes two unrelated sites. For us: the business name with its product cycling in the gap, which also shows the
  offer on the first screen.
- **The product on top of giant type (frame).** Midi Engineering (BONT 13:00): the product sits over a huge word and
  stays on top as things pass beneath it. BONT's caution: never put words people must read under the product, or
  repeat them smaller somewhere clear.
- **Keep the intro short (said, DesignCourse).** An intro that locks the page, or long before anything can be used,
  was the most repeated fault. The Kalkbrenner opening settles in about 2 s (live).

## Small details that make it feel finished (Kalkbrenner, said unless marked)

- The strip of logos scrolls by itself and can also be dragged. The photo strip **turns round when you change scroll
  direction**.
- **Rolling numbers** (an odometer) for the year 2026 (frame: `kalkbrenner-pixel-dissolve-scroll.jpg`, 16 s) and for
  "01/08" counters. Our rule: numbers count up only for proof, never prices. This fits it: a year, a count of things.
- The drop-stack gallery **plays once by itself** as it scrolls into view, to show that it can be moved.
- The text that follows the cursor is pushed back inside the screen near the edges, so it is never cut off.
- Accordions open with a CSS grid row animation, so there is no fixed height and any length of answer works. Our kit's
  `.faq-q` already opens smoothly; check it uses the same method.
- A small, even grain over the whole page.
- Tour dates come in from the band's own booking system and are archived automatically once the date has passed:
  "the client basically never has to worry about updating the website".

## Layout (BONT, frame unless marked)

- **Same width, own height.** ATN: every image has the column's width and its own proportion, so the grid has rhythm
  (BONT 10:35). Our 3ad rule on sections of different heights already covers sections; this applies the same to
  photos.
- **Power lines (said).** An edge that one element in every few sections lines up with, so a free layout still feels
  intended.
- **Change what each block is.** Super Local alternates full-bleed colour, text alone, image alone and giant type, so
  scrolling never repeats.
- **A pinned piece that changes.** Panton's timeline keeps "19" fixed on the left while "26" and the other years
  change on the right.

## What goes wrong (DesignCourse, frame)

Every one of these was a Site of the Day winner:
- fast flashing film behind the words;
- **"six, seven different scrolls for not even anything to change"** (Cumulus) and slow smooth-scroll damping, which
  makes the visitor work;
- a video background with visible banding and pixels;
- project previews that follow the cursor over the text;
- an intro you have to click through;
- heavy SVG animation that stutters on the first scroll.

His fix for slow scroll is the scroll library's damping value.

## Shops (Blaze Smith; said, with figures he gives without sources)

- **Phone-shot photos of the product in use**, in 4:5 or 9:16, beside the studio shots. He cites "25% to 160%"
  higher conversion for product pages with customer photos.
- **Show every product line on the home page.** Fear of God lost about 30% of revenue when they took one line off it,
  he was told.
- **A product page answers every question.** Short fact chips, "the model is X tall and wears M", what fits inside the
  bag. Each is one field the owner fills in.
- Shipping protection as an unticked choice, never pre-ticked (he calls the pre-ticked version dark UX).

## Discount

- **Ilja's video sells his own library.** Osmo Supply, 20 euros a month, "24 of our components" on the site. The
  techniques stand on their own.
- **BONT** is sponsored by Framer.
- **Fletcher's list** is from the keyword-domain era: "use keyword rich domains", "blog once a week". Only these
  still hold: the address on every page, a clear next step, reviews and trust marks.
- **Sam Crawford's halo, fluency and peak-end** are psychology terms with no new technique.
- **Web Design Lab's one useful test:** swap your logo for a competitor's; if the page still fits, it has no character.

## What it means for us

Already ours:
- one look per site (3aq);
- sections of different heights;
- an opening that shows the offer;
- count-up only for proof;
- the curtain between pages;
- smooth FAQ.

New, and each of these can be built in code with no paid generation:
1. **A pixel dissolve handover**, for sites with no product to pour or carry.
2. **The photo in the name** as an opening move.
3. **A page change that shows both pages**, beside the curtain.
4. **A travelling photo (Flip)** that is a plain stack on phones, or a phone version that only moves by `transform`.
5. **A scroll that always changes something:** no screen of scroll where nothing moves or arrives (DesignCourse's top
   fault). This can be measured from the frames `watch-site.mjs` records.
