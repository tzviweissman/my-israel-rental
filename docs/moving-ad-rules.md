# Moving-ad rulebook

Tzvi, 16 Nov 2026: "we should have our own set of rules for moving ads. we should take whats applicable from regular
ads but im sure theres a lot more to moving ads that we can learn."

Written from 130 moving ads kept in the motion library (`docs/inspo/pinterest-ads-2026-11-02/motion/`, open
`index.html`; 29 scored 5) out of about 420 watched: Dribbble and Pinterest animated ads on 16 Nov, then 215 more
regular video ads (CGI and AI product commercials, food, drink, dessert and snack ads) the same evening, and Tzvi's
two references, Kenetik (t01) and Lay's (t02). Codes in brackets are rows in that library. The steps that are
followed are A10.1 to A10.14 in `docs/ad-rules-checklist.md`; `docs/static-ad-rules.md` section 24 points here.

**Every rule says when it applies** (Tzvi, 22 Nov 2026: "make sure we have when phrase in the future", after an
audit of the page rules found 21 "contradictions" of which only 5 were real). A rule names the ads, the part of the
picture or the situation it is for. Before a rule is written it is compared with the rules on the same subject; where
two could seem to clash, each gets a "when" so the maker knows how they combine. Nothing is called a contradiction
until both rules' sources are traced (Tzvi's words, the ads or videos they cite, or the commit that added them): a
true conflict is one real ad that cannot satisfy both. An old line that a newer decision replaced is fixed the same
day.

## What a moving ad keeps from the still-ad rules

All of these apply unchanged, to the whole film and above all to its last frame:

- **Honesty** (static rules 5, 14): nothing invented; every copy of the product matches the real one; a stay shows
  only its own real photos, never a generated room.
- **Their logo, the link and the QR** (20, 8): the last frame carries them, the QR at least 150px and still for over
  3 seconds.
- **The headline** (2, 16, 18): on the last frame, 2 to 6 spoken words that say the offer; five written, then cut.
- **Phone shape** (8): story safe areas, nothing under 30px, readable on its ground, Hebrew and English.
- **The pro look** (13, 15): the product is the hero on a set or a one-colour ground, styled like a shoot.
- **A 5 every time** (19): judged beside the library, the end frame (A10.7) and the movement (A10.8).

What changes: a still ad freezes one moment (A11.4); a moving ad **acts the moment out**. Its picture is not a
layout with things in it, it is one event with a cause, a middle and an end.

## M1. One idea, acted out, chosen by name

Every 5 does one thing to the product, and that thing can be named in a word. Choose it before anything is drawn,
from the library's ideas, and say why it fits this offer:

| The offer | Ideas that fit | Library 5s |
|---|---|---|
| A dish or product made of parts | **build**: the layers drop in one by one; **morph**: the ingredients fly together and become it | n07 (burger), n10 (juice), t01, n01 |
| Flavours or varieties | **tap / swap**: one tap or wipe changes the product and the whole ground's colour | t02, n12, n29 |
| Sizes | **grow / stack**: one item grows step by step, or they stack up, each with its size and price; never the tap | (Tzvi 16 Nov: "the lays style is better for different flavors not as much for different sizes") |
| A sauce, glaze, syrup or drink | **pour, acting on something**: the pour falls through the headline or onto the product and changes it (the word drips, the product gets coated); a pour alone is a 4: every pour-only ad in the library scored 4 (n14, n18, n45, n46, n60) | n03 (a bar rides a chocolate ribbon), Chicken Munch's DRIPPING HOT. (17 Nov 2026) |
| One hero product | **split and re-form**: it breaks apart and comes back whole; **drop**: it lands for a reason | n06 (chocolate), p034 |
| Food that is cooked or served | **chain**: pack to pan to plate, one continuous event | n04 |
| A range or a menu | **swap surroundings**: the product stays put while everything around it changes | n11 |
| A place or a service | **reveal**: a door, a lid or a cover opens onto the real photo; **before and after** on one wipe | d31, p096 |

One idea per ad. Two ideas in eight seconds read as neither (one-cause-one-motion).

## M2. It opens mid-action

Frame one is already moving: the ingredients are already falling, the bag is already landing. Never a logo sting,
never an empty ground that fills in. A chat shows frame one before anyone presses play (A10.2), so frame one is
also an ad. `check-moving-ad.py` fails a video where nothing changes in its first second.

