# Twenty more videos: Jack Roberts, Nate Herk and other styles and effects, 30 Nov 2026

Tzvi, 30 Nov 2026: "Watch many different videos so u can see different styles and different affects. You can look at
jack roberts and Nate jerk they have good material", then "watch Nate jerk and jack roberts they made many nice sites".

**Method.** Captions were read for:
- 8 new Jack Roberts videos (5 earlier ones were already in our notes);
- 3 new Nate Herk videos;
- 9 others chosen for range: Olivier Larose's tier list and page transitions, Flux Academy's price tiers, Framer
  University's scroll effects, two restaurant videos, Apple's scroll, editorial layouts and a menu montage.

Two Sonnet readers summarised the captions, and every claim kept below was checked against frames. Videos were
downloaded at 480p, made into frame sheets with `scripts/video-frames.mjs` (bursts for motion) and deleted. Each claim
is marked:
- **frame**: seen on a sheet;
- **said**: narration only.

## Jack Roberts: what his sites have in common (frame, TZUTe7s11-I, 2gvFLFl4xw8, pUu4G2lINnk)

His sites each open on one generated event with the product as the subject, on a clean ground:
- the AnyVan van bursting open with its load;
- "Mango Paradise", a smoothie exploding into its fruit;
- "Laptops of the future", the laptop opening;
- Diamond D Pools, an overhead dirty pool that cleans itself as you scroll.

His method (said, in three videos):
- Two stills from the same image model, the second made from the first so nothing else changes.
- A clean white edge so nothing touches the frame, made at 2K or more, with four tries.
- Then a start-to-end clip.
- "The scroll is only as good as the start and finish image" (TZUTe7s11-I 5:01).

This is our scroll-led film method, with one difference worth copying: **the before and after are made as a matched
pair first**, and the clip only joins them. Our `clipchain` stills come close.

Under the opening, the parts that are new to us:
- **Cut-out objects on solid colour tiles (frame, AnyVan 2:14):** "Let's get your move on", where each service tile
  (home removals, furniture, cars, storage) holds its object cut out on a flat yellow ground. It's a category grid
  that reads as one set; for a caterer, each tray cut out on the brand colour.
- **A row of upright phone videos from customers (frame, AnyVan 4:28, "Word on the street"):** 9:16 clips in a row.
  Blaze Smith (UvOlx6V9kLU) said the same for shops: phone-shot photos of the product in use. That makes two sources.
- **An instant quote card (frame, pUu4G2lINnk 11:10 and 19:20):** "A free quote for your roof. Get a number before
  anyone visits". A few answers give a price before any call. We already plan this for cleaners (tap the rooms of a
  home to build a plan, rules line 2822); his has a running "checking pitch and tiles" step before the number.

**Discount:** every video ends at his paid community. "$10,000 websites" and "one prompt" are not shown to be true.
Three of the eight (Claude apps, the design OS, the CMS) have nothing about how a site looks.

## Nate Herk

**What his sites look like (frame).**
- 86HM0RUWhCk's finished page is a dark violet software landing page, like many others. His value is how he works.
- NvxiSG34mPU's architecture firm, "Aldworth & Partners" (16:04 to 22:56), opens on **a pencil drawing of a tower on a
  desk, its steel frame rising out of the paper, then the real tower in the city**: "Turn your ideas into reality".
  - **From the plan to the real thing** is a move for any business that makes something: a cake's sketch becoming
    the cake, a floor plan becoming the cleaned room, a table plan becoming the set hall.
  - Our moves list has "split and assemble" and "day to night", but not plan-to-real.

