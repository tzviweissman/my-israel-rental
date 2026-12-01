"""Cakes by Tova: her three listings as one site. Home, Shop (weekly menu and Chanukah, shekels), Send a gift (from
abroad, dollars), Contact. Run from the build folder: python gen/catalog.py && python gen/build.py
Words are hers: src/record.json (three listings) and her flyers p02 and p09. Questions open: OWNER-QUESTIONS.md."""
import json
import re
import sys

sys.path.insert(0, '../../starter')
sys.path.insert(0, 'gen')
sys.stdout.reconfigure(encoding='utf-8')
import sitekit as kit  # noqa: E402


def load(name):
    return json.loads(re.search(r'window\.CAT = (.*);\s*$', open(f'assets/catalog-{name}.js', encoding='utf8').read(), re.S).group(1))


SHOPC, GIFTC = load('shop'), load('gifts')
P = kit.price
WA_D, WA, MAIL = '14049039461', '+1 404-903-9461', 'eidex.tova01@gmail.com'
INSTA = 'https://www.instagram.com/koolkakesbyme/'
ASK = "If you don't see your favorite flavor listed, just ask and we can provide."   # her words
INGR = 'All products use Parve, Mehadrin/OU ingredients.'                             # her words
DELIV = 'Delivery in Jerusalem for an extra fee'

class Tova(kit.Site):
    """her own menu bar and closing band (rules 3ad.2, gen/body-ideas.md): a cream shelf with a piped edge, and her
    business card redrawn. The ids top, nav, menu-btn and count stay, so site.js and catalog.js work as they are."""

    def header(self, page):
        cur = ' aria-current="page"'
        links = ''.join(f'<a href="{p}.html"{cur if p == page else ""}>{t}</a>' for p, t in self.pages)
        return f'''<header class="tv-shelf" id="top">
  <a class="tv-name" href="index.html" aria-label="Cakes by Tova, home"><img src="assets/mark.webp" alt="" width="40" height="40"><span>Cakes by Tova</span></a>
  <nav class="tv-pages" id="nav" aria-label="Cakes by Tova">{links}</nav>
  <a class="tv-order" href="shop.html" data-label="Order">Order<span class="count" id="count" aria-live="polite" hidden></span></a>
  <button class="tv-open" id="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
</header>
<main id="main">
'''

    def footer(self):
        # the closing block (26 Nov 2026, Tzvi: "do all 3"; judges: the thin band with small contact rows "looked
        # unfinished"): one of her photos beside her line, her contact lines at full size and one big WhatsApp button,
        # as Bernice Bakery ends on one confident order block
        card = f'''  <section class="tv-card tv-close" id="card" aria-labelledby="h-card">
    <div class="wrap tv-cl">
      <figure class="tv-cl-ph"><img src="assets/p/a2cac588fe74.webp" alt="Tova's loaf cakes, sliced on a board" width="900" height="1200" loading="lazy" decoding="async"></figure>
      <div class="tv-cl-w">
        <img class="tv-cup" src="assets/mark.webp" alt="" width="160" height="160" loading="lazy" decoding="async">
        <h2 id="h-card">{self.close_title}</h2>
        <ul class="tv-lines">
          <li><b>WhatsApp</b> <a href="https://wa.me/{WA_D}" target="_blank" rel="noopener">{WA}</a></li>
          <li><b>E-mail</b> <a href="mailto:{MAIL}">{MAIL}</a></li>
          <li><b>Where</b> Jerusalem, delivery for an extra fee</li>
        </ul>
        <div class="tv-act"><a class="btn btn-big" href="https://wa.me/{WA_D}" target="_blank" rel="noopener">Message Tova on WhatsApp</a><a class="lnk" href="shop.html">or see the menu</a></div>
      </div>
    </div>
  </section>
'''
        foot = re.sub(r'  <section class="close".*?</section>\n', lambda m: card, super().footer(), count=1, flags=re.S)
        # the site ends on her name, big, in her raspberry (Bernice Bakery's sign-off footer; 24 Nov 2026, judges: "small footer")
        # and is the footer's only name: the small one at the top went (reviewer, 24 Nov 2026: the name twice)
        foot = re.sub(r'<a class="fname" href="index.html">[^<]*</a>', '', foot, 1)
        return foot.replace('  <div class="fbase">', '  <a class="tv-sign" href="index.html">Cakes by Tova</a>\n  <div class="fbase">', 1)