## M3. Everything moves for a reason

A thing falls because it was dropped, splits because it was cut, flips because it was tapped, swirls because it is
poured. Nothing floats about for no reason; nothing slides in from the side just to arrive. The cause can be seen:
a finger, a knife, gravity, a pour (n03: the bar rides a chocolate ribbon).

Before anything is built, write one sentence saying what moves in depth or what causes each beat. The MyIsraelRental
ad's first cut had tiles sliding into slots "just to arrive" and scored 4; its second, where each colour pulse from the
stay swings a ring of real businesses round it in depth, scored 5 (17 Nov 2026).

## M4. The product is big through the action

During the action the product fills at least half the screen's width, centred, sharp. Small products in a busy
scene read as nothing on a phone at feed speed. It is the same product as the still and the listing
(one-look-per-product).

## M5. A change every beat

About one change every half second to a second: a layer lands, the colour flips, the next flavour arrives.
Between changes the product still lives (sways, bobs, turns a little), so the film never stops before its end hold.
`check-moving-ad.py` fails a stall of more than a second before the end.

## M6. Words wait

During the action, at most one big word or one short line per beat, slammed or wiped in on the beat (the flavour's
name, BEAT THE HEAT). The headline, the offer and the foot arrive on the last frame. Everything reads with the sound
off; there is no voice and no paragraph. The name, link and QR are not on screen during the action (a small logo may
stay): with them there from the first frame, L.A. Cholent and American Crust read as posters with an effect (18 Nov
2026). Until the last beat the screen is the product and the action (p107, n06 in the motion library). A word that
names something on screen lands with it, never before it, and anything typed or counted finishes and holds whole for
a moment before the next beat: the sign-up ad's "MOVERS." sat over the chocolate shop for a beat, and its names were
sent half-typed (Tzvi, 1 Dec 2026). Check both on the test frames at each beat's first and last moment.

## M7. One colour world per beat, the whole screen

The ground is one saturated colour taken from the product, the flavour or the brand, edge to edge. When the beat
changes flavour the whole ground changes with it (a circle from the tap, a wipe), never a coloured box in a white
frame.

## M8. It ends whole, on a clean hero frame

The film ends on the product whole and big, on a plain ground, with the headline, name, link, QR and logo, still
for 1.5 to 3.5 seconds (A10.1, A10.3). If the idea broke it apart, it ends re-formed.

The product may keep living while the words hold (18 Nov 2026): the best food ads keep building to their last frame
(d01), and the L.A. Cholent remake lost its 5 by sitting still on a dark ground for 2.8 seconds. Steam drifting off
the bowl, a spoon lifting a bite, a drip still running: one small real motion inside a box the page names as
`window.LIVING = [x0, y0, x1, y1]`, with the headline, foot and QR outside it. `record-moving-ad.mjs` writes the box
into the MP4, and `check-moving-ad.py` then measures the end hold outside it (the words and QR still for 1.5 seconds
or more, the QR over 3).

## M8b. Score the end before the full recording

Draw a few test frames with `record-moving-ad.mjs <folder> <name> '' <t,t,t,7.9>` and score the last one beside the
library (A10.7) before recording all 240 frames. Chicken Munch's first cut scored 4 only because its drips sat behind
the chicken; that was found after a full recording.

## M9. It loops

A GIF and a story loop. The last frame leads back into the first: the same ground colour, or the product in the
same place, so the restart reads as one more beat and not as a jump cut. Best of all, the loop is itself the action:
the cake slice is eaten bite by bite and is whole again (p107), the cup empties popper by popper and refills.

## M10. Real things move as real footage

Steam, a pour, a splash, cheese pulling, a bite: a generated clip of their own product (A10.10), not code. Code
draws the words, the colour wipes, the drops of cut-outs, the logo and the QR.

## M11. Length

6 to 10 seconds (8 is our default). A story told in several scenes (a sign-up, then the result, then the end line) may run to 18 seconds, set with RECORD_LEN; each scene still needs time to be seen (Tzvi, 1 Dec 2026). A GIF has no length limit of its own; the limits are where it is shown: Google
display animations stop at 30 seconds and 150 KB; Facebook, Instagram and WhatsApp turn GIFs into video, so send the
MP4 where a video is taken and keep the GIF (540 wide) for chats.

