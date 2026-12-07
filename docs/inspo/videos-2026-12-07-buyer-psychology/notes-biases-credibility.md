# Notes: cognitive biases and credibility in UX (2 videos)

Sources: 9gwJlc3VHMo (9 min, 2025, UX creator, talking head with five chapter labels) and uHUqhkc8DKE (68 min, 2018, Rebecca Bean, BYU Drupal Camp, Google Slides recording).
Frame check: video 1 via `9gwJlc3VHMo-every/every-15s.jpg` (37 frames, one every 15 s); video 2 via `uHUqhkc8DKE/cuts.jpg` (45 slides, covers about 0:00 to 28:00; everything after 28:00 is narration only).
The Stanford web credibility guidelines and Fogg are NOT in either video (checked all sheets and transcript); do not cite them from here.

## Video 1: How cognitive biases shape user decisions (9gwJlc3VHMo)
Auto captions are badly garbled (lost words, numbers jumbled); the chapter structure is what is reliable.

**One transferable idea:** people use brain shortcuts, so the page should make the shortcut lead to the good, honest choice (fewer options, a sensible default, real proof) instead of exploiting it.

Mechanics:
1. Choice overload: too many options makes people avoid deciding; show fewer, similar-grouped options and reveal the rest progressively ("progressive disclosure"). (frame-verified: every-15s 1:30 to 2:30, chapter label "1. Choice overload" with a grid-of-options picture; details narration only)
2. Anchoring: the first number seen sets the reference ("original 200, now 150"; subscription tiers); be careful and honest with it. (frame-verified: label 3:00 to 4:30; the price example is narration only and garbled)
3. Status quo / default bias: people stick with what is pre-chosen because it lowers effort; defaults should be what is good for them (a mobile subscription example is mentioned). (frame-verified: label 4:45 to 5:45; examples narration only)
4. Primacy and recency: first and last items in a list are remembered best, the middle worst. (frame-verified: U-shaped curve chart at 6:00, label "4. Primacy & Recency Effect")
5. Social proof: copying others (colleagues, family, crowd); most-popular tags and testimonials. (frame-verified: "Types of Social Proof" wheel at 7:30)
6. Loss aversion is mentioned in passing (4:23 "humans hate losing"), narration only.

Discount: no data, no studies cited, closing pitch for his own courses; the "gaming/subscription" examples are too garbled to rely on. "Most popular" is only honest when true.

## Video 2: Persuasive UX, credibility and dark patterns (uHUqhkc8DKE)
Slides follow NN/g (Nielsen Norman Group) material; speaker certified there. Slides match the narration where checked.

**One transferable idea:** Trust = credibility + benevolence, and it is built up a pyramid (baseline relevance, preference, personal info, sensitive/financial info, ongoing relationship); never ask for a step higher than the trust you have earned. Test for dark pattern vs persuasion: who benefits more, if both equally, fine.

Mechanics:
1. Cognitive strain destroys credibility: clicks are currency, unfamiliar layouts (search bar on the left), fine print, low contrast, big words, disguised ads. (narration 9:00 to 12:30; slide "Decrease cognitive strain" frame-verified at 9:11 but only the title)
2. Seems-dishonest triggers: knowing the location before permission; a "from $49" price that applies to almost nothing. Rule: do not advertise what the visitor cannot get. (frame-verified: Southwest $49 slide at 16:48; location example narration only)
3. Authority: familiar parent brands listed (Priceline group, Expedia group logos) and credentials in the name (WebMD "MD"); Milgram obedience study cited. (frame-verified: slides 19:51 to 21:17). Discount: Milgram is an obedience study, over-stretched here.
4. Social proof: review histogram (87% five star) and no reviews on an unknown product means no purchase; Wish rates "too small / right / too big" so size claims are checkable; tip-jar seeding. (frame-verified: Amazon and Wish slides 22:48 to 23:37; tip jar narration only). Discount: the "look up" crowd experiment is attributed to Milgram (it was Milgram too, 1969, but numbers are as she recalls them).
5. Liking: similar, familiar people; show real people, not stock photos ("users can spot stock from a mile away"); reviewer details (name, city) create similarity; show the real call-centre team. (narration 25:00 to 32:00, not on the sheet)
6. Do not require a credit card for a trial; do not delete bad reviews and make the one-star reviews easy to reach; do not request personal info or permissions without an obvious stated need, and explain why before the permission prompt. (narration 32:00 to 36:30)
7. Let the user choose their situation (individual vs company buyer) and give filter/sort control. (narration 36:30 to 39:30)
8. Scarcity: "1 left", "someone just booked", countdown; loss aversion: TurboTax progress wheel running backward "deleting" your data, Facebook "people who complete this step find 20 friends". Presented as effective, not as advice; several are manipulative. (narration 39:00 to 45:30)
9. Reciprocity: give first, then ask; guilt must be self-inflicted, never shaming. Confirmshaming example ("No thanks, I don't like deals"); confusing tiered referral reward terms. Ask for email later (at checkout, with a coupon on what they are buying), not a pop-up on arrival; do not sign-wall (Real Ola, Gilt, Wish, Medium "we've seen you 8 times"). (narration 45:30 to 58:00)
10. Pyramid of trust (frame verification: NOT on the sheet, sheet ends at 28:00; narration 54:30 to 57:30 describes it).
11. Dark pattern list: force continuity (email before trial ends), misdirection, hidden costs (Frontier fee), sneak into basket (domain privacy add-on), hard to unsubscribe, privacy zuckering (collecting data you do not need), disguised ads, pop-ups, spamming (send fewer, valuable, but not zero emails). (narration 58:00 to 67:30)

