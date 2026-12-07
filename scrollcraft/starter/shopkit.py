"""The shop parts of the starter (12 Nov 2026, rules as a blueprint; tested on Gremier Coffee). sitekit imports them, so
a build calls kit.catalog_js(), kit.card(), kit.shop_page(). They write the shop already right by the rules:

- every card has photo, name, size and price, a real old price struck through with its percent off (3t.2, 3j.10, 3e.10)
- every Add is a button of the same height that says what it adds (3c.6, 3s.29)
- the products sit in data-mir-catalog with list, group and item templates (3m.1)
- the order is three steps beside the order and total, every line removable, saved before WhatsApp (3k.7, 3k.8, 3k.9)
- one real add-on, with Add and No thanks, only if the build names one (3j.2)
- the test hooks the checks use (#st-add, #send, #addr, #me, #ph, #when) are always there (3g.12)
"""
from __future__ import annotations

import json
from html import escape


SYMS = {'ILS': '₪', 'USD': '$', 'EUR': '€', 'GBP': '£'}
PAGE = 'shop'  # the page the shop is on (shop_page(page=...): Cakes by Tova's second shop, gifts.html)
CUR = 'ILS'   # the business's one currency, set by catalog_js from its items (prices only in the currency it chose)


def money_html(n: float, currency: str | None = None) -> str:
    from sitekit import price
    return price(n, currency or CUR)


def low(it: dict) -> float:
    """The price a card shows: the cheapest size in stock (any size if all are out), else the product's own."""
    zs = it.get('sizes') or []
    p = [z['price'] for z in zs if not z.get('out')] or [z['price'] for z in zs]
    return min(p) if p else it['price']


def is_from(it: dict) -> bool:
    return len({z['price'] for z in it.get('sizes') or []}) > 1


def catalog_js(items: list[dict], cats: list[str], source: str) -> str:
    """assets/catalog.js: window.CAT = {items, cats}. items: id, name, price, was (or None), cat, size ('1 litre', or
    'from' for a from-price), desc, w, h (the card photo's size, assets/p/<id>.webp, 0 when there is no photo), colour
    (optional stripe), currency (optional, 'ILS' when absent; one currency per business), price_kind ('quote': "Ask for
    the price" on WhatsApp), sizes (optional: [{id: '<product id>::<option id>', name, price, out}], the listing's
    options, each its own basket line and order option_id); picks and flavours (optional: a product whose listing has
    "picks", up to N of [{id, name}] chosen in the sheet, sent as option_ids; give it sizes: [] so its Add opens the sheet);
    details (optional, 6 Dec 2026: [[title, text], ...], e.g. ["Ingredients", "..."], ["Keeps for", "3 days in the fridge"]):
    stacked sections that open in the product sheet, never tabs (Baymard: 27% missed tabbed details, 8% stacked ones)."""
    global CUR
    need = {'id', 'name', 'price', 'cat', 'size', 'desc', 'w', 'h'}
    for it in items:
        miss = need - set(it)
        if miss:
            from sitekit import BuildError
            raise BuildError(f'catalog item {it.get("id")}: missing {sorted(miss)}')
        for z in it.get('sizes') or []:
            if not {'id', 'name', 'price'} <= set(z) or not str(z['id']).startswith(f'{it["id"]}::'):
                from sitekit import BuildError
                raise BuildError(f'catalog item {it["id"]}: each size needs id "{it["id"]}::<option id>", name and price ({z})')
    curs = {it.get('currency') or 'ILS' for it in items}
    if len(curs) > 1:
        from sitekit import BuildError
        raise BuildError(f'catalog: one currency per business, these items mix {sorted(curs)}')
    CUR = curs.pop() if curs else 'ILS'
    if CUR not in SYMS:
        from sitekit import BuildError
        raise BuildError(f'catalog: no sign for currency {CUR}')
    by = {i['id']: i for i in items}
    for it in items:   # a saving against other items is worked out from their prices, never typed (3j.13, 3j.14)
        if it.get('was_of'):
            n, of = it['was_of']
            it['was'] = n * by[of]['price']
    cat = {'items': items, 'cats': cats}
    if CUR != 'ILS':
        cat['sym'] = SYMS[CUR]   # catalog.js reads it; ₪ when absent, so shekel shops are written as before
    return f'// {source}\nwindow.CAT = ' + json.dumps(cat, ensure_ascii=False) + ';\n'


def prices_json(items: list[dict], sym: str | None = None) -> str:
    """prices.json: every price the site shows, by its product name in the listing, so frontend/server.js puts the
    dashboard's price on the page and in window.MIR_PRICES, which catalog.js reads (3j.14). Names must match the listing."""
    sym = sym or SYMS[CUR]
    return json.dumps({i['name']: {'was': i['price'], 'sym': sym} for i in items}, ensure_ascii=False, indent=1) + '\n'


