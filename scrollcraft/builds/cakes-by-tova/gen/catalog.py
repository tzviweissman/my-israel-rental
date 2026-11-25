"""Cakes by Tova's products, from her three listings (src/record.json) and her own flyers (p02 weekly menu, p09 Chanukah).
Writes assets/catalog-shop.js (shekels: weekly menu and Chanukah, two listings), assets/catalog-gifts.js (dollars: sent
from abroad, one listing), prices.json, assets/p/<id>.webp, and LISTING-CHANGES.json: the products these pages order,
for backend/scripts/add_site_products.py (her listings hold their prices only as tiers, so the order form has none yet).
Run from the build folder with the backend venv python."""
import json
import os
import uuid

from PIL import Image

W, C, G = '19b2b12c-6ab4-4a1e-abbc-87c82eeb9d7e', '0e116a98-26d0-4ffa-b8a6-a89db85cc11d', 'c2e8a09e-6f35-46ea-8d61-0a55f77ae401'
BIZ = '2fbc2cf8-f949-44d7-8890-b2d085590e10'


def pid(gig, name):   # the same id add_site_products.py gives the product
    return uuid.uuid5(uuid.NAMESPACE_URL, f"site-products/{gig}/{' '.join(name.lower().split())}").hex[:12]


def flav(*names):
    return [(n.lower().replace(' ', '-').replace("'", '')[:20], n, None) for n in names]


DN_FL = ['Jelly', 'Cookies N Cream', 'Custard', 'Lemon Meringue']


def sized(sizes, flavours=None):
    """options: each size with its own price, or each flavour at each size"""
    if not flavours:
        return [(f'n{n}', label, p) for n, label, p in sizes]
    return [(f'{f[:3].lower()}{n}', f'{f}, {label}', p) for f in flavours for n, label, p in sizes]


