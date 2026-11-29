# Rules for static ads

<!-- contents: made by scripts/contents.mjs, do not edit by hand -->
Sections (line each starts on; read with that offset):
- 79: 0. The one idea
- 97: 1. Anatomy: three layers, in this order
- 119: 2. The headline carries the ad
- 142: 3. The picture
- 169: 4. The body: points, price, proof
- 198: 5. Honesty: what an ad may never do
- 224: 6. Words are kept apart from the picture
- 239: 7. Variations: test different ideas, not different commas
- 252: 8. Making it work on a phone
- 280: 9. What this means for the ad maker
- 314: 9b. Standing out (12 more videos, 1 Nov 2026)
- 384: 9c. How ads are worded (12 more videos, 1 Nov 2026)
- 413: 9d. Ideas, not layouts (1,194 Pinterest ads, 2 Nov 2026)
- 437: 9e. What the best ads share (second look, 2 Nov 2026)
- 500: 9f. Three more videos (4 Nov 2026)
- 561: 9h. What makes it look designed (Tzvi, 6 Nov 2026: "can we make the ads better")
- 567: 9g. Three more videos: why an ad catches the eye (4 Nov 2026)
- 619: 10. What to discount from the videos
- 638: Sources
- 673: 11. Moving ads (Tzvi, 6 Nov 2026)
- 687: 12. Never bland (Tzvi, 8 Nov 2026)
- 705: 13. The pro look, for every ad (Tzvi, 8 Nov 2026)
- 718: 14. Every copy of the product matches the real one (Tzvi, 9 Nov 2026)
- 734: 15. Edge to edge, and styled like a shoot (Tzvi, 10 Nov 2026)
- 746: 16. The headline says the offer (Tzvi, 10 Nov 2026)
- 756: 17. Layout first, and real screens (Tzvi, 10 Nov 2026)
- 772: 18. Five headlines, then cut (Tzvi, 10 Nov 2026)
- 784: 19. A 5 every time (Tzvi, 10 Nov 2026)
- 795: 20. Their logo on every ad (Tzvi, 11 Nov 2026)
- 819: 21. The drawing is kept (Tzvi, 16 Nov 2026)
- 826: 22. Committed when sent, with its score (Tzvi, 16 Nov 2026)
- 834: 23. Better moving ads (Tzvi, 16 Nov 2026: "how can we make moving ads better")
- 851: 24. The moving-ad rulebook (Tzvi, 16 Nov 2026)
- 861: 25. Every listing photo in an ad is clean (Tzvi, 17 Nov 2026)
- 870: 26. Memorable, not one template (Tzvi, 18 Nov 2026: "All ten")
- 891: 27. The site's brand in its ads (Tzvi, 22 Nov 2026)
- 902: 28. The look is chosen first, and a rebuilt product keeps its own label (Tzvi, 22 Nov 2026)
- 937: 29. Many options, picked by number (Tzvi, 28 Nov 2026: "All four")
<!-- /contents -->

The rules for every still advert MyIsraelRental makes: the ad maker on the
dashboard (`frontend/src/components/dashboard/AdMaker.jsx`, words from
`POST /ads/make` in `backend/routes/short_links.py`), and any ad we design
by hand for a listing or a business.

Written 30 Oct 2026 for Tzvi, from five YouTube videos (sources at the end)
and from the page rules (`docs/page-generation-rules.md`) and the voice rules
(`brand/voice.md`) where they apply to an ad too. Where this file and those two
disagree about honesty, they win: this file adds to them, it never loosens
them.

**Start at the blueprint.** Every rule below is a step in
`docs/ad-rules-checklist.md`, in making order (Tzvi, 5 Nov 2026). No ad, batch or
new design is made without `node scripts/ad-blueprint.mjs <name>` answered first;
`node scripts/check-ad-designs.mjs` measures size, cut-offs, safe areas, the QR and
the price on every design. A rule added here is added there in the same commit.

**Every rule says when it applies** (Tzvi, 22 Nov 2026: "make sure we have when phrase in the future", after an
audit of the page rules found 21 "contradictions" of which only 5 were real). A rule names the ads, the part of the
picture or the situation it is for. Before a rule is written it is compared with the rules on the same subject; where
two could seem to clash, each gets a "when" so the maker knows how they combine. Nothing is called a contradiction
until both rules' sources are traced (Tzvi's words, the ads or videos they cite, or the commit that added them): a
true conflict is one real ad that cannot satisfy both. An old line that a newer decision replaced is fixed the same
day.

**How the videos were read.** All five transcripts were read in full. The
example ads were also checked as pictures: 11 frames from four of the videos
(the ads from protein.com, Shay & Blue, Pela, Dose and Loop; the price-anchor and
"native" receipt examples; the Instagram-story ad built in Figma). A rule
marked *(seen)* was checked against an ad on screen, not just the narration.
*(N videos)* says how many of the five made the point independently.

---

## 0. The one idea

**A static ad has one glance to work, so it must say one thing, and the picture
has to stop the scroll on its own.** Every video says a version of this. A video
ad has a few seconds to hook someone. A still has the time it takes a thumb to
slow down (5 videos).

Two checks before any ad goes out, from Dara Denney's video (studied earlier,
in the Obsidian note *Static Ad Formats And Frameworks*), which these five
agree with:

- **One job per ad.** It is about what you get, or a question, or a real offer.
  Never two. Doing two jobs in one ad is the failure she sees most.
- **The one-second test.** If a stranger cannot tell in one second what is
  offered and where, the ad is not ready. Clarity beats cleverness.

---

## 1. Anatomy: three layers, in this order

Every ad has exactly three layers (3 videos; Goodo calls them headline, image
and CTA, Alessio calls them hook, body and CTA):

1. **The hook.** The picture, plus the headline. Its only job is to stop the
   scroll. The headline is the biggest words on the ad *(seen: Shay & Blue,
   Loop, Pela)*.
2. **The body.** The two or three things that make someone want it: the
   points, the price, a real review.
3. **The action.** What to do and where: in our ads, the short link and its QR
   code, at the bottom.

The eye moves top to bottom: headline, picture, points, action *(seen: Dose,
Loop)*. Nothing sits between the reader and that path.

**In the ad maker:** the picture is on top, then the place or business name,
the headline, the price, up to 3 points, and the link and QR on the bottom
edge. That is this order.

---

## 2. The headline carries the ad

- **The headline matters most.** Goodo quotes Ogilvy: "80 cents of your dollar"
  is the headline. If the headline does not stop someone, nothing below it is
  read (2 videos).
- **One specific claim beats a description.** "91% noise reduction", "The only
  phone case not made in Chinese factories". It must be one the listing can
  back (section 5).
- **Say it the way a person would.** A customer's words beat the brand's words:
  the same message tested as a quote outperformed the brand headline "almost
  every time" (Alessio; one agency's own tests, not shown). A line that sounds
  "polished enough for a billboard" does worse in the personal formats.
- **Personal language, not technical language.** "Tired under eyes", not
  "periorbital hyperpigmentation". For us that means "3 bedrooms, 5 minutes
  from the shuk", not "3BR apt, central loc." (but only when the listing says
  the 5 minutes).
- **Say what it gets them.** This is the page rule `hero`, which applies here
  unchanged: what the customer gets, not just the name again.
- **At most about 8 words.** The ad maker allows two lines and cuts with "…";
  a headline that needs the "…" is too long. Rewrite it, do not shrink it.

---

## 3. The picture

- **The picture stops the scroll, or nothing does** (4 videos). It is sharp,
  bright, and the thing being sold is the clear subject *(seen: Shay & Blue,
  Loop)*.
- **Only the owner's own photos.** Page rule `images`. The videos generate
  product scenes with AI (Nano Banana, 3 videos). **We do not do that for a
  rental or a place**: a generated room is a room that does not exist, and the
  renter finds out at the door. The only AI change allowed to a real photo is
  extending its background to fit a shape (Tzvi's rule of 27 Oct; page rules
  3c.12), never adding, removing or "improving" what is in it.
- **Whole, at its own shape, never cropped.** Same rule. The ad maker fits each
  photo whole inside its space and lets the words take what is left.
- **Leave room for the words.** Goodo shot their photos with deliberate empty
  space for the headline *(seen: Dose, Loop)*. When an owner asks how to
  photograph for an ad: step back, and leave sky or wall above the subject.