SITE = Tova(
    name='Cakes by Tova', short='Cakes by Tova', slug='cakes-by-tova',
    pages=[('index', 'Home'), ('shop', 'Shop'), ('contact', 'Contact')],   # gifts is the Shop's second half (switch below)
    contacts=[kit.Contact('whatsapp-only', WA), kit.Contact('email', MAIL)],
    fonts='family=Young+Serif&family=Varela+Round',
    cta=('shop.html', 'Order'), bar=(f'Challah from ₪25', 'Babka, cookies, pies and cakes'),
    place='Jerusalem', close_title='Homemade, baked to order for you.',
    mark_html='<img src="assets/mark.webp" alt="" width="40" height="40">',
    about='Homemade challah, babka, cakes, cookies and pies, baked to order in Jerusalem.',
    ordering=('Ordering', ['Order here, then send it on WhatsApp', DELIV, 'Gluten-free on request', INGR]),
    socials=[('Instagram', INSTA)],
    ld_type='Bakery', ld_extra={'areaServed': 'Jerusalem'})


HEAD_JS = ("<script>document.body.classList.remove('no-js');(function(d){var on=function(){d.classList.add('fonts')};"
           "document.fonts&&document.fonts.ready.then(on);setTimeout(on,1500)})(document.body)</script>")


def head_extra(html, home=False):
    html = html.replace('<link rel="preconnect" href="https://fonts.googleapis.com">',
                        '<meta name="site-category" content="food-shop">\n<link rel="icon" href="assets/mark.webp" type="image/webp">\n'
                        '<link rel="preconnect" href="https://fonts.googleapis.com">', 1)
    if home:   # three kinds of offer (3g.18) and the button's colour from her own product (3g.19, BRAND.md)
        html = html.replace('<meta name="site-category" content="food-shop">', '<meta name="site-category" content="food-shop">\n'
                            '<meta name="offers" content="challah|doughnuts|gifts">\n'
                            '<meta name="product-colour" content="#AE4A68" data-from="assets/e-cake.webp">', 1)
    # review, 23 Nov 2026: the class that says "no script" left only at the end of the page, so the finished first screen
    # painted, then the opening snapped over it; it now leaves before anything paints. The name waits for her font
    # (Young Serif), up to 1.5 s, so it never jumps from a stand-in serif.
    html = re.sub(r'(<body class="no-js"[^>]*>)', lambda m: m.group(1) + HEAD_JS, html, 1)
    return html.replace(' <span class="arw" aria-hidden="true">→</span>', '')


# ── home (gen/home.py, from CONCEPT.md) ──────────────────────────────────────
from home import HOME, HOME_TAIL  # noqa: E402

SITE.write('index', 'Cakes by Tova · Challah, cakes and cookies, Jerusalem',
           'Homemade challah from ₪25, babka, loaf cakes, cookies and pies, baked to order in Jerusalem. Chanukah doughnuts, and treats you send from abroad.',
           'og.webp', HOME, HOME_TAIL)

# One Shop with two halves (Tzvi, 1 Dec 2026: "Merge them", of Shop and Send a gift): the menu has one Shop, and the top
# of both halves switches between ordering in Israel in shekels and sending a gift from abroad in dollars. Each half keeps
# its own basket, currency and order form (her two kinds of listing), so a basket never mixes shekels and dollars.
def switch(cur):
    tab = lambda p, t, sym: (f'<a href="{p}.html"' + (' aria-current="page"' if p == cur else '') +
                             f'>{t} <span class="sw-c">{sym}</span></a>')
    return ('<nav class="shop-sw" aria-label="Who the order is for">'
            + tab('shop', 'Order in Israel', '₪') + tab('gifts', 'Gift from abroad', '$') + '</nav>')


def with_switch(html, cur):
    """the switch goes first inside the page's heading, the same place on both halves"""
    # first in the heading's grid (.feat on the shop half, .ph-grid on the gifts half): first on a phone, and on a laptop
    # placed above the heading in the words' column (gen/body.css), so the photo keeps its full height
    out, n = re.subn(r'(<header class="page-head[^"]*">\s*<div class="wrap[^"]*">(?:<div class="feat">)?)', lambda m: m.group(1) + switch(cur), html, count=1)
    assert n == 1, 'no page head for the shop switch'
    return out