## M12. The template follows the idea

`node scripts/new-moving-ad.mjs <name> <slug>` for a free idea, `--tap` for flavours or varieties
(`docs/ads/gen/_kit/tap.html`), `--clip` to lay a generated clip under the words. Sizes are not a tap (M1).

## M13. Someone does something to the product (Tzvi, 18 Nov 2026)

In Chicken Munch and American Crust nobody acts: sauce falls, or words appear. The ones people remember have an actor:
a drawn stick man climbs into a real rice bowl and dances (d09), a finger taps the bag to change the flavour (t02). A
hand, a person or a small drawn character living on the real photo does the thing: a doodle sneaks poppers out of the
cup one at a time. Never a generated customer (A5.4). The blueprint names the actor and what it does (A10.15).

## M14. Several shots, not one locked picture (Tzvi, 18 Nov 2026)

L.A. Cholent's eight frames (`docs/ads/la-cholent-moving-frames.jpg`) are one table; only the words change. A product
that is made, cooked or used in steps is shown in two to four shots, each its own picture: the grill, the cheese
melting, the burger landing (d01); pack to pan to plate (n04). For L.A. Cholent: the tub tipped into the pot, steam
under the lid, a full bowl served. Each shot is the same product (one-look-per-product), cut on a beat. One locked
picture is allowed only when the idea is one continuous action in it (a pour, a build, a morph) (A10.16).

When a cut joins two round things (pot to bowl, cup to cup), measure before building, not by eye:
`backend/.venv/Scripts/python scripts/match-shots.py <shot A> <shot B> <sheet.jpg>` finds the rim in each and prints
the transform that puts B's circle on A's at the cut, then B eases to its own place. The sheet shows one circle when
the cut will land. Within 40px and 10% B is used as it is; the cholent's first bowl was 241px off and was remade by eye.

Each shot's look is chosen before any shot is made (A28.1): Chicken Munch's Chanukah ad went drawn first, then 3D. And a
product rebuilt in the generated shots keeps its real label laid over it wherever it holds still (A28.2), fitted
frame by frame with scripts/label-fit.py onto a plain panel the still was asked to draw (A28.3).

## M15. A story flows, shot into shot (Tzvi, 23 Nov 2026)

"Each scene isnt connected to the next, it needs to flow like a story ... it just is jumping around." The first American
Crust Chanukah film cut from the jars to the pack in his hands to an oven no one had seen to a different room, and the
bagels were never seen coming out of anything. The Chicken Munch Chanukah film flows, and is the model: one place, one
hero, and every shot starts where the last one left off.

- **One place and one line of action.** The shots stay in one set, lit the same, and the hero carries the action from
  shot to shot (he holds the jug, then turns to the table, then walks out with what he chose). No shot jumps to a new
  room, object or person that was not set up in an earlier shot.
- **Each cut is caused.** The last moment of a shot leads into the next: he turns, and we see what he turned to; he
  throws, and he walks on. Write the story as one sentence per shot, joined by "and then", before any picture; a shot
  that needs "meanwhile" or "suddenly, elsewhere" is cut or set up earlier.
- **The payoff comes from inside the story.** What we end on (food on the table, the product in his hands) has been seen
  before it is used: the box on the table before he picks it up, the bagels on the table before they are eaten.
- **A choice is shown, in words.** When the idea is a decision, we see him weigh it for at least 2.5 seconds: a comic
  thought cloud with words that ask the question ("Hmm... the oil or the bagels?"), then its answer ("Bagels!"),
  then he acts on it and holds what he chose. Pictures alone in the bubble did not read as a decision, and 1.6 seconds
  was too short to notice (Tzvi, 23 Nov 2026: "it should be a normal thought bubble with words").
- **The same shots carry a new business.** A story that works is kept and re-cast with the next business's product,
  remaking only the shots their product is in (American Crust's film reused Chicken Munch's search, glow and toss).

Checked by eye on the test frames before the full recording: lay the shots side by side and read them as one sentence
(A10.17). Then, before the film is shown to anyone, watch the whole recording as a contact sheet, two frames a second,
plus close-ups of the product wherever it shows, and fix what is seen first. The American Crust film was sent with its
label pasted on flat and the drawn label showing under it, which one look at the sheet showed (Tzvi, 23 Nov 2026:
"before you show me the video you should watch it").
