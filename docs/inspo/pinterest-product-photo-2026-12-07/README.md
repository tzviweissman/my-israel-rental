# Pinterest: how premium product photos are set up (7 Dec 2026)

Tzvi: "look through pinterest for inspo and learn what is the best way to show a product photo". It came out of the
Boxed Israel build, where the judges kept marking the box photos down as flat.

**Searches (Pinterest, signed in):**
- "luxury gift box product photography": 50 pins
- "bakery box product photography natural light": 50 pins
- "product photography set design monochrome props": 44 pins
- "editorial product photography hard light shadows": 36 pins

That is 180 pins. Eight were diagrams or ad text and are left out, so 172 were tagged. The tags are in `tags.txt`
and the pin files in `pins-<search>.txt`, in search order, so the count can be run again. Every number below comes
from that count, not from eyeballing.

A ninth search, "premium food product photography styling", came back almost all ads (food flying in the air,
headlines). Those are covered by `pinterest-ads-2026-11-02`, so it is not counted here.

`best-of.jpg` shows the 25 kept pins with their names. `applied-boxed-israel-classic.jpg` is the study put to use
on a real box.

## What the count says

| Tag | All 172 | Box pins (gift + bakery, 96) | Set and light pins (76) |
|---|---|---|---|
| Three-quarter view from above | 70 | **64** | 6 |
| Eye level | 89 | 24 | 65 |
| Straight down (overhead) | 13 | **8** | 5 |
| Box shown open, contents visible | 49 | **49** | 0 |
| Tone-on-tone set (ground, wall and props in one colour family) | 64 | 35 | 29 |
| Light with a shape (sun beam, window or leaf shadow, spotlight) | 60 | 15 | 45 |
| Props from the product's own world (ribbon, flour, flowers, coffee) | 41 | 29 | 12 |
| Hand in the frame | 19 | 18 | 1 |
| Raised on a plinth, stone or block | 34 | 4 | 30 |
| Dark ground | 49 | 12 | 37 |

How to read it: the light search was a search *for* shaped light, so its 30 of 34 says nothing about how common
the look is. What it does show is what that look is made of.

## The best way to show a product (what to do, in order)

1. **A box is shown open, from three-quarter above.** 49 of the 96 box pins show the box open. 41 of those 49 are
   from three-quarter above, and only 6 are overhead. Overhead is 8 of 96 box pins in all. The lid stands open
   behind the box, so you see the box's shape *and* what is in it. An overhead photo of a box (Boxed Israel's own)
   is the exception, not the norm.
2. **One colour for everything but the product.** Ground, back wall, block and props share one colour family
   (35 of 96 box pins, 29 of 76 set pins), and the product is the only contrast. It reads as designed, not as a
   table that happened to be there. For a shop, use its brand colour.
3. **Give the light a shape.** A sun beam, the pattern of a window, or leaf shadows on the wall and ground. In the
   best box pins (`box-white-open-window-shadow`, `bakery-window-pattern-shadow-hands`, `box-open-roses-window-light`)
   this is what makes a plain box look premium. Soft even light is what "flat" means. Keep the shadows warm-lit
   and soft-edged for food, not hard black.
4. **Raise it on something, sometimes.** Plinths, stone and blocks are a perfume and skincare convention (30 of 76
   set pins) and rare for boxes (4 of 96). For a box, a low wide block in the set colour is enough. Stepped plinths
   belong to bottles and jars.
5. **A few props from its own world, or a hand.** Props show up in 29 of 96 box pins and a hand in 18. A hand lifting
   one piece out (`bakery-hand-lifts-croissant-warm-light`, `bakery-green-box-hand-lifts-pastry`) is the most
   appetising box shot of all. Follow each brand's rules: Boxed Israel's BRAND.md allows no props outside the box
   and no hands unless named, so its shots use only the set and the light.
6. **Dark grounds are for perfume, not food boxes.** They are 37 of 76 set pins but 12 of 96 box pins. Our design
   bans already rule out food on dark slate.

## Applied

`applied-boxed-israel-classic.jpg` shows Boxed Israel's Classic box. It was made from the saved item
`boxed-israel/classic-angled` (`docs/products/boxed-israel.json`), applying points 1, 2, 3 and 4 above:

- it is open and seen from three-quarter above;
- everything around it is in her sky blue (#89B3C1);
- arched window panes of sun fall across the wall;
- it rests on a low blue block.

The picture cost 0.64 credits, and its verdict is kept. The earlier tries that day, from her overhead photo,
stood the box on its side. That is why `docs/products/README.md` now says: make the angle first, then style it.

This is for new sites and new photos, as an option. Under our rules, sites already approved are not changed.