# (gig, cat, name, price, currency, size, photo, desc, options, kind)
P = [
    (W, 'Weekly menu', 'Challah', 25, 'ILS', '1 challah', 'p03', 'Available in Sesame, Everything, Streusel, or Plain.', flav('Sesame', 'Everything', 'Streusel', 'Plain'), 'fixed'),
    (W, 'Weekly menu', 'Chocolate Babka', 55, 'ILS', '1 babka', 'p04', 'A chocolate babka.', [], 'fixed'),
    (W, 'Weekly menu', 'Loaf Cake', 55, 'ILS', '1 loaf', 'p05', 'Blueberry, Strawberry, Marble, Apple Crumb, Banana Chocolate Chip or Mocha.',
     flav('Blueberry', 'Strawberry', 'Marble', 'Apple Crumb', 'Banana Choc Chip', 'Mocha'), 'fixed'),
    (W, 'Weekly menu', 'Cookies, a dozen', 50, 'ILS', '12 cookies', 'p06', 'Sold by the dozen, one flavour.',
     flav('Chocolate Chip', 'PB Chocolate Chip', 'Oatmeal Choc Chip', 'White Choc Cranberry', 'Chocolate Crinkle', 'Cinnamon Sugar', 'Funfetti Sugar'), 'fixed'),
    (W, 'Weekly menu', 'Pie', 60, 'ILS', '1 pie', 'p07', 'Apple, Berry, Chocolate, Peanutbutter, Strawberry Cream, Lemon Cream or Pecan.',
     flav('Apple', 'Berry', 'Chocolate', 'Peanutbutter', 'Strawberry Cream', 'Lemon Cream', 'Pecan'), 'fixed'),
    (W, 'Weekly menu', 'Decorated Cake, Cupcakes or Cake Pops', 140, 'ILS', 'from', 'p23',
     'By special order. Tell us the day, the flavour and the design: we confirm the price with you on WhatsApp.',
     flav('Decorated cake', 'Cupcakes', 'Cake pops'), 'from'),
    (C, 'Chanukah', 'Filled Doughnuts, one flavour', 50, 'ILS', '6 or 12, one flavour', 'p10', 'Fresh, fluffy doughnuts, all in the same flavour.',
     sized([(6, 'half dozen', 50), (12, 'dozen', 90)], DN_FL), 'fixed'),
    (C, 'Chanukah', 'Filled Doughnuts, assorted', 55, 'ILS', '6 or 12, assorted', 'p12', 'Fresh, fluffy doughnuts in assorted flavours.',
     sized([(6, 'Half dozen', 55), (12, 'Dozen', 95)]), 'fixed'),
    (C, 'Chanukah', 'Linzer Cookies, a dozen', 60, 'ILS', '12 cookies', 'p14', 'Beautiful, buttery Chanukah cookies with a jam filling.', [], 'fixed'),
    (C, 'Chanukah', 'Frosted Sugar Cookies, a dozen', 50, 'ILS', '12 cookies', 'p15', 'Beautiful, buttery Chanukah cookies.', [], 'fixed'),
    (C, 'Chanukah', 'Chocolate Dipped Cookies, a dozen', 45, 'ILS', '12 cookies', 'p17', 'Beautiful, buttery Chanukah cookies.', [], 'fixed'),
    (C, 'Chanukah', 'Sprinkle Sugar Cookies, a dozen', 40, 'ILS', '12 cookies', 'p19', 'Beautiful, buttery Chanukah cookies.', [], 'fixed'),
    # sent from abroad, in dollars (her third listing)
    (G, 'Cakes and cake pops', 'Birthday Cake', 35, 'USD', 'from', 'p23', 'Choose your flavour, colours, design and writing. The price depends on the design: we confirm it with you.', [], 'from'),
    (G, 'Cakes and cake pops', 'Cupcakes', 35, 'USD', 'from', 'p21', 'Choose your flavour and colours. The price depends on the design: we confirm it with you.', [], 'from'),
    (G, 'Cakes and cake pops', 'Cookie Cake', 45, 'USD', 'from', 'p24', 'Choose your flavour, colours, design and writing. The price depends on the design: we confirm it with you.', [], 'from'),
    (G, 'Cakes and cake pops', 'Cake Pops', 35, 'USD', 'from', 'p25', 'Choose your flavour and colours. The price depends on the design: we confirm it with you.', [], 'from'),
    (G, 'Treat boxes', 'Chocolate Box', 22, 'USD', 'from', 'p26', 'Chocolate covered Oreos, chocolate covered pretzels and cake pops. Choose 6, 9 or 12: we confirm the price for your box.',
     sized([(6, '6 pieces', None), (9, '9 pieces', None), (12, '12 pieces', None)]), 'from'),
    (G, 'Treat boxes', 'Sweet Treat Box', 18, 'USD', 'from', 'p30', 'Brownies, chocolate chip cookies and lemon bars; some can be your favourite cookie instead. Choose 6, 9 or 12: we confirm the price for your box.',
     sized([(6, '6 pieces', None), (9, '9 pieces', None), (12, '12 pieces', None)]), 'from'),
    (G, 'Treat boxes', 'Chocolate Covered Sweets Box', 16, 'USD', '1 box', 'p33', 'Cake pops, chocolate covered Oreos and chocolate covered pretzels.', [], 'fixed'),
    (G, 'Chanukah boxes', 'Chanukah Cookie Box', 14, 'USD', '1 box', 'p34', 'Frosted, sprinkled and chocolate dipped sugar cookies.', [], 'fixed'),
    (G, 'Chanukah boxes', 'Chanukah Doughnut Box, one flavour', 10, 'USD', '3, 6 or 12, one flavour', 'p10', 'Fresh, fluffy and filled, all in the same flavour.',
     sized([(3, 'box of 3', 10), (6, 'box of 6', 18), (12, 'box of 12', 32)], DN_FL), 'fixed'),
    (G, 'Chanukah boxes', 'Chanukah Doughnut Box, assorted', 12, 'USD', '3, 6 or 12, assorted', 'p12', 'Fresh, fluffy and filled, in assorted flavours.',
     sized([(3, 'Box of 3', 12), (6, 'Box of 6', 20), (12, 'Box of 12', 36)]), 'fixed'),
    (G, 'Chanukah boxes', 'Linzer Cookies Box', 12, 'USD', '3, 6 or 9', 'p14', 'Classic Linzer cookies with a sweet jam filling.',
     sized([(3, 'Box of 3', 12), (6, 'Box of 6', 20), (9, 'Box of 9', 28)]), 'fixed'),
]

os.makedirs('assets/p', exist_ok=True)


# the review (review.md, 17 Nov): one product per card. p20 is a collage of her cakes, so the birthday cake card shows its one
# birthday cake (the 75 drip cake), at its own small size; p19 is a landscape tray, so its card is a straight 3:4 cut of it
CUTS = {'p20': (10, 282, 109, 414), 'p19': (525, 0, 1875, 1800)}


