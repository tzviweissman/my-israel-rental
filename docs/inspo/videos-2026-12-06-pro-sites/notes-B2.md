# B2 typography notes (4 videos). [F] = seen on a frame, [N] = narration only.

## Kole Jain 7sUUzOCv47U "Mathematically Perfect Typography"
- 1 font fine, 2 normal (display+sans, or sans+serif; handwritten may replace display), 3 "pushing it", 4 "asking for problems"; never display/handwritten for small paragraph text [F 3:07-4:27; N]. His own portfolio uses 3: display Fjalla One, sans Axiforma, serif Courier Prime for captions only [F 4:06-4:24].
- Weight and colour trade off for hierarchy; avoid ultra-bold/ultra-thin for regular text; text opacity 100% or 40-70% [N 5:11]. Ensure steps are visibly different.
- Hierarchy method: list text elements; the big heading already wins, so leave it at normal weight/full opacity; make subheads bold so they scan; body stays 100% opacity [N 5:31-6:34].
- Scale: golden ratio 1.62 too steep (16px base gives 110px at 4 heading steps); use sqrt = 1.27 (or cube root ~1.17 for dense UI/mobile) [N 8:40-9:20]. Frame shows an example H1 30 Bold / H2 25 Semibold / H3 20 Medium / P 12 Regular [F 8:40 B2-kole-scale] (those numbers are not exactly 1.27 steps: discount as illustration).
- Fluid type, no breakpoints: font-size: calc(65px + (140 - 65) * (100vw - 320px) / (1920 - 320)), clamped with min()/max() [F 10:40 B2-kole-clamp]. Uses 320 and 1920 as screen bounds [N 10:24].
- Line height: body ~150%, headings 110-130%; smaller text or longer lines need more, big text less [N 11:46-12:04].
- Letter spacing: larger text proportionally tighter, smaller looser [N 2:25] (no numbers).
- Discount: Fibonacci/golden-ratio story is decoration; Comic Sans jokes; he admits he eyeballed pages before.

## Sajid 9-oefwZ6Z74 "The 80% of UI Design"
- Hierarchy needs size, colour AND spacing (proximity) to group/separate; title bigger and bolder, then de-emphasise others by lowering lightness [N 1:02-2:47].
- On black UI: title white (100% lightness), secondary text 60% lightness is the "sweet spot" [N 2:47]; card 10-20% L; light title 90%, group 70% [N 5:57-6:18].
- A whole UI can be 14px or 16px base, regular weight, 100% lightness, with only +-2px steps; YouTube page is all 14px except title and channel name [N 8:23-9:03]. Three sizes plus weight and colour build any UI [N 8:01].
- Define type as variables: --h1: bold 1.125rem/1em var(--ff) [F 9:46 B2-sajid-vars]; use rem so users can scale; line-height acts as the gap below text (no margin) [N 9:43].
- Style for visual hierarchy, not tag: not every h1 same style [N 10:07]. Bold too harsh at big sizes: bring weight down [N 10:48].
- Use HSL, light mode = 100 minus L [N 11:09]. Discount: ad, colour tooling, UI-app (dark dashboard) context.

## Web Design Lab ScmLC7Zr-Io "8 Typography Rules"
- 1-2 fonts: one for headings, one for body; vary weight within family [N 3:28]. Sans fits business/service and long text; serif for tradition, banks, jewelry, fashion; serif in headings for accent [N 1:23-2:47].
- Display fonts only at large sizes; light/decorative ones blur small. Named: Playfair Display (blogs, magazines, premium), Bebas Neue (bold event/landing headlines) [N 3:08]. Script, slab, mono rare.
- Base rem 16 or 18px; 3rem = 48px; set all sizes in rem [N 3:49-4:31].
- Weights 100-900; headings 500-900 [N 4:51-5:51].
- Line height: as size grows, it shrinks; headings as tight as 1.0, small text up to 2; their editor default 1.6 [N 5:11].
- Letter spacing: bigger font, tighter [N 5:31] (no numbers). Left-align by default [N 6:11].
- Discount: sponsor tool (Nicepage), "artistic fonts only for weddings", "playful for children" (stereotypes).

## By Huy rLTvSiKt0vk "No BS guide"
- Four settings: weight, size, leading, tracking [F 1:54]. Choose font with many weights.
- Leading: body 120-150%, headings 85-100% [F 2:42, N 2:22]. Tracking: body -1% to 0%, headings -3% to -5% (frame says -3~-5; narration said 3% or 5%) [F 3:00-3:06]. "Depends on the font."
- Type scale shown: H1 128px/8rem, H2 48px/3rem, 24px/1.5rem, body 16px/1rem (a frame label also reads ~56/3.5rem) [F 5:00-5:12 B2-huy-typescale]. Use typescale.com [N 2:22].
- 3-5 font sizes for a whole project, big steps between them (size contrast) [N 4:50].
- Contrast: check with the a11y contrast plugin or dev tools [N 4:08].
- Centre alignment: headings max 2-3 lines; body max 3 lines. Right-align only for very short text. Left 90% of time [N 6:56-7:58].
- Pairs: Editorial New, Gambarino, Instrument Serif (serif); Overused Grotesk (sans) [F 1:06-1:24]. Fonts: Fontshare, Google Fonts, Uncut.wtf; premium Pangram Pangram, S-S Type faces.
- Discount: Mobbin sponsor; "left vs right" quiz is taste.

## NEW for us (not in the known list)
1. Line height by role: body 120-150% (Huy, Kole 150), headings 85-100% (Huy) / 110-130% (Kole) / down to 1.0 (WDL); 3 of 4. Ours: not stated in the brief of numbers, check starter CSS: if body is below 1.5 for Hebrew, raise (Hebrew needs the high end; none of the 4 mention Hebrew, my inference).
2. Heading tracking -3% to -5% already known at big sizes; NEW: body -1% to 0% (Huy only, 1 of 4); tracking tightens with size (Kole, WDL, Huy = 3 of 4). Hebrew has no tight tracking for letters: apply only to Latin (my inference, not in videos).
3. Body text colour opacity: 100% for main, 40-70% / 60% lightness for secondary (Kole, Sajid = 2). Ours: check secondary colour contrast >=4.5:1 (Huy 1 of 4 says test it).
4. Hierarchy needs weight and colour, not only size; a UI can run on 3 sizes (Sajid) and 3-5 sizes per project (Huy) -- we have ~10 (known cap), so ours is looser than Huy's 3-5; 2 of 4 push fewer.
5. Fluid size formula calc(min + (max-min)*(100vw-320px)/(1920-320)) with min/max clamp (Kole, 1 of 4). Ours uses ranges like 34-52, 42-76 and opening 51-136: already fluid, same idea (assumed clamp()).
6. Alternate ratio: 1.27 (sqrt golden) or 1.17 for dense; Huy example 128/48/24/16 is much steeper. Ours steps 15,18,21,26,... ~1.17-1.25: meets the gentler ratio (Kole 1 of 4).
7. Big bold headings feel harsh: lower weight as size rises (Sajid, plus Kole "avoid extremes") = 2. 
8. Centre alignment: headings max 2-3 lines, body max 3 lines (Huy 1; WDL says left default). Relevant for bakery/restaurant centred blurbs.
9. rem not px so user scaling works (Sajid, WDL = 2). Ours already rem (body 1.125rem).
10. Display fonts only large, never small paragraph text (Kole, WDL = 2); small caption font may be a third (Kole).
