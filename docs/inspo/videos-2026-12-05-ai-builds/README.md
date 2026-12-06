# Five videos on better AI builds (5 Dec 2026)

Tzvi asked: "extract the important parts of these videos so we can use it to learn from and improve our ai builds".

How they were watched: transcripts for four from YouTube captions (yt-dlp); the fifth (2cIeQKsMo6Q) hit HTTP 429 and was
read from the transcript panel in Chrome. Frames sampled in Chrome for the two whose value is in what they show
(2cIe, 67VR); the other three are talking heads or tool tests where the words carry it. Not downloaded, so no cut sheets.

| Video | Channel | Length | Use for us |
|---|---|---|---|
| [How I Design UI Nobody Has Seen Before](https://youtu.be/67VRBFpwims) | Made by Sourasith | 12:33 | **High: the one new idea** |
| [Top 1% Cinematic 3D Animations](https://youtu.be/2cIeQKsMo6Q) | Zane Hoyer | 5:56 | High (confirms our Blender path, one new step) |
| [This Claude Skill Changed Mobile UI Design](https://youtu.be/FCfBaLhU1vs) | Create With AI | 15:34 | Medium (checks we can borrow) |
| [How to Make Viral Motion Graphics With AI, $0](https://youtu.be/zke3bTtvmLo) | Jad M.H | 15:47 | Medium (mostly what code-video already does) |
| [Psychology of a High Converting Website](https://youtu.be/rAUFROXxuVU) | Dylan Bindrup | 7:00 | Low (we already have all five) |

## The one idea: object, move, interface (67VR)

Sourasith's whole method, in his words: "Step one, pick a real object. Step two, think about how your hand moves with
it. Do you pull it, turn it, push it, tap it? Step three, find a part of a website that needs that same move."
A Rolodex turns, so it becomes the testimonial carousel. "If the move feels natural, people understand it right away."

- Frame-verified, `67VR-rolodex-testimonials.png` (1:02): the Rolodex "What clients say" post, 828 likes.
- Frame-verified, `67VR-object-mechanic-gesture-table.png` (4:35): Claude's idea table has the columns
  **# / Use / Idea / Object -> mechanic -> gesture**, a star on favourites. Rows seen: letterpress composing stick (hero:
  the headline is set letter by letter, pull the lever to print), coin-op viewfinder (hero: drop a coin, pan a product
  panorama until the timer runs down), darkroom tray (gallery: rock the tray and the photo develops), library due-date
  card (blog cards), interoffice envelope (changelog / testimonials: unwind the string, the note slides out).
- Frame-verified, `67VR-punch-clock-onboarding.png` (10:25, 11:10): "Get set up in four steps", each finished step is
  stamped on the time card, pull the lever. Round 1 vs "After Dream Loop" labels on screen.
- Frame-verified, `67VR-lantern-festival-scroll-page.png` (9:40): a scroll page walking up temple steps, "Scroll to walk
  up to the temple"; three of his components (red envelopes, a calligraphy poem, koi) live inside one watercolour
  theme. His point: "A component doesn't live alone. You make it fit the story."

The workflow (narration):
1. Ask for ideas from a theme ("raw, vintage, old-school objects"), **"mark your favourites and don't build anything
   yet"**. His skill keeps a list of everything already built so **an idea is never suggested twice**.
2. **Generate a picture of each concept before building** (he uses an image model), pick three.
3. Build three at once in one chat (Opus 5.5 "medium" for small components; Fable 5.2 for games and heavy 3D).
4. Round two with "Dream Loop": it first turns each screenshot into **a realistic target picture** (real wool, jute,
   brass, craft paper), then three helpers in parallel build, screenshot and get **scored until 8/10**. Scores shown:
   8.5, 8, 8.1. He says "high" effort beats "medium".
5. He judges usefulness all year: stockings for pricing are fun but "Christmas only happens once a year"; the clothesline
   of cards works in any season.

Discount: sponsored by his own course (Design+Code, Black Friday price). Round 1 had broken pieces (the punch clock "isn't
quite there yet"), so the good results are round 2, after a loop. Taps on a phone are never shown; all demos are
desktop with a mouse.

## Reference picture first, then Blender (2cIe)

Zane Hoyer's "/cinema-skill": you write a few sentences, the skill matches them to his 50+ saved long prompts, makes a
4K reference image in Higgsfield, **waits for you to confirm it**, then builds and renders it in Blender (via Blender
MCP). "Real 3D, real code, no AI video."

- Frame-verified: `2cIe-blender-objects-labelled-dark.png` (0:06, four objects in a dark studio, each with thin
  serif labels and leader lines, one hot orange accent per object), `2cIe-blender-maze-topdown.png` (3:20, "top-down
  maze with police flashlights" from one sentence), `2cIe-blender-case-file-blueprint.png` (4:12).
- **Two pictures for a moving shot** (4:00, narration and frame): for "a case file on a desk, underneath is a
  blueprint", Higgsfield made a **start image and an end image**, so Blender had both ends of the move.
- **Pinterest for UI motion** (4:51, frame `2cIe-pinterest-ref-glowing-cards.png`): he pulled dark glowing-icon cards
  from Pinterest, told Claude the colours and the kind of movement, then built it in Blender.
- **A whole shot list at once**, same style, rendered overnight (~8 hours); or Higgsfield's GPU rental if the machine
  can't.
- His own words on what the skill is: "I basically just gave it the basics, and then just a ton of prompts"; it
  carries lighting and safe Blender settings "so you don't blow up your computer".

Discount: the skill is behind an email sign-up, and the Higgsfield link is an affiliate (70% off). He admits Fable 5.2
high alone gives "decent results regardless"; the skill adds polish, not a new ability.

## Mobile: measure taps and contrast, keep one design file (FCfB)

Seven free mobile skills tested on one Expo habit-tracker app, same prompt each time. The findings that apply to our
phone-first web pages:

- **Measure, don't hope.** "Mobile App Design" (awesome-skills) ships a contrast checker, a touch-target checker and an
  accessibility auditor. On the baseline app it found **148 colour pairs failing contrast and 104 tap targets too
  small** (every day in the 12-week grid "barely half the size"), fixed them and re-ran to **zero and zero**. Its scripts
  crashed on Windows and had to be patched (narration).
- **44 points** minimum tap target on iPhone; text that grows with the phone's font size; content clear of the notch
  and home bar (narration).
- **One design file that every new screen reads.** The winner, "Mobile Taste" by Draftbit (about a dozen stars), plans
  navigation first and saves every design decision to `mobile-design.md`, "so the next time you ask for a new screen,
  Claude remembers your style instead of reinventing it". It also has a review skill that scores an app and a
  phase-by-phase redesign.
- "HIG Doctor" runs 75 checks against Apple's guidelines; it flagged one issue (a field grabbing focus so screen readers
  skipped the title). Its guidelines are an early-2025 snapshot.
- His stack: Mobile Taste for style, Expo skills for native parts, HIG Doctor before publishing.

Discount: native apps (Expo), not websites; one presenter, one app, results judged by eye. We build web pages, so only
the checks and the design-file idea carry over.

## Motion graphics at $0 (zke3)

Mostly what `docs/code-video.md` already does (HTML page drawn frame by frame, ffmpeg joins them, sounds made in code).
What is new or sharper:

- **"The prompt is 10% of the video"** (quoting an article by "Moves"); the viral "one prompt" reels were ~10,000
  characters plus skills and examples (narration, citing a Claude Code engineer's reply).
- **Ban the defaults by name**: every colour, font and effect from his earlier videos, "because if you don't ban the
  defaults, it goes back to that. Center text, everything fading in."
- **Give it a crew and a story, not a task**: "you're a director, writer, animator, composer, sound designer and render
  engineer", then a story ("2 a.m., a creator with a big idea and no team").
- **Grade every shot**: a screenshot from the middle of every shot on one page, each graded 1 to 10 on story,
  composition, motion, typography and sync with music; write the three worst problems, fix, repeat until every shot
  is 8+.
- **Free local music**: Ace Step 1.5, open source, ran on a 16 GB MacBook Air; Claude wrote lyrics and made 12 versions,
  checked them, and timed every lyric word to when it is sung. Sound effects (whooshes, impacts, risers) made in code.

Discount: the skill is in his paid-community funnel ("free" behind a Skool sign-up); long begging for watch time. No
numbers on render time or disk size for the music model.

## Conversion psychology (rAUF)

Five principles, all already in our page rules: the hero sets a halo in under 50 ms (2006 study); keep it simple
(cognitive fluency); one or two actions per page (the 2000 jam study, 24 vs 6 jams, "as much as 10 times" more sales
with 6); **a testimonial right next to the button**, a trust badge near the price; the main action where an F or Z
scan lands first. Numbers quoted (92% hesitate without reviews, 88% trust reviews like a friend, +270% B2B) are
narration only, unsourced. Client anecdotes, no measurements.

## Added after downloading the videos (cut sheets, `scripts/video-frames.mjs`)

Pace, measured: 2cIe 43 shots, 8.3 s each; 67VR 77 shots, 9.8 s; FCfB 59 shots, 15.8 s; zke3 134 shots, 7.1 s.

- 67VR, 5:17 to 5:23: the full vintage set built in one round, more than the three he names: **slide-rule pricing**
  ("Simple pricing, monthly or yearly", slide the rule to switch), **postal-scale pricing** (the dial points at the
  price, $34), a **ticket-dispenser waitlist** ("Join the waitlist", ticket No. 2419), a **letterpress hero** ("Made by
  hand, built to last"). His concept pictures for the batch cost **38 credits** (on screen). Sections stay plain
  (cream ground, one serif heading, one button); the object alone carries the page.
- 2cIe, 3:36 vs 3:49: the Higgsfield reference globe is orange-yellow; the Blender render is blue and white. The
  picture fixes the framing and the idea, not the colours: he does not match it exactly. Blender viewports (0:14,
  0:42, 5:06) show plain grey blockouts before lighting.

## Counted across the five

- **Look at a picture before building** (concept image, reference image, target picture): 3 of 5 (67VR, 2cIe, zke3's
  screenshot sheet). We do this for films and ads, not for page sections.
- **A scoring loop until 8/10**: 2 of 5 (67VR Dream Loop, zke3 shot grading). We have judges.mjs.
- **A saved file of decisions so the next piece matches** (`mobile-design.md`, his list of built components, the
  banned-defaults list): 3 of 5. We have BRAND.md per site; we have no list of signature components across sites.
- **Measure rather than eyeball** (contrast, tap size): 1 of 5 by count, but the only one with numbers.

## What it means for us

Checked against the code and rules on 5 Dec 2026:

- **Already have:** hero/halo, one action, proof beside the button (`page-generation-rules.md` lines 240, 1337), Blender
  when better (memory), code videos with code sound (`docs/code-video.md`), scoring judges (`judges.mjs`), BRAND.md
  with design bans, tap sizes checked on every site (`check-site.mjs`).
- **New, worth trying:**
  1. **Object -> move -> section ideas**: when a site's IDEAS.md is written, one idea per site is a real object from that
     business's own world turned into a section by its gesture (a bakery's order ticket you tear off for the order
     form; a mover's tape roll that unrolls the steps; a jeweller's ring box that opens on the price). Fits "unique
     touches" and "the body is the business's own". Needs a phone check: these demos were all mouse.
  2. **A list of every signature component already built**, read before ideas, so no two sites get the same one
     (his "never suggest twice").
  3. **Start and end picture for a Blender or generated move**, confirmed before rendering.
  4. **A real-materials pass**: turn the screenshot of a built section into a realistic target picture, then build
     toward it until it scores 8.
  5. **A contrast count on every built site.** Tap sizes are already checked (`check-site.mjs` TAP, 40 px on a phone;
     `check-kit.mjs` 44x44), but the axe contrast sweep runs only in `check-page.mjs`, not on business sites.
  6. **Free local music** (Ace Step 1.5) for moving ads, if disk space allows; today our code sounds have no music.
