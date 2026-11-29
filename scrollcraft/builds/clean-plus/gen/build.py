"""Clean Plus. Run from this folder: python gen/build.py (or from gen/).
Writes index.html, book.html, contact.html, site.css, site.js, gift.js, prices.json.
Every fact is from the owner's listing (src/record.json) or flyer (src/owner/p01.jpg)."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
os.chdir(ROOT)
sys.path.insert(0, '../../starter')
import sitekit as kit

P = kit.price
PRICE = 325                      # the listing's one price: Weekly cleaning 4 hours, ILS
TIER = 'Weekly cleaning 4 hours'
GIG = '8d8bb8e8-1571-45ce-a6e9-5b177b83561e'
WA = '+972 58-713-0664'          # the listing's WhatsApp (flyer's 058 number asked, question 1)
ARW = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>'
HOUSE = '<svg class="house" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>'
def icon(paths):
    return f'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{paths}</svg>'
I_CAL = icon('<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>')
I_USER = icon('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>')
I_SHIELD = icon('<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>')
I_BAG = icon('<path d="M5 8h14l-1.2 12.5H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>')
I_DEEP = icon('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>')
I_ONCE = icon('<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M12 11v5M9.5 13.5h5"/>')

# ---------- css and js from the starter ----------
css = open('../../starter/site.css', encoding='utf8').read()
cut = css.index('/* ── BELOW HERE')
head = css[:cut]
head = re.sub(r'  --ground:.*?--line: #E5E5E5;',
              '  --ground: #FFFFFF; --surface: #EFF3FE; --ink: #1B2137; --soft: #4B5368; --accent: #3062E5; --accent-ink: #FFFFFF; --line: #D9E1F5;\n  --accent-deep: #2149B8; --gold: #E8A03A; --on-dark: #8FAEFF;',
              head, flags=re.S)
head = head.replace('--font-head: Georgia, serif; --font-body: system-ui, sans-serif;', "--font-head: 'Plus Jakarta Sans', system-ui, sans-serif; --font-body: 'Public Sans', system-ui, sans-serif;")
head = head.replace('--r: 16px;', '--r: 18px;')
head = head.replace('html { scroll-behavior: smooth; }', 'html { scroll-behavior: smooth; overflow-x: clip; } body { overflow-x: clip; }')
own = open('gen/own.css', encoding='utf8').read()
open('site.css', 'w', encoding='utf8').write(head + css[cut:].split('\n')[0] + '\n' + own)
js = open('../../starter/site.js', encoding='utf8').read().replace('CHANGE-ME-basket-v1', 'clean-plus-v1')
open('site.js', 'w', encoding='utf8').write(js)
open('gift.js', 'w', encoding='utf8').write(open('../../starter/gift.js', encoding='utf8').read())
open('prices.json', 'w', encoding='utf8').write(json.dumps({TIER: {'was': PRICE, 'sym': '₪'}}, ensure_ascii=False, indent=2) + '\n')

SITE = kit.Site(
    name='Clean Plus', short='Clean Plus', slug='clean-plus',
    pages=[('index', 'Home'), ('book', 'Build your plan'), ('contact', 'Contact')],
    contacts=[kit.Contact('whatsapp-only', WA)],
    fonts='family=Plus+Jakarta+Sans:wght@700;800&family=Public+Sans:wght@400;600',
    cta=('book.html', 'Build your plan'), bar=(f'₪{PRICE} a visit', 'Weekly, 4 hours'),
    place='Jerusalem', close_title='A clean home every week, on the day you choose.',
    mark_html=HOUSE, count=False,
    about='Weekly home cleaning all around Jerusalem.',
    ordering=('How it works', ['Pick your day and what you need', 'We confirm on WhatsApp', 'All around Jerusalem']),
    ld_type='HouseCleaningService',
    ld_extra={'areaServed': 'Jerusalem', 'makesOffer': {'@type': 'Offer', 'name': TIER, 'price': PRICE, 'priceCurrency': 'ILS'}})

# ---------- the plan board (CP-X1): four weeks, Sunday to Friday; without a script it shows weekly Tuesdays ----------
DAYS = [('sun', 'Sun'), ('mon', 'Mon'), ('tue', 'Tue'), ('wed', 'Wed'), ('thu', 'Thu'), ('fri', 'Fri')]
def cell(w, d, lab):
    visit = '<span class="visit" data-l="4 hours"><i class="booked" aria-hidden="true"></i><span class="vl">4 hours</span></span>' if d == 'tue' else ''
    return f'<button type="button" class="day" data-w="{w}" data-d="{d}" aria-label="{lab}, week {w + 1}"><span class="dn" aria-hidden="true"></span>{visit}</button>'
GRID = ''.join(f'<div class="wk" role="group" aria-label="Week {w + 1}">' + ''.join(cell(w, d, lab) for d, lab in
              [(d, {'sun': 'Sunday', 'mon': 'Monday', 'tue': 'Tuesday', 'wed': 'Wednesday', 'thu': 'Thursday', 'fri': 'Friday'}[d]) for d, _ in DAYS]) + '</div>' for w in range(4))
# 26 Nov 2026, the owner: "I have many options for 2 hours ... but it appears as if there is only a 4-hour plan".
# The listing prices only the 4-hour visit, so a 2-hour visit is offered with its price sent on WhatsApp (asked).
LENS = [('4', '4 hours'), ('2', '2 hours')]
PILLS = [('week', 'Every week'), ('2weeks', 'Every <span class="lg">two</span><span class="sm">2</span> weeks'), ('once', 'Just once')]
BOARD = f'''<div class="board" id="board" aria-labelledby="board-h">
          <div class="board-top"><h2 id="board-h">Your plan</h2><p class="month" id="month" aria-hidden="true"></p></div>
          <div class="pills" role="radiogroup" aria-label="How often">{''.join(f'<button type="button" role="radio" class="pill" data-often="{v}" aria-checked="{"true" if v == "week" else "false"}">{t}</button>' for v, t in PILLS)}<span class="glide" aria-hidden="true"></span></div>
          <div class="lens" role="radiogroup" aria-label="How long">{''.join(f'<button type="button" role="radio" class="len" data-len="{v}" aria-checked="{"true" if v == "4" else "false"}">{t}</button>' for v, t in LENS)}</div>
          <div class="cal" id="cal">
            <div class="wk head" aria-hidden="true">{''.join(f'<span>{t}</span>' for _, t in DAYS)}</div>
            {GRID}
          </div>
          <p class="hint">Tap a day to move your visit.</p>
          <ul class="perks" aria-label="With every visit"><li class="perk"><span class="pk" aria-hidden="true"></span>Professional, vetted cleaners</li><li class="perk"><button type="button" class="toggle" data-opt="same" aria-pressed="false"><span class="tk" aria-hidden="true"></span><span class="tl">Same cleaner every week</span></button></li><li class="perk"><button type="button" class="toggle" data-opt="sup" aria-pressed="false"><span class="tk" aria-hidden="true"></span><span class="tl">We bring the supplies</span></button></li></ul>
          <p class="sentence" id="sentence" aria-live="polite">Every Tuesday, 4 hours, <b>{P(PRICE)} a visit</b>.</p>
          <ul class="lines" id="lines" aria-live="polite"></ul>
          <a class="btn" id="board-go" href="book.html?often=week&amp;day=tue">Build your plan <span class="arw" aria-hidden="true">→</span></a>
        </div>'''

# 25 Nov 2026 (Tzvi: "do all 3"): same cleaner, professionals and supplies moved onto the plan board as ticks; three photo tiles stay
# the flyer's six tiles, in its words; four of them change the plan (a toggle), two are what every visit is
OPTS = [
    ('weekly', I_CAL, 'Weekly visits', 'Every week, every two weeks or just once. Choose it on your plan.', ''),
    ('deep', I_DEEP, 'Deep cleaning', 'For move-ins, after renovations or a full reset.', 'Make it a deep clean'),
    ('once', I_ONCE, 'One-time cleaning', 'Before Shabbat, holidays or guests.', 'Make it one time'),
]
# two tiles carry a picture, the rest their own colour, in three widths (23 Nov 2026, Tzvi: "build all five")
# 24 Nov 2026 (Tzvi: "do all 4", judges twice: muddy photo tiles, empty pale ones): three big bright photo tiles, the
# photo above clean white words, no dark shade; the other three a slim row beneath
TILE_PIC = {'weekly': 'assets/room-day-wide.webp', 'deep': 'assets/clean-bath.webp', 'once': 'assets/clean-bed.webp'}
def opt(k, ic, name, line, act):
    btn = f'<button type="button" class="toggle" data-opt="{k}" aria-pressed="false"><span class="tk" aria-hidden="true"></span><span class="tl">{act}</span></button>' if act else ''
    bg = f'<img class="o-bg" src="{TILE_PIC[k]}" alt="" loading="lazy" decoding="async" width="960" height="960">' if k in TILE_PIC else ''
    return f'<li class="o o-{k}{" o-photo" if bg else ""}">{bg}<span class="oi">{ic}</span><h3>{name}</h3><p>{line}</p>{btn}</li>'
OPTIONS = f'''<div class="pick" id="pick">
          <h2 id="h-pick">Pick what fits your home</h2>
          <p class="lede">Each option you choose goes onto your plan above and into your WhatsApp message below, ready to send.</p>
          <ul class="otiles">{''.join(opt(*o) for o in OPTS)}</ul>
          <div class="pick-plan wa" role="group" aria-label="Your plan, as it will arrive on WhatsApp"><p class="wa-to"><span class="wa-av" aria-hidden="true">{HOUSE}</span><b>Clean Plus</b><span>WhatsApp</span></p>
          <div class="wa-bub" id="wa-bub"><p class="wa-hi">Hi Clean Plus, here is my plan:</p><p class="sentence" id="pick-sentence" aria-live="polite">Every Tuesday, 4 hours, <b>{P(PRICE)} a visit</b>.</p><ul class="lines" id="pick-lines"></ul><span class="wa-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>
          <a class="btn" id="pick-go" href="book.html?often=week&amp;day=tue">Build your plan <span class="arw" aria-hidden="true">→</span></a></div>
        </div>'''

OPENING = f'''  <section class="open" id="open" aria-labelledby="h1">
    <div class="open-ph">
      {kit.picture('assets/hero-bed-wide.webp', 'Hands smoothing fresh white linen on a bed in a sunlit Jerusalem bedroom', 1920, 1080, tall='assets/room-day-tall.webp', tall_wh=(1080, 1920), first=True).replace('(max-aspect-ratio: 1/1)', '(max-width: 600px) and (max-aspect-ratio: 1/1)')}
    </div>
    <div class="wrap open-grid">
      <div class="hero">
        <p class="kick">Weekly cleaning in Jerusalem</p>
        <h1 id="h1">Home cleaning,<br><span class="em">your way.</span></h1>
        <p class="sub">Pick your day and your hours, then send your plan on WhatsApp.</p>
        <div class="hero-act">
          <a class="btn" href="book.html">Build your plan <span class="arw" aria-hidden="true">→</span></a>
        </div>
        {kit.facts([f'Weekly, 4 hours, {P(PRICE)}', 'All around Jerusalem', f'WhatsApp {WA}'])}
      </div>
      <aside class="board-col" aria-label="Your cleaning plan">
        {BOARD}
      </aside>
    </div>
  </section>
  <section class="sec picks" id="pick-sec" aria-labelledby="h-pick">
    <div class="wrap">
      {OPTIONS}
    </div>
  </section>
'''

PRICE_SEC = f'''  <section class="sec cost" id="cost" aria-labelledby="h-cost">
    <div class="wrap cost-grid">
      <div class="pcard">
        <p class="kick">Weekly cleaning</p>
        <p class="amt"><span class="big">{P(PRICE)}</span><span class="unit">a visit<br>4 hours</span></p>
        <h2 id="h-cost">Four hours of cleaning every week for {P(PRICE)}</h2>
        <p>Want 2 hours instead? We send the price on WhatsApp, and the same for deep, one-time and every-two-weeks cleans.</p>
        <a class="btn" href="book.html">Build your plan <span class="arw" aria-hidden="true">→</span></a>
      </div>
      <div class="steps">
        <h2 id="h-steps">Your plan in three steps</h2>
        <ol class="plain">
          <li><b>Pick your day and what you need</b><span>On the plan at the top of this page or on Build your plan.</span></li>
          <li><b>Send it on WhatsApp</b><span>Your plan is written out for you, ready to send to {WA}.</span></li>
          <li><b>We confirm your first visit</b><span>On WhatsApp, anywhere in Jerusalem.</span></li>
        </ol>
      </div>
    </div>
  </section>
'''


# a thin strip between the photos and the gallery: the page needs one short band among its middling sections (check-heights),
# and it names the same six places as the map, so it says nothing the map does not (Tzvi, 29 Nov 2026: keep these six)
AREAS = '''  <section class="strip" aria-label="Where we clean">
    <div class="wrap"><p>We clean in <b>Ramot</b>, <b>Pisgat Ze'ev</b>, <b>Kiryat HaYovel</b>, <b>Armon HaNatziv</b>, <b>Gilo</b> and the <b>Old City</b>.</p></div>
  </section>
'''

# ---------- pictures (23 Nov 2026, Tzvi: "you can generate cleaning pics"; gen/clean-pics-brief.md) ----------
# generated homes, never shown as the owner's team, a customer's home or their work; the words ask, they do not claim
PICS = f'''  <section class="sec pics" id="pics" aria-labelledby="h-pics">
    <div class="wrap pics-head">
      <h2 id="h-pics">Come home to <span class="em">clean.</span></h2>
      <p>Kitchen, bathrooms, bedrooms: tell us on WhatsApp what matters most in your home, and it goes into your plan.</p>
    </div>
    <div class="pics-strip">
      <figure class="pic pic-k">{kit.picture('assets/clean-kitchen.webp', 'A hand wiping a pale stone kitchen counter with a blue cloth in morning sun', 960, 1280)}<figcaption>Kitchens</figcaption></figure>
      <figure class="pic pic-b">{kit.picture('assets/clean-bed.webp', 'A freshly made white bed with a pale blue throw in morning sun', 960, 960)}<figcaption>Bedrooms</figcaption></figure>
      <figure class="pic pic-t">{kit.picture('assets/clean-bath.webp', 'A white basin on a pale stone counter with folded blue towels', 960, 960)}<figcaption>Bathrooms</figcaption></figure>
    </div>
  </section>
'''

SITE.write('index', 'Clean Plus · Weekly home cleaning in Jerusalem',
           f'Home cleaning, your way. Weekly home cleaning all around Jerusalem, 4 hours for ₪{PRICE}. Build your plan and send it on WhatsApp.',
           'og.webp', OPENING + PRICE_SEC + PICS + AREAS + kit.gallery('From our cleans') + kit.faq('Your questions'),
           '<script>\n' + open('gen/board.js', encoding='utf8').read() + '\n</script>\n')

# ---------- the map in the close band (23 Nov 2026, Tzvi: "Do all 3"; Molly Maid's "find your local office" map) ----------
# Jerusalem's city boundary from OpenStreetMap (Nominatim, simplified to 150 points: gen/jerusalem-outline.txt), drawn
# as one line that draws itself when the band comes into view, then the whole city lights up (Tzvi, 23 Nov 2026: "Light up
# the whole city"; one dot read as "only the Old City"). The Old City is a small labelled landmark. Decoration only: the words say
# "All around Jerusalem", the listing's own words.
# 26 Nov 2026 (Tzvi: "do all 3"): the gold route runs from the Old City through five real neighbourhoods, placed by
# their distance from it (about 17.5 px a km on this outline), each stop lit and named as the line reaches it
STOPS = [('Armon HaNatziv', 228, 292, 'start'), ('Gilo', 170, 330, 'middle'), ('Kiryat HaYovel', 118, 261, 'start'),
         ('Ramot', 144, 147, 'end'), ("Pisgat Ze'ev", 240, 147, 'start')]
def _curve(pts):  # a smooth line through every point (Catmull-Rom as cubic Beziers)
    d = f'M{pts[0][0]} {pts[0][1]}'
    for k in range(len(pts) - 1):
        p0, p1, p2 = pts[max(k - 1, 0)], pts[k], pts[k + 1]; p3 = pts[min(k + 2, len(pts) - 1)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6); c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f' C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]} {p2[1]}'
    return d
def _tag(n, x, y, a, i):  # 15px clear of its stop, so the resting dot's glow never touches a name (29 Nov 2026); a navy tag behind each name, so it is read on its own dark ground (readable.mjs, 26 Nov 2026)
    w = len(n) * 7.2 + 10; tx = x + 15 if a == 'start' else x - 15 if a == 'end' else x
    left = tx - 4 if a == 'start' else tx - w + 4 if a == 'end' else tx - w / 2
    ty = y + (25 if a == 'middle' else 3.5)
    return f'<rect class="tag" x="{left:.1f}" y="{ty - 15:.1f}" width="{w:.1f}" height="21" rx="5" style="--d:{i}"/>'
# 29 Nov 2026 (Tzvi, watching the video: "the map was acting weird, I don't like the line, it should just show dots for
# the different cities they probably serve"): no route line and no driving dot; a dot and a name for each area
ROUTE = (''.join(f'<circle class="stop" cx="{x}" cy="{y}" r="4" style="--d:{i}"/>{_tag(n, x, y, a, i)}<text class="sl" x="{x + (15 if a == "start" else -15 if a == "end" else 0)}" y="{y + (25 if a == "middle" else 3.5)}" text-anchor="{a}" style="--d:{i}">{n}</text>'
                   for i, (n, x, y, a) in enumerate(STOPS)))
_vb, _path = open('gen/jerusalem-outline.txt', encoding='utf8').read().split('\n', 1)
JMAP = (f'<svg class="jmap" viewBox="{_vb}" aria-hidden="true" focusable="false"><path d="{_path.strip()}" pathLength="1"/>'
        + ROUTE + '<circle class="stop" style="--d:-1" cx="214" cy="243" r="4"/><rect class="tag ot" x="140" y="227" width="70" height="15" rx="4"/><text x="206" y="239" text-anchor="end">Old City</text></svg>')
_i = open('index.html', encoding='utf8').read()
_h = _i.index('<h2>', _i.index('<section class="close"'))
_i = _i[:_h] + '<p class="area">All around Jerusalem</p>\n        ' + _i[_h:]
_end = _i.index('</section>', _i.index('<section class="close"'))
_i = _i[:_end] + '  ' + JMAP + '\n  ' + _i[_end:]
open('index.html', 'w', encoding='utf8').write(_i)

# ---------- plan: the request that writes its own plan (3x.9) ----------
def chips(name, opts, label_id, kind='radio'):
    role = 'radiogroup' if kind == 'radio' else 'group'
    return f'<div class="opts" role="{role}" aria-labelledby="{label_id}">' + ''.join(
        f'<label class="opt"><input type="{kind}" name="{name}" value="{v}"><span class="box">{t}</span></label>' for v, t in opts) + '</div>'
KINDS = [('regular', f'Regular visits'), ('deep', 'Deep cleaning'), ('once', 'One-time cleaning'), ('other', 'Something else')]
OFTEN = [('week', 'Every week'), ('2weeks', 'Every two weeks')]
LEN = [('4', f'4 hours, {P(PRICE)}'), ('2', '2 hours, we send the price on WhatsApp')]
EXTRA = [('same', 'The same cleaner each visit'), ('sup', 'Bring equipment and supplies')]
WDAY = [(d, {'sun': 'Sunday', 'mon': 'Monday', 'tue': 'Tuesday', 'wed': 'Wednesday', 'thu': 'Thursday', 'fri': 'Friday'}[d]) for d, _ in DAYS] + [('any', 'Any day')]
# start times that fit the visit inside the listing's 9:00 to 17:00, on its 90-minute grid (the dashboard needs one);
# the last two only fit a 2-hour visit (plan.js hides them for 4 hours)
PART = [('09:00', '9:00'), ('10:30', '10:30'), ('12:00', '12:00'), ('13:30', '13:30'), ('15:00', '15:00')]
STEPBAR = '<ol class="osteps" aria-label="Plan steps">' + ''.join(
    f'<li class="{"is-now" if i == 1 else ""}"{" aria-current=\"step\"" if i == 1 else ""}><button type="button" data-go="{i}">Step {i}: {t}</button></li>'
    for i, t in [(1, 'Your plan'), (2, 'When and where'), (3, 'Your details')]) + '</ol>'
PLAN = SITE.page_head('Build your plan', 'Choose what you need. Your plan is written out as you go, ready to send on WhatsApp.') + f'''  <section class="sec req" id="book" aria-label="Your plan">
    <form class="wrap form" id="form" novalidate>
      <div>
        {STEPBAR}
        <div class="card ostep" data-s="1">
          <h2>Your plan</h2>
          <div id="w-kind"><p class="f" id="kind-l">What kind of clean?</p>{chips('kind', KINDS, 'kind-l')}<p class="err" id="e-kind"></p></div>
          <div id="w-len" class="keep"><p class="f" id="len-l">How long?</p>{chips('len', LEN, 'len-l')}</div>
          <div id="w-often" class="keep"><p class="f" id="often-l">How often?</p>{chips('often', OFTEN, 'often-l')}<p class="err" id="e-often"></p></div>
          <div id="w-extra"><p class="f" id="extra-l">Anything to add? (optional)</p>{chips('extra', EXTRA, 'extra-l', 'checkbox')}</div>
        </div>
        <div class="card ostep" data-s="2" hidden>
          <h2>When and where</h2>
          <div id="w-wday" class="keep"><p class="f" id="wday-l">Which day of the week?</p>{chips('wday', WDAY, 'wday-l')}<p class="err" id="e-wday"></p></div>
          <div id="w-day"><label class="f" for="day" id="day-l">The first day you would like</label><input class="fld" id="day" name="day" type="date"><p class="err" id="e-day"></p></div>
          <div id="w-part"><p class="f" id="part-l">Start time<span class="only-reg"> (the visit is <span id="len-h">4 hours</span>)</span></p>{chips('part', PART, 'part-l')}<p class="err" id="e-part"></p></div>
          <div id="w-where"><label class="f" for="where">Your neighbourhood in Jerusalem</label><input class="fld" id="where" name="where" type="text" autocomplete="address-level3" maxlength="80" placeholder="For example Baka, Katamon, Ramot"><p class="err" id="e-where"></p></div>
        </div>
        <div class="card ostep" data-s="3" hidden>
          <h2>Your details</h2>
          <div id="w-me"><label class="f" for="me">Your name</label><input class="fld" id="me" name="name" type="text" autocomplete="name" maxlength="80"><p class="err" id="e-me"></p></div>
          <div id="w-ph"><label class="f" for="ph">Your phone</label><input class="fld" id="ph" name="tel" type="tel" autocomplete="tel" inputmode="tel" maxlength="30"><p class="err" id="e-ph"></p></div>
          <label class="f" for="note">Anything we should know about your home? (optional)</label><textarea class="fld" id="note" name="note" rows="3" maxlength="400"></textarea>
          <div id="mir-code"></div><script>window.MirCode=window.MirCode||{{mount:function(){{}},refresh:function(){{}},code:function(){{return null}},after:function(n){{return n}},text:function(){{return ""}}}};</script>
        </div>
      </div>
      <aside class="card sum" aria-labelledby="sum-h">
        <h2 id="sum-h">Your plan</h2>
        <p class="para" id="para" aria-live="polite">Choose the kind of clean, and your plan is written here.</p>
        <ul class="lines" id="sum-lines"></ul>
        <p class="total" id="total-line">Weekly, 4 hours <b>{P(PRICE)} a visit</b></p>
        <p class="status" id="status" role="status" aria-live="polite"></p>
        <button class="btn" id="send" type="submit"><span id="send-l">Next: when and where</span></button>
        <button class="back" id="back" type="button" hidden>Back</button>
        <p class="note" id="send-note">Nothing to pay on this page.</p>
      </aside>
    </form>
  </section>
'''
PLAN_JS = open('gen/plan.js', encoding='utf8').read().replace('__GIG__', GIG).replace('__TIER__', TIER).replace('__PRICE__', str(PRICE))
SITE.write('book', 'Build your plan · Clean Plus',
           f'Every week, every two weeks or just once, on the day you choose. Weekly 4 hours ₪{PRICE}. Sent to Clean Plus on WhatsApp.',
           'og.webp', PLAN + SITE.gift_section(), '<script>\n' + PLAN_JS + '\n</script>\n<script src="gift.js"></script>\n')

# ---------- contact ----------
CONTACT = SITE.page_head('Talk to us on WhatsApp', 'Tell us what you need, and we will build the right plan with you.') + f'''  <section class="sec contact" aria-label="How to reach us">
    <div class="wrap contact-grid">
      <div class="card"><h2>Write to us</h2><p>{SITE.contacts[0].html()}</p><p>For plans, questions and changes to a visit.</p></div>
      <div class="card"><h2>Where we clean</h2><p>All around Jerusalem.</p></div>
      <div class="card"><h2>The price</h2><p>Weekly cleaning, 4 hours: {P(PRICE)} a visit.</p><p>2 hours, or another kind of clean: we send the price on WhatsApp. <a href="book.html">Build your plan</a></p></div>
    </div>
  </section>
'''
SITE.write('contact', 'Contact · Clean Plus',
           f'WhatsApp Clean Plus on {WA} for weekly home cleaning all around Jerusalem.',
           'og.webp', CONTACT)

# finishing touches every page shares
for pg in ('index', 'book', 'contact'):
    t = open(pg + '.html', encoding='utf8').read()
    t = t.replace('<span class="arw" aria-hidden="true">→</span>', '<span class="arw" aria-hidden="true"><i class="ln"></i>' + ARW + '</span>')
    t = t.replace('<span>Clean Plus</span></a>\n  <nav', '<span class="nm">Clean <b>Plus</b></span></a>\n  <nav', 1)
    # the shekel glyph now comes from assets/shekel-*.woff2 under the 'Public Sans' name (own.css, 24 Nov 2026)
    t = t.replace('<meta name="viewport"', '<meta name="site-category" content="service">\n<meta name="offers" content="weekly home cleaning">\n<meta name="viewport"', 1)
    open(pg + '.html', 'w', encoding='utf8').write(t)
print('built')
