# Our inspiration database

Effects and page ideas we have studied, each with a picture, what it does, how
we would build it, and what kind of business it suits. Check here beside
Inspo, Mobbin and 21st before designing any page (build skill, section 0), and, since 29 Nov 2026, Lapa Ninja,
Refero Styles and Fontshare for sites (page rules 3ao.3) and Product Video Examples for moving ads (A29.5).
MotionSites (motionsites.ai, Tzvi 29 Nov 2026) for moving openings and hero sections, browsed by its categories
(Food & drink, Stores & fashion, Travel & hotels, Real estate, Health & wellness...): watch the free previews for how
the opening moves; its prompts and code are paid, so buying a plan is Tzvi's call.
Borrow how a site works, never its look; every idea still passes the page
rules (docs/page-generation-rules.md).

**Adding an effect quickly:** [effects-desktop-phone.md](effects-desktop-phone.md) (6 Dec 2026) lists all 145 effects
and sections studied here, each with its laptop and phone recipe and whether the kit or starter already builds it.

**Start from [by-look.md](by-look.md)** (or `by-look.html`, which filters): every website picture here grouped
by look family (warm editorial, dark studio, giant type...), with 3 to 5 words naming each look and the kinds
of business it suits (rule 3t). Use its words in REFERENCES.md. New site pictures: add their lines to
`by-look.tsv` and run `node scripts/build-inspo-by-look.mjs` (`--check` lists any not yet in it).

**Searching and choosing** (rules 3aq, 29 Nov 2026): `node scripts/inspo-local.mjs all <words>` searches every
note, picture tag, ad record and moving reference here; `inspo-local.mjs <category> <words>` one category's.
`node scripts/unused-looks.mjs <category>` and `unused-moves.mjs <category>` list the looks and the opening moves our
sites of that category have not used yet, with real examples of each (our sites' own: `our-looks.tsv`,
`our-moves.tsv`).

**Collecting more sites** (29 Nov 2026: helpers guessed each site's look from memory and most guesses were wrong,
so the second search for thin looks found mostly more of the common ones). A helper searching for sites:
- names a site's look only from what the gallery itself shows: its style tags (Awwwards, Lapa, siteinspire,
  onepagelove) or its screenshot, written as the tag, never from what the brand is known for;
- searches by the gallery's own style tag for a missing look (e.g. a "brutalist" or "illustration" filter plus the
  category word), not by brand names it remembers;
- prefers small and local businesses over global brands, and says when a list leans on big brands;
- photographs with `node scripts/screen-strip.mjs <url> <out.jpg> 8 --consent`, which declines cookie and age walls
  and closes newsletter and discount boxes first; the look family is then set by a reviewer who sees only the
  picture.

