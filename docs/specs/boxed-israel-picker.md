# Boxed Israel, section `#find`: the stone arc picker

## 0. Brief
Replace the map in `#find` with one pinned stage. An arc of Jerusalem stone hangs from the top of the screen; the seven boxes sit on it, seen from above. The chosen box is large at the bottom of the arc, its two neighbours are half size at the arc's ends. Scrolling turns the arc one box at a time; at each turn a circle of the next box's ground colour grows from behind the centre box and carries that box's giant name with it. The last box is the Classic on apricot; deep blue then grows out from around it and is the next section.
Signature idea: the whole screen changes colour out of the box you just picked.
Fidelity: build exactly this. No zone words, no pins, no axis labels, no small label above the heading, no numbers on the pips, no badges.
For the main session to rule on: BRAND.md bans "one colour panel per product". This is one stage whose ground changes (pale tints, no stacked panels); the brief asks for it.

Sources: arc, centre and neighbours, props, small label with a button = Gelato Lab. Circle of the next colour from behind the product = Crunch Loops. Giant word behind the product = Blendy. Click a neighbour to bring it to the centre, tilt away from centre = Stride protein bars. Exit flood = Boba Pour and README "Flood" plus "Carry" (the Classic stays and becomes `#inside`'s box).

## 1. Order, pictures, grounds
Order on the arc is fixed, index i = 0..6. The Classic is last so it is the centre box when the section ends. Ink is `#1E3A46`. The giant word colour is the ground mixed with 10% ink (decorative, `aria-hidden`).

| i | Box, price | Contents (verbatim) | Giant word | Ground | Ink on ground | Word colour | From |
|---|---|---|---|---|---|---|---|
| 0 | Basic Box $32 | 2 Cinnamon Buns with Cream Cheese Frosting and 2 Iced Coffees | Basic | `#F7F1E8` | 10.69:1 | `#E1DFD8` | brand cream, iced coffee milk |
| 1 | Variety Box $42 | 2 Cinnamon Buns with Cream Cheese Frosting, 2 Jumbo Muffins and 2 Iced Coffees | Variety | `#DDEBEF` | 9.84:1 | `#CAD9DE` | their sky, paled |
| 2 | Small Muffin Box $32 | 4 Jumbo Muffins, 1 Iced Coffee | Muffin | `#EFE4D6` | 9.57:1 | `#DAD3C8` | muffin crumb |
| 3 | Chocolate Babka $26 | (no line) | Babka | `#E4CDB4` | 7.83:1 | `#D0BEA9` | babka streusel |
| 4 | Family Box $51 | 1 Chocolate Babka, 2 Jumbo Muffins, Iced Coffee, Orange Juice and a Smoothie | Family | `#F6E2A9` | 9.36:1 | `#E0D19F` | orange juice |
| 5 | Deluxe Box $65 | Cinnamon Bun with Cream Cheese Frosting, Biscotti, Onion Soup, Ziti, Garlic Knots, Orange Juice, Smoothie and Iced Coffee | Deluxe | `#F4C89A` | 7.76:1 | `#DFBA92` | ziti, apricot paled |
| 6 | Classic Box $45 | Cinnamon Bun with Cream Cheese Frosting, Onion Soup, Garlic Knots, Orange Juice and Iced Coffee | Classic | `#F2A65A` | 5.93:1 | `#DD9B58` | brand apricot |

All words on every ground are ink (never soft `#56707B`). The button is deep `#2C5868` with white words (7.77:1); deep against the grounds is 6.92 to 3.84:1 (lowest on apricot, still above 3:1).

Pictures, all in `gen/board/img/`, each cropped tight to the box's outer edge, 6 px radius, natural shape kept (S below is the longer side):
- Basic: `p02-relit-box.jpg` (735x728), whole.
- Variety: `p05.jpg` (506x900), crop about x 12% to 90%, y 26% to 69% (the white box only; the script title and the B are cut away). The crop is about 395 px wide: upsample 2x with Pillow Lanczos. If it looks soft at 340 px on a 2x screen, a paid upscale is PAID item 2.
- Small Muffin: no top-down box exists (`p06.jpg` is a flyer with words and the price printed on it). PAID item 1 below. Until approved: `p06.jpg` whole, 1:1.
- Chocolate Babka: `p08.jpg` (675x900), crop the square x 0 to 675, y 120 to 795. It is loaves on white, not a box; that is true to the item.
- Family: `p07-relit-box.jpg` (760x751), whole.
- Deluxe: `p04.jpg` (900x659), crop about x 1% to 93%, y 3% to 92% (the kraft box; the thumb on its right rim stays, the wrist is cut). Landscape, about 4:3.
- Classic: `p03-relit-box.jpg` (670x675), whole. It must be the same file `#inside` shows at its start; if `#inside` uses another crop of p03, use that one in both.
- Stone arc: `d-empty-wide.jpg` (1280x720), code-masked to a ring (section 3). No picture is generated for it.
- Leaf sprigs: code-drawn SVG (section 3), the liner paper's leaves.

## 2. Fonts
Already loaded: Urbanist 300/400/600/800, Allura 400. Under `[dir="rtl"]` follow BRAND.md (script word dropped).

## 3. Elements and coordinates
Stage: `position:sticky; top:0; height:100vh` (`100dvh` on phones), `overflow:hidden`. Coordinates are in the design frame, measured from the viewport's top left; scale positions and sizes by `min(W/1440, H/900)` on laptops and `W/390` on phones, around the stage's top centre. The banner and menu bar cover y 0 to 96 (laptop) and 0 to 92 (phone).

z order, low to high: ground layers 0, giant word (inside each ground layer) 1, stone ring 2, sprigs 2, neighbour boxes 3, text and controls 4, flood 5, apricot disc 6, centre box 7.

| Element | Laptop 1440x900 | Phone 390x844 | Style |
|---|---|---|---|
| Ring centre C, radius R to band middle, band width | C (760, 60), R 380, band 110 | C (195, 60), R 300, band 80 | a square div of side 2R+band centred on C; `background:url(d-empty-wide.jpg) center/cover`; `mask: radial-gradient(circle, transparent 0 calc(R - band/2), #000 calc(R - band/2 + 1px) calc(R + band/2), transparent calc(R + band/2 + 1px))`; wrapper `filter: drop-shadow(0 10px 16px rgba(30,58,70,.18))`; a `::after` with the same mask and `radial-gradient(circle, rgba(30,58,70,.18) calc(R - band/2), transparent calc(R - band/2 + 14px))` for the inner lip |
| Centre box | centre (760, 440), S 340 | centre (195, 360), S 230 | `box-shadow: 0 18px 30px rgba(30,58,70,.22)` |
| Neighbours (angle +/- step) | step 52 deg: centres (461, 294) and (1059, 294), S 170 | step 44 deg: centres (-13, 276) and (403, 276), S 120, so a 47 px sliver shows at each edge | `box-shadow: 0 8px 14px rgba(30,58,70,.16)`; each is a `<button>` |
| Giant word | centred (760, 440); font-size set per word so it is 900 px wide, capped at 300 px | centred (195, 360); 370 px wide, capped at 150 px | Urbanist 800, line-height .8, tracking -.04em, word colour from the table; the box covers its middle letters |
| Heading `h2#find-h` "Pick what they / love." | left 150, top 572, two lines | left 20, top 108, one line | Urbanist 300, 56 px / 1.08 (phone 30 px / 1.2), tracking -.01em, ink; "love." in Allura 400 at 1.25em |
| Controls: prev, 7 pips, next | left 150, top 760 | left 20, top 764 | arrows: lucide ChevronLeft / ChevronRight, 44x44 hit area, 1.5 px ink stroke, no fill; pips: 8 px circles, 12 px gap, ink at 30%, the current one ink at 100% and 24x8 px with 4 px radius |
| Label: name | left 990, top 572, width 300 | left 20, top 496, width 350 | Urbanist 600, 30 px / 1.2 (phone 24 px), ink |
| Label: contents | top 620, fixed height 96 (4 lines) | top 530, fixed height 88 | Urbanist 400, 16 px / 24 px (phone 15 / 22), ink |
| Label: price | top 728 | top 628 | Urbanist 600, 22 px (phone 20 px), ink |
| Button "Send this box" | left 990, top 772, 48 px high, padding 0 24 px | left 20, top 666, 48 px high | deep fill, white Urbanist 600 16 px, 6 px radius; keeps the current `#find` button's handler and data attributes unchanged |
| Sprigs (4) | A (236, 250) -24 deg; B (1270, 236) 18 deg; C (1340, 520) -8 deg; D (700, 720) 30 deg; each 96 px long | A (40, 190) -24 deg; B (350, 200) 18 deg only; 64 px | `stroke:#1E3A46; stroke-opacity:.28; stroke-width:1.5; fill:none` |

Sprig, verbatim: `<svg viewBox="0 0 96 40"><path d="M2 36C30 30 62 20 94 4M22 31c-2-9 3-15 10-17 1 8-3 14-10 17zM40 25c7 3 15 1 19-5-7-3-15-1-19 5zM54 19c-2-8 2-14 9-16 1 8-2 13-9 16zM70 13c6 3 13 2 17-3-6-3-13-2-17 3z"/></svg>`

Nothing sits left of x 150 on laptops (the ring's leftmost point is x 325).

## 4. Scroll model
`v` = viewport height. `s` = (scroll past the moment the stage pins) / v.

| | Laptop | Phone |
|---|---|---|
| Section height | 560vh | 485vh |
| Basic holds | s 0 to 0.25 | same |
| Turn k (box k to k+1), k = 0..5 | s from 0.25 + 0.55k to 0.25 + 0.55(k+1) | 0.25 + 0.45k to 0.25 + 0.45(k+1) |
| Classic holds | 3.55 to 3.80 | 2.95 to 3.15 |
| Flood | 3.80 to 4.60 | 3.15 to 3.85 |

Inside turn k: `u` = fraction of that range; `t = smoothstep(clamp((u - 0.30) / 0.70, 0, 1))` with `smoothstep(x) = x*x*(3 - 2x)`. So the first 30% of every turn nothing moves (the rest state). Float index `f = k + t`.

Per frame (one `requestAnimationFrame` per scroll event, passive listener), for each box i:
1. `a = (i - f) * step` degrees (0 = bottom of the arc).
2. centre = `C + R * (sin a, cos a)`.
3. size = `S_centre * lerp(1, 0.5, min(1, |a| / step))`.
4. tilt = `a * 0.3` degrees (a neighbour leans 15.6 deg on a laptop, the centre box is level).
5. opacity = 1 while `|a| <= step`, then linear to 0 at `|a| = step + 28`; `visibility:hidden` and `tabindex=-1` at 0.
6. shadow and z switch from neighbour to centre at `|a| < step / 2`.
The stone ring rotates by `-f * step` about C (312 deg in total on a laptop), so the stone visibly turns under the boxes.

Ground: seven stacked layers, each its ground colour with its giant word. Layer k+1 has `clip-path: circle(r at cx cy)` at the centre slot, `r = t * Rmax`, `Rmax = hypot(max(cx, W - cx), max(cy, H - cy))` (888 px in the laptop frame, 523 px in the phone frame). Layers above k+1 have r = 0, layers up to k are full. Scrolling back reverses it.

Label: the name and contents fade out and up over t 0 to 0.5 (opacity 1 to 0, translateY 0 to -12 px) and the next fade in over t 0.5 to 1 (opacity 0 to 1, translateY 12 px to 0). The price text and the button's data swap at t = 0.5 with no transition; the price and the button never move, fade or count. The pips update at t = 0.5.

Sprigs: `translateX(-f * 14px * d) rotate(base + f * 4deg * d)`, d = 1, -0.6, 0.8, -1.2 for A to D.

Settle: 160 ms after the last scroll event, if 0 < t < 1 and not in the flood, `scrollTo` the nearer rest (start of turn k if t < 0.5, start of turn k+1 otherwise), `behavior:'smooth'`. Cancel on any new scroll, wheel or touch.

## 5. What the visitor can do
- Scroll: as above.
- Click or tap a neighbour, a pip or an arrow: `scrollTo` that box's rest position `pinStart + (0.25 + stepLen * i) * v`, smooth. Prev is disabled (ink 30%) on Basic, next on Classic.
- Hover a neighbour (laptop): translateY -6 px and scale 1.04, 300 ms `cubic-bezier(.2,.7,.2,1)`; cursor pointer. The centre box does not react.
- Phone swipe on the stage: if `|dx| > 40` and `|dx| > 1.5 * |dy|`, go to the next (swipe left) or previous box.
- Keyboard: the stage is `role="group" aria-roledescription="carousel" aria-label="The seven boxes"`. Left and Right arrow keys while focus is inside go to the previous or next box. Tab order: prev, pips, next, visible neighbours, Send this box. Focus ring: 2 px ink, 3 px offset. A visually hidden `aria-live="polite"` line says, for example, "Classic Box, $45, 7 of 7" when a box settles. Neighbour buttons are labelled "Show the Variety Box"; pips "Variety Box".

## 6. How it arrives
The section before ends in cream `#F7F1E8`; ground layer 0 is the same `#F7F1E8`, flat, so the joint has no edge. Keep the page's existing overlap (`margin-top:-100vh`, lower z) so the stage waits under the dawn and is uncovered by it. While it is uncovered, `e` = 0 (the stage's top at the bottom of the viewport) to 1 (pinned): the ring and all boxes start turned by `+2 * step * (1 - smoothstep(e))`, so the boxes ride in along the arc from the right and the Basic lands in the centre exactly as the stage pins; ring and box opacity go 0 to 1 over e 0.2 to 0.7; the giant word "Basic" is there from e = 0, so no screen is blank. The heading, label and controls enter once when e passes 0.6: opacity 0 to 1 and translateY 16 px to 0, 700 ms, `cubic-bezier(.2,.7,.2,1)`, delays 0, 120 and 240 ms.

## 7. How it leaves
At s = 3.80 (phone 3.15) the Classic is the centre box on apricot. `g = clamp((s - floodStart) / floodLen, 0, 1)`, floodLen 0.80 (phone 0.70).
- The apricot disc (z 6, `#F2A65A`, centred on the box, radius r0) is in place from the start of the flood. It is the ground's own colour, so it cannot be seen until the blue passes around it.
- The flood is the existing `.flood` span (`--fr`, `--fx`, `--fy`), deep `#2C5868`, centred on the box: `--fr = r0 + (Rmax - r0) * g`. Laptop: r0 215 px, Rmax 857 px, so the radius grows 0.89 px per px scrolled (642 px over 720 px). Phone: r0 150 px, Rmax 550 px, 0.68 px per px (400 px over 591 px). The blue first shows as a thin ring at the disc's edge, then swallows the neighbours, the stone, the heading and the label as its edge reaches them. Nothing fades by itself.
- The Classic and its disc travel with g, linearly, to where `#inside` shows them at its start. From the 1 Dec frames that is about centre (720, 464), S 380 on a laptop and centre (195, 330), S 250 on a phone; r0 is `#inside`'s disc radius. Read all three from `#inside`'s own CSS, do not trust these estimates.
- At g = 1 the screen is deep blue, apricot disc, Classic box: `#inside`'s first frame. Keep `#inside` waiting underneath as it does now. Remove the old flood anchor (the Classic's map pin) so there is one flood only.
- From g > 0 the controls are `inert`.

