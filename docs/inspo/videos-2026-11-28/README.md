# Two design-workflow videos (28 Nov 2026)

- **Ben AI**, "Claude Design 2.0 is Unbelievably Good" (6JkQlMufzGE, 17:48, 27 Nov 2026).
- **AI Labs**, "Creator Of The Best Design Skill Just Unveiled His AI Design Workflow" (-bv2xKQzZio, 15:20). This one was
  first studied on 17 Nov (`../videos-2026-11-17/README.md`); below is only what that pass missed.

Method: both full transcripts from YouTube's transcript panel (user's Chrome). Both videos downloaded at 720p and cut
into sheets with `video-frames.mjs`. Ben's video has 16 hard cuts with slides in between, so it was also sampled every
12 s, plus single frames at 6:12, 6:26, 12:30, 13:15, 13:28, 15:45, 15:55 and 16:52. The Cook skill's own repo
(github.com/Leonxlnx/cook) was read too: SKILL.md, the brief template, and its critics, bar and rules files.
Pictures: `ben-ai-picker-storyboard-scroll-story.jpg` (8 key frames) and `ai-labs-three-mockups.jpg`.

## Ben AI: the one idea

The first good result costs effort, on Fable. Then save the process as a skill and run it on a cheaper model. Every
use case starts from the same four inputs: a **design system** (colours, fonts, logo, components), **references**, the
**goal** (product, audience, the one action), and the **copy** source. Ask for **many variations**, then pick.

### What the frames show (frame-verified)

1. **A picker for variations** (13:15, 13:28). There are 50 thumbnail options, each with a number (m-001...) and a
   one-line caption of the idea. The bar has "Save my picks / Download my picks / Preview in feed / Copy as JSON". His
   reply in the chat is just "I picked 12 and 31. Give me 5 variations of each." The 50 were made with GPT Image 2.6
   through Higgsfield.
2. **Variation rows labelled by risk** (12:30, carousels). For example: "V1 House style. Low creativity. No reference."
   and "V2 Swiss paper poster. Medium. Ref: Higgsfield Paper Carousel." Each row is the same three slides in another
   style, so the safe and the bold options sit side by side.