| Date | Source | Notes |
|---|---|---|
| 2 Dec 2026 | Two professional build prompts from Tzvi: Helio & Co (a 3D bottle pinned through four sections) and Melli (a 3D bee that flies section to section) | [prompts/](prompts/README.md): both word for word, how they are written, what we took (glide.js, travel.js swell and idle, rule 3al.4's pose table) |
| 29 Nov 2026 | MotionSites, 247 moving hero sections from its free previews (every design in its business categories, a quarter of the rest) | [motionsites-2026-11-29/](motionsites-2026-11-29/README.md): one sheet per preview (a frame every half second), each with its wow moment, what moves and what the mouse does (`motion.tsv`); five wow moments and four mouse effects for small business sites; looks in by-look |
| 29 Nov 2026 | 543 real business websites, 57 to 76 for each of our eight categories, in many looks, each as one picture of the whole page | [categories-2026-11-29/](categories-2026-11-29/README.md): every site tagged with its look family and words in by-look; the README lists each category's sites by look with their links |
| 25 Nov 2026 | Eight YouTube videos: Blender camera blocking, skills vs agents, "make it better" x100, /dream memory, a tweaks panel, motion-graphics repos (two were already studied 22 Nov) | [videos-2026-11-25/](videos-2026-11-25/README.md): 13 ideas by theme, each marked covered or new, option or universal; proposals wait for Tzvi |
| 20 Nov 2026 | /businesses before, 8 browse pages from Mobbin, and the re-cut preview | [directory-2026-11-20/](directory-2026-11-20/README.md): category bar, rows by category, subcategory chips for shops, one film per row |
| 17 Nov 2026 | Our 8 sites screen by screen, against the anatomy study and 4 YouTube videos | [sameness-2026-11-17/](sameness-2026-11-17/README.md): why every site matched after the opening (starter menu bar, `.sec`, steps, closing band); became page rules 3ad |
| 4 Nov 2026 | Four YouTube videos: inspiration galleries, a flashlight hero, a 3D product site, brand kits | [videos-2026-11-04/](videos-2026-11-04/README.md): product to turn, counted numbers, compare cards, following light, new galleries; proposals wait for Tzvi |
| 2 Nov 2026 | Pinterest ads, about 50 for every category on the site (24 folders, 1,194 ads; plus 8 idea folders, 267 ads, of what the free ad maker can draw) | [pinterest-ads-2026-11-02/](pinterest-ads-2026-11-02/README.md): each ad labelled by idea, how it could be made and how much it stands out; `index.html` filters them. Read before designing any ad |
| 1 Nov 2026 | Seventeen YouTube videos: cinematic websites, realistic AI food, how real food adverts are filmed | [videos-2026-11-01/](videos-2026-11-01/README.md): page rules 3w, a food-shot prompt template, real against fake frames |
| 22 Oct 2026 | Awwwards Sites of the Day by business category: how whole sites are built (page anatomy, not effects) | [awwwards-anatomy-2026-10-22/](awwwards-anatomy-2026-10-22/): food, shops, events-sports-homes, services; the source of rule 3t (each site looks like its category) |
| 22 Oct 2026 | 16 advertising product photos Tzvi sent | [product-shots-2026-10-22/](product-shots-2026-10-22/): the product hero shot (rules section 8) |
| 20 Oct 2026 | Product and order pages Tzvi sent (7 recordings, 9 stills) | [product-pages-2026-10-20/](product-pages-2026-10-20/README.md): 13 techniques and the buying psychology behind them, 17 pictures |
| 21 Oct 2026 | Product films Tzvi liked: Olipop can in its ingredients, an overhead platter build | [product-films-2026-10-21/](product-films-2026-10-21/README.md): the film idea for food openings, 10 stills |
| 21 Oct 2026 | Moto Card (moto-card.com), Awwwards site of the day Tzvi sent | [moto-card-2026-10-21/](moto-card-2026-10-21/README.md): sections that change worlds, pictures carrying the page, rule 3t |
| 18 Oct 2026 | Awwwards food and drink, the 62 newest sites | [awwwards-food-2026-10-18/](awwwards-food-2026-10-18/README.md): 113 effects with pictures, each part ends with picks for Chicken Munch |
| 18 Oct 2026 | Awwwards, every category (170 sites) | [awwwards-categories-2026-10-18/](awwwards-categories-2026-10-18/README.md): 161 effects with pictures |
| 18 Oct 2026 | Five Awwwards Sites of the Day (drone.riotters, butter.video, usavionix, unitedcarriers, seasats) | [awwwards-2026-10-18/](awwwards-2026-10-18/README.md): 21 effects, 25 pictures (2 follow the mouse) |
| 16 Oct 2026 | The finished sites in five YouTube design videos | [../ui-videos/notes/sites-2026-10-16.md](../ui-videos/notes/sites-2026-10-16.md) (page rules 3i) |
| 8 Oct 2026 | Twelve UI videos | [../ui-videos/notes/](../ui-videos/notes/) (page rules 3e) |
| 7 Oct 2026 | 21st.dev pieces rebuilt in plain CSS | the build skill's `examples/effects-library/index.html` |

To add a source: capture it frame by frame (`scripts/inspo-shoot.mjs`, or
`aw-wheel.mjs` for sites that take over the scroll), and `scripts/inspo-mouse.mjs` for effects that follow the mouse, save one picture per
effect in a dated folder here, write its README in the same shape, and add a
row above.