## 8. Reduced motion
No pin; the section is `min-height:100vh`, auto height. The same layout at rest on Basic. Arrows, pips, neighbours and keys change the box at once: ground colour, word, pictures and label swap with no circle, no turn, no fade. No settle, no sprig drift, no arrival turn, no flood: the section ends on its current ground and `#inside` begins deep blue below it.

## 9. PAID (ask the owner first; price from `hf.py`'s estimate, product `boxed-israel/small-muffin-box`)
1. Small Muffin Box from above, needed. References: `p07.jpg` (box, liner, muffins), `p02.jpg` (bottle), `p06.jpg` (the four muffins). Prompt: "Straight overhead photograph of an open square white gift box lined with white paper printed with thin grey-green botanical leaves. Inside: four jumbo muffins in brown tulip papers in a two by two block on the left, the same muffins as in the reference flyer, and one clear plastic bottle of iced coffee with a white cap lying on its side on the right. Flat dusty sky blue surface #89B3C1, soft daylight from the upper left. No text, no logos, no hands, no other props. Square 1:1." Then crop tight to the box.
2. Only if the Variety crop looks soft after the free 2x upsample: a paid upscale of that crop to 800 px.
3. Only if the masked ring reads as a flat sticker on a test frame: "Top-down photograph of a ring-shaped ledge of pale Jerusalem limestone, 110 mm wide band, chiselled surface, soft daylight from the upper left, on a plain white ground, nothing else", cut out and used as the ring.

