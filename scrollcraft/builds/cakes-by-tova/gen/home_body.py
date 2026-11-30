"""The home page's body after the rack (rules 3ad, gen/body-ideas.md). Imported by gen/home.py.
Two signature sections: her weekly flyer as a working menu sheet (#menu) and a doughnut box you fill (#chanukah)."""
from html import escape
import json
from urllib.parse import quote
import re

import sitekit as kit

P = kit.price


def build(CAT, BY, WA_D, ASK):
    ID = {i['name']: i['id'] for i in CAT['items']}
    wa_cake = f"https://wa.me/{WA_D}?text=Hi%20Tova%2C%20I%20would%20like%20to%20ask%20about%20a%20decorated%20cake"

    # each bake its own card in a colour from its own photo (rules 3af.4), led by its picture across the card's whole
    # width, then its name, price and one line from her menu, nothing else (rules 3ah.2, 20 Nov 2026): the flavours are
    # chosen in the item's sheet in the shop. Since 20 Nov 2026 every card shows her bake's styled shot (gen/styled.py)
    # edge to edge on the card's colour: the judges found the cut-outs flat beside the references' photographs.
    CARD = {'Challah': ('#EBCB8F', 'Four ways: sesame, everything, streusel or plain', 'photo'),
            'Chocolate Babka': ('#6B4632', 'One loaf, all chocolate', 'photo'),
            'Loaf Cake': ('#DDB07A', 'Six flavours, from blueberry to mocha', 'photo'),
            'Cookies, a dozen': ('#E8D3AE', 'Seven kinds, sold by the dozen', 'photo'),
            'Pie': ('#D9A066', 'Seven fillings, apple to pecan', 'photo'),
            'Decorated Cake, Cupcakes or Cake Pops': ('#F2D3DA', 'Your day, flavour and design; we confirm the price with you', 'special')}

    def card(name, title, unit='', pic_src=None, pic_wh=(1200, 400), cls=''):
        it = BY[name]; col, line, kind = CARD[name]
        if kind == 'cut':
            from PIL import Image
            cw, ch = Image.open(f'assets/cut-{it["id"]}.webp').size
            pic = f'<img class="fb-cut" src="assets/cut-{it["id"]}.webp" alt="{escape(name, True)}" width="{cw}" height="{ch}" loading="lazy" decoding="async">'
        else:
            # the styled photo carried out to 3:1 on its own dark ground (gen/card_wide.py, 23 Nov 2026), shown with cover
            src = pic_src or ('assets/card/special.webp' if kind == 'special' else f'assets/card/{it["id"]}.webp')
            w, h = pic_wh  # card pictures saved at 1200x400 (23 Nov 2026: 2400 wide took seconds to show)
            pic = f'<img class="fb-ph" src="{src}" alt="{escape(name, True)}" width="{w}" height="{h}" loading="lazy" decoding="async">'
        dark = ' dark' if col == '#6B4632' else ''
        frm = 'from ' if it['size'] == 'from' else ''
        return (f'<article class="fb{dark}{cls}" style="--c:{col}"><a class="fb-a" href="shop.html?p={it["id"]}">{pic}'
                f'<span class="fb-t"><b>{escape(title)}</b> <span class="fb-pr">{frm}{P(it["price"])}{(" " + escape(unit)) if unit else ""}</span></span>'
                f'<span class="fb-line">{escape(line)}</span></a>'
                f'<button class="btn-line btn-sm fb-add" type="button" data-add="{it["id"]}" aria-label="Add {escape(name, True)}, {it["price"]:g}">Add</button></article>')

    week = f'''  <section class="sec week" id="menu" aria-labelledby="h-week">
    <div class="wrap">
      <div class="wk-head rev">
        <p class="ribbon">This week's menu</p>
        <h2 id="h-week">Challah, babka and loaf cakes, baked to order</h2>
        <p class="lede">In Jerusalem. Tap a bake to choose its flavour.</p>
      </div>
      <div class="flyer">
        {card('Challah', 'Challah')}
        {card('Chocolate Babka', 'Chocolate Babka')}
        {card('Loaf Cake', 'Loaf Cakes')}
      </div>
    </div>
  </section>
  <section class="sec week week2 bento-sec" id="menu-more" aria-labelledby="h-week2">
    <div class="wrap">
      <h2 class="wk2-h" id="h-week2">Cookies, pies and cakes for your day</h2>
      <div class="bento">
        {card('Pie', 'Pies', '', 'assets/pie-close.webp', (1000, 1200), ' bn-eq')}
        {card('Cookies, a dozen', 'Cookies', 'a dozen', 'assets/p/f6b83e345bc3.webp', (900, 1200), ' bn-eq')}
        {card('Decorated Cake, Cupcakes or Cake Pops', 'Decorated cakes', '', 'assets/special.webp', (600, 800), ' bn-eq')}
      </div>
    </div>
  </section>
'''

    # the showpiece (rules 3ah.5, from the Pinterest "Cake Truffle" design's "choose your mood" row): the visitor taps an
    # occasion and one big photo, three of her bakes with their prices and the button change to it. Only her own
    # products, each in the currency it is sold in. Its photo hangs over the section's lower edge into the menu (3ae.1).
    GIFT0 = json.loads(re.search(r'window\.CAT = (.*);\s*$', open('assets/catalog-gifts.js', encoding='utf8').read(), re.S).group(1))
    GB = {i['name']: i for i in GIFT0['items']}
    # 29 Nov 2026 (Tzvi: "a holiday section that she can switch"): the Chanukah tab, panel and section go when she
    # pauses her Chanukah listing and come back when she turns it on (public/pages/mir-listings.js)
    LISTING = {'chanukah': ' data-mir-listing="0e116a98-26d0-4ffa-b8a6-a89db85cc11d"'}
    OCC = [
        ('shabbat', 'Shabbat', 'p/1efa433907d9.webp', 'A chocolate babka, sliced', 'shop.html', 'Order for Shabbat',
         [(BY['Challah'], 'Challah', ''), (BY['Chocolate Babka'], 'Chocolate babka', ''), (BY['Loaf Cake'], 'Loaf cake', '')], ''),
        ('chanukah', 'Chanukah', 'p/dd7d9ca93aac.webp', 'Filled doughnuts dusted with powdered sugar', 'shop.html?c=Chanukah', 'Order for Chanukah',
         [(BY['Filled Doughnuts, one flavour'], 'Filled doughnuts, 6', ''), (BY['Linzer Cookies, a dozen'], 'Linzer cookies', 'a dozen'),
          (BY['Frosted Sugar Cookies, a dozen'], 'Frosted sugar cookies', 'a dozen')], ''),
        ('birthday', 'A birthday', 'special.webp', 'A letter cake topped with cream rosettes, strawberries and pink sprinkles', f'shop.html?p={BY["Decorated Cake, Cupcakes or Cake Pops"]["id"]}', 'Order a birthday cake',
         [(BY['Decorated Cake, Cupcakes or Cake Pops'], 'Decorated cake, cupcakes or cake pops', ''), (BY['Cookies, a dozen'], 'Cookies', 'a dozen'), (BY['Pie'], 'Pie', '')], ''),
        ('abroad', 'A gift from abroad', 'p/20cbb3a920e2.webp', 'A cookie cake piped with Happy Birthday Uri and Dovid', 'gifts.html', 'Send a treat to Israel',
         [(GB['Birthday Cake'], 'Birthday cake', ''), (GB['Cookie Cake'], 'Cookie cake', ''), (GB['Sweet Treat Box'], 'Sweet treat box', '')], 'USD'),
    ]

    def occ_panel(k, label, src, alt, href, btn, items, cur, i):
        page = 'gifts.html' if cur else 'shop.html'
        rows = ''.join(f'<li><a href="{page}?p={it["id"]}"><span>{escape(nm)}</span><b>{"from " if it["size"] == "from" else ""}{P(it["price"], cur) if cur else P(it["price"])}{(" " + escape(u)) if u else ""}</b></a></li>'
                       for it, nm, u in items)
        return (f'<div class="oc-p{" on" if i == 0 else ""}" id="oc-{k}" role="tabpanel" aria-labelledby="ot-{k}"{"" if i == 0 else " hidden"}{LISTING.get(k, "")}>'
                f'<ul class="oc-l">{rows}</ul><a class="btn" href="{href}">{escape(btn)}</a></div>')

    # 29 Nov 2026 (judges: "the four tiny thumbnails read as a plain tab widget"): the photos are the picker, four tall
    # panels side by side, the chosen one opening wide; ranked over big tiles by four judges (gen/board/judged.md, 3aj.18)
    strips = ''.join(f'<button class="oc-t" id="ot-{k}" type="button" role="tab" aria-selected="{"true" if i == 0 else "false"}" aria-controls="oc-{k}" data-k="{k}"{LISTING.get(k, "")}>'
                     f'<img class="oc-ph{" on" if i == 0 else ""}" data-k="{k}" src="assets/{src}" alt="{escape(alt, True)}" width="900" height="1200"'
                     f'{" decoding=\"async\"" if i == 0 else " loading=\"lazy\" decoding=\"async\""}><span>{escape(label)}</span></button>'
                     for i, (k, label, src, alt, *_r) in enumerate(OCC))
    pick, fig = '', f'<div class="oc-fig oc-strips" role="tablist" aria-label="Choose an occasion">{strips}</div>'
    ocv = 'b'
    occasion = f'''  <section class="sec occasion oc{ocv}" id="occasion" aria-labelledby="h-oc">
    <div class="wrap oc-grid">
      <div class="oc-w">
        <p class="ribbon">For every table</p>
        <h2 id="h-oc">What's the occasion?</h2>
        {pick}
        {''.join(occ_panel(*o, i) for i, o in enumerate(OCC))}
      </div>
      {fig}
    </div>
  </section>
'''

    dn, mix = ID['Filled Doughnuts, one flavour'], ID['Filled Doughnuts, assorted']
    fill = [('jel', 'Jelly'), ('coo', 'Cookies N Cream'), ('cus', 'Custard'), ('lem', 'Lemon Meringue'), ('mix', 'Assorted')]
    cook = [('Linzer Cookies, a dozen', 'Linzer'), ('Frosted Sugar Cookies, a dozen', 'Frosted Sugar'),
            ('Chocolate Dipped Cookies, a dozen', 'Chocolate Dipped'), ('Sprinkle Sugar Cookies, a dozen', 'Sprinkle Sugar')]

    def cookie(name, short):
        it = BY[name]
        return (f'<figure class="ck"><img src="assets/p/{it["id"]}.webp" alt="{escape(name, True)}" width="900" height="1200" loading="lazy" decoding="async">'
                f'<figcaption><span class="ck-tag"><b>{escape(short)}</b><span class="ck-p"><strong>{P(it["price"])}</strong> a dozen</span></span>'
                f'<button class="btn-line btn-sm" type="button" data-add="{it["id"]}" aria-label="Add {escape(name, True)}, {it["price"]:g}">Add</button></figcaption></figure>')

    picks = ''.join(f'<button type="button" role="radio" data-f="{k}" aria-checked="{"true" if k == "jel" else "false"}">{escape(t)}</button>' for k, t in fill)
    chanukah = f'''  <section class="sec chanukah" id="chanukah" aria-labelledby="h-ch" data-mir-listing="0e116a98-26d0-4ffa-b8a6-a89db85cc11d">
    <div class="wrap">
      <div class="dbox ch-main" data-n="6" data-f="jel" data-dn="{dn}" data-mix="{mix}">
        <div class="ch-side rev"><p class="ribbon">Chanukah</p>
          <h2 id="h-ch">Fill a box of fresh doughnuts for Chanukah</h2>
          <p class="lede">Chanukah treats, all month long: fresh, fluffy doughnuts and beautiful, buttery Chanukah cookies.</p>
        </div>
        <div class="box">
          <p class="lid" aria-live="polite">6 Jelly doughnuts</p>
          <img class="box-ph" src="assets/p/{dn}.webp" alt="Her filled doughnuts dusted with powdered sugar" width="900" height="1200" loading="lazy" decoding="async">
          <p class="pic-note" hidden>Pictured: her jelly doughnuts</p>
          <span class="ptag">{P(50)}<small>about ₪8 each</small></span>
        </div>
        <div class="ch-pick">
          <div class="dpick" role="radiogroup" aria-label="How many doughnuts"><span class="dp-l" aria-hidden="true">Box</span>
            <button type="button" role="radio" data-n="6" aria-checked="true">Half dozen</button><button type="button" role="radio" data-n="12" aria-checked="false">Dozen</button>
          </div>
          <div class="dpick" role="radiogroup" aria-label="Filling"><span class="dp-l" aria-hidden="true">Filling</span>{picks}</div>
          <div class="ch-buy"><button class="btn" type="button" id="d-add" data-add="{dn}::jel6">Add the box</button>
          <p class="save" id="d-save">A dozen is {P(90)}, 10% less than two half dozens.</p></div>
        </div>
      </div>
      <div class="ck-tray ck-row" role="group" aria-label="Chanukah cookies, by the dozen">
        {''.join(cookie(n, t) for n, t in cook)}
      </div>
    </div>
  </section>
'''

    GIFT = json.loads(re.search(r'window\.CAT = (.*);\s*$', open('assets/catalog-gifts.js', encoding='utf8').read(), re.S).group(1))
    GBY = {i['id']: i for i in GIFT['items']}

    def print_card(k, src, alt, label, gid):
        """one of her photos laid loose like a print, its name written on it by hand; a tap turns it over to what it is
        and its price in dollars (rules 3af.3)"""
        g = GBY[gid]
        return (f'<button class="print {k}" type="button" aria-label="{escape(label, True)}: turn over for the price">'
                f'<span class="pr-in"><span class="pr-f"><img src="{src}" alt="{escape(alt, True)}" width="900" height="1200" loading="lazy" decoding="async">'
                f'<span class="pr-l">{escape(label)}</span><span class="pr-fp">from {P(g["price"], "USD")}</span></span>'
                f'<span class="pr-b"><img class="pr-mark" src="assets/mark.webp" alt="" width="40" height="40"><b>{escape(g["name"])}</b><span class="pr-pr">from {P(g["price"], "USD")}</span>'
                f'<small>Hand delivered in Israel</small><small class="pr-back">Tap to turn back</small></span></span></button>')

    abroad = f'''  <section class="sec abroad" id="abroad" aria-labelledby="h-ab"{kit.listing("c2e8a09e-6f35-46ea-8d61-0a55f77ae401")}>
    <div class="wrap ab-grid">
      <div class="ab-t rev">
        <p class="ribbon">From abroad</p>
        <h2 id="h-ab"><span class="ab-big">Far away?</span> <span class="ab-sub">Send a treat to Israel</span></h2>
        <p class="lede">A custom cake or a treat box, thoughtfully wrapped and hand delivered to your friends and family in Israel.</p>
        <ul class="ab-list">
          <li><b>Birthday cakes and cookie cakes</b><span>from {P(35, "USD")}</span><small>your flavour, colours, design and writing</small></li>
          <li><b>Treat boxes</b><span>from {P(16, "USD")}</span></li>
          <li><b>Chanukah boxes</b><span>from {P(10, "USD")}</span></li>
        </ul>
        <a class="btn" href="gifts.html">See the gifts, in dollars</a>
      </div>
      <div class="ab-col prints" aria-label="Tap a photo to see what it is">
        {print_card('c1', 'assets/p/20cbb3a920e2.webp', 'A cookie cake piped with Happy Birthday Uri and Dovid', 'Cookie cake', '20cbb3a920e2')}
        {print_card('c2', 'assets/cupcakes-pink.webp', 'Cupcakes with pink frosting, unicorn horns and sprinkles', 'Cupcakes', '58584f0beb32')}
        {print_card('c3', 'assets/p/38f63bd03c05.webp', 'Cake pops', 'Cake pops', '38f63bd03c05')}
      </div>
    </div>
  </section>
'''

    # 25 Nov 2026 (Tzvi: "do all 4"; both judges: this band "sparse, with small type"): ordering as one confident moment,
    # like Bernice Bakery's big order block: three numbered steps in readable type beside a whole chat window, her
    # basket written out as the message and her reply saying only what the steps already promise (labelled an example)
    how = f'''  <section class="sec how" id="how" aria-labelledby="h-how">
    <div class="wrap how-grid">
      <div class="rev">
        <h2 id="h-how">How do I order?</h2>
        <ol class="how-steps">
          <li><b>Fill your basket</b><span>Tap Add on any bake and choose its flavour.</span></li>
          <li><b>Send one WhatsApp</b><span>Your bakes and flavours are written out for you.</span></li>
          <li><b>Tova confirms it</b><span>With the day, and the delivery fee in Jerusalem.</span></li>
        </ol>
        <p class="ask">{escape(ASK)} <a class="lnk" href="https://wa.me/{WA_D}" target="_blank" rel="noopener">Ask Tova on WhatsApp</a></p>
      </div>
      <figure class="chat">
        <div class="chat-top" aria-hidden="true"><span class="chat-av">T</span><span><b>Cakes by Tova</b><small>Jerusalem</small></span></div>
        <div class="chat-body">
          <div class="bubble"><p>Hi Cakes by Tova, I would like to order:</p><p class="wa-l" id="wa-l">• 1 × Challah (Sesame) ({P(25)})<br>• 1 × Chocolate Babka ({P(55)})</p><p>Delivery to my address in Jerusalem</p></div>
          <div class="bubble in"><p>Thank you, I will confirm the day and the delivery fee.</p></div>
        </div>
        <figcaption>An example: your message is written from your basket.</figcaption>
      </figure>
    </div>
  </section>
'''
    # By special order (Tzvi, 26 Nov 2026, of three options: "Her photos, code only"; it replaces the rolling doughnut six
    # judges called a stray dot): her words and price hold still on the left while her four decorated bakes come forward
    # one at a time as you scroll (a sticky column, the browser's view timeline). Only her words: "Specialty decorated
    # cakes, cupcakes, and cake pops are available by special order" and "PM for more info", from ₪140 (her listing).
    sp_it = BY['Decorated Cake, Cupcakes or Cake Pops']
    reel = [('assets/p/9bd6aced1490.webp', 'Her letter cake with cream rosettes, strawberries and pink sprinkles', 'Decorated cake'),
            ('assets/cupcakes-pink.webp', 'Pink cupcakes topped with doughnuts and sprinkles', 'Cupcakes'),
            ('assets/p/58584f0beb32.webp', 'Six frosted cupcakes with chocolate curls', 'Cupcakes'),
            ('assets/p/38f63bd03c05.webp', 'Turquoise cake pops with gold sprinkles', 'Cake pops')]
    sp_msg = quote('Hi Tova, I would like to ask about a decorated cake')
    special = f'''  <section class="sec special" id="special" aria-labelledby="h-sp">
    <div class="wrap sp-grid">
      <div class="sp-words">
        <p class="ribbon">By special order</p>
        <h2 id="h-sp">Decorated for your celebration</h2>
        <p class="lede">Specialty decorated cakes, cupcakes and cake pops are available by special order. Message Tova for more.</p>
        <p class="sp-price">from <b>{P(sp_it["price"])}</b></p>
        <a class="btn" href="https://wa.me/{WA_D}?text={sp_msg}" target="_blank" rel="noopener">Ask Tova about a cake</a>
      </div>
      <ul class="sp-reel" aria-label="Her decorated bakes">
        {''.join(f'<li><figure><img src="{src}" alt="{escape(alt, True)}" width="900" height="1200" loading="lazy" decoding="async"><figcaption>{escape(cap)}</figcaption></figure></li>' for src, alt, cap in reel)}
      </ul>
    </div>
  </section>
'''
    # a holiday listing she adds later (Purim, Rosh Hashana) gets its own section here, from her listing's name,
    # photo and products (public/pages/mir-listings.js); empty and hidden until then
    chanukah += '\n  <div class="mir-holidays" data-mir-holiday data-shop="shop.html" data-class="sec" hidden></div>\n'
    return occasion, week, special, chanukah, abroad, how
