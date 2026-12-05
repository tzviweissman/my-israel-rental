# Two videos, 5 Dec 2026

## 1. "How I Fix Slow Websites in Under 10 Minutes" (Dylan Bindrup, c-GJ1w0y-bI, 7:08)

Method: full auto-caption transcript (yt-dlp). Talking head with stat cards, so no frame study needed.

**Main idea:** owners test their site on home Wi-Fi; customers open it on a phone with two bars of signal. Test what
they see, not what you see.

- Numbers he quotes (narration only, sources named but not shown): Portent, 100M page views, 1 s loads convert up to
  3x a 5 s load; Google/Deloitte, 0.1 s faster = over 8% more retail conversions; bounce about 30% under 1 s, nearly
  50% past 3 s; Rakuten up to 61% more conversions after a speed project; QuintoAndar +36% conversions from faster
  response to taps (INP, "interaction to next paint": how fast a tap gets a visible answer).
- Three causes: a heavy bought theme, too many plugins and outside scripts, and huge images (send WebP sized to
  its spot, never a 4,000 px picture for a thumbnail).
- His rule: an animation that doesn't help someone take the next step is decoration, and it costs speed.
- Steps: PageSpeed Insights / GTmetrix / WebPageTest, compress images, turn off unused plugins, cut scripts and
  animations that don't lead to contact or purchase, then check hosting.
- Discount: an agency pitch at the end; the stats are well known industry numbers, not his measurements.

**What it means here:** our sites lean on scroll films and motion, so this is our biggest risk. `check-web-basics.mjs`
only checks that the opening picture is not lazy-loaded, and `check-speed.mjs` measures smoothness once loaded. Nothing measured load time on a slow phone or how fast
taps answer. Built the same day as `scripts/check-load.mjs`: a check that opens each site as a mid-range phone on slow 4G and reports when the opening
appears (LCP), total download size, and tap response time.

## 2. "The Secret Behind Apps People Trust Instantly" (Tim Gabe, Zipzap, O42ZeNeon1A, 9:53)

Method: captions read while the video played at 5x in the built-in browser (YouTube's transcript panel would not
load; yt-dlp was blocked). The text has gaps, so quotes are partial. 10 player frames looked at.

**Main idea:** people hesitate at three doubts, in order, and each one is designed out with a screen that answers it
before they ask:
1. **"Can I get out if this goes wrong?"** (before paying). Lead with what the buyer cares about, not your features.
   Find what they are unsure about, then give them a polished moment where they see the answer for themselves.
   Example (frame-verified, about 1:00): Apple sells Vision Pro online by having you scan your face with your iPhone
   for the fit, says what happens to the face data in the same breath, and offers an in-store demo instead.
   A loan app builds the whole loan in front of you, shows the price where it would be liquidated, and every action
   shows your balance before and after.
2. **"Is this worth my effort?"** (while getting started). Even a waiting screen shows what it gets them. Oura
   (frame-verified, about 3:00): "still calibrating to you" while data isn't ready. Front-load the biggest relief,
   give people back what they told you before asking for more, and make reminders about their own reason.
   He claims a double-digit onboarding lift for a health app.
3. **"What do I do now? Will I make it?"** (after acting). United (frame-verified, about 4:30): land late and the app
   shows a countdown, the walk to the next gate and whether the flight is held for you. They have held flights since
   2019; the new part is showing it. A stuck money transfer says why in plain words.

- Rule of thumb he repeats: the right thing, in the right order, at the right size.
- Discount: an agency (Zipzap) pitch twice; the results are claims, not shown.

**What it means here:** Tzvi (5 Dec): the trust idea applies little to simple food sites, so it is not adopted. Kept as ideas only:
- Order forms: answer "can I get out?" next to the button: cancel or change policy, when you pay, what happens next.
- After an order: a "what happens now" screen with the next steps and time ("Tova confirms within 2 hours by text").
- Owner dashboard (myisraelrental): while a new site is being built, show what it will get them, not a spinner.
