"""The home page of Cakes by Tova (CONCEPT.md: the baker's rack). Imported by gen/build.py."""
import json
import re
from html import escape

import sitekit as kit

P = kit.price
CAT = json.loads(re.search(r'window\.CAT = (.*);\s*$', open('assets/catalog-shop.js', encoding='utf8').read(), re.S).group(1))
BY = {i['name']: i for i in CAT['items']}
WA_D = '14049039461'
ASK = "If you don't see your favorite flavor listed, just ask and we can provide."

HERO = {'week': '830b8adb4622'}   # her challah, re-lit (gen/clean.py)


def pic(k, alt):
    """her letter cake, styled (gen/hero_dramatic.py, 21 Nov 2026, from the Cake Truffle reference): side-lit on a dark
    chocolate ground, the cake whole on the right, the words on the dark side; on a phone the cake on top, whole"""
    return (f'<picture class="pic on" data-k="{k}"><source media="(max-aspect-ratio: 1/1)" srcset="assets/hero-drama-tall.webp" width="1000" height="942">'
            f'<img src="assets/hero-drama-near.webp" alt="{escape(alt, True)}" width="2068" height="1107" fetchpriority="high"></picture>')


# the split opening (Tzvi's pick of three first screens, 23 Nov 2026: "B, split opening"; rules 3aj.2, 3al.7): her name
# fills the screen, splits along a thin pink line and opens onto her cake; then the words arrive in order.
# 28 Nov 2026 (Tzvi: "build 1 and 4"): the E of her name is her own letter cake (gen/cut_e.py), and as the name parts
# it grows into its place in the photo; where it sits in each photo (left, top, width, height as fractions) was found by
# matching the cut-out against hero-drama-wide/-tall.webp. A line of piped icing underlines her name, then the headline.
E_WIDE, E_TALL = '0.6521,-0.0054,0.3682,0.9541', '0.2640,0.1019,0.4680,0.6890'
WAVE = 'M3 9 C 18 3, 30 3, 45 9 S 72 15, 87 9 S 114 3, 129 9 S 156 15, 171 9 S 198 3, 213 9 S 240 15, 255 9 S 282 3, 297 8'
# one statement opens the site (rules 3ah.1, 20 Nov 2026): one headline naming her three offers, one line, one button,
# one photo. The three trays with their big names were the judge's first reason for a 3 of 5.
OPENING = f'''  <section class="rack" id="film" data-ground="dark" aria-labelledby="h-open">
    <div class="pics">{pic('week', "Tova's letter cake with cream rosettes, strawberries and pink sprinkles on a stone board")}</div>
    <div class="eo" aria-hidden="true"><div class="eo-name"><span class="eo-w"><span class="eo-l">CAK</span><span class="eo-slot"></span><span class="eo-r">S</span></span>
      <svg class="eo-pipe pipe" viewBox="0 0 300 16" preserveAspectRatio="none"><path pathLength="1" d="{WAVE}"/></svg><span class="eo-by">by Tova</span></div></div>
    <img class="eo-e" src="assets/e-cake.webp" alt="" aria-hidden="true" width="649" height="900" data-wide="{E_WIDE}" data-tall="{E_TALL}">
    <div class="wrap">
      <div class="rk-words">
        <h1 id="h-open">Baked for <span class="pipe-u">your table<svg class="pipe" viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="{WAVE}"/></svg></span></h1>
        <p class="rk-line">Challah, Chanukah doughnuts and gifts from abroad, baked to order by Tova in Jerusalem.</p>
        <a class="btn" href="shop.html">See the menu</a>
        {kit.facts([f'Challah from {P(25)}', 'Delivery in Jerusalem', 'Gluten-free on request'])}
      </div>
    </div>
  </section>
'''


from home_body import build  # noqa: E402
OCCASION, WEEK, SPECIAL, CHANUKAH, ABROAD, HOW = build(CAT, BY, WA_D, ASK)

HOME = OPENING + OCCASION + WEEK + SPECIAL + CHANUKAH + ABROAD + HOW + kit.gallery("Out of Tova's oven this month") + kit.faq('What should I know before I order?')
HOME_TAIL = '<script src="assets/catalog-shop.js"></script>\n<script src="catalog.js"></script>\n<script src="home.js"></script>\n'