# ── shop: weekly menu and Chanukah, shekels ──────────────────────────────────
TAIL = '<script src="assets/catalog-{0}.js"></script>\n<script src="catalog.js"></script>\n<script src="qr.js"></script>\n<script src="shop.js"></script>\n'
SHOP = kit.shop_page(SITE, SHOPC['items'], SHOPC['cats'], popular='1efa433907d9', wa=WA_D, gig='19b2b12c-6ab4-4a1e-abbc-87c82eeb9d7e',
                     title_html='Order challah, babka and more',
                     lede=f'Tap a bake to choose its flavour. {ASK}',
                     delivery_hint=f'{DELIV}: we confirm the fee on WhatsApp.', lead_days=2,
                     note_label='Anything else, for example gluten-free')
# pickup is not in her record (OWNER-QUESTIONS 4; review, 17 Nov): the shop is delivery only until she says
SHOP = (SHOP.replace('<label class="chip"><input type="radio" name="ful" value="pickup">Pickup</label>', '')
        .replace('Step 2: Delivery or pickup', 'Step 2: Delivery and the day').replace('<h2>Delivery or pickup</h2>', '<h2>Delivery and the day</h2>')
        .replace('aria-label="Delivery or pickup"', 'aria-label="Delivery"')
        .replace('Next: delivery or pickup, and the day.', 'Next: delivery and the day.').replace('Next: delivery or pickup', 'Next: delivery and the day'))
# a shop opens on its products (rules 3ah.3, 20 Nov 2026): one bake big, as the starter's shopkit featured=True does:
# her babka (no flavour to choose) with its name, price, line and Add; no "most popular" label, she never said so (1.1)
FEAT = ('  <header class="page-head feat-head"><div class="wrap"><div class="feat"><a class="feat-ph" href="shop.html?p=1efa433907d9">'
        '<img src="assets/p/1efa433907d9.webp" alt="Chocolate Babka" width="900" height="1200" fetchpriority="high"></a>'
        f'<div class="feat-t"><h1>Order challah, babka and more</h1><p class="lede">Tap a bake to choose its flavour. {ASK}</p>'
        f'<div class="feat-i"><h2 id="feat-h">Chocolate Babka</h2><p class="pr-row"><span class="pr">{kit.price(55)}</span><span class="unit">1 babka</span></p>'
        '<p class="feat-d">One loaf, all chocolate, baked to order in Jerusalem.</p>'
        f'<button class="btn" id="st-add" type="button" data-add="1efa433907d9">Add Chocolate Babka, {kit.price(55)}</button></div></div></div></div></header>\n')
SHOP = re.sub(r'  <header class="page-head">.*?</header>\n', lambda m: FEAT, SHOP, count=1, flags=re.S)
SHOP = re.sub(r'  <div class="wrap"><p class="st-top">.*?</p></div>\n', '', SHOP, flags=re.S)
SHOP = with_switch(SHOP, 'shop')
SITE.write('shop', 'Shop · Cakes by Tova, Jerusalem',
           'Challah ₪25, chocolate babka ₪55, loaf cakes ₪55, cookies ₪50 a dozen, pies ₪60, and Chanukah doughnuts and cookies. Delivery in Jerusalem.',
           'og.webp', SHOP + SITE.gift_section(), TAIL.format('shop') + '<script src="gift.js"></script>\n')

# ── send a gift: from abroad, dollars ────────────────────────────────────────
GIFTS = kit.shop_page(SITE, GIFTC['items'], GIFTC['cats'], popular='20cbb3a920e2', wa=WA_D, gig='c2e8a09e-6f35-46ea-8d61-0a55f77ae401',
                      title_html='Send a treat to Israel',
                      lede='A custom cake or a treat box for your loved ones in Israel, wrapped and delivered by hand.',
                      delivery_hint='Their address in Israel. We confirm the delivery with you on WhatsApp.', lead_days=2,
                      note_label='Who it is for, their phone, your message for the card, and for a cake: the flavour, colours, design and writing', page='gifts', sym='$')