Discount: 2018, university web team context, examples are US large sites (airlines, Amazon) and apps; scarcity/loss-aversion examples are shown as tactics, which our rules ban when invented. Spoken Southwest-fare numbers and the lawsuit amount are her recollection; the Telegraph "Microsoft pays out $10,000" headline is on a slide (frame-verified 4:37).

## For our sites (basket + 3-step form, then WhatsApp, or tap WhatsApp/phone)
Marked NEW or ALREADY after grepping `page-generation-rules.md` (rules 3c, 3j, 3ab, 3s, 5c, `urgency`/`claims`) and `kit/README.md`.

| Idea | Device | Status |
|---|---|---|
| No invented scarcity, countdown, "someone just booked", confirmshaming, shaming opt-out wording | both | ALREADY: `urgency` rule (section 3), 3j "Never", 3c.7, 3c.10 |
| Real proof beside the worry/button; named reviews with source; rating near top; reviews open (not swiping) on phone | both | ALREADY: 3c.3, 3b.2, 3ab.2 to 3ab.4 |
| Give first (taster, quote), ask later; guarantee beside button; one add-on never pre-ticked; honest deal shown with real separate price | both | ALREADY: 3j.1 to 3j.3, 3j deal rule; "never pre-ticked" 3j.2 |
| Total on the button; one leading action; steps not paragraph; friction that filters helps, taxes hurts | both | ALREADY: 3c.6, 5c.1 to 5c.4, section 3 order form total (rule near line 1967) |
| No sign-in to order | both | ALREADY: memory "no sign-in to order or review"; 5c.4 |
| Owner visible as a real person (name, real photo, direct WhatsApp) instead of stock people | both | ALREADY: item 22 near line 585; stock imagery refused in judge notes (3s/3aj) |
| Headings that carry the benefit (reduces strain) | both | ALREADY: 3ab.1 |
| Contrast, legible fine print, familiar layout per category | both | ALREADY: 3s, readable.mjs, 3t |
| Primacy/recency: put the strongest, real best sellers first and last in a menu or board; weakest in the middle | both | NEW |
| Choice overload: cap what shows at once per category (for example 6 to 8 tiles then "See all N"), group similar items; with 4 or more products one featured plus cards exists (3ah.3) but no count cap | both | NEW (partial: 3ah.3, 3c.5) |
| Default / status quo: pre-select the sensible size, date type or delivery option in the order form, with one clear tap to change; real defaults only, never pre-ticked paid extras | phone mainly (fewer taps) | NEW (partial: 3j.6 middle option) |
| Anchoring done honestly: show the largest or full-price option first in a size list, and "from ₪X" only where that exact item exists | both | NEW (partial: 3j deal rule; line 2046 "From ₪16" exists) |
| Show one-star or critical review honestly, make it reachable, say how the owner replied; never delete negative ones | both | NEW (no rule mentions negative reviews; 3ab only covers name and source) |
| "Why we ask" one-liner beside every non-obvious form field and before the WhatsApp hand-off ("We ask the date to confirm availability; we do not send marketing") | both, matters most on phone | NEW |
| All fees (delivery, minimum order, surcharge) named in the basket before the order form starts, never first at step 3 or in WhatsApp | both | NEW (the total is required, but no rule says fees appear before step 3) |
| Show both reachable paths ("I am ordering for a company/event" vs "for me") as a choice at the top of the order form, so each sees the right prices | both | NEW (3v.14 covers facts; no audience switch) |
| No email/discount pop-up on arrival; ask for contact only at checkout, with a reason | both | NEW as an explicit ban (no pop-up rule found; the kit has none by default) |
| Easy to undo: say "change or cancel by WhatsApp until X" near the button, and a real contact for it | both | NEW (3j.1 guarantee covers owner-offered promises only; undo wording not required) |
| Reviews where the claim is checkable (Wish size ratings): ask the owner for "was it as described / size / fit" style tags on reviews | both | NEW but needs real data, so only when the owner supplies it |
| Do not advertise the cheapest-only price that few can get ("from $49") | both | ALREADY in spirit: `claims`/`numbers` rule (line 199 to 200), 3j deal rule |
| Loss aversion, scarcity, TurboTax-style fear screens, confirmshaming | n/a | BAN (conflicts with `urgency`, 3j) |