## 10. Acceptance
Laptop 1440x900:
- Scrolling down from Chanukah, cream never meets a line or a blank screen: the word "Basic" and the stone arc are already there, and boxes ride in along the arc from the right.
- At rest: one large box bottom centre, two half-size leaning boxes on the arc's ends, a giant pale word behind the large box, the heading lower left, the name, contents, price and button lower right. Nothing left of x 150.
- Each scroll step: the stone turns, the next box swings down to the centre and grows, a circle of new colour opens from behind it and shows the new word. Seven colours in all, ending on apricot with the Classic.
- The price and the button stay in exactly the same spot for all seven boxes and never fade or count.
- Clicking a neighbour, a pip or an arrow, or pressing Left or Right, brings that box to the centre; Send this box adds the centred box.
- After the Classic: a deep blue ring appears around the box, grows over everything, and the Classic on its apricot disc is left on deep blue with no jump as "Open it up." begins.
- Scrolling back up undoes every step in reverse.
Phone 390x844:
- Heading on one line at the top; the centre box 230 px wide; slivers of the neighbours at both screen edges; name, contents, price and button below, button at the same height for every box; arrows and pips at the bottom.
- No sideways scroll; a sideways swipe changes the box; tapping a sliver brings it to the centre.
- The same seven colours, the same blue ending.
Both: every word is ink on its ground at 5.93:1 or better; with reduced motion nothing moves and all seven boxes can still be chosen and sent.