GIFTS = GIFTS.replace('>Delivery address<', '>Their address in Israel<').replace('>Delivery day<', '>Day it arrives<')
# a treat sent from abroad is delivered, never collected (review, 17 Nov): no Pickup choice on the gifts page
GIFTS = (GIFTS.replace('<label class="chip"><input type="radio" name="ful" value="pickup">Pickup</label>', '')
         .replace('Step 2: Delivery or pickup', 'Step 2: Delivery and the day').replace('<h2>Delivery or pickup</h2>', '<h2>Delivery and the day</h2>')
         .replace('aria-label="Delivery or pickup"', 'aria-label="Delivery"')
        .replace('Next: delivery or pickup, and the day.', 'Next: delivery and the day.').replace('Next: delivery or pickup', 'Next: delivery and the day'))
GIFTS = re.sub(r'  <div class="wrap"><p class="st-top">.*?</p></div>\n', '', GIFTS, flags=re.S)
def head_photo(html, src, alt, more=()):
    """an inner page opens on one of her photos beside its title, as the reference bakeries' inner pages do (25 Nov 2026,
    both judges: the gifts and contact pages opened on a title and empty cream)"""
    imgs = ''.join(f'<img src="{s}" alt="{a}" width="900" height="1200" fetchpriority="high" decoding="async">' for s, a in ((src, alt),) + tuple(more))
    fig = f'<figure class="ph-side{" two" if more else ""}">{imgs}</figure>'
    out, n = re.subn(r'(<header class="page-head)(">\s*<div class="wrap)(">.*?)(</div></header>)',
                     lambda m: f'{m.group(1)} has-ph{m.group(2)} ph-grid"><div class="ph-words{m.group(3)}</div>{fig}{m.group(4)}', html, count=1, flags=re.S)
    assert n == 1, 'no page head to put the photo in'
    return out


GIFTS = head_photo(GIFTS, 'assets/p/20cbb3a920e2.webp', "Tova's birthday cookie cake, its greeting piped by hand",
                   (('assets/p/38f63bd03c05.webp', 'Her turquoise cake pops with gold sprinkles'),))
GIFTS = with_switch(GIFTS, 'gifts')
SITE.write('gifts', 'Send a gift to Israel · Cakes by Tova',
           'Custom birthday cakes, cupcakes, cake pops and treat boxes, wrapped and hand delivered to your family and friends in Israel. Priced in dollars.',
           'og.webp', GIFTS, TAIL.format('gifts'))

# ── contact ──────────────────────────────────────────────────────────────────
CONTACT = head_photo(SITE.page_head('Ask Tova', f'A decorated cake, an order, or a flavour you do not see. {ASK}'), 'assets/p/830b8adb4622.webp', "Tova's braided challah, fresh from her oven") + f'''  <section class="sec c-sec" aria-label="How to reach us">
    <div class="wrap c-grid">
      <ul class="reach">
        <li><b>WhatsApp</b><a class="lnk" href="https://wa.me/{WA_D}" target="_blank" rel="noopener">{WA}</a><p>Orders and questions.</p></li>
        <li><b>Email</b><a class="lnk" href="mailto:{MAIL}">{MAIL}</a></li>
        <li><b>Instagram</b><a class="lnk" href="{INSTA}" target="_blank" rel="noopener">@koolkakesbyme</a></li>
        <li><b>Delivery</b><p>{DELIV}. Gluten-free options on request.</p></li>
        <li><b>Ingredients</b><p>{INGR}</p></li>
      </ul>
    </div>
  </section>
''' + kit.faq('Your questions')
SITE.write('contact', 'Contact · Cakes by Tova',
           f'WhatsApp Cakes by Tova on {WA}, email or Instagram. Homemade baked goods to order in Jerusalem, and treats sent from abroad.',
           'og.webp', CONTACT, '<script src="assets/catalog-shop.js"></script>\n<script src="catalog.js"></script>\n')

for p in ('index', 'shop', 'gifts', 'contact'):
    h = open(f'{p}.html', encoding='utf8').read()
    if p == 'gifts':   # the gifts half is part of the Shop: its menu link shows as the page you are on
        h = h.replace('<a href="shop.html">Shop</a>', '<a href="shop.html" aria-current="page">Shop</a>', 1)
    open(f'{p}.html', 'w', encoding='utf8').write(head_extra(h, p == 'index'))
# site.css = the starter's structure with her tokens (gen/site-base.css) + her own parts (gen/tova.css)
open('site.css', 'w', encoding='utf8').write(open('gen/site-base.css', encoding='utf8').read() + open('gen/tova.css', encoding='utf8').read() + open('gen/body.css', encoding='utf8').read())
print('built')