- q0TgUtj6vIs's product pages are all on white or black, product first (frame).
  - A watch comes apart into its layers, each with a feature label beside it ("health monitoring", "all-day
    battery", 19:52).
  - A blender has numbered features that change as you scroll ("01 brushless motor", "02 titanium blade array",
    11:30).
  - A giant "feel better" sits beside a hand holding the product.
  - We have these already: split and assemble, `.callouts`, chapter labels. His pages show them done plainly and
    big.

**His method (said):**

- **A looping hero film:** use the same still as the first and last frame, so the clip loops with no seam
  (NvxiSG34mPU 6:34). He was charged 410 credits for 10 s at 720p (his kie.ai account; our prices come from
  `hf.py`).
- **A second clip, played in reverse, so the product closes again as you scroll back** (q0TgUtj6vIs 3:30).
- **A small clip under the words,** like an engine revving above the stats (NvxiSG34mPU 17:14). It's a film that is
  not the opening.
- **Turn off screenshot comparison for animated parts** (86HM0RUWhCk 18:12), or the build loops forever.

## Other styles and effects

- **Apple's pinned inset photo (frame, UUhoCb5nagY 1.0 to 1.9 s):** a full-screen photo with two lines over it. As you
  scroll, the words rise and fade, the photo shrinks to a rounded inset and the next words appear under it. The section
  is 150vh with a sticky 100vh photo; scale goes from 1 to 0.85 and the shade from 1 to 0. This is short code, and it
  is the handover our full-bleed photos lack. Three videos describe the same pin-then-release pattern (UUhoCb5nagY;
  4w53A269A00's sticky timeline; u8YujK0jTSM's stacked sticky cards).
- **The 3D card stack (frame, 4w53A269A00 0 to 0.9 s):** a fan of cards spirals in through depth, then settles into a
  grid. It's an opening for a business with many photos; perspective is 1500px.
- **Stairs and curve page changes (frame, WmvpJ4KX30s 17:00 and 19:00):** five dark columns drop one after another,
  each 0.05 s behind the one before, or a curved edge sweeps up and carries the next page's name. Both are variants
  of our curtain (3v.12). Larose rates the pixel and stairs transitions as beginner level and "overused"
  (u8YujK0jTSM 22:13), so keep ours rare.
- **Word split reveal (frame, Má Sài Gòn in u8YujK0jTSM 2:40 to 3:00):** a restaurant's name on black splits apart and
  the film plays in the gap.
- **Restaurants (said, qBZhHtD9Ea0):**
  - A menu in HTML, never a PDF; he says 75% of restaurant visits are on phones (BentoBox 2024).
  - Hours, address and booking on the first screen.
  - Story lines that are specific ("Freshly churned every day"), never "made with love".
  - A hero photo of what you sell, not darkened under the words (he calls darkening the photo the common mistake).
  - Menu labels in words, not icons.
  - All already in our rules except the photo point, which our 3aj.11 ("a shade over a picture is the last resort")
    covers.
- **Editorial layouts (said, DU6vjWnH2p0):**
  - Spacing on a 10, 20, 40, 80, 160 scale.
  - 12 columns with 40px margins.
  - Every edge lined up with the menu or a photo.
  - One fact blown up big.
  - One picture behind the words and one in front.
  - Text in difference blend over a photo.

**Low value, skipped:** the menu montage (PhKPlf_YZjw, motion blur only), the ten restaurant sites (templates), and
Flux's price tiers (its point is that the step from a $500 to a $5,000 site is custom interaction, custom type and an
editable site, which we have).

## What it means for us

Already ours:
- the scroll film from a pair of stills;
- before and after;
- cleaners building a plan by tapping rooms;
- the curtain;
- an HTML menu;
- the owner's phone video;
- no shade over photos.

Worth adding to the kit, as options (1 to 4 built 30 Nov 2026 after Tzvi's "Yes, all four": rules 3as.5 to 3as.8,
on `scrollcraft/starter/kit/test.html`; the customer videos became a grid, since they are reviews and 3ab.2 keeps
reviews in view on a phone; Nate Herk's opening is in `aldworth-plan-to-real.webp`):
1. **Pinned inset photo**: a full-bleed photo that shrinks to an inset as its words rise. It's a handover for every
   site with big photos, and the most repeated pattern here (three videos).
2. **Cut-out tiles**: each service or product cut out on one flat brand colour (AnyVan).
3. **Customer video row**: upright 9:16 clips from customers, from the owner's phone (AnyVan, and Blaze Smith for
   shops).
4. **Plan to real** as a 15th opening move: the business's own sketch or plan turns into the finished thing (Nate
   Herk's architect). It's a move for makers (cakes, events, renovations, cleaning) that none of our sites uses.
5. **Looping film rule**: a background clip uses the same still first and last; a product that opens has a reverse
   clip so scrolling back closes it (Nate Herk).
