# Watch later study: 15 picks from Tzvi's YouTube (7 Dec 2026)

Tzvi asked: "I have a bunch in my watch later section or previously watched, can you go through them to see what
would be useful". The Watch later list had 192 videos and the history about 358 (read in his browser, nothing changed).
44 of the useful ones were already in `docs/inspo`. He chose all 15 of the new shortlist ("all 15"), which is 17 videos.
Two of the 17 turned out to be studied already, on 5 Dec (`videos-2026-12-05`): the slow-websites video
(c-GJ1w0y-bI) and the trust video (O42ZeNeon1A). The first check for studied videos matched IDs by pattern and missed
them; a plain text search finds them. Their points below are only the parts not taken up then.

How they were watched:
- All 17 were downloaded.
- YouTube refused 8 of the transcripts (429), so those were transcribed on this computer from the audio
  (faster-whisper, `base.en`).
- `video-frames.mjs` made a sheet of every cut for each one.
- Four helpers, one per theme, read the words and looked at the sheets.

Their full notes are beside this file:
- `notes-conversion.md`
- `notes-landing.md`
- `notes-look.md`
- `notes-ads-business.md`

Every uplift figure in these videos (+12%, +30%, +61%, 5x ROAS) is the speaker's own claim and none is a controlled
test on a small shop. They are taken as direction, never as targets.

Compared against `docs/inspo/videos-2026-12-07-buyer-psychology/README.md` (the 18 ideas of the same day). Below is
only what is new or sharper. Nothing here is a rule yet.

## 1. For every future build (checks, kit, rules)

Already built, no action: weight and first view on a slow phone, and tap response, are `scripts/check-load.mjs`
(5 Dec, from the same Bindrup video).

1. **No third-party hosts** (Bindrup, 4:56, narration).
   - The 5 Dec notes name "too many outside scripts" as a cause, but no check was built for it.
   - A page loads nothing from another domain except our order, payment, map and font providers.
   - Lives in: `check-site` (it already sees the requests).
2. **Staleness at publish** (Sam Crawford, "1,000 hours", 8:20-10:30).
   - Flag a footer year, "this week" or day claims, items no longer sold, and dead links. Dead links are
     already checked.
   - Lives in: `check-site`, plus a line in the handover checklist.
3. **Every section names the decision it helps** (Crawford, "$1M website", 15:24-17:25: "over half superfluous").
   - One line per section in CONCEPT.md. A section that can't say what decision it helps is cut. A scan also
     catches the same point made twice.
   - Lives in: `docs/page-review-checklist.md`, and optionally `check-concept`.
4. **Category-mismatch question** (Made By Chip: a BBQ site that looked like a tech startup).
   - One yes/no line: "would a stranger guess the trade from the first screen with the logo covered?"
   - Lives in: the judges' brief, beside "cover the logo".
5. **One photo grade** (luxury-tricks video).
   - The owner's mixed photos are graded together: one colour treatment, one shape, aligned edges.
   - Lives in: the photo-prep step and the judges' brief. `check-fits` already checks shape.
6. **Reasons to buy before ad ideas** (Fraser Cottrell).
   - Before the 12-idea picker (A29.1), list the 3 to 5 different reasons customers give in real reviews. The 12
     ideas must cover at least three reasons, not one reason in twelve looks; today A9g.9 and A9g.10 vary only
     the look.
   - Also: the person or place in the picture matches the reader the headline names (A2.3 covers only the words).
   - Lives in: `docs/ad-rules-checklist.md`, stage 1.
7. **Two stills of a scene before paying for its clip** (viral-ads video).
   - Copy a reference ad's structure only, scene by scene with times (A29.3), never its art or words.
   - Lives in: A10.10.

## 2. New looks to offer (options for new sites, never applied to live ones)

Category-specific, from the food-site videos. The pictures are tagged in `by-look.tsv`.

- **Made by hand from the product's own craft.**
  - Delassus Group builds its fruit from folded paper, photographed on solid red and pink.
  - Peer Bosmunt stands its drinks on printed paper cubes over a lime ground.
  - Fits: bakery, sweets, snacks, drinks. Made as generated stills.
  - Frames: `delassus-*`, `peer-bosmunt-*`.
- **Real-kitchen opener.**
  - Luciano's opens on rough factory footage with the logo laid over it: 14 hard cuts in about 20 s
    (frame-verified, 5:50-6:10).
  - Fits: bakery, cholent, chicken, catering, using the owner's own footage. A kit option beside the film opener.
- **Illustrated brand for casual food.**
  - Chickpea surrounds a hand-lettered logo with ink doodles.
  - Neptune's uses a painted logo splash, a torn-edge photo and a fixed ORDER NOW side tab.
  - 3 of the 7 food sites shown had hand-drawn or painted branding, and 2 kept an order button in view.
  - A kit option "illustrated", with a "hand-drawn element" field in BRAND.md.

Sites worth recording live with `watch-site.mjs` later:
- Chickpea
- Neptune's Taphouse
- Campione
- Luciano's
- Madies (Mandelbrot Studio)
- Peer Bosmunt
- Delassus Group
- Discovered Wild Foods

## 3. For conversion (site tests to try; adds to the 18 ideas)

- **What happens next, at the Send button** (Tim Gabe's "can I get out?" doubt).
  - One line: when they will hear back, that nothing is paid yet, and how to change the order.
  - Already weighed on 5 Dec: Tzvi said the trust idea applies little to simple food sites, so it stays an idea.
    It is listed again only because a site test can now settle it with real numbers instead of opinion.
  - A text-only site test. Should move: form start-to-send.
- **Words-only tests first** (Mobbin's A/B founder).
  - His biggest wins came from changing the title and subtitle of one section, over 8 versions (+12%,
    self-reported).
  - Our site tests do exactly this: the first test on any site changes words, not layout.
- **A small price ladder in the menu** (pricing psychology).
  - An entry item, the core item, and one bigger or special item beside it.
  - Should move: the average order.
  - Only real items and prices from the owner, and only in the business's own currency.
- **The real ready-time in the first-screen line**, when the owner has one ("ready in 2 days").
  - Real facts only, never invented urgency.
- Already covered, no action: proof beside the button (idea 14), honest reviews (idea 12), one action repeated,
  a benefit headline.
- Not used: app-only advice (trials, weekly prices, logins, paywall placement).

## 4. For the business (from Adam Erhart; his terms only, our prices are Tzvi's call)

- **Build the preview first.** He sends a link with no prices that really comes down after 7 days ("if you want to
  keep it live, let me know").
- **The site is free.** The paid part is the system that runs behind it, at his $297 a month, no contract.
- **The domain stays in the owner's name.**
- **No setup before they pay.**
- **Target the businesses with no website.** He finds them on Google Maps: about 1 in 8 of the 692 he checked.
  Our marketplace already knows which listed businesses have no site of their own, so those are the ones to
  preview first.
- **Say "I built you one" only once it exists.** His message claims it before the site is built.

## Discounted

- Course, agency and platform pitches in all of them.
- WordPress plugin advice, which doesn't apply to our static sites.
- The "10 best fast food sites" video: a template-builder ad in which none of the 10 sites is fast food.
- The black-and-white luxury palette, which doesn't suit our food sites.
- Luke Carter's video, which adds no look rule.
