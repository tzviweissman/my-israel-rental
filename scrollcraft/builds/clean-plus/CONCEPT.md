# Clean Plus, concept
Category: service

## Ideas
- Own: **the visit that repeats** (docs/inspo/pinterest-clean-plus-2026-11-15/plan-cards-blue-light.jpg, docs/inspo/videos-2026-11-04/brief-form-live-summary.jpg): the flyer's own promise, "Pick the options that fit you and we'll build the right plan", made into a plan board. A 4-hour visit lands on a weekday and repeats down the next four weeks; tap a day or "every two weeks" and the plan changes in front of you.
- **The sentence you finish** (docs/inspo/awwwards-categories-2026-10-18/kota-studio-1-service-price-rows.webp, docs/inspo/pinterest-clean-plus-2026-11-15/hero-with-quote-card.jpg): the plan as one large sentence whose blue words you tap to change. Kept as the board's sentence, not the opening.
- **The message that writes itself** (docs/inspo/awwwards-anatomy-2026-10-22/services/trucknroll-contact-quote.webp, docs/inspo/pinterest-clean-plus-2026-11-15/pick-rooms-tiles-generator.jpg): the six flyer tiles write a WhatsApp message line by line. Kept as the last step of the plan.
- **The plan slip** (docs/inspo/pinterest-clean-plus-2026-11-15/services-steps-pricing-column.jpg, docs/inspo/videos-2026-11-04/brief-form-live-summary.jpg): a slip feeds out one line per option. Rejected: it shows paper, not the visit.
Full list in IDEAS.md (four ideas, A chosen).

## Chosen
A, the visit that repeats: the event is the service itself, a 4-hour visit coming back on the same day every week, and the first screen shows the weekly visit and its real price before any scroll.

## Style sheet
Accent #3062E5 (the flyer's royal blue) on the main button, the one blue headline phrase and the plan's visit blocks; ink #1B2137 navy; ground white with the flyer's pale blue #EFF3FE; gold #E8A03A only as the small booked mark; Plus Jakarta Sans for headings and prices, Public Sans for text (BRAND.md); one radius 18 px; one soft shadow, only under the plan board; motion: the visits landing and repeating, the pills' highlight gliding, nothing else moves.

## Wow gate
1. Strongest photo, big: there is no real photo yet (a flyer and a receipt), so the opening is one generated, bright Jerusalem apartment, full screen at every size, never shown as a customer's home; the owner is asked for real photos (OWNER-QUESTIONS.md 10).
2. Signature moment from their own thing: their flyer's "we'll build the right plan" becomes a plan board where a 4-hour visit lands on Tuesday and repeats down four weeks as the page arrives.
3. The choice changes the page: tapping a day moves every visit to it; "Every two weeks" lifts two visits off; "Just once" leaves one; the options below add their own lines to the board; the sentence and the price line follow, and the same plan is carried to Build your plan.
4. Side by side: the saved Pinterest plan cards (docs/inspo/pinterest-clean-plus-2026-11-15/plan-cards-blue-light.jpg) only sit still; ours is a calendar that books itself and answers each tap. Closest Mobbin reference: Blue Apron "Personalize your meal kit", options with a live plan (https://mobbin.com/sites/sections/01f8c42d-5c3a-443d-8ea9-d12969567b8d); Inspo: glideapps-com (one pale card in the opening). 21st search "schedule picker": Schedule Picker (https://21st.dev/@redrob-labs/components/schedule-picker).
5. One sentence: you land on a bright Jerusalem living room and a plan board where a 4-hour cleaning visit drops onto Tuesday and repeats down the weeks; tap another day and every visit moves to it.

## Effects
- button: B4, from 21st search "button arrow line hover" (arrow travels with a line): the arrow runs along a short line like a visit block sliding to its day
- link: none
- tile: T7, from 21st search "segmented control sliding highlight" (Plan Add-on Selector, https://21st.dev/@cnippet-dev/components/plan-addon-selector): the highlight glides between Every week, Every two weeks and Just once
- reveal: none
- steps: S5, a plain numbered list of three, from docs/inspo/awwwards-anatomy-2026-10-22/services/trucknroll-contact-quote.webp, so nothing competes with the board
- price: P5, from the effects library (big price and unit side by side): ₪325 beside "a visit, 4 hours"
- heading: none
- other: CP-X1, the plan board: a 4-hour visit lands on a weekday and repeats down four weeks, from docs/inspo/pinterest-clean-plus-2026-11-15/plan-cards-blue-light.jpg and docs/inspo/videos-2026-11-04/brief-form-live-summary.jpg
- touch: CP-X2, from their own flyer: its gold sparkle, used in its job, is the small mark that says a visit is booked; it is set as each visit lands
- touches: from docs/inspo/subtle-touches-2026-11-12.md (3bb): each choice brings its own pieces (an option adds its line to the board); ending on how it arrives (the board's last line is the WhatsApp message it will send); one signature button shape (the main button's arrow runs on a short line, the same on every page)

## Not alike
clean-plus: different from all 24 other pages

## Body (written 23 Nov 2026 for rules added after the site went live; describes the site as built)
- showpiece: the plan board, where the visitor taps a day and how often and watches the visits move down four weeks with the price line following (from: Homeaglow's booking card over the photo, https://www.homeaglow.com/, and Blue Apron's live plan, https://mobbin.com/sites/sections/01f8c42d-5c3a-443d-8ea9-d12969567b8d)
- treatments: the gold sparkle from their flyer as the booked mark (the one small touch); the plan line hanging half over the edge into the price section (3z.1); the arrow running along a short line on every main button
- motion: the opening arrives in order, menu bar at 0 ms, headline at 150 ms, the line under it at 400 ms, the photo fading in over 700 ms at 600 ms, the button at 850 ms and the board at 1000 ms, each rising 14 px over 600 ms; then the visits land one week after another, each dropping 14 px from scale 90% over 320 ms, and the gold mark settles 180 ms after its visit from scale 90% over 260 ms; the how-often highlight glides between pills over 260 ms; option tiles have no entrance; buttons shrink to 97% when pressed and the arrow's line grows over 220 ms on hover (hover devices only); reduced motion keeps only the fades

## Look changes, 23 Nov 2026
- preview: gen/board/look.html (the five changes judged on the look: warm sunlit opening, Jerusalem as the signature, varied tiles and a big price card, bigger pictures, one gold accent); Tzvi: "Light up the whole city, and build all five"
- opening: a new generated sunlit room (gen/pics/warm, the same room brief at golden hour), the words on a navy shade, "your way." gold
- photo plan: first screen, hands smoothing fresh linen on a bed in low sun across a whole laptop screen (gen/hero.py, 3 credits, 29 Nov 2026; rules 3aj.31); the three room cards keep the kitchen with a hand at work, the made bed and the bathroom; phones keep the tall daylight room for now
- first screens: gen/board/first-a.html gen/board/first-b.html gen/board/first-c.html; Tzvi: "i liked it better before", then "1": the full sunlit room under the navy shade stays (gen/board/opening-kept.png)