def price_row(it: dict) -> str:
    off = ''
    was = ''
    if it.get('was'):
        pct = round((1 - it['price'] / it['was']) * 100)
        was = f' <s aria-label="was {it["was"]:g}">{money_html(it["was"])}</s>'
        off = f'<span class="off">{pct}% off</span>' if pct >= 1 else ''
    size = '' if it['size'] == 'from' or not it['size'] else f'<span class="unit">{escape(it["size"])}</span>'
    if it.get('sizes'):   # "from" the cheapest size in stock when the sizes differ; catalog.js keeps it live
        fr = '' if is_from(it) else ' hidden'
        return f'<p class="pr-row"><span class="fr unit"{fr}>from </span><span class="pr">{money_html(low(it))}</span>{size}</p>'
    if it.get('price_kind') == 'quote':
        return '<p class="pr-row"><span class="pr">Ask for the price</span></p>'
    pre = '<span class="unit">from</span> ' if it['size'] == 'from' else ''
    return f'<p class="pr-row">{pre}<span class="pr">{money_html(it["price"])}</span>{was}{off}{size}</p>'


def card(it: dict, lazy: bool = True) -> str:
    load = ' loading="lazy" decoding="async"' if lazy else ' fetchpriority="high"'
    stripe = f' style="--stripe:{it["colour"]}"' if it.get('colour') else ''
    return (f'<li class="pc"{stripe}><a class="pc-a" data-f="link" data-id="{it["id"]}" href="{PAGE}.html?p={it["id"]}">'
            f'<span class="pc-ph"><img data-f="img" src="assets/p/{it["id"]}.webp" alt="{escape(it["name"], True)}" width="{it["w"]}" height="{it["h"]}"{load}></span>'
            f'<span class="pc-t"><b data-f="name">{escape(it["name"])}</b>{price_row(it)}</span></a>'
            f'<button class="btn btn-sm" type="button" data-add="{it["id"]}" aria-label="{'Choose flavours for ' if it.get('picks') else 'Choose a size of ' if it.get('sizes') else 'Add '}{escape(it["name"], True)}, {low(it):g}">{'Choose flavours' if it.get('picks') else 'Choose size' if it.get('sizes') else 'Add'}</button></li>')