3. **A storyboard sheet before any render** (15:45). Each beat has its number, its time (0:04), the spoken line, what
   moves ("Two white knobs rise in. Left knob turns on 'model'..."), and a **"Sound:"** line ("Two detent clicks, one
   per knob turn").
4. **Three options per shot** for a product film (15:55). Opening 0-7 s and Hero 11-20 s each get A, B and C, with one
   line each. The chosen one is tagged "IN FILM", and the earlier version stays on the board "for reference".
5. **A scroll story built on one device that ends at the button** (6:12, 6:26). His landing page is a to-do list.
   Each scroll ticks one item, and the last screen reads "One task left." with "Join the Accelerator" circled and the
   Join now button under it. A 3D mascot (GPT Image 2.6) changes mood as items tick, and the hero clip is Seedance 2.5.

### Narration only

- **References:** Refero Styles (2,000+ real design systems; mix fonts from one, colours from another), Fontshare and
  Fontjoy (the default AI font is "one of the fastest ways to spot an AI design"), Lapa Ninja (7,000+ landing pages
  as whole-page screenshots, so Claude sees the full structure in one image), 21st.dev (sections and motion
  templates), and the Meta Ad Library for ads.
- **Copy:** "study the websites of the top five players in your niche" and note how they state the offer and write
  headlines. AI copy is the second-easiest tell.
- **Ask for 2-3 page variations** on the canvas at once. Run **Impeccable** (a free audit skill) on the result.
  **Images, video and scroll effects come last.**
- **Product photos:** start from real photos; if there are none, GPT Image 2.6. Approve a storyboard before the video.
  Voice is ElevenLabs V4, music ElevenLabs Music 2.5, video Seedance 2.5.
- **Video editing:** transcribe with Whisper using **word-level timestamps**, so every graphic lands on its word. Keep a
  separate design system for motion. Preview in HyperFrames (HTML) before the slow render. Tell the main session to
  use **Opus subagents**, because Fable subagents "get quite expensive".

### Discount

The funnel is heavy: his accelerator, a Black Friday affiliate link to Higgsfield, and a "free toolkit". He says
Higgsfield renders "for free" on its computer; that is not checked. "Unbelievably good" is asserted, not compared
against anything.

## AI Labs and Cook: what the 17 Nov notes missed

- **The agent itself flagged invented content.** On the 4:58 frame, after the three fitness mockups: "The app name and
  stats, prices and testimonials are invented filler." Mockups made without the business's data fill the gaps with
  fake proof. That is exactly what our honesty rules forbid on a page.
- **Feedback vocabulary.** When something is wrong but you cannot say what, ask the agent to describe what it built
  (layout, fonts, colours), then name the part to change. Or draw on a screenshot.
- **Questions once, then build.** Cook asks "one batch of questions with defaults, then no more questions".
- **The slop detector flags clusters, not one pattern** ("a single color fade can be a design choice").
- **From the Cook repo** (read directly):
  - Ban list: eyebrow labels, monospace uppercase text, random serif fonts, purple gradients, beige, 01/02/03
    counters, glowing orbs, decorative particles, long thin lines, and em dashes.
  - "Color is one of the most important things and the most common failure": not grey, not washed out, not
    oversaturated. A colour check compares saturation and brightness on a 4x4 grid against the reference.
  - Motion references are read frame by frame into MOTION.md, one line per effect: "about 20 strong effects plus
    50 to 80 small ones", "never copied 1:1".
  - Stills go to the user after each round; "no final render before the user approves".

## Said by more than one source

Each item counts these two videos plus earlier notes:

- References beat words: both videos, plus 5 on 17 Nov.
- Show several versions side by side and let the person pick: both (3 mockups; 2-3 canvases, 50 thumbnails).
- Design first, then pictures and motion: both, plus Cook's "no final render before approval".
- A storyboard or still approved before the paid or slow render: Ben, Cook, and Sharbel on 17 Nov.
- Judges that did not build it: AI Labs and Cook. We already do this (`scripts/judges.mjs`: median, Tzvi's
  calibration, a third judge when two differ by more than 1).

## What it means here

Checked against the repo on 28 Nov 2026 ("0 hits" means the word is absent from that file):

- **The variation picker is new for ads.** `docs/ad-rules-checklist.md` has no "variation" step. A numbered picker artifact that saves his picks would turn the choice into "12 and 31, five more
  of each", at a few credits a still, before any costly ad picture. The same goes for headlines: 20 numbered lines
  from the Fable subagent, and he picks.
- **Risk-labelled rows answer "ads never bland".** Each set has a "house style" row, a "medium, ref X" row, and a
  "bold, ref Y" row. The bold row is always there, so a set can't come back all safe.
- **The storyboard format fits our moving ads and films.** Our rule "confirm motion before generating" asks for
  numbered steps. Ben's sheet adds time, the line on screen, what moves and a "Sound:" line per beat, plus A/B/C per
  shot with the chosen one tagged. The page rules mention storyboards 3 times; the ad checklist has 0.
- **The scroll story that ends at the button** is a product idea, not a process. It is the "one device all the way
  down" proposal from 17 Nov, with one addition: the device's last step *is* the call to action. For a cleaner, a room
  checklist ticks off and the last line is "Book us". For a bakery, a box fills and the last slot is the order button.
- **Colour check against the reference.** The page rules mention "saturation" once, and we have no script that
  compares our palette's saturation and brightness with the reference's. Cook names washed-out colour as the
  commonest failure.
- **Already ours, nothing to add:** Fable once then a cheaper model (our Fable ideas / Opus build split), Opus
  subagents, judges with calibration, "film as stills before any paid clip" (build phases 6-8), real product photos
  first (`hf.py` with `product=`), and frame-by-frame motion reading (`video-frames.mjs --burst`).
- **Low value for us:** Whisper word timing (we rarely make narrated videos), HyperFrames, Impeccable (our
  `docs/page-review-checklist.md` reviewer covers it), and Refero and Fontshare (worth a look, not a rule).