- **Real beats polished on social.** "Native" pictures (a hand holding the
  product, a phone photo in the kitchen, selfie light) are among the best
  performers right now, because they do not look like ads (4 videos). A
  rental's ordinary phone photo is not a weakness. Do not over-design around it.
- **Contrast with the feed.** A strong solid colour stands out on a white or a
  dark feed *(seen: protein.com's yellow, Shay & Blue's lilac)*. In our ads the
  colour comes from our palette or the owner's own photo and logo (page rules
  5b.4), never a colour invented for the ad.

---

## 4. The body: points, price, proof

- **Three points. Never more than five** (2 videos; Goodo: more than three
  comparisons "is too much" on a phone). The ad maker shows at most three and
  drops them entirely when the photo needs the room. That is right: points are
  the first thing to go, never the headline or the link.
- **A real review is the strongest proof** (3 videos). It can be the headline,
  set as a quote or a comment bubble *(seen: protein.com, where a short review
  sits in a social-media comment bubble with a small avatar and a heart above
  the product)*. Only a real review that the listing's or business's public
  page already shows (ours, or Google's when that import is switched on), rated
  4 or 5, in the reviewer's own words, shortened only by cutting, never
  reworded. No heart or like count: nobody liked it on our ad. A review keeps
  the direction of its own language, so an English review on a Hebrew ad still
  reads left to right. Page rule `claims`: no review, no review line.
- **Mine the reviews for the words.** Fraser reads every review "with the
  marketing cap on": a good review gives a headline, an angle and a caption
  (1 video, but it is the method all three agencies describe).
- **The price, when there is one, in a clear chip** *(seen: our price pill;
  the price-anchor example)*. A struck-through "was" price only when it is real:
  page rules 3j "show the deal", unchanged: the same thing bought separately at
  the owner's real prices, or a price really charged before, shown as "25% off"
  with the real price struck through. A business's own active discount on
  its listing (`discount` on a service) counts; nothing else does.
- **Logos of press or partners: three or four at most**, and only ones the
  business really has (1 video; page rule `claims`).

---

## 5. Honesty: what an ad may never do

Everything in page rules section 3 applies to an ad: `numbers`, `claims`,
`urgency`, `generic` and `punctuation`. And the voice rules' Banned list
applies too. The videos teach several formats that break these rules. **We do
not make them**, however well they sell:

| Format in the videos | Why we do not |
|---|---|
| Sellout, "sold out 5 times", "please don't buy", "we apologise for running out so fast" | Invented scarcity, unless the owner tells us it happened, with the dates. |
| "Limited time", "last chance", "it's always selling out so get one now" (said in a video's own example) | Page rule `urgency`. A real end date only ("Until 31 Oct"). |
| Fake screenshots: a text from a friend, a Google review, a notes app, a checkout receipt *(seen: the receipt-style ad)* | It shows a conversation or a review that did not happen. Allowed only as a real screenshot of a real message or review, with the person's permission. |
| (Allowed) Familiar screens where nobody invented speaks (9e.3): the product calling, a search box, switches, the reader's own list, a spinner | The line is an invented person or exchange, not the screen. The owner's real questions and answers may be set as messages (9b.6). |
| An "@brand" tag underlined to look clickable on an Instagram story (2 videos) | It is designed to be mis-clicked. On a real story with a real tag it is fine; drawn onto a picture it is a trick. |
| As-seen-in logos, "loved by experts" | Only with proof (page rule `claims`). |
| A generated person holding the product, presented as a customer | A customer who does not exist. |
| Praise the listing never states ("prestigious", "central", "spacious") | Enforced in code since 30 Oct 2026 (`_strip_praise` in `short_links.py`): a point or sentence with praise the owner never wrote is dropped. |

**Allowed and good:** a question that picks its reader ("Need a place for the
whole family over Sukkot?"), a problem said plainly, how it works, a real
before and after (a cleaner's real job, a renovation with real dates), a real
guarantee in the owner's words (page rules 3j.1), a real comparison when both
sides are true and the other side is a kind of thing, not a named competitor.

---

## 6. Words are kept apart from the picture

Two of the videos make the same point from their own mistakes: when the AI
generates the whole ad with the text drawn into the image, every change of
words means generating the whole thing again, and the label or the product
comes out wrong on each try (Fraser shows four tries in one video). Their fix is
to keep the picture as one layer and set the words on top in Figma or Canva.

**The ad maker already does this**: the words are typed text over the owner's
photo, editable before posting, and changing a word costs nothing. Keep it that
way. Never let a model draw words into an ad image. A model also cannot spell
Hebrew reliably.

---

## 7. Variations: test different ideas, not different commas

- **Variations should be different ads, not one ad with a new headline.**
  Meta's current system (which Fraser calls "Andromeda") treats near-copies as
  the same ad. Make the same message in different formats: a review ad, a
  question ad, a how-it-works ad (1 video, Fraser's agency practice).
- **Each owner gets at least three different angles to choose from**, not one
  headline rewritten (proposal for the ad maker, section 9).
- A message that works can become a video's opening line later (2 videos).
  Statics are the cheap way to find out which message works.

---

## 8. Making it work on a phone

These come from the page rules and from how our ads are actually seen (a
WhatsApp status, a Facebook group post, an Instagram story), not from the
videos.

- **Sizes:** square 1080×1080 (groups and the feed), feed 1080×1350,
  status or story 1080×1920. These are the three the ad maker makes.
- **Smallest text 30px at 1080 wide.** A 1080 image shows about 375px wide on a
  phone, so 30px reads as about 10px. Nothing smaller: not the link, not the
  place name. *(Checked: the ad maker's smallest text is 30px.)*
- **A story keeps the top and bottom clear.** Instagram and WhatsApp cover the
  top with the account name and the bottom with the reply bar. The ad maker
  keeps 64px of margin on every edge, except the "More photos" design, whose main photo touches the top edge. **Needs checking:** whether
  that is enough under a story's reply bar.
- **Words over a photo cover at most 40% of it on a phone** (Tzvi, 28 Oct; page
  rules, `check-photo-clear`). This applies to any design that puts the
  headline over the photo (section 9).
- **The QR code is at least 150px at 1080 wide, dark on a white tile**,
  including on the dark design. Scanners need dark on light (`QrShareCard.jsx`).
  The short link is printed under it, because most people will tap rather than
  scan.
- **The ad's language is the reader's language**, chosen per ad, not the
  owner's site language. Hebrew text is right-aligned and the QR moves to the
  left.

---

## 9. What this means for the ad maker

Ordered by how strongly the videos back them and how well they fit people
posting in groups and on WhatsApp. 1 and 2 were built on 1 Nov 2026; 3 to 5
are proposals, not built. The six designs in 9b were built the same day.

1. **A "Review" design** (3 videos): when the business or listing has a real
   review, the headline becomes that review in a comment bubble with the star
   rating, above the photo, in the protein.com layout. Real reviews only, from
   our own database. **Built 1 Nov 2026** (`drawReview` in `AdMaker.jsx`, the
   reviews from `_ad_reviews` in `short_links.py`; "Another review" steps
   through up to five). The design is greyed out when there is no review.
2. **A "Story" design** (4 videos): the photo full-screen, with two or three
   short lines in plain white boxes, in the owner's own voice, the way people
   write on their own story *(seen: Fraser's Figma build)*. Only in the
   status/story shape. It must pass the 40% rule. **Built 1 Nov 2026**
   (`drawStory`): picking it picks the story shape. The photo spans the full
   width, whole, starting just under the top 220px a story covers with the
   account name, on its own edge colour (never a blur); the headline and two
   points sit in white boxes, and the link in a white panel above the bottom
   230px, where the reply bar sits.
3. **A "Headline on the photo" design** *(seen: Loop)*: the photo full-bleed
   with one big headline over its emptiest part and the link under it. Only
   when the photo has room, measured, never covering the subject.
4. **Three angles, not one headline:** the AI writes three different headlines
   (what you get, a question for the right reader, a plain problem and fix)
   and the owner picks one.
5. **The owner's real discount in the price chip**, with the real price struck
   through, when the listing has an active discount.

Not proposed: generated scenes, fake screenshots, sellout and humble-brag
formats (section 5), and "meme" and "ugly" ads. Those last two are allowed,
but too easy to get wrong in an ad maker that works for every business at once.

## 9b. Standing out (12 more videos, 1 Nov 2026)

Tzvi, 1 Nov 2026: the five designs "all sound very basic". Twelve more videos
were read in full (captions) and three were checked frame by frame. What they
agree on, counted across videos:

- **It must not look like an ad** (8 of 12). Every winner the videos show
  looks like something people post themselves, or is so plain it reads as a
  sign. Our white card with a framed photo, headline and three ticks is the
  "middle ground" one video says ads die in: neither raw nor bold.
- **The photo and the headline complete each other** (3). Neither works
  alone, like a video title and its thumbnail. A headline that repeats the
  photo ("Beautiful apartment") wastes it.
- **Call out the reader in five to seven words** (5): a place or kind of
  job plus who it is for ("Moving in Haifa?", "For families of six"). This is
  the headline, not a tagline. It replaces the AI's general description.
- **One strong colour, not white** (1, and every poster ad sampled): a full
  flood of one colour stops the thumb before any word is read.
- **Several looks at once** (2): in one team only 9% of ads became winners,
  so the maker should hand over several different designs, not one.

### New designs (all six built 1 Nov 2026, `AdMaker.jsx`)

Each is drawable in code from what we already hold (photos, title, price,
items, reviews, link), honest, and works in Hebrew.

1. **Colour block** *(seen: Fraser, the three-column soap ad)*. The whole ad
   is one strong colour taken from the owner's own photo (its most saturated
   area, darkened until white text passes 4.5:1). The photo sits large and
   whole; the headline is huge, in white; the link is a white strip at the
   foot. Two businesses never get the same ad, because the colour is theirs.
2. **Grid** (2 videos; Dara Denney's top ad of 2024, over $2M spent). Four
   tiles: two or three of the owner's photos, each whole on its own edge
   colour, and one tile in the photo's colour holding the headline, the price
   and the QR. For a business with fewer than three photos, the design is
   greyed out.
3. **Side by side** *(seen: Fraser)*. For a business with items or price
   tiers: three columns, each one item's photo, name and real price, each on
   its own tint of one colour, with the link in a band across the foot. Real
   items only; greyed out with fewer than three that have a photo.
4. **Big words** (2 videos; "billboard", "text-heavy"). Half the ad is the
   callout headline at the largest size that fits, on a flat colour; the
   photo takes the other half. Reads at thumbnail size in a WhatsApp group.
5. **Sticky note** (3 videos, one warning it is overused). A yellow note
   "stuck" on the photo with a short line in a marker font: the price, or a
   real review cut short. It must sit over the photo's emptiest part and
   never cover the subject (page rules 3c). Hebrew needs a handwriting face
   with Hebrew letters (Amatic SC has them).
6. **Question and answer** *(seen: Aazar Shad, the Instagram question
   sticker; Matt Shiver's story ads)*. A question box in the story style with
   a question a customer would really ask ("Is there parking?") and the
   owner's answer under it. Needs the owner's question and answer; until the
   business has them, it is not offered.

And a change to every design: **the headline becomes the callout** (place or
job plus who it is for), and **the maker draws every design at once** as a row
of small previews, so the owner picks one instead of guessing.

### Seen in these videos and not adopted

| Format | Why not |
|---|---|
| Reddit or tweet lookalike with a second "user" replying | The replies in the example came from the founder's own accounts: a fake review (section 5). Our Review design already holds a real one. |
| A billboard mockup photo with the ad on it *(seen: Aazar Shad's Munich ad)* | Shows an advert that never stood on a street. |
| Memes, cartoons, mascots, "Microsoft Paint" fonts | Need a person's joke or an artist per ad; one video says the Paint font split results. |
| Before and after | Only from the owner's real before and after photos, which we do not hold yet. Worth adding as an upload later for cleaners, movers and renovators. |
| "Looking for five families…" | The number is a scarcity claim unless it is real. |
| Made-up statistics ("96% of users") | One video says they work even when invented. Never (section 5). |
| Negative reviews or "regret" headlines | Would harm the owner or invent a feeling. |

## 9c. How ads are worded (12 more videos, 1 Nov 2026)

Tzvi, 1 Nov 2026: "learn how they structure and word the ads". What the
copywriting videos agree on, and what the ad maker's prompt (`_AD_SYSTEM` in
`short_links.py`) now asks for:

- **One idea** (3 videos; Michael Masterson's "rule of one": 91 of 100 top
  offers were built on a single idea). The points only back it up.
- **Say who it is for, or where** (5 videos): "Home cleaning in Tel Aviv",
  "Flat for 6, near the beach", "Moving in Haifa?". The most concrete fact
  first: the place, the size, how many it sleeps, the kind of service.
- **Clear before clever** (3): words a ten-year-old follows, one idea a
  sentence (Jim Edwards' third-grader test).
- **The reader's situation, not a boast** (2): "for families of 6", not "we
  are the best". A family, couple or group only when the listing says so.
- **The caption in order** (2): who or where first, then what it is and one
  or two facts, then one plain invitation (look, book, message). One action
  only.
- **The squint test** (1, Evan Seech): on the picture, the headline is what
  the eye lands on first; one size and colour step above everything else.
  Every design here keeps the headline the largest text.

Not adopted: power words ("proven", "secret", "accelerator"), made-up
"mechanism" names, durations the listing never states ("28-day"), the P.S.
with a deadline, intro discounts, and "even if" lines that assume the
reader's pain. All break section 5.

---

## 9d. Ideas, not layouts (1,194 Pinterest ads, 2 Nov 2026)

Tzvi, 2 Nov 2026: the designs are "very basic, nothing original or eye
catching, just a picture of their product with a plain background". 1,194 ads
from Pinterest, about 50 for every category on the site, were labelled and
scored for how much each stops the thumb
([docs/inspo/pinterest-ads-2026-11-02/](inspo/pinterest-ads-2026-11-02/README.md)).

- The lowest scores went to what our maker draws: a list of services, a
  smiling worker, a good photo with a headline (1.9 to 2.8 out of 5).
- The highest went to ads with one idea that the picture and the words
  finish together: a visual pun (4.3), a before and after split (4.1), tiny
  people with a giant product (4.1), letters passing behind the subject
  (4.0), the photo inside a torn page, a phone or a newspaper (3.7), a fake
  app screen such as a loading spinner over an empty chair (3.6).
- Before any new ad design: pick its idea from the library, write in one
  sentence what the picture says that the words finish, and show it on one
  real business's own photos.
- The next designs the free maker can draw honestly from what we hold are
  listed in that README: fake app screen, torn paper reveal, on the map,
  this or that, newspaper front page, words behind the subject (needs a
  cut-out). Puns, giant products and jokes need a new picture per business,
  so they belong to the paid ads.

## 9e. What the best ads share (second look, 2 Nov 2026)

Tzvi asked for the library to be studied twice. First pass: every ad
scored 5 (186) beside the weakest (score 1). Second pass: the 147 strong
ones (4 and 5) that need no generated picture, to see what we can make.

What the 5s do, nearly every time:

1. **One thing, said once.** One subject, one headline of two to six
   words, the logo small. No list of services, no row of icons, no second
   headline, the phone number tiny or absent. Every score-1 ad breaks
   this: a collage of photos, a smiling worker, a services list, three
   phone numbers.
2. **Picture and words finish each other.** Neither works alone: "Will
   you..." over a hand opening a ring box with biryani in it; "Forget the
   roses, get a cookie" over cookies held as a bouquet; "Lies I tell
   myself" over a list ending in "just one more bite". Test: cover the
   words, and the picture should raise a question; cover the picture, and
   the words should not make full sense.
3. **The product takes the place of a familiar object, or sits in a
   familiar screen.** A donut as a padlock, a cup as a rocket, a QR code
   as the middle layer of a burger, a cookie inside the outline of an
   alarm clock. Or a format everyone reads in a second: an incoming call
   ("Cozy home is calling..."), a notification, toggle switches ("Work
   off, vacation on"), a search box with suggestions, a checklist, a
   receipt or bill, a newspaper, a map pin. The format does half the
   telling.
4. **The headline twists a phrase people already know** ("We'll fix it
   later", "Don't let life back up", "Stress off", "Bad-hair day? Never
   heard of her"). Plain description ("Professional cleaning services")
   never reaches a 5.
5. **One huge subject on one quiet ground.** The product fills half the
   frame or more, on one colour taken from it, with two or three colours
   in all. Small products on busy scenes score low.
6. **A human touch.** A hand holding, offering or reaching in appears in
   about a third of the 5s. It makes the product something you could take.
7. **Words built into the picture.** A giant word with the subject in
   front of part of it (GET MOVING, CHEESE, MEAT), or one letter replaced
   by the product (a bean as the O of COFFEE).

8. **One price, and it is the price of what is in the picture.** Tzvi
   caught "from $75" and "$149" on one Blazin' Boards ad (2 Nov 2026):
   the sticker said the cheapest board's price while the picture and the
   shop screen showed the $149 board. Two prices is two messages (rule 1);
   a price beside a different item tells the reader the pictured board
   costs $75, which breaks section 5. So: pick the item first, show its
   own photo, print its own price once. "From $X" only when the item
   shown is the one that costs $X. The ad maker must pass the price with
   the photo it belongs to, never a business-wide lowest price beside
   whatever photo comes first.

What we can make without paying (the second pass): the phone screens
(call, notification, toggles, search, checklist), giant words behind a
cut-out, a cut-out inside an everyday outline drawn in code, the QR code
made part of the picture, and a two-line setup and punchline. Each needs
only the business's own cut-out product, name, price and link. Generated
pictures stay for the paid ads (9d).

Applied to Blazin' Boards: "MEAT" behind their board, their board
bursting out of a phone, and "Dinner is calling..." with their board as
the caller (Decline: Cook, Accept: Order). A receipt listing their whole
menu was dropped: eight lines of prices is the list the 1s are made of.

## 9f. Three more videos (4 Nov 2026)

Watched as video, not only words: frames every 5s of Simon's "Psychology
of High Converting Static Ads" (adswithsimon, Statiq agency) and Jordan
Hayes' "100 winning ecommerce ads in 13 minutes", contact sheets read in
full; the Sweat Equity podcast with Levi Knox (Ultra pouches, ex Tube
Science) by its words, since its frames are three people on a sofa.

1. **The situation formula** (Levi; the strongest idea here). Not "Ultra
   is better than nicotine" but "nicotine in the gym sucks, Ultra is better
   in the gym": the thing people use now, in one real situation, and why
   ours wins there. Run the same product through six situations, one ad
   each. For a local business: "Cooking for twenty on Friday? Order the
   board." Find the situations in the reviews: one customer using it for
   something nobody else says is an angle to amplify.
2. **The mirror** (Simon, frame-verified): "Rude teenager?" in crayon
   letters, then three lines describing that exact home ("They snap
   before you finish a sentence / One-word answers at dinner / A
   different kid at home than at school"), then the product. Shown
   beside a wall of look-alike vitamin ads ("Your daily vitamin C" on
   pastel): the specific one is the one you see. Name the person and
   their situation, not the category.
3. **One message** (Simon, frame-verified): a yellow shoe ad built up
   layer by layer (three arrow labels, 25% off burst, SHOP NOW, "street
   deals") as the example of too many claims. The winning "This stuff
   taste nasty" ad is a logo, a quoted headline, a short honest letter and
   a hand holding the spoon. Text-heavy is fine; several claims is not.
4. **Honest and reverse** (Simon): saying the downside first ("tastes
   nasty... that's intentional") stopped the scroll and earned belief.
5. **The want behind the feature** (Simon): a features ad (20g protein,
   milk protein, muscle recovery badges) against the desire it serves.
6. **Variety, not reuse** (Jordan and Levi, two sources): Meta now
   rewards different-looking ads and punishes the same visual run for
   months. Jordan's 20 Dr. Squatch concepts, frame-verified names:
   notes-app list ("why i finally switched"), us vs them checklist
   (✓ ours / ✗ big soap), before/after, text messages, a tweet with
   counts, ingredients burst, two-panel meme ("POV: ..."), selfie,
   editorial, typographic, flat lay, Google autocomplete, review card
   ("Don't take our word for it"), ingredient label, subscription, gift.
7. **Who first, then what** (Jordan): the AI proposes three or four
   customer types, each with how aware they are of the problem, and the
   owner picks before any words are written.
8. **A moment in the day** (Jordan, frame-verified FLO ads): the product
   in a real moment with a time or place in the headline ("It lives in
   my bag now", "One before bed. Every night.", "3pm, the week before,
   and still myself"), serif headlines with one italic phrase in the
   brand colour. The real product photo is kept, never regenerated.

For the ad maker: (1) and (2) are words the model can write from the
listing and its reviews, each drawn by layouts we already have or by a
plain "mirror" card; the post and us vs them formats in (6) need only the
cut-out, words and code, so they stay free (9e). Text messages and a notes app
as Jordan makes them are fake screenshots (section 5): ours are the owner's real
questions and answers, and a plain numbered list. The post shows no counts.

Discount: Simon and Jordan both close on "book a call" with their
agencies, and every spend figure ($300k at 2x, $93k) is their own claim.
Jordan's system generates every picture through a paid image service,
which our free ads do not (9d). The podcast carries two sponsor reads
(Social Snowball) and one host is an investor in Tribe, which it praises.

## 9h. What makes it look designed (Tzvi, 6 Nov 2026: "can we make the ads better")

1. The maker offers three headlines with an idea (a twisted known phrase, the moment in the day, the want behind it), the plain one a tap away. Each still only states what the listing states.
2. One word of the headline is in the accent colour. The owner's own word colour turns this off.
3. A cut-out sits somewhere: light behind it, a dark soft patch where it touches, a slight turn on the layouts where that suits it. Fine grain over the ad, never when the owner typed an exact colour.

## 9g. Three more videos: why an ad catches the eye (4 Nov 2026)

Janson Smith "How I Use AI to Copy Winning Ads", Fraser Cottrell "The Ultimate
Guide to Static Image Ads", and Higgsfield's own "GPT-6 Astra Changed Meta Ads
Forever". All three read in full; contact sheets of frames every 5s sampled,
not every sheet (4 of 8, 3 of 14, 2 of 11), chosen where ads are on screen.

1. **Start from an ad that already works, never a blank page** (all three).
   Meta's Ad Library, sorted by reach, or how long an ad has run (Higgsfield's
   slide: 200 reach against 20,000 on the same money); Pinterest when no spend
   is known. Our library in docs/inspo/pinterest-ads-2026-11-02 is that board.
2. **Describe the reference, do not ask for a swap** (Janson, frame-verified).
   "Swap the bottle for a Nivea bottle" gave a product that looked pasted in.
   A long description of the reference (subject, composition, camera, light,
   background, materials), rebuilt around the attached product photo and its
   colours, gave a new scene that looked made for it: the Kdelle checkerboard
   room came back blue with Nivea, her hand on the bottle. Take the idea and
   the composition; never another brand's marks or wording.
3. **Eye-catching is mostly three things** (Fraser, frame-verified): one
   saturated colour that stands out on a white or dark feed (protein.com's
   yellow); a sharp, vibrant product front and centre; or something that does
   not look like an ad at all. Then a headline and one call to action, nothing
   more. Simon (9f) and Higgsfield's video say the same: the simplest win.
4. **Looks-native formats** (Fraser, frame-verified): a real review cut short
   in a comment bubble with a face and a heart over the product; a phone photo
   of a hand holding it with Instagram-story white boxes and an underlined
   @name, made in 15 minutes; a shocking close-up whose caption tells a long
   customer story, its first line working as the headline.
5. **A headline about the reader's world**: "Claim it before the group chat
   does" (Fraser). One such line then fed many other ads.
6. **Mine the reviews** (Fraser; Levi in 9f): a real line becomes the headline.
7. **Three kinds that convert** (Higgsfield, frame-verified): a callout diagram
   (thin lines from the product to circles showing each feature, saying what
   it does for the reader), a review card, an offer card with the old price
   struck through. For services: a pain, the result, and something free.
8. **Words stay out of the generated picture** (Fraser): changing a word must
   not mean paying for a new image. The picture is generated, the words stay
   editable on top.
9. **One message, many different-looking ads** (Fraser, with 9f.6): not the
   same design with another headline.
10. **Open the references, never only the sheets** (Tzvi, 24 Nov 2026: "i dont like these look at our inspo or
   pinterest for better ideas"). Six ideas for the MyIsraelRental businesses ad were written from the library's
   contact sheets alone and all were turned down; the one he chose came from a Pinterest search made for that ad
   (docs/inspo/pinterest-business-ad-2026-11-24, the magnifier). So, for every hand-made ad and new design from
   25 Nov 2026: at least five library ads are opened at full size, and one Pinterest search is made for this ad or
   its series and saved under docs/inspo/ with a README, before any idea is written. Step A9g.11; the blueprint
   refuses an answer without that folder and five codes.

Discount: Janson sells a coaching community and pushes an account-sharing
service for paid tools, which we will not use. Fraser sells a course and an
agency. The third is Higgsfield promoting Higgsfield, its numbers its own.

## 10. What to discount from the videos

- **All five are sales funnels.** Three are from Fraser Cottrell's agency (the
  captions spell its name several ways; not checked), which pitches to brands "spending over 70,000 a month" and
  sells a course. Goodo Studios pitches the same way. Alessio's video ends with
  a "DM me" swipe file. Two have paid sponsor slots (Particle, Omnisend).
- **Their world is paid ads on Meta for online shops** (protein shakes,
  skincare, perfume). Our people mostly post free, in groups and on their own
  status, for a flat, a service or a local business. "Retargeting",
  "cold traffic" and spend figures do not transfer. What does transfer is the
  craft: one idea, a stopping picture, a real voice, three layers.
- **The numbers are asserted, not shown.** "Six figures of spend", "top 1%",
  "a 3.5% click-through rate". Treat them as anecdotes.
- **Several of their tactics break our honesty rules** (section 5). That they
  sell is not a reason.
- Comments on the videos were not read.

---

## Sources

| Video | Who | Used for |
|---|---|---|
| [Watch Me Create 3 Static Ads With AI](https://youtu.be/KlhBwk1kmzI) | Fraser Cottrell | native story format, words kept apart from the picture, AI scene prompting (not adopted) |
| [Canva magic layers for AI statics](https://youtu.be/SJi5todbhJg) | Fraser Cottrell | text baked into AI images is the problem, review plus stars plus CTA layout |
| [The Only Static Ads Tutorial You'll Ever Need](https://youtu.be/tNe7Y9YU1y8) | Alessio Cordeddu | 29 formats, three layers, stacking formats, which formats we refuse |
| [The Ultimate Guide to Static Image Ads](https://youtu.be/1FpqxqbHxVQ) | Fraser Cottrell | review in a comment bubble, native storytelling captions, mining reviews, variations |
| [How I Make Static Image Ads](https://youtu.be/JzwW3hbggXU) | Matthew, founder of Goodo Studios | research before design, headline is 80%, three comparisons max, room for words in the photo |
| [I Tested 500 Static Ads](https://youtu.be/TouPE2n7mzo) | Fraser Cottrell | colour block, collage grid, side by side, story native (frames checked) |
| [How To Make Ugly Meta Ads That Convert](https://youtu.be/quXF9Z172MY) | Aazar Shad | the "pretty ugly" headline formula, big words, question sticker, what was refused (frames checked) |
| [107 Creative Poster Ads](https://youtu.be/9RQoA9FG3xs) | All The Things | one object on one flat colour (frames only) |
| [10 Meta Ads Creative Formats](https://youtu.be/_ZHS6tW3f_Q) | Dara Denney | grid ad, text-heavy ads, 9% winners, so several looks |
| [The Ugly Ads Formula](https://youtu.be/OzkRU3Wx_1w) | Alex Cooper | raw or bold, never the middle |
| [The ONLY Marketing Video A Graphic Designer Needs](https://youtu.be/CzyCiQfqjEg) | Satori Graphics | one clear message (no formats) |
| [8 Static Creatives Analysed](https://youtu.be/jzXV-U_rSEk) | Blue Sense Digital | photo and headline complete each other, five-to-six-word callouts |
| [5 Static Ad Formats](https://youtu.be/4STF6AeiTjQ) | Carlos Lorio | sticky note, stars and quote, us versus them |
| [Psychology of Scroll-Stopping Ads](https://youtu.be/ScEbrSCN6Bs) | Motion | surprise and trust signals (video only, little used) |
| [Showing the Moment, Not the Problem](https://youtu.be/m_xSpYZE76w) | blake ecom | the moment line as a headline |
| [I Tested 1,000+ Static Ads](https://youtu.be/4mGhk4heWOc) | Jared Robinson | review that answers a doubt, headliners |
| [I Analysed 400+ Static Ads](https://youtu.be/UbGPW7N8S18) | Deniz Sancar | contrarian headlines must be backed up, objection answers |
| [4 Types of Static Ads That Generate Leads](https://youtu.be/wVtwwADTN3U) | Matt Shiver | story-native ads for services, hi-fi and lo-fi mix |
| [How To Make Ad Headlines That Get Clicks](https://youtu.be/kGfzLjPNsBU) | Alex Hormozi | headline on the banner, caption says who it is for |
| [The Copy Rule I Learned From The Best Copywriter](https://youtu.be/OyGKFhTf0go) | Alex Hormozi | Masterson's rule of one |
| [#1 Tip For Headlines That Hook](https://youtu.be/hk42MRVlNzM) | Jim Edwards | benefit-led headline, third-grader test |
| [Writing Ad Copy: The 4 Rules](https://youtu.be/qGGhnUE7sxY) | Stuff About Advertising | clear first |
| [7 Catchy Headline Formulas](https://youtu.be/SZb6NA0_ILc) | Jason Whaling | formulas; most refused (section 9c) |
| [Copy Hacks for Facebook Ads](https://youtu.be/fSZDxK0xfww) | Dara Denney | write the points first, then the lead line |
| [Facebook Ads for a Home Service Business](https://youtu.be/KAuxJabBkpA) | Jonas Olson | local call-out, caption order, one action |
| [Facebook Ad Copy for Local Businesses](https://youtu.be/MiYFfa0OEW8) | Travis Peters | short question opening |
| [Copywriting for Hotel Websites](https://youtu.be/6xLYqVsI0jo) | More Direct Bookings | one ideal guest, the local angle |
| [What I Learned Running $50M+ in Static Ads](https://youtu.be/h5dn_PTURjc) | Evan Seech | one idea, squint test, cut words |
| [I Made 150+ Static Ads](https://youtu.be/9hr1uEEap2o) | Nik Pakhrin | who it is for within half a second |
| [Static Ads Masterclass 2026](https://youtu.be/2BrGawWj1aI) | Fraser Cottrell | skimmable, objection, proof |

## 11. Moving ads (Tzvi, 6 Nov 2026)

"Moving ads for WhatsApp, statuses, Instagram and Facebook, so it's not just a static ad." The pieces of the
same design move, drawn in the browser for free: the product arrives, the words land one at a time, the price
pops, the link and QR slide in, and it holds on the finished ad. A short MP4 rather than a GIF: it is sharper,
smaller, and what statuses and feeds expect. Every still rule still applies, because the last frame is the
still. Steps A10.1 to A10.4 in `docs/ad-rules-checklist.md`.

A hand-made moving ad is measured the same way (Tzvi, 16 Nov 2026): L.A. Cholent's first cut was timed by hand and
held still for 0.8 seconds. `scripts/check-moving-ad.py <ad.mp4>` reads every frame, finds the QR code itself and
fails a video that is the wrong size or length, opens on an empty ground, holds still under 1.5 seconds or keeps the
QR still for 3 seconds or less. It compares the worst 30px square, not the whole frame, because a wisp of steam
barely moves the mean. Step A10.5.

## 12. Never bland (Tzvi, 8 Nov 2026)

"This seems a bit bland... make sure we dont make it bland in the future." Our first product-photo ad had six
small bagels under an empty wall, flat daylight, nothing happening and a small headline: correct, and forgettable
beside the pro ads. So every ad is put beside the pro references before it is shown (scripts/ad_vs_pros.py) and
must pass five checks: product as hero, strong light or colour, something happening, the headline as design, holds
its own beside the pros. Step A9.5 in docs/ad-rules-checklist.md.

Exciting beside its own kind (Tzvi, 25 Nov 2026: "Do you see what makes ours bland and boring and there's exciting?"). The restaurants ad passed A9.5 and scored a 5 beside the library, then Tzvi set it beside a Pinterest search for pasta posters and it was the dullest there: the pasta sat in a corner beside a thin serif "5,000+", the strands only tucked under the comma, nothing moved, and four lines of words competed. The posters had pasta running through every letter of a heavy word that filled the frame, caught mid-lift and dripping, with everything else in small print. Remade with one new photo (a tall twist hanging through a huge condensed number, its strands woven in front) it held its own. Pro ads of other kinds (A9.5) and the library (A9.7) had not shown it, because the bar is set by the best ads of the same subject. So every ad is also put beside three or more top posters of its own subject from a saved Pinterest search, and answers five questions: does the hero touch the words, is the big word heavy and filling the width, is the hero caught mid-action, does one thing lead, and is it not the calmest on the sheet. Step A9.9 in docs/ad-rules-checklist.md; the sheet comes from scripts/ad_vs_pros.py --refs.

Like a photograph, not a banner (Tzvi, 25 Nov 2026, beside two Pinterest pasta posters: "something about ours just looks bland"; "fix it and add the rules"). Even woven, the blue version read as a banner: flat white digits pasted over a photo with no touch or shadow between them, thin straight strands like cables, a cold blue ground, a centred twist crossed by straight lines, and two same-size text blocks. The posters were photographs of a moment: ribbons knotted round the letters and shading them, herbs and pepper in the air, a warm cream ground with one ink colour, a diagonal from the fork, and small print set like a magazine. The remake gave the model our own typed number to wrap (A3.12), on cream with the digits in our deep blue, tagliatelle with parsley, pepper and cheese from a fork at the top left, and typed the crisp digits back on top. So: words the picture is made around (A3.12), food on a warm ground (A3.13), food with its texture and life (A3.14), and two more questions in A9.9: the eye travels on a diagonal or curve, and the small words are set like a magazine.

Whole in a WhatsApp chat (Tzvi, 25 Nov 2026: "When I send the ad on WhatsApp some of it is cut off unless people press on it which they don't do"). A chat shows a tall picture as its middle only: on his phone the 1080x1920 restaurants ad showed rows 250 to 1670, so the note at the top and the name, link and QR at the bottom were cut. So every word, the name, the link, the logo and the QR of a story ad sit in that band, checked on the sheet from scripts/ad-chat-view.py before it is sent. One picture then works in a chat and in Status, whose own bars cover the same top and bottom. Step A8.10 in docs/ad-rules-checklist.md.

The bar is set before paying (Tzvi, 26 Nov 2026: "Add all three", after the restaurants ad took four paid pictures). Its posters were only looked at after it was built, so each look at them sent it back for another paid picture: 8 credits where one or two would have done. So the layout sketch now sits beside three or more posters of the ad's own subject before anything is paid for, and the prompt says what it takes from them. Step A3.16; the same posters answer A9.9 at the end.

Every ad maker story whole in a chat (Tzvi, 26 Nov 2026: "do all 4"). Run over every design, the WhatsApp report (A8.10) found the business name or the logo cut in 111 story ads: the ad maker started a story's words at row 220, under Status's account name, but a chat crops the top 250. The ad maker's stories now start at 256 (STORY_TOP in AdMaker.jsx) and A8.4 keeps the top 250 clear; the foot already ended at 1650, inside the band. The wrapped design also took its small print from the "TWIST" poster: a short rule and the listing's own points in spaced small capitals, in the cream the diagonal food leaves empty.

## 13. The pro look, for every ad (Tzvi, 8 Nov 2026)

"Use the new things you learnt for the ad and make it a rule for all future ad builds." What the pro ads share
(docs/inspo/pro-references/README.md) is now stage 9 of docs/ad-rules-checklist.md (A11.1 to A11.8): one idea you
get in a second; words and picture interlocked; one colour world; a frozen moment; light that shapes; three things
carry the ad; a short headline in two voices; the product as the hero, standing on its set. Planned in the
blueprint before building, checked on the ad-vs-pros sheet (A9.5) before anyone sees it.

When a generated subject crosses the headline (A11.2; Tzvi, 24 Nov 2026), the overlap is planned in code from the
start. The magnifier ad asked the model to put the glass's rim over the words; it placed the glass lower, so a
second paid take was spent before the rim was cut out of the picture in code (rim.py) and laid over the headline.
Now the layout sketch keeps the subject clear of the words, and the part in front is cut and laid in code.

## 14. Every copy of the product matches the real one (Tzvi, 9 Nov 2026)

"He just might not like that the poppers look a little off, the ones in the air." Chicken Munch's status ad had his
real bowl of Hot Poppers right, but the four pieces the model added leaping out of it were square, lighter, glowing
at the edges and surrounded by dry crumbs his glazed poppers never shed. Only the bowl had been compared with his
photo; the added pieces were never looked at up close. So any generated picture that adds copies of the product
(pieces in the air, a second item, a stack, a pour) gets a sheet from scripts/product-match-sheet.py: each separate
piece cropped at full size over his real photo at the same scale, and each one must match in shape, size, colour and
coating, with nothing round it that the real product would not make (crumbs, drops, steam, sparks). The prompt says
so first: every added piece is a copy of the ones in the real photo, named by its own traits, and the light falls on
them from the front like the real photo's. Step A9.6 in docs/ad-rules-checklist.md; its answer names the sheet, or
"n/a" when the picture adds no copies.

Ad picture prompts start from the closest proven one in `docs/prompts/README.md` (Tzvi, 10 Nov 2026: right the
first time); a prompt whose picture is used goes in there with its number of takes.

## 15. Edge to edge, and styled like a shoot (Tzvi, 10 Nov 2026)

"The la cholent ad is whiteish on the sides; show his product clearly and make it look premium and delicious like
with product photos with other things on the side to make it less plain." The first L.A. Cholent picture was made
too tall for the words, so it was shrunk and its sides filled with its own edge colours: pale bands that read as
unfinished. Two rules came of it. A3.9: the picture runs edge to edge as it was made, laid with
scripts/ad-fit-picture.py, which only carries on the plain wall above and the table below and refuses to shrink;
a picture that does not fit is made again in a shorter shape. A3.10: a product shot is styled like a pro shoot, on a
rich surface in warm light, with two or three things from the business's own world at the sides (for L.A. Cholent:
a challah, the marrow bones and beef they sell as add-ons, Shabbos candles), never in front of the product and never
passed off as it.

## 16. The headline says the offer (Tzvi, 10 Nov 2026)

"Set to low doesnt help explain anything that the business is trying to give over... the message should be short,
intriguing, and clear." L.A. Cholent's "Set it to LOW." was a pun that worked only for someone who already knew the
kit. A headline, with its one small line, must tell a stranger in one look what is on offer and why they would want
it: the product or service named, or unmistakable in the picture, plus what it does for them ("Shabbos cholent?
Just add water."). Wordplay is welcome on top of that, never instead of it. Step A2.10 in docs/ad-rules-checklist.md:
the blueprint answer writes "A stranger reads:" and what that stranger would take from the headline alone, and the
blueprint refuses an answer without it.

## 17. Layout first, and real screens (Tzvi, 10 Nov 2026)

"Why didnt it listen to you?" Told in words where things go, the text-only model centred the phone it was told to
put at the side and drew eight notes for the thirty asked. Image models copy the arrangement of a picture they are
given far better than they follow numbers; it is why the cholent tubs came out right, built on the owner's photo.
So every generated picture starts from a rough layout drawn with scripts/ad-layout-sketch.py: flat boxes where the
product, props and moment go, the headline and foot left empty (the tool refuses a box over them). That picture
goes to the reference-image model with "photograph this layout for real", beside the real product photo when there
is one. Exact parts, a phone screen or a label, are still laid on afterwards in code. Step A3.11: the blueprint
answer names the layout picture, which must exist before stage 3 counts as answered, so no paid picture can be made
without it, and the ad's gen script must use it.

"Making it look professional is in the details, like if the phone showed our website in the dashboard." A screen in
an ad shows the real product, captured at the screen's own shape from the local test account, its sample data only,
never a real business or customer. Step A3.12.

## 18. Five headlines, then cut (Tzvi, 10 Nov 2026)

"Can we make a rule to prevent bad headlines?" Two headlines in one day were wrong, and both had passed the
stranger test (A2.10), because I wrote one line and graded it myself. "Set it to LOW." was a pun only someone who
knew the kit would get. "Ready to ask? THE RING." named the object without a reason, guessed the reader was about to
propose, and sounded like a film title. Tzvi's own "Pour. Water. Low. YUMMMMM." and "FOREVER" were better
because they said the offer or the feeling in the fewest words. So every ad now writes at least five headlines
and strikes each that fails a named test: says the object without the why; guesses the reader's situation; an
insider's pun; sounds like something else; claims what the listing does not; over six words or leaning on its
small line. The blueprint names the one chosen and why, and when Tzvi is in the conversation he sees the best three
before anything is built. Step A2.11; ad-blueprint refuses an answer without five numbered lines and a "Chosen:".

## 19. A 5 every time (Tzvi, 10 Nov 2026)

"How do we make sure to make a 5 every time?" M and N Jewelry's first "FOREVER" was polished and passed the pro
sheet, but beside the Pinterest library it was a plain "minimal luxury" ad, a kind that averages 3.24 of 5 there;
the 5s that used the very same ring box made it the joke. Nothing guarantees a 5, but a 3 can no longer get out.
Every ad names its kind of idea; scripts/ad-vs-library.py refuses a kind that averages under 4 on its own and puts
the ad beside four 5/5 ads of its kind. The blueprint writes "Score: N" and what the ad shares with them, and only a
5 is shown. When Tzvi is in the conversation he sees the best three ideas first, one line each, before any picture
is paid for. The remade ad, their two rings linked into an infinity sign under "FOREVER / לנצח", was the first made
this way. Step A9.7.

## 20. Their logo on every ad (Tzvi, 11 Nov 2026)

"The ad doesn't show their logo." M and N Jewelry's infinity ad scored a 5 beside the library and still went out
with the name only in typed letters, although their gold M&N oval was already in the picture we had downloaded from
their listing. A business recognises its ad by its logo, and so do its customers. Every ad now carries the
business's own logo: the real file, or cut cleanly out of a picture of theirs, never redrawn or generated, big
enough to read at phone size and below the phone's top bar. Step A4.6; ad-blueprint refuses an answer that names no
logo file that exists, unless it says "n/a: no logo".

The ad maker on the site does the same for every business that has uploaded a logo, with a "Show my logo" switch to
take it off. Where: small (about a tenth of the width) in the top corner the headline leaves free, which is where
the library's 5/5 ads put it (12 Nov 2026, 90 of them looked at: about 58% a top corner, 12% the bottom, the rest on
the product itself); a logo with see-through parts brings a white tile. When the design's words fill the top, the
first free spot round the code. A design that fills its whole top (most status designs) should leave the logo a row. check-ad-designs draws every design with a wide test logo
and fails one that is missing, under 54px high, outside a status's safe area, or over any word.

Its letters must read, not only its box (Tzvi, 18 Nov 2026: "make sure the logo never comes out unclear again"). L.A.
Cholent's logo is a round badge: thin gold letters round a faded slow cooker, which carries another brand's name. In the
corner of its moving ad at 120px its letters were 11px tall at 1080 wide, mush on a phone. So a logo's lettering is at
least 30px tall at 1080, like any other text (A8.2), measured by `scripts/logo_check.py` (check-moving-ad.py runs it on
every moving ad's last frame). A badge, seal or flyer is not shrunk into a corner: their wordmark is lifted out clean,
with what is behind it made see-through (L.A. Cholent's `logo-mark.png`, its gold letters and bars only), and shown
large enough to pass.

## 21. The drawing is kept (Tzvi, 16 Nov 2026)

The L.A. Cholent still (10 Nov) was drawn by a page nobody kept, so its moving version had to rebuild the layout by
measuring the finished picture. Every hand-made ad now keeps the page or script that draws it, with the pictures it
lays, in `docs/ads/gen/<name>/` beside the generation script. Step A9.8; ad-blueprint refuses an answer that names no
file in that folder.

## 22. Committed when sent, with its score (Tzvi, 16 Nov 2026)

The American Crust moving ad scored 4, was held back, then sent as it was on Tzvi's word, and its files sat
uncommitted until he asked. Every hand-made ad is now committed as soon as it is sent, its files staged by name. Its
commit message carries the line `node scripts/ad-blueprint.mjs --note <name>` prints: the library score from A9.7,
and, under 5, "sent as it is" with who said so, so a later look through the library can find the ads to redo. A
score under 5 still fails the blueprint unless A9.7 says "Sent as it is: Tzvi, <date>". Step A10.6.

## 23. Better moving ads (Tzvi, 16 Nov 2026: "how can we make moving ads better")

Four moving ads in one day showed where the time and the score went. American Crust scored 4 because its last frame
was words over a photo, found only once the ad was built, and it held still for 5 of its 8 seconds. So:

- The last frame comes first (A10.7): sketched and put beside the library before anything moves, and the idea is in
  the picture, not only in the words.
- The movement is judged too (A10.8): `scripts/moving-ad-vs-library.py` lays six frames of the ad above three 5/5
  moving ads from the motion library. A 5 acts one idea out; words appearing over a still photo is a 3.
- `check-moving-ad.py` now fails an ending still for over 3.5 seconds as well as under 1.5 (A10.3).
- Every ad starts from the kit (A10.9): `node scripts/new-moving-ad.mjs <name> <slug>` writes the page with the
  business's name, logo, link and QR from its listing, the timing helpers and `window.render(t)`
  (`docs/ads/gen/_kit/`), so each ad is only its idea.
- Real things move as real footage (A10.10): steam, a pour, bubbles or a bite is an image-to-video clip of their own
  product (`docs/ads/gen/_kit/clip.py`, price read through the API first), played frame by frame under the words by
  `new-moving-ad.mjs --clip`; code draws the words, the logo and the QR.

## 24. The moving-ad rulebook (Tzvi, 16 Nov 2026)

Tzvi: "we should have our own set of rules for moving ads. we should take whats applicable from regular ads but im
sure theres a lot more to moving ads that we can learn." The full rules are in `docs/moving-ad-rules.md`, written
from 130 kept moving and video ads (29 scored 5) in the motion library. In short: one idea acted out and chosen by
name for the offer (flavours tap or swap, sizes grow or stack, a dish builds or its ingredients become it); it opens
mid-action; everything moves for a reason; the product fills half the width or more; a change every beat and no
stall; words wait for the end; one colour world per beat across the whole screen; it ends whole on a clean hero
frame and loops. `check-moving-ad.py` measures the opening and the stalls (M2, M5).

## 25. Every listing photo in an ad is clean (Tzvi, 17 Nov 2026)

The MyIsraelRental orbit ad used twelve of the home page's public business tiles, and half of them could not go in as
they were: two flyers with a person's name and phone numbers, one with a logo and a kashrut certificate, a phone
screenshot with its chat icon and black bars, and a peeling wall that was a "before" photo on its own. They were caught
by eye. So before a layout, every listing photo an ad uses is looked at and cut to its subject: no phone number, email
or person's name, no screenshot edges or app icons, no other logo or certificate, and never a "before" photo without its
"after". A photo that cannot be cut clean is left out and the ad says which.

## 26. Memorable, not one template (Tzvi, 18 Nov 2026: "All ten")

Tzvi: improvements should make the ads themselves "more unique and memorable". Side by side
(`docs/ads/*-vs-pros.jpg`), Chicken Munch, M and N Jewelry and L.A. Cholent were one template: a small italic line,
giant capitals, the product in the middle, a dark ground, a block of small text and the QR at the foot. The 24 best ads
in `docs/inspo/pinterest-ads-2026-11-02/best-of.jpg` have 24 layouts. Three things they do that ours did not:

1. **Each business gets its own look** (A11.9). The ad starts from the business's own colour (its logo, product or
   storefront) and a layout none of its earlier ads and none of our last five ads used; the blueprint lists those ads
   and says how this one differs. The foot shrinks to the logo, one line, and the link with its QR (still 150px, A8.6),
   never a block of four small lines.
2. **The product takes another thing's place** (A11.10). The product sits where a familiar object belongs, so the
   picture is a small puzzle: a plate of food in a ring box ("Will you.... get biriyani with me", best-of.jpg), cholent
   tubs wrapped as a Shabbos gift. Not a ring in a ring box, which has nothing to work out. A paid ad without one says
   why in the blueprint.
3. **A hand or a person acts** (A11.11). Something human does the thing: a hand lifts one popper out of the cup, offers
   the box, a painted figure leans out of its frame to spray (best-of.jpg, Cleaning). Generated people are never shown as
   customers (A5.4); a hand, a figure in a drawing, or the owner's own photo is fine.

Moving ads take the same three, plus their own in `docs/moving-ad-rules.md` M6, M9, M13 and M14.

## 27. The site's brand in its ads (Tzvi, 22 Nov 2026)

A business with a custom site has `scrollcraft/builds/<folder>/BRAND.md`, and since 22 Nov 2026 it has a `## For ads`
part: the colours an ad uses, the two fonts, the logo file and the bans an ad keeps (page rules 3ak.3). Before any
picture, the ad's blueprint names that file and says which colours and fonts this ad takes from it and which ban it
keeps (A27.1). An ad and its site then read as one brand. A business with no custom site answers
`n/a: no custom site` and follows A3.5 as before. An in-app design answers `built by ...`, naming how the maker gets
the business's colours. Rejected: choosing an ad's colours from the photo alone when the site already has a brand
sheet (the ad and the site looked like two brands).


## 28. The look is chosen first, and a rebuilt product keeps its own label (Tzvi, 22 Nov 2026)

Chicken Munch's Chanukah ad was built twice. Its first version was drawn flat on their yellow; Tzvi then sent three 3D
animated videos ("they are 3d and full of detail") and it was rebuilt in 3D, after two paid pictures and three test
recordings had gone into the drawn one. So before anything is built, the look is chosen from one sample frame of each
kind that fits the idea (drawn flat, 3D animated film, real photo), each a cheap still of the same moment, shown side by
side; the chosen one is written in the blueprint (A28.1).

When a generated scene rebuilds the business's product (their box in the temple), the model redraws its label or
sticker, and close up it comes out slightly wrong. The real label, cut from their own photo, is laid over it on the
still ad and on any frame where it holds still, so the brand reads exactly where people look last (A28.2). L.A.
Cholent's tub label is the worked example.

In a moving shot the label is fitted, not pasted. American Crust's first Chanukah film laid their label flat into a
hand-tracked box: it looked stuck on, sat brighter than the lamp-lit room, and the model's own blurry label showed out
from under it as he walked toward us. `backend/.venv/Scripts/python scripts/label-fit.py <clip.mp4> <frames> <label.png>`
finds the clip's own label once, warps the real one onto its four corners, a touch larger, and gives it that
label's shading, a warm tint and the shine on top (A28.2). From there it follows the pack itself, tracking points on
the pack from frame to frame, never the colour patch again: finding the patch afresh in every frame made the label
slide and wobble on the pack, because the patch changes shape with hands, steam and shine (Tzvi 23 Nov: "the sticker
is still moving around"). Tracked, it slid 0.3px a frame instead of 0.75, and never more than 1.1px instead of 3.6.

Better still, the fault is not made in the first place (A28.3): the still the clip starts from is generated with their
real product photo as a reference image, and the prompt asks for a plain panel in the label's main colour where the
label goes, with no writing. The model then draws no fake words to hide, the panel already turns and takes the light
as he moves, and label-fit finds it every frame. This is also how the best 3D product films in our inspo look: the
real pack in the hero's hands, not a lookalike.

A thing the model may not know is described by its shape, not only its name (A28.4). The ad maker's Chanukah props
(docs/ads/gen/scenes/decor.py, 24 Nov 2026) asked for "a dreidel" and got a spinning cone, then "a silver dreidel" and
got a flat lid: two paid pictures thrown away. Spelled out as "a small spinning top shaped like a cube, four flat
square sides, a short pyramid point under it and a round stem on top", it came right first time. The same goes for a
menorah (nine branches, eight in a row and one raised in the middle; generated ones still come wrong, so its lights
are drawn in code), a sufganiya, a challah or anything local. Look at the first picture before making more.

## 29. Many options, picked by number (Tzvi, 28 Nov 2026: "All four")

From two design videos (notes and frames in `docs/inspo/videos-2026-11-28/`): Ben AI makes 50 thumbnail ideas for
one video, each with a number and a one-line caption, on one page with "Save my picks". His whole reply is "I picked
12 and 31. Give me 5 variations of each." AI Labs and the Cook skill show three mockups side by side before building.
Our ads came to Tzvi one or three at a time, often after the paid picture, so a wrong idea was found late.

**A picker before the paid picture (A29.1).** After the look is chosen (A28.1) and before any paid ad picture, the ideas go to Tzvi as one numbered
page: at least twelve, each a cheap still or a layout sketch with the headline typed on it (`scripts/ad-layout-sketch.py`,
or a free code drawing), its number and one line saying the idea. Published as an artifact that keeps his picks, so
he answers with numbers ("4 and 9, five more of each"), and the next round is variations of those only. The
expensive picture is made only for the one he keeps. This is where A2.11's five headlines and A9.7's best three
ideas are shown when Tzvi is in the conversation: on the picker, not in chat. When he is not, the blueprint keeps
the picker's link and the ad is built from the option that scores best on A9.7, and he is shown the picker with it.

**Three levels of risk on every picker (A29.2).** The options come in three labelled rows: *House style* (the
business's own look, low risk, no reference); *Medium* (one named reference from our library or Pinterest);
*Bold* (a named reference of a stronger idea: a pun, surprising scale, words and picture locked together, A9.7's
top kinds). Ben labels his rows the same way ("V1 House style. Low creativity. No reference." / "V2 Swiss paper
poster. Medium. Ref: Higgsfield Paper Carousel."). The bold row is never left out, so a set can never come back
all safe; this is how "ads never bland" (A9.5) is planned for, before it is checked.

**A storyboard sheet for every moving ad (A29.3).** Before any clip is paid for or any full recording is made, one
sheet lays out every beat as Ben's storyboard does: its number, its time (0:00 to 0:02), the words (his are the
spoken line; ours are the words on screen), what moves and what causes it (A10.12), and a `Sound:` line ("silent"
is an answer: an ad needs no sound to be followed, A10.4). Each shot (A10.16 lists them; one for a single-shot ad)
gets three options, A, B and C, each a still with one line, as Ben's film gives its Opening and its Hero three
each; Tzvi's pick is tagged `IN AD` and the others stay on the sheet for reference. The A10.17 sentence ("and then") is the sheet's caption.

**Real product videos before the storyboard (A29.5, Tzvi 29 Nov 2026: "Add the 4 you suggested").** Ben AI
takes pacing from [Product Video Examples](https://productvideoexamples.com/), 100+ product videos filtered by
industry, type and length. Before A29.3's sheet, two of the same kind of business are watched for what is on
screen in the first second, how many shots there are (`scripts/video-frames.mjs` counts them when the file can be
had) and when the product first appears. The answer names both links and what was taken, or why none fits.

**Judges who did not make it (A29.4, Tzvi 28 Nov 2026: "Yes for ads").** Sites have been judged by fresh subagents
since 22 Nov (page rules 3aj.4), and today's study said it again: "the agent that built a design is the worst judge
of it" (AI Labs, from Leon Lin), and Cook's critics see "only the side-by-side images and the rubric". Our ads still
wrote their own "Score: N" for A9.7, A10.7 and A10.8. Now two fresh Sonnet subagents each get the comparison sheet
and the brief from `node scripts/judges.mjs --ad-brief`, nothing else, and answer `Judge: N`. Their lines go in
`docs/ads/gen/<name>/judges.md` (`A9.7 Judge 1: 4.5`, `A9.7 Judge 2: 5`); when two differ by more than 1, a third is
asked. The score written in the blueprint is their median or lower, and `ad-blueprint.mjs` refuses a higher one.

The same day, two more (Tzvi: "do the 3 improvements"). **The file is its own proof:** it names the sheet the judges
saw (`A9.7 sheet: <file>`, which must exist) and keeps each judge's own bullets under its line, so a number the
builder typed with no judge behind it shows at once. **The headline is picked by judges too:** A2.11 still writes
five and strikes the failures, but the survivors go to two fresh judges with `node scripts/judges.mjs
--headline-brief` (the business's facts and the numbered headlines, never the writer's favourite), and "Chosen: N"
is their most-picked one (two judges who pick differently call a third), unless Tzvi picks it himself and the answer
says so with the same number ("Tzvi: 3"). This is Cook's critics again: they see only what they judge.
```
A2.11 headlines: 1) Hot bagels by 7 2) Your morning, boiled 3) Bagels before the bus
A2.11 Judge 1: pick 3
  - says what and when; "boiled" needs knowing the shop
A2.11 Judge 2: pick 3
  - the reader's own morning
A9.7 sheet: docs/ads/gen/<name>/vs-library.jpg
A9.7 Judge 1: 4.5
  - the bagel is a third of the width; make it the hero
A9.7 Judge 2: 5
  - stops the scroll beside the 5s
```
