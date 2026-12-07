# Notes: checkout and mobile conversion (4 videos)

S = C:/Users/tzviw/AppData/Local/Temp/claude/cb449cd502c6c9de/88950a41-db0f-4313-9e9d-3bf91576c9b4/scratchpad/psych
Evidence marks: (frame-verified: sheet+time) means I read it off a slide; (narration only) means transcript only.
Sheets used: S/6wwKZDzJEnM-every/every-15s.jpg (first 14 min only; the sheet stops there), single frames at 834, 1154, 1299, 1915, 2392, 2700 s joined in S/k2m.jpg, S/8ZsOd5VVz4g-every/every-15s.jpg, S/eq0C_DHfvAs-every/every-15s.jpg, S/CPDzuo4k_Ic/cuts.jpg.

---

## 1. 6wwKZDzJEnM  Baymard, 8 checkout lessons (68 min webinar, 2014, Christian Holst)

**The one transferable idea:** a checkout is lifted by 10 to 30 small fixes, not three big ones. Every empty field draws the eye and costs trust, so what you ask matters more than how many steps you have.

Mechanics:
- Cart abandonment 68.06%, average of 28 studies 2006 to 2014, "and still rising". Slide text "good checkout usability requires going beyond basics with 10-30 smaller design improvements" (frame-verified: every-15s, 1:30 to 4:30).
- Step count: top 100 US shops average 5 steps counted cart to order review; the bar chart shows 3 to 9 steps with the peak at 5 (frame-verified: every-15s, 4:30 to 5:00). Usability score is not tied to step count: a 3-step can equal a 1- or 2-step. Upper limit seen in tests is steps 7 to 8, about 5 steps with real form fields. A "one-page checkout" counts as 3 steps (cart, form page, review). One-page is useful mainly as a design tool that forces a big organisation to cut fields (narration only, Q&A 59:00 to 63:00).
- Eye tracking, 32 participants, L.L.Bean: heat maps show form fields, radio buttons, links and the main button draw heavy gaze, including fields the user will never fill (frame-verified: every-15s, 10:15 to 12:15). Slide: "users show a disproportionate amount of attention towards empty form fields; users will feel they are overpaying when seeing a coupon code field" (frame-verified: every-15s, 11:45).
- Coupon field: hide it behind a link ("Have a code?"). Only 26% of top sites do (narration only, 13:56). Calling it "gift certificate" or "reward code" cut the "I am overpaying" feeling (narration only, 14:28). Not advised where discounts are mostly coupons.
- Phone number: every tester at some point complained about a site asking for too much personal information, phone number most often (narration only, 16:40). A one-line reason under the field ("for delivery questions only", William Sonoma) was enough to calm nearly everyone. Two options: make it optional, or explain it. Slide: "61% of all sites require phone without explaining what it will be used for" (frame-verified: frame at 1154 s; the speaker says 60%). Same applies to gender, age, birth date, social security numbers.
- Never ask the same thing twice: 50% of top 100 sites do (frame-verified: frame at 1299 s, "50% of all sites ask for the same info multiple times"). Prefill what is probably the same: card holder name from the typed name, email from the earlier step, city/zip from a shipping estimate. Keep it editable. Billing address: ask shipping first, then a pre-ticked "billing is the same" checkbox that hides the second set of fields completely (showing two filled sets confuses people about which one is corrected) (narration only, 24:00 to 28:00).
- Avoid labels inside the field (Apple's checkout): once typing starts the label is gone, errors are hard to correct, people delete correct input just to see the label again. Put labels above the field. Tested on desktop and mobile (narration only, 28:15 to 31:10).
- Guest checkout: about 60% of all users overlook it at first glance, which is the same as not having it (frame-verified: frame at 1915 s, Cabela's and REI heat maps, "60% overlook the guest checkout option"). Users type email and password into the sign-in boxes without reading the heading. Fix: guest option top left, only two choices (continue / sign in), and offer to create the account AFTER the order (Cabela's, a password box after placing the order). Postponed account creation feels like "one or two extra fields", up front it feels like 14 fields (narration only, 34:23 to 37:30).
- Perceived security: users judge by gut and layout, not by https. Boxing the card fields (border, background, trust icon inside the box) raises felt security. Slide says 89% of sites do not box their card fields (frame-verified: frame at 2392 s, Office Depot). The speaker says "98%": the slide is right, the captions are wrong. Trust-badge survey: antivirus badges are the best recognised (narration only, 41:13).
- Validation errors: slide lists "persist all typed data", "highlight the field and put the message next to it, never only at the top", "print the actual rule violated, not 'invalid phone number'" (frame-verified: frame at 2700 s). Non-blocking warnings for odd addresses ("missing an apartment number? Continue anyway"). 1 to 4% of card attempts are declined first time (narration only, 46:45).
- Q&A: show shipping cost as early as possible, an estimate labelled "estimate" beats nothing, and free shipping must appear as a line "Shipping: 0" in the cart summary, not only in a header banner (narration only, 63:40 to 67:20). Address autocomplete: delights users (they volunteer praise), must be overridable, never present autocomplete as if it were the list of results (narration only, 50:30 to 57:00).

Discount: 2014 US big-shop data, card payment, accounts, 5-step flows. Heat-map and think-aloud findings about attention and trust are durable; the step-count chart is a score average the speaker himself says not to over-read. Numbers like 60%/26% are his own benchmark, not an A/B result. It is a sales webinar for VWO.

---

## 2. 8ZsOd5VVz4g  Baymard, guest checkout on mobile and desktop (4 min, 2025)

**The one transferable idea:** when there is a choice at the start of a flow, the choice that asks the least must be the first, most visible and most plainly named one.

Mechanics:
- Guideline 652: make guest checkout the most prominent option (frame-verified: every-15s, 0:30).
- 25% of US shoppers abandoned a cart in the past quarter because of forced account creation (frame-verified: every-15s, 0:45).
- Walgreens app: the keyboard opened by the sign-in form covered the guest option; once the keyboard closed it was still dim and below the button. Tester: "I have to log in... I see no way around it" (frame-verified: every-15s, 1:00 to 1:15).
- Four failures (frame-verified: every-15s, 1:30): (1) not clearly labelled ("Continue with your email address", Gucci, did not reassure; labels containing the word "guest" work, Crate and Barrel "Continue as guest"); (2) shown as a plain text link (Sephora mobile, a link at the bottom was missed; a full-width button, Bass Pro Shop, works); (3) placed below sign-in or create-account (ASOS app, participant believed an account was needed and said "this won't let me in as a guest"); (4) only offered after typing an email (Everlane, Lowe's: a short line above the form that says continuing does not register you reassures).
- Put it at the top of the account step, above sign-in and create-account (narration only, 3:18).

Discount: US big retail, card payment. Short and visual; the failure examples are real tester quotes, not metrics. The 25% is a survey, not a measured loss.

---

## 3. eq0C_DHfvAs  Mobile optimisation doubles ecommerce conversion (8.5 min, small channel)

**The one transferable idea:** compare your own site, on a real phone, side by side with a big brand's site and look at headline size, button size and spacing, because phone visitors have less patience than desktop.

Mechanics (all narration only: the frames are a talking head with captions, nothing else on screen; every-15s sheet viewed):
- Claim: mobile "converts twice as many" as desktop; most people visit on mobile (narration only, 0:01 to 0:11). Unsourced, and the claim is the opposite of the usual finding that mobile converts lower. Discount hard.
- Test in 24 hours: put a big brand's site and yours on two phones; compare headline and title font sizes (on mobile they are often too big), button sizes (too big or too small), images not cut off the page (narration only, 1:04 to 2:30).
- Heat-map tool (Hotjar; VWO) to see what people tap; they tap what looks like a button (narration only, 2:33 to 3:27).
- PageSpeed Insights: under 85 means work to do, over 85 decent. Compress images with TinyPNG. CDN only for global audiences (narration only, 3:29 to 4:27).
- Frictionless on mobile: people are standing on a bus or in an Uber. For leads ask only for an email. No slide-in carts or half-cut popups on phones; "don't get fancy, simple is better" (narration only, 4:28 to 5:56).
- Show shipping costs up front; give options (overnight, 2-day, free slow) (narration only, 6:07 to 6:55).
- A/B test, split by traffic source (narration only, 6:55 to 8:20). Ends in a pitch for a free audit.

Discount: no data at all, no named tests, the "twice as many" line is unsourced, tools are VWO-flavoured (he says he is not an affiliate). Keep only the practical side-by-side checklist.

---

## 4. CPDzuo4k_Ic  Psychology of high-converting landing pages (3.5 min)

**The one transferable idea:** order page sections by the question the visitor is asking at that point (why care, how does it work, can I trust you, is it easy, what do I do).

Mechanics (frames show stock footage, a presenter and one card at 1:27 "Announcement bar: excitement and curiosity"; no other data on screen, S/CPDzuo4k_Ic/cuts.jpg):
- The seven sections in order: announcement bar, hero (clear headline for the problem, subheadline for the solution, one CTA), benefits ("show the transformation", not features), how it works (step-by-step visual or demo), social proof (testimonials, case studies), "how it works" again in simplest form, CTA (narration only, 1:28 to 3:03).
- One anecdote: a client conversion "jumped 40%" with no ad-spend increase (narration only, 1:00). No numbers, no test design, no name. It is also an e-book promo.

Discount: an unverifiable anecdote, a generic section order (and it lists "how it works" twice). Nothing here beats what we already have.

---

## For our sites

Our flow: basket, 3-step order form, order saved, then WhatsApp opens; or tap WhatsApp/phone. No card, no accounts, so the guest-checkout material applies only as a principle (our equivalent: the contact choices) and the card and account items are skipped.

| # | Idea | Source | Desktop | Phone | Status |
|---|---|---|---|---|---|
| 1 | One line under the phone field saying why ("only so we can confirm your order and delivery"); Baymard: every tester complained about phone, one line calmed most. Our rule only says fields get the right type and autocomplete, and Step 3 carries a terms and privacy line. Nothing says why the phone is asked. | 6ww | yes | yes | NEW (3k.1 step 3 and R3x web basics 8 cover the field type and the terms line only) |
| 2 | Labels above the field, never inside it as the only label. Our rule says a placeholder is not a label (a screen-reader rule), but not the visual "label vanishes when typing" problem on a phone. | 6ww | yes | yes | PARTLY: 3x.8 says a placeholder is not an accessible label; the visible-label-above rule itself is NEW |
| 3 | Error beside the field, naming the actual rule ("the phone needs 9 or 10 digits"), typed data kept, error not only at the top. Our rule says errors give the server's own reason. | 6ww | yes | yes | PARTLY: 3y.1 (server's own reason, never "something went wrong"); next-to-the-field and name-the-rule are NEW |
| 4 | Delivery cost visible in the basket before step 2 and shown as a line "Delivery ₪0" when free, not only in a header banner. Our rules put delivery area and lead time in the "how ordering works" footer (3v.14), and the total beside every step, but nothing requires a delivery line item in the basket summary. | 6ww, eq0 | yes | yes | NEW |
| 5 | Delivery-versus-pickup default and "estimate" label when the fee depends on the address. Same family as 4. | 6ww | yes | yes | NEW (merge into 4) |
| 6 | The contact choices on the first screen: when a page offers an order form, WhatsApp and a phone number together, the one we want first is the first, plainly named button and the others are visibly secondary, because 60% overlook a quiet option. Our rules already require one leading action with the rest secondary and one solid action per screen. | 8Zs, 6ww | yes | yes | ALREADY (5c.2; "one solid ACTION per screen" at line 356 of page-generation-rules.md, section number not checked); the "plain label naming exactly what happens" part is ALREADY 3c.6 "the button says what happens next" |
| 7 | Phone keyboard must not hide the next action: when a field is focused on a phone, the Continue or Send button must still be reachable (Walgreens' guest option was hidden under the keyboard). Our rules check the bottom bar does not cover content, but not the keyboard-open state. | 8Zs | no | yes | NEW (extend 3c bottom-bar rule and check-fits: focus the last field at 390x844 with a keyboard-sized viewport of about 390x440 and confirm the button scrolls into view) |
| 8 | Coupon/discount code hidden behind a "Have a code?" link so nobody feels they are overpaying. Our rule adds a code box that "shows only when the business has a code"; the rule does not say it starts collapsed. I did not find the script that draws the box, so I could not confirm whether it is collapsed. | 6ww | yes | yes | NEW if the box is open by default; ALREADY-adjacent (3k, discount box). Check the starter's code box before proposing |
| 9 | Prefill from earlier input: name, phone and delivery area carried from Step 2 into the WhatsApp message and remembered for a return visit on the same phone. | 6ww | yes | yes | ALREADY for the first part (3k.8 and 3u, order form arrives filled, check-prefill); remembering a returning customer's details in localStorage is NEW, but "Order again" already exists in the product so search before proposing |
| 10 | A bordered, tinted box around the one part where trust matters (Baymard: boxing card fields raises felt security). We take no card. The equivalent is the box that holds "Send order on WhatsApp" with the total, what happens next and the privacy line. | 6ww | yes | yes | ALREADY in spirit (3b.2 reassurance beside the button, 3x.10 total line above send); the boxed-summary idea is a style choice, skip |
| 11 | Postpone the commitment: the final screen says exactly what happens after Send ("WhatsApp opens with your order typed; nothing is paid now"). | 6ww, 8Zs | yes | yes | ALREADY (3k "Every order is saved before WhatsApp opens", 3c.6, 5c.1 what happens next as steps) |
| 12 | Non-blocking warning instead of a hard block for odd addresses ("no apartment number, send anyway?"). Our date rule already says the form never quietly refuses (3x.2). | 6ww | yes | yes | PARTLY: 3x.2 does it for days and quantities; for the address and phone it is NEW |
| 13 | Compare on a real phone against a big brand: headline size, button size, images inside the screen. | eq0 | no | yes | ALREADY: 3c fits at 390x844 and 360x640, check-fits, phone taps 44 px, 40% phone rule (3c, kit README) |
| 14 | Page speed under 85 on PageSpeed, TinyPNG images. | eq0 | yes | yes | ALREADY (3x.8: first screen within 4 s on slow 4G, 5 MB in 10 s, media 600 KB limit) |
| 15 | Heat map tool to see what visitors tap. | eq0, 6ww | yes | yes | NEW but out of scope: we have no analytics on hand-built sites; needs a decision (a free heat-map script per site is a privacy and consent question). Skip unless Tzvi asks |
| 16 | Section order by the visitor's question (benefit, how it works, proof, easy, CTA). | CPD | yes | yes | ALREADY (3ab proof checkable, 3ab.1 benefit headings, 5c.1 steps, 3k, 3v the three facts); nothing new |
| 17 | Announcement bar for an offer. | CPD | yes | yes | ALREADY-covered by the rules on facts and discounts (3j.4, 3v.14); rule 3ag/3ah bans decoration without a fact. Skip |
| 18 | Ask only what you need; for a lead only the email. | eq0, 6ww | yes | yes | ALREADY (5c.4 friction that filters or invests; 3k.1 each step checks only its own fields; 3c "ask only for what is needed") |
| 19 | Don't ask for the same thing twice; one place for billing address. | 6ww | yes | yes | ALREADY by design (no billing step); nothing to add |
| 20 | Step count does not matter, what you ask does. | 6ww | yes | yes | ALREADY (3k.1 three steps); supports leaving the 3-step form alone and spending effort on fields |

Skipped (need card or accounts): card-holder prefill, trust badges, card-decline handling, guest-checkout versus account choice, postponed account creation, one-click wallet checkout.

## What to check against our own sites first (cheap, concrete)
Open any live site's Step 3 on a phone and look for: (a) a one-line reason under the phone field, (b) a visible label above every field, (c) the bottom Send button when the keyboard is up, (d) a Delivery line in the summary on Step 1, (e) the code box when closed.
