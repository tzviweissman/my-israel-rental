# Landing pages, speed and site structure: four videos (notes, 7 Dec 2026)

Marks: (frame-verified: sheet+time) = seen on that video's frames-<id>/cuts.jpg; (narration only) = only said; (measured) = nobody measured anything on screen in any of these.
Sheets: wl/frames-<id>/cuts.jpg for all four. No burst frames were needed: the sheets show whole sites at readable size.
Comparison base: the buyer-psychology notes are at scratchpad/psych/notes-*.md (docs/inspo/videos-2026-12-07-buyer-psychology/README.md does not exist in the repo yet; I used the notes files). Rules grep: docs/page-generation-rules.md, scrollcraft/starter/kit/README.md, scripts/check-site.mjs, scripts/check-speed.mjs.

---

## 1. c-GJ1w0y-bI "How I Fix Slow Websites in Under 10 Minutes" (Dylan Bindrup, 7 min, agency owner)

**One idea:** a slow phone first screen reads as "outdated and unprofessional" and the visitor leaves silently; the owner never sees it because they test on home Wi-Fi.

Mechanics (all narration; the frames are a talking head plus motion graphics, with real screenshots of the Portent article 0:47, a PageSpeed Insights report 1:54 and 6:04, an Avada theme gallery 2:18, the Rakuten home page 3:44, an INP doc page 5:14, QuintoAndar 5:32, and a final five-item checklist 6:46: frame-verified that these appear, not that the numbers are right):
- Test on a phone with two bars of signal, not on the owner's Wi-Fi (narration, 0:09).
- Bounce figures: under 1 s about 30%, over 3 s nearly 50%, over 6 s about two in three; 1 s page converts up to 3x a 5 s page (Portent, 100M page views); 0.1 s faster = +8% retail conversion (Google/Deloitte); average mobile page 8 s; over half abandon at 3 s (narration; source pages shown only as a title slide).
- Three causes: bloated theme, plugin spiral (each plugin another server call), heavy images ("one hero image can be 5 GB": an error, he means MB).
- Images: compress, WebP not PNG, size to the slot (don't ship 4000 px for a thumbnail).
- Decoration rule: "if an animation doesn't directly help someone take the next step, it's decoration, and decoration costs speed." Third-party scripts (Tag Manager, Pixel, heat maps, chat, review widgets) each call another server.
- INP: buttons and menus must respond the second they are tapped; "a contact form should work the second someone taps it". QuintoAndar +36% conversions from interaction speed alone (narration).
- Fix list: free speed test with real numbers; compress images; disable unused plugins; cut animations and third-party scripts that do not help contact/book/buy; hosting last.

Discount: the title ("under 10 minutes") and the 5 GB slip show sloppiness; every figure is quoted from other firms' blog posts, none measured on small-business sites; Rakuten +61% and QuintoAndar +36% are big-company projects with many changes (he admits this for Rakuten); half the advice is WordPress/plugin/theme, which we do not have; "hosting is the bottleneck" is a sales point.

Our static sites, fix by fix:
| Fix | Do we need it? |
|---|---|
| Theme bloat, plugin spiral | No: hand-built static HTML, no plugins. Our equivalent is the starter kit's own weight; keep it small. |
| Compress/WebP/size images | Mostly already: check-site MEDIA fails a photo over 600 KB and an img with no width/height; rule 3 "first screen preloaded, rest lazy" (page-generation-rules line 988). Gap: nothing sums the first screen. |
| Remove decorative animation | Not as a speed rule: our openings are intentional and check-speed already limits frame time on a slowed phone. Take only the narrower point: no third-party script on a site unless it is the order/payment/map. Gap: no check counts external hosts. |
| INP (tap responds at once) | Partly: check-speed times scroll frames and idle load, not a tap. Gap: no tap-to-response check on the order button, menu and form. |
| Hosting | Not an issue for static files on our host; the opening film file size is the real risk (see New 1). |
| Test with a free speed tool | We have our own (check-speed, check-iphone), but no Lighthouse/PageSpeed-style number and no slow-network run. |

---

## 2. zA0B-VwOPn4 "Alex Hormozi's Landing Page Strategy for 2026" (ThrillX, Ankur? agency CRO host, 14 min)

**One idea:** spend 80 to 90% of the effort on the first screen, and build every headline so the page works if the visitor reads only the headlines, using Hormozi's value equation (dream outcome x likelihood of success, over time delay x effort).

Mechanics:
- First screen = headline, subheadline, button, hero picture; "90% of our tests are headline or image tests" (Hormozi clip, narration, 0:51). "100% see it, 60% never scroll past it" (narration, 3:35; the fold diagram at 3:38 is frame-verified, the 60% is not sourced).
- "So that" headline method: not "exterior cleaning services" but a chain "so that your panels produce more energy, so that you cut your bill"; case: +64% (narration only; the lawn-care and solar pages appear at 4:30, frame-verified that the lawn page exists, not the lift).
- Hero image shows the outcome, not a stock mood: closet, smile, skin (narration; closet page frame-verified 3:28; horse/gym/mediation examples at 0:24-0:26 "later in the video" cards).
- Proof visual not just text: results photos beside reviews (closet units, gym before/after, dentistry), stacked ("100 Google reviews on the lobby wall"), shown open, never in a carousel (narration). Claimed +50 to 70% from visual proof (agency's own, unmeasured on screen).
- Risk reversal under the button as a check-mark row: warranty, fast install, badges. E-com test +30% adding badges under add-to-cart (narration).
- Time delay in the headline: "in 30 days", "in just 2 weeks", "in 10 days" (closet headline, frame-verified 3:28 "installed in just 10 days").
- Effort in the subheadline ("without X, Y, Z") and "how it works" in 3 or 4 steps, "not five or six; more raises perceived effort".
- Headlines tell the story alone: "what makes us unique" becomes the unique claim itself; "what our customers say" becomes what they actually say.
- Testing: one split test a week, but needs 40 to 50k visitors a month; under that, make big best-practice changes instead.

Discount: heavy self-promotion (400 pages, "millions"); every uplift is his own agency's, no sample; Hormozi's value equation is an offer framework for $-heavy info-product funnels; weekly testing and CRO are for paid-traffic funnels, not our one-page-per-business sites with tiny traffic (he says so himself); "60% never scroll" unsourced; the "free prompt framework" is a lead magnet.

---

## 3. Efdh_fY80b0 "The $1M Website Every Business Should Steal in 2027" (Sam Crawford, 18 min, agency owner)

**One idea:** every section must exist because it helps the visitor make one named decision; if you cannot say what a section helps them understand or do, cut it. He admits his own $1M-a-year homepage is "way too long" and "over half the sections are superfluous fluff".

Mechanics:
- Decide the one action first (book a call, buy, order), then list what the visitor must understand before doing it; that list is the section list (narration, 1:30 and 15:24).
- First screen should explain who you help and what you do for THEM, not lead with awards and credentials (narration 3:47; his current page leads with awards, frame-verified 0:06-0:20, the "award-winning Squarespace designer" navy hero repeated in four versions of the redesign).
- Problem section in the customer's words: "Your organization moved on, your website didn't" (frame-verified 4:26 slide on a plain white page); StoryBrand: customer is hero, you are guide.
- Evidence in three roles, each answering a different doubt: logos = who, portfolio = can you do mine, testimonials = what was it like (a quote about "smooth and fast" answers the "will it drag on" fear) (narration 6:35-7:56). Choose relevant work over a long logo list.
- Contact: reachable near the top AND again as the page scrolls; this was "the change that had the biggest impact on volume of enquiries" when rebuilt (narration 9:04). Same on every page.
- Button wording says what happens ("View work", "Schedule a call"), never "Learn more" (narration 9:58-10:23).
- Price: show it so people judge the investment before contacting; fixed price = say what it includes; quoted = say how to get a quote (managed plans monthly, build "talk to us") (narration 10:25).
- One owner of the page: 18 to 20 people edited the site, producing a "Frankenstein's monster", repeated points, and bloat that probably hurt speed scores (narration 11:56-12:36; speed claim is a guess: "I suspect").
- Launch day is day one: keep the site current (narration 14:32).

Discount: single case, revenue figure is the agency's turnover not site conversion; no inquiry numbers; the redesign shown is "in its infancy"; partnership/retainer pitch at the end; the video ends in a plug.

---

## 4. XNXQgJjoVuY "1,000 Hours of studying the Best Websites in 12 Minutes" (Sam Crawford, 12 min)

**One idea:** generic uniformity is the real problem: "swap the logo for a competitor's and nobody would notice". The test for every detail is "does it make the offer clearer or give a better reason to trust or remember this business?" not "does it look good".

Mechanics:
- Write a one-sentence proposition first; then check the first screen, nav, examples and buttons all argue the same thing. Design Joy's small line "This is better, you'll never want to go back" works because the offer is specific (narration 0:00-2:00; Design Joy page frame-verified 0:02, 2:45-3:18).
- Own-asset test: carry each image/icon/diagram to a competitor's page; if it would not look out of place it is generic. Start with what the visitor sees first and what explains the offer; one custom diagram of how the service works beats 20 decorative illustrations; replace the most prominent stock first; keep one visual language (own photo header with free-library icons below breaks it) (narration).
- Gradients: one colour into a deeper self; if the first thing someone says is "nice gradient" it is too much.
- Video test: mute it and ask what information is missing; remove it and see if the page is clearer or faster. Weak: a city-at-night loop because the template had room. Strong: the studio at work, the product in use, a process the client would otherwise have to imagine; text readable, fast on mobile (narration; 0:19-0:23 "1,000+ hours" montage frame-verified, shows heavy-motion sites such as Storylab, Pepsi, FIFA).
- Neglect signals trust loss: old copyright year, a dead button, a stale services page, a case study for work no longer offered (narration). Check order: proposition, evidence, assets, gradients/video, then the "boring corners": mobile, forms, links, dates, confirmation pages. "A premium design does not make up for a form that does not submit."

Discount: 800 sites / 1,000 hours are claims; opening line says the gradient/video points are "small details"; no numbers at all; the clarity scorecard is a lead magnet; his examples are agency/SaaS/finance sites, not food or jewellery.

---

## New for our sites (vs the psych notes and existing rules)

Already covered (no action): headline = benefit (3ab.1), proof/guarantee beside button (3b.2, 3c.3), buttons say what happens (5b.2), one solid action (3b.3), reviews open not carousel (3ab.2-3), how-it-works 3-4 steps (grepped, present), 600 KB photo limit and width/height (check-site MEDIA), first screen preloaded and rest lazy (line 988), one coherent story (3aa).

| # | Idea | Number it moves | Where it lives | Status |
|---|---|---|---|---|
| 1 | **First-visit weight and slow-phone load**: measure bytes before the first screen is usable (HTML+CSS+JS+first images+opening clip start) on a throttled mobile profile (Fast 3G-ish, 4x CPU); fail over a set budget and report time to first meaningful picture and to a tappable order button. Plus: any opening film must have a poster that shows at once and a small first-segment clip. Today check-speed measures scroll frame time and idle load only; check-site checks a single photo over 600 KB; nobody sums bytes or times the network. | Bounce before the offer shows; orders from phones on weak signal | New check script `check-weight.mjs` (or a mode of check-site/check-speed), run by check-build; budget a rule in 3ac next to the phone checks | NEW (Dylan, narration; his figures not trusted, the practice is sound) |
| 2 | **No third-party host**: a site's pages may load nothing from another domain except the payment/order/map/fonts providers we already use; check lists external hosts per page and fails unknown ones (Tag Manager, pixel, chat, review widgets). | Load time, interaction delay, privacy | Line in `check-site.mjs` (collect `request` hosts) + a build rule | NEW (Dylan 4:56, narration) |
| 3 | **Tap-to-response (INP-style) check**: tap the menu, order button and form field on the slowed phone, fail if the next paint takes over about 200 ms. | Felt snappiness of the order form | Mode of `check-speed.mjs` | NEW (Dylan 5:14, narration; INP threshold itself is Google's public figure, not from the video) |
| 4 | **Section-has-a-job list**: in CONCEPT.md, one line per section: "helps the visitor decide X". Remove any that cannot say; also a "same point twice" scan. Pairs with the existing copy read-test idea (psych notes #11). | Page length and clarity on small phones; fewer scroll-abandons | A column in `docs/page-review-checklist.md`, read by the reviewer subagent; optional line in `check-concept` | NEW (Efdh 15:24-17:25, narration) |
| 5 | **Own-asset test**: for the first screen and the how-it-works block, the picture must be the owner's own (or generated from their real product) and not swappable onto a competitor's page; a custom diagram of how ordering/pickup works beats decoration. Partly covered by 3c.4 "show in use" and "test with a real business"; the swap-to-competitor wording and the one-diagram-over-20-icons point are new. | Memorability, trust | Reviewer checklist line, plus an optional kit "how it works" diagram block | PARTLY NEW (XNXQ 3:40-6:00, narration) |
| 6 | **Contact/order repeated down the page and on every page**, not only first screen and footer; the video says this raised enquiries more than anything else in the rebuild. Check that an order link appears in every screen-height of the page on a phone (a sticky bar counts). | Orders per visit | Check in check-site ("ORDER-REACH": distance scrolled with no order link in view) | PARTLY ALREADY (sticky order bar in kit? not confirmed here: verify before adding) |
| 7 | **Staleness at publish**: footer year, "this week/Thursday" claims, a dead link, a product no longer sold; a dated list the builder must re-confirm with the owner at each handover; check-site already finds dead links; add copyright-year and a sold-out/old-date scan. | Trust (visitor doubts business is open) | Small check in check-site plus a line in the handover checklist | NEW (XNXQ 8:20-10:30, narration) |
| 8 | **Opening-video test**: mute it, ask what is lost; remove it, is the page clearer or faster. Do not ban the film (rule: never ban the opening film); use only to decide which of two clips ships and to reject a generic loop. | Speed and relevance of opening | Reviewer checklist line | PARTLY CONTRADICTS our direction (film is intentional); keep only as a choice test |
| 9 | **Time and effort in the headline/sub**, in real facts only: "ready in 2 days", "order in a minute". Real only, never invented (our rule against made-up numbers and fake urgency). Already allowed by 3j and 5c.1; the new part is putting the real time in the first-screen line when the owner has one. | Order starts | Owner question ("how long from order to ready?") + first-screen rule | NEW but small |

### Contradictions / cautions against the psych notes
- Hormozi's video says "put all proof visual, stacked wall of love"; psych notes say reviews with name+source (3ab). Compatible: show proof as pictures of the real finished item beside the review.
- Crawford says contact near the top AND repeated; psych notes said one solid action per screen. Compatible: same one action repeated, never two equal actions.
- Sam Crawford says the redesigned first screen should lead with the customer's problem; our food/jewellery sites lead with the product and what they sell (rule 3g.18 "opening shows the offer"), so apply only "why this, for you" in a line under it.
- Every conversion uplift in all four videos is the speaker's own or a big firm's blog figure; none is a controlled test on a small shop. Treat as direction, not target numbers.