def _shop_page(site, items: list[dict], cats: list[str], *, popular: str, wa: str, gig: str, lede: str, title_html: str,
              delivery_hint: str, lead_days: int = 1, addon: str = '', addon_line: str = '', note_label: str = 'Anything else',
              featured: bool = False, popular_said: bool = False, free_over: float = 0, test: str = '',
              delivery_fee: float = 0) -> str:
    """The shop page body: head, the most popular item's Add (the order test's #st-add), chips, groups, the product sheet,
    the three-step order. wa: the WhatsApp number in digits; gig: the listing's order form id; popular: an item id the
    owner calls most popular; addon: an item id offered once in the basket (3j.2), with addon_line its short reason.
    featured (20 Nov 2026, new sites; rules 3ah.3): the popular item opens the shop as one big photo with its name,
    price, line and Add, as the Baked Fresh reference does, instead of the one-line "Our most popular" button. Off by
    default, so a site already built keeps its shop as it was. Its small "Our most popular" label shows only with
    popular_said=True, when the owner said so (1.1: never a claim of ours).
    free_over (6 Dec 2026, new sites; Baymard and Flux, docs/inspo/videos-2026-12-06-pro-sites 6.3): the owner's own
    free-delivery threshold. The product sheet says "Free delivery over ₪250" and the basket says how much more is
    needed, then "free". 0 (the default) leaves the delivery line as it was. Only a figure the owner gave.
    test (7 Dec 2026, new sites only; rule 3at.3, docs/parts/tests.tsv): a site test id run on the order. Built in:
    "costs-in-basket", where version a shows the delivery or pickup line in "Your order" only from step 2 and version
    b from the first item added (the starter's look until now). Best with delivery_fee or free_over, so the line is a real figure.
    Off by default: an approved live site gets a test only with Tzvi's yes.
    delivery_fee (7 Dec 2026, new sites): the owner's delivery fee, copied from their order settings (the dashboard's
    order_settings.delivery_fee), which the server adds to every delivery order it saves (orders.py
    delivery_fee_for). The basket shows it as a line, the total includes it (free from free_over), so what the
    customer sees matches what is saved (check-order-data). 0 (the default) keeps "fee confirmed on WhatsApp"."""
    by = {i['id']: i for i in items}
    pop = by[popular]
    # the layout follows the number of products (shop research, 13 Nov 2026); shop.js keeps it right for the live list
    size = 'size-s' if len(items) <= 6 else 'size-m' if len(items) <= 40 else 'size-l'
    he = site.lang.startswith('he')
    empty = ('הסל עדיין ריק. נוסיף משהו מהחנות, והוא יופיע כאן.', 'לחנות') if he else \
        ('Your basket is empty. Tap Add on anything above and it shows here.', 'See the shop')
    chips = ''.join(f'<button class="chip" type="button" data-c="{escape(c, True)}">{escape(c)}</button>' for c in cats)
    groups = ''.join(
        f'<div class="grp" data-c="{escape(c, True)}"><h2 data-f="group">{escape(c)}</h2><ul class="cards four" data-f="items">'
        + ''.join(card(i, not (k == 0 and n < 4)) for n, i in enumerate([x for x in items if x['cat'] == c])) + '</ul></div>'
        for k, c in enumerate(cats))
    kicker = ('הכי מבוקש' if he else 'Our most popular') if popular_said else ''
    # featured: the page opens as one big photo of the popular item beside the page title, its line, and the item's name,
    # price and Add, so pictures fill a third of the first screen or more (check-five SHOPTOP)
    feat_html = (f'<header class="page-head feat-head"><div class="wrap"><div class="feat">'
                 f'<a class="feat-ph" href="{PAGE}.html?p={pop["id"]}"><img src="assets/p/{pop["id"]}.webp" alt="{escape(pop["name"], True)}" width="{pop["w"]}" height="{pop["h"]}" fetchpriority="high"></a>'
                 f'<div class="feat-t"><h1>{title_html}</h1><p class="lede">{lede}</p>'
                 f'<div class="feat-i">{f"<p class=\"feat-k\">{kicker}</p>" if kicker else ""}<h2 id="feat-h">{escape(pop["name"])}</h2>{price_row(pop)}'
                 f'{"<p class=\"feat-d\">" + escape(pop["desc"]) + "</p>" if pop.get("desc") else ""}'
                 f'<button class="btn" id="st-add" type="button" data-add="{pop["id"]}">{"הוספה" if he else "Add"} {escape(pop["name"])}, {money_html(pop["price"])}</button></div></div></div></div></header>\n')
    add_html = ''
    if addon:
        a = by[addon]
        add_html = f'''
            <div class="addon" id="addon" hidden>
              <img src="assets/p/{a['id']}.webp" alt="" width="96" height="64" loading="lazy" decoding="async">
              <p><b>{escape(addon_line)}</b>{escape(a['name'])}, {money_html(a['price'])}</p>
              <span class="addon-b"><button class="btn btn-sm" type="button" data-add="{a['id']}" aria-label="Add {escape(a['name'], True)}">Add</button><button class="btn-line" type="button" id="addon-no">No thanks</button></span>
            </div>'''
    return f'''{feat_html if featured else site.page_head(title_html, lede)}
  {'' if featured else f'<div class="wrap"><p class="st-top">Our most popular: <button class="btn-line" id="st-add" type="button" data-add="{pop["id"]}">Add {escape(pop["name"])}, {money_html(pop["price"])}</button></p></div>'}
  <div class="wrap">
    <div class="filters" id="filters" role="group" aria-label="Go to a kind"><div class="chips">{chips}</div></div>
    <div id="cat" class="{size}" data-mir-popular data-mir-catalog data-href="{PAGE}.html?add={{name}}" data-other="More from {escape(site.short, True)}" data-out="Out of stock">
      <div data-mir-list>{groups}</div>
      <template data-mir-group><div class="grp"><h2 data-f="group"></h2><ul class="cards four" data-f="items"></ul></div></template>
      <template data-mir-item><li class="pc"><a class="pc-a" data-f="link"><span class="pc-ph"><img data-f="img" alt=""></span><span class="pc-t"><b data-f="name"></b><span data-f="price"></span></span></a></li></template>
    </div>
  </div>
  <dialog class="sheet" id="sheet" aria-labelledby="sh-name">
    <span class="grab" aria-hidden="true"></span>
    <button class="sh-close" id="sh-x" type="button" aria-label="Close">×</button>
    <div class="sh-in">
      <figure class="sh-ph"><img id="sh-img" alt="" width="1200" height="800"></figure>
      <div>
        <h2 id="sh-name"></h2>
        <p class="pr-row"><span class="pr" id="sh-pr"></span><span class="unit" id="sh-size"></span></p>
        <fieldset class="sizes-pick" id="sh-sizes" hidden></fieldset>
        <p class="desc" id="sh-desc"></p>
        <div class="sh-more" id="sh-more" hidden></div>
        <div class="buy">
          <span class="step"><button type="button" data-d="-1" aria-label="One fewer">−</button><output id="sh-n">1</output><button type="button" data-d="1" aria-label="One more">+</button></span>
          <button class="btn" id="sh-add" type="button"><span>Add</span></button>
        </div>
        {f'<p class="hint" id="sh-free">{"משלוח חינם מעל" if he else "Free delivery over"} {money_html(free_over)}</p>' if free_over else ''}
      </div>
    </div>
  </dialog>
  <form id="form" novalidate>
  <section class="sec is-empty" id="order" aria-labelledby="h-basket" data-wa="{wa}" data-gig="{gig}" data-name="{escape(site.short, True)}" data-addon="{addon}" data-lead-days="{lead_days}"{f' data-free-over="{free_over:g}"' if free_over else ''}{f' data-delivery-fee="{delivery_fee:g}"' if delivery_fee else ''}{f' data-ab="{test}"' if test else ''}>
    <div class="wrap">
      <p class="o-empty">{escape(empty[0])} <a class="lnk" href="#cat">{escape(empty[1])}</a></p>
      <ol class="osteps" id="steps" aria-label="Order steps">
        <li class="is-now" aria-current="step"><button type="button" data-go="1">Step 1: Your basket</button></li>
        <li><button type="button" data-go="2">Step 2: Delivery or pickup</button></li>
        <li><button type="button" data-go="3">Step 3: Your details</button></li>
      </ol>
      <div class="form">
        <div>
          <div class="card ostep" data-s="1">
            <h2 id="h-basket">Your basket</h2>
            <ul class="blist" id="sum-list"><li><span>Your basket is empty. Choose something above to add it.</span></li></ul>
            <p class="err" id="e-items" role="alert"></p>{add_html}
          </div>
          <div class="card ostep" data-s="2" hidden>
            <h2>Delivery or pickup</h2>
            <div class="ful chips" role="radiogroup" aria-label="Delivery or pickup"><label class="chip"><input type="radio" name="ful" value="delivery" checked>Delivery</label><label class="chip"><input type="radio" name="ful" value="pickup">Pickup</label></div>
            <div id="w-addr"><label class="f" for="addr">Delivery address</label><input class="fld" id="addr" autocomplete="street-address" maxlength="160" placeholder="Street, number, city"><p class="err" id="e-addr" role="alert"></p><p class="hint">{escape(delivery_hint)}</p></div>
            <div id="w-when"><label class="f" for="when" id="when-l">Delivery day</label><input class="fld" id="when" type="date"><p class="hint" id="h-pick" hidden>We send the pickup address on WhatsApp.</p><p class="err" id="e-when" role="alert"></p><button type="button" class="chip" id="first-day" hidden>Choose the first day</button></div>
          </div>
          <div class="card ostep" data-s="3" hidden>
            <h2>Your details</h2>
            <div id="w-me"><label class="f" for="me">Your name</label><input class="fld" id="me" autocomplete="name" maxlength="80"><p class="err" id="e-me" role="alert"></p></div>
            <div id="w-ph"><label class="f" for="ph">Your phone</label><input class="fld" id="ph" type="tel" autocomplete="tel" maxlength="30"><p class="err" id="e-ph" role="alert"></p></div>
            <label class="f" for="note">{escape(note_label)}</label>
            <textarea class="fld" id="note" maxlength="500"></textarea>
          </div>
        </div>
        <aside class="card sum" id="c-items" aria-live="polite">
          <h3>Your order</h3>
          <ul id="sum-mini"><li><span>Nothing yet</span></li></ul>
          <p class="sum-where" id="sum-where" hidden></p>
          <div class="total"><span>Total</span><span id="total" data-order-total>0</span></div>
          <button class="btn" id="send" type="submit"><span>Next: delivery or pickup</span></button>
          <button class="back" id="back" type="button" hidden>Back</button>
          <p class="note" id="send-note">Next: delivery or pickup, and the day.</p>
          <p class="sent" id="sent" role="status" hidden></p>
          <a class="keep lnk" href="#cat">Keep shopping</a>
        </aside>
      </div>
    </div>
  </section>
  </form>
'''


def shop_page(*args, page: str = 'shop', sym: str | None = None, **kw) -> str:
    """shop_page for a shop on another page or in another currency (Cakes by Tova's gifts, in dollars, on gifts.html):
    the cards, the featured photo and the catalog link to page.html, and the prices show in sym; both are put back after,
    so the business's own shop and every other site are as before."""
    global PAGE, CUR
    was = PAGE, CUR
    PAGE = page
    if sym: CUR = {v: k for k, v in SYMS.items()}.get(sym, CUR)
    try:
        return _shop_page(*args, **kw)
    finally:
        PAGE, CUR = was