def photo(src, out, w=900, h=1200):
    if os.path.exists(out):   # the re-lit photo (gen/clean.py, 19 Nov) is already there: never write over it with the original
        with Image.open(out) as im:
            return im.size
    im = Image.open(f'src/owner/{src}.jpg').convert('RGB')
    if src in CUTS:
        im = im.crop(CUTS[src])
        if im.width < w:   # never enlarged: the card and the sheet show it at its own size (shop.js caps it)
            im.save(out, 'WEBP', quality=88); return im.width, im.height
    # a card is 3:4; a photo of another shape keeps its whole subject on its own blurred self (never zoomed past 1.35x)
    r = min(w / im.width, h / im.height)
    if abs(im.width / im.height - w / h) > .02:
        from PIL import ImageFilter
        bg = im.resize((w, h)).filter(ImageFilter.GaussianBlur(40))
        fg = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
        bg.paste(fg, ((w - fg.width) // 2, (h - fg.height) // 2)); im = bg
    else:
        im = im.resize((w, h), Image.LANCZOS)
    im.save(out, 'WEBP', quality=80)
    return w, h


def savings(opts, sym):
    """each bigger size against the smallest bought as many times (3j.8, 3j.13), worked out from her prices, rounded down"""
    sizes = {}
    for o, label, p in opts:
        n = int(''.join(ch for ch in o if ch.isdigit()) or 0)
        if n and p is not None:
            sizes[n] = (label.split(', ')[-1], p)
    if len(sizes) < 2:
        return ''
    n0 = min(sizes); l0, p0 = sizes[n0]
    out = []
    for n in sorted(sizes)[1:]:
        lab, p = sizes[n]; same = p0 * n / n0
        pct = int((same - p) / same * 100)
        if pct >= 1:
            out.append(f'{lab[0].upper() + lab[1:]} is {sym}{p:g}, {pct}% less than {n // n0 if n % n0 == 0 else round(n / n0, 1)} × {l0.lower()} ({sym}{same:g})')
    return ('. '.join(out) + '.') if out else ''


shop, gifts, plan = [], [], {W: [], C: [], G: []}
for gig, cat, name, price, cur, size, ph, desc, opts, kind in P:
    sv = savings(opts, '$' if cur == 'USD' else '₪')
    if sv:
        desc = f'{desc} {sv}'
    i = pid(gig, name)
    w, h = photo(ph, f'assets/p/{i}.webp')
    it = {'id': i, 'name': name, 'price': price, 'cat': cat, 'size': size, 'desc': desc, 'w': w, 'h': h, 'gig': gig, 'photo': ph,
          'opts': [[o, n, p] for o, n, p in opts]}
    (gifts if cur == 'USD' else shop).append(it)
    plan[gig].append({'name': name, 'price': price, 'currency': cur, 'description': desc, 'price_kind': kind,
                      'options': [{'id': o, 'name': n, 'price': p, 'in_stock': True} for o, n, p in opts]})


def cat_js(items, sym, page):
    cats = list(dict.fromkeys(i['cat'] for i in items))
    return ('// gen/catalog.py, from her listings and flyers\nwindow.CAT = '
            + json.dumps({'items': items, 'cats': cats, 'sym': sym, 'page': page}, ensure_ascii=False) + ';\n')


open('assets/catalog-shop.js', 'w', encoding='utf8').write(cat_js(shop, '₪', 'shop.html'))
open('assets/catalog-gifts.js', 'w', encoding='utf8').write(cat_js(gifts, '$', 'gifts.html'))
open('prices.json', 'w', encoding='utf8').write(json.dumps(
    {i['name']: {'was': i['price'], 'sym': s} for s, L in (('₪', shop), ('$', gifts)) for i in L}, ensure_ascii=False, indent=1) + '\n')
LABEL = {W: 'Cakes by Tova, weekly menu (cakes-by-tova)', C: 'Cakes by Tova, Chanukah menu (cakes-by-tova)', G: 'Cakes by Tova, cakes and treat boxes from abroad (cakes-by-tova)'}
json.dump({'reason': 'Her three listings hold their prices only as tiers, so the order form has no products and every order from the site would be refused. '
                     'These add each tier as a product (with her flavours and sizes as options, sizes priced from her own flyers) and make the listings stores. '
                     'Tiers are left as they are.',
           'listings': [{'label': LABEL[g], 'gig_id': g, 'business_id': BIZ, 'convert_to_store': True, 'products': plan[g]} for g in (W, C, G)]},
          open('LISTING-CHANGES.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(shop), 'shekel items,', len(gifts), 'dollar items')
