# Buyer psychology for our sites, paired with what we measure (7 Dec 2026)

Tzvi, 7 Dec 2026: "Look through YouTube to learn buyers psychology and how we can make our websites as optimized both
on desktop and mobile as possible", then "rewatch also the ones we watched already and make a condensed psychology
notes that we can apply to our websites and pair market psychology with the data we save".

**Watched:** 13 videos, each with its words and every cut on a frame sheet. The full notes for each video, marking
what was seen in a frame and what was only said, are in the four `notes-*.md` files here.
- 9 new: Baymard's checkout lessons and its guest-checkout video, CXL's landing-page webinar, Paid Memberships Pro's
  design psychology talk, "I analyzed 100 landing pages", two on cognitive biases and credibility, and two small
  mobile and landing-page videos.
- 4 rewatched for psychology only: "Psychology of a High Converting Website", ThrillX's "I Studied 1000 Landing
  Pages", the $50m home-service site breakdown, and "Before & After: small business websites".

**What to discount:** every uplift figure in these videos ("+80%", "10x", "2x on mobile") is the speaker's own,
unchecked, so none is repeated as fact. Baymard's numbers come from its own usability studies, the firmest source
here. Most of the psychology is already in our rules (3b, 3c, 3j, 3ab, 5c, the honest-persuasion bans). Below is only
the part that is new or sharper, each idea once, with how many unrelated videos made it.

## The one idea

A visitor buys when nothing is left to wonder about. Each hesitation is a question the page did not answer at the
moment it came up: what it costs in all, why a field is asked, what happens after Send, whether people like me were
happy. The psychology tricks matter far less than removing those questions where they arise. Every video said this
in its own way, and Baymard measured it.

## Condensed: what to apply (new or sharper only)

### A. Before the order (the basket and the order form)
1. **All costs before the form starts** (4 videos: Baymard, credibility, mobile, before and after). Delivery is a
   line in the basket ("Delivery ₪0" when free; "from ₪25, confirmed by address" when it varies), with any minimum
   order and surcharge. A cost that first appears at step 3 or in WhatsApp reads as a trick.
2. **Say the effort and the payment before step 1** (2 videos). One line beside the basket button: "3 short steps,
   about a minute, you pay [owner] directly". The step bar shows this only once the form is open.
3. **Why we ask, beside every field that is not obvious** (2 videos; Baymard: every tester objected to the phone
   field, and one line calmed most of them; 61% of sites give no reason). For example, under the phone field: "Only to
   confirm your order and delivery". A date field: "So we can check we are free that day".
4. **Labels above the fields, errors beside them** (Baymard). An error names the rule ("a phone number has 9 or 10
   digits") and keeps what was typed. An odd address warns ("No apartment number? Send anyway") and never blocks.
5. **The phone keyboard never hides the next button** (Baymard's guest-checkout video: Walgreens' guest option sat
   under the keyboard). Phone only, and no check of ours tests it today.
6. **Easy to undo, said near Send** (credibility talk). "Change or cancel on WhatsApp until Thursday 8pm", only when
   the owner says so.

### B. Choosing (the menu and the products)
7. **Fewer choices first** (2 videos: the jam study cited in two). Show about 6 of the owner's best sellers first,
   and the full menu one tap away ("See all 38"). Test this before making it a rule: a 40-item bakery is the case.
8. **Best sellers first and last** (biases video, primacy and recency): the strongest real items open and close a
   list, never buried in the middle.
9. **Sensible defaults** (biases video). The usual size, delivery or pickup, and the soonest open day come
   pre-chosen, changed with one tap. A paid extra is never pre-chosen (3j.2 already says this).
10. **Entry points ranked by the owner's real customer mix** (PMPro talk). "See the menu", "Order", "Ask for a quote":
    the one most customers use is the solid button, the others quiet. We ask the owner which is most common.

### C. Trust (proof and the owner)
11. **Proof that mirrors each kind of buyer** (the $50m site, frame-verified). One real review or photo per kind of
    customer the owner serves (a family, an office, a simcha), so every visitor finds someone like them.
12. **Critical reviews kept, with the owner's reply** (credibility talk). A page with only 5-star reviews is
    believed less. Show the real mix the owner has, never a deleted bad review.
13. **Three real reasons "why us, not the next baker"** from the owner, in their words, near the top (PMPro talk).
    None given means none shown.
14. **Repeat the one action after each proof block** (the $50m site, frame at 4:05): after reviews, after the
    services, after the owner's story and after the questions, on a laptop too.

### D. Words and layout
15. **Read the words alone first** (100-pages video). Before design, every heading, line and button in order as
    plain text in CONCEPT.md. Any line with no job is cut.
16. **Three things to remember** (PMPro talk): written per site, then checked on the first screen and the closing
    band.
17. **The squint test** (2 videos). Blurred, the first screen shows three strong spots, in order: headline, button,
    proof. Anything brighter than the button is moved down or made quieter.
18. **Name the wish, then answer it** (PMPro talk). "Need a cake for tomorrow?" is answered right there, in the
    visitor's own words.

### Banned, as before (no change)
Fake scarcity, countdowns, "someone just ordered", confirm-shaming, pop-ups on arrival asking for an email, and
carousels that rotate by themselves. They conflict with the `urgency` rule and 3j.

## Paired with the data we save

What each site records today (since 6 Dec 2026 for sections and parts, 7 Dec for site tests):
- **visits:** one per browser per day, with source, device, language, whether returning, and the site test version;
- **page views:** per page per day;
- **taps:** WhatsApp, phone, email, order and other buttons, with the button's words, the page, the section and part
  tapped in, the source, the device and the test version;
- **website orders:** with their items;
- **the parts each site is built from:** with its judge score and publish dates.

So each idea above has a number that should move, read on Super Admin, Site results, or by `scripts/site-results.py`:

| Idea | The number that should move | Already recorded? |
|---|---|---|
| 1, 2, 3, 4, 5, 6 (the order form) | orders per shop-page view; the drop between each step of the form | Partly. The form's step buttons ("Next: delivery or pickup", "Continue to your details") are already counted as taps with their words, so step 1 to step 2 to step 3 can be read per site. Nothing records reaching step 3 without a tap. |
| 5 (keyboard) | phone against laptop orders per shop-page view | Yes, by device |
| 7, 8, 9 (choices) | Add taps per shop-page view, and the items in orders | Partly. Orders have items. Add buttons count as "button" taps ("Add, ₪180"), not by which product. |
| 10, 14 (ranked and repeated action) | taps per 100 visitors, and taps by section | Yes (per section since 6 Dec) |
| 11, 12, 13 (trust) | taps in and right after the reviews section; taps per 100 visitors before and after | Yes, by section and before or after a publish |
| 15 to 18 (words and layout) | taps per 100 visitors from the first screen | Yes, by section |

**How we learn which ideas work:** our sites are each a different business, so comparing two sites proves little.
The site test (`data-ab`, built 7 Dec) shows half the visitors one version and half the other, on the same site at
the same time, and names a winner only when each side has 150 visitors and the gap is too big to be chance. Ideas 1,
2, 7 and 14 are the best first tests: each is one change, and each should move a number we already record.

**What to add so the numbers can answer** (proposals; nothing is built yet):
- **The order form's steps as their own events:** step 1 shown, step 2, step 3, Send, each with the device. Then
  "80 order taps, 8 orders" becomes "where in the form they stopped", per site.
- **How far down the page each visit got:** the last section seen. A section nobody reaches cannot be blamed for
  getting no taps.
- **Which product each Add button was for.** Then the best sellers of idea 8 come from what visitors pick, not from
  what the owner guesses.
