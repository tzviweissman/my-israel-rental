/*
 * What the standard order page does, on a designed site's own order form (Tzvi, 6 Nov 2026: a new feature reaches every
 * business, the designed sites first). frontend/server.js adds this script to any designed page with a form, so no site
 * has to be rebuilt and a new site has it from the start. If it never arrives, the page works as its own code says.
 *
 *   - a small line under the phone: use a number that gets texts
 *   - under the email: the terms and privacy line
 *   - an email box, required, under the phone (found by input[type=tel][autocomplete=tel]; a page's own email box is used
 *     when it has one). The address is added to what the page sends, on a later page too (KasherMyBnB).
 *   - texts on (data-texts on this script, from the business's switch): no WhatsApp. The order is saved, then the customer
 *     goes to the tracking page; the words on the form stop promising WhatsApp. A save that failed still opens WhatsApp,
 *     so an order is never lost.
 *   - texts on: a small "Have questions? Message us on WhatsApp" under the send button, from the page's own WhatsApp link.
 *   - texts off, on a phone: the WhatsApp app, not the web page in a new tab.
 *
 * The pages open a blank tab inside the tap and fill it once the order is saved, so window.open and fetch are the two
 * places every form passes through.
 * ponytail: the WhatsApp wording is matched by pattern, so a new phrase on a new site needs a line in WORDS.
 */
(function () {
  'use strict';
  var script = document.currentScript;
  var TEXTS = !!(script && script.dataset.texts);
  var PHONE = /iPhone|iPod|Android/i.test(navigator.userAgent);
  var KEY = 'mir-order-email';
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var SEND = 'a#order, #place, #place2, #placeBar, #send, a[href$="book-review"]';
  var he = function () { return (document.documentElement.lang || '').indexOf('he') === 0; };
  var T = function () {
    return he()
      ? { hint: 'כדאי מספר שמקבל הודעות טקסט, כדי לקבל עדכונים על ההזמנה', consent: ['בשליחה אתם מסכימים ל', 'תנאי השימוש', ' ול', 'מדיניות הפרטיות', '.'], email: 'אימייל', bad: 'צריך אימייל תקין, כדי לקבל עדכונים על ההזמנה' }
      : { hint: 'Use a number that gets texts, so you hear about your order', consent: ['By sending, you agree to the ', 'Terms', ' and the ', 'Privacy policy', '.'], email: 'Your email', bad: 'Add your email, so you hear about your order' };
  };
  var stored = function () { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  var input = null;
  var email = function () { return input ? input.value.trim() : stored(); };

  // ── the email and the line under the phone
  function line(cls, css, text) {
    var p = document.createElement('div');
    p.className = cls; p.style.cssText = 'display:block;font-size:12px !important;line-height:1.4;margin-top:4px;text-align:start;' + css; p.textContent = text;
    return p;
  }
  function shell(phone) {
    // the phone's own box: as far up as nothing else to fill is inside it
    var w = phone;
    while (w.parentElement && w.parentElement.querySelectorAll('input,textarea,select').length === 1) w = w.parentElement;
    return w;
  }
  function makeBox(phone, w) {
    var c = w.cloneNode(true);
    [c].concat([].slice.call(c.querySelectorAll('*'))).forEach(function (el) {
      el.removeAttribute('data-mir-key'); el.removeAttribute('data-need'); el.removeAttribute('id');
      if (el.classList.contains('err') || el.classList.contains('msg') || el.classList.contains('mir-hint')) el.remove();
    });
    var box = c.matches('input') ? c : c.querySelector('input');
    box.id = 'mir-email'; box.name = 'email'; box.type = 'email'; box.value = '';
    box.setAttribute('autocomplete', 'email'); box.setAttribute('inputmode', 'email'); box.setAttribute('maxlength', '200'); box.setAttribute('dir', 'ltr');
    if (phone.placeholder) box.placeholder = T().email; else box.removeAttribute('placeholder');
    box.setAttribute('aria-label', T().email);
    var label = c.querySelector('label') || (c.matches('label') ? c : null);
    if (label && label !== c) { label.setAttribute('for', 'mir-email'); label.textContent = T().email; if (label.hasAttribute('data-en')) label.setAttribute('data-en', 'Your email'); }
    w.parentNode.insertBefore(c, w.nextSibling);
    // a page that styles input[type=tel] by type leaves an email box bare (Michal Balloons)
    var from = getComputedStyle(phone), to = getComputedStyle(box);
    ['width', 'height', 'padding', 'border', 'borderRadius', 'background', 'color', 'font', 'boxSizing'].forEach(function (k) { if (from[k] !== to[k]) box.style[k] = from[k]; });
    return box;
  }
  function mount() {
    var phone = document.querySelector('input[type=tel][autocomplete=tel]');
    if (!phone || document.querySelector('.mir-hint')) return;
    var w = shell(phone);
    input = document.querySelector('input[type=email]') || makeBox(phone, w);
    // its own row, so a phone beside the name does not push the two out of line
    w.parentNode.insertBefore(line('mir-hint', 'opacity:.75;font-weight:400;grid-column:1/-1;flex-basis:100%;width:100%', T().hint), w.nextSibling);
    input.required = true;
    // the terms line every form that takes someone's details carries (LoadState.jsx FormConsent, 7 Nov 2026)
    var c = T().consent, agree = line('mir-consent', 'opacity:.75;font-weight:400;grid-column:1/-1;flex-basis:100%;width:100%', c[0]);
    [[c[1], '/terms'], [c[2]], [c[3], '/privacy'], [c[4]]].forEach(function (x) {
      if (!x[1]) { agree.appendChild(document.createTextNode(x[0])); return; }
      var a = document.createElement('a'); a.href = x[1]; a.target = '_blank'; a.textContent = x[0]; a.style.cssText = 'color:inherit;text-decoration:underline'; agree.appendChild(a);
    });
    var iw = shell(input);
    iw.parentNode.insertBefore(agree, iw.nextSibling);
    var own = input.closest('label, .field'), opt = own && own.querySelector('.hint');
    if (opt) opt.remove();
    if (!input.value) input.value = stored();
    phoneEl = phone;
    countryBox(phone);
    phone.addEventListener('blur', function () { withCountry(); phoneSays(); });
    phone.addEventListener('input', function () { if (phoneNote && !phoneNote.hidden) phoneSays(); });
    input.addEventListener('input', function () {
      clearBad();
      try { sessionStorage.setItem(KEY, input.value.trim()); } catch (e) { /* the box still holds it */ }
    });
  }
  // The page's own error colour (its .err line under each field), so a dark order card keeps the warning readable:
  // the fixed #b42318 read 2.31:1 on Bake Away's dark card (UI audit, 3 Dec 2026). The red is for a page with none.
  function errColor() { var e = document.querySelector('.err'); return e ? getComputedStyle(e).color : '#b42318'; }
  function clearBad() { var b = document.querySelector('.mir-err'); if (b) b.remove(); }

  /* THE PHONE NEEDS ITS COUNTRY (American Crust, 2 Dec 2026). A US number typed without +1 (9295676525) cannot be
     placed in a country, so the order save was refused and the business got no email, only the WhatsApp message.
     The same rules as the server's (backend/utils/whatsapp_link.py normalize_whatsapp_number): a + or 00, an Israeli
     0..., 972 and 9 digits, or 9 digits starting with 5. Anything else is asked about under the field, with a one-tap
     "+1" for a 10-digit number (the commonest case: an American here), and the send waits until it is fixed.
     scripts/check-phone-kind.mjs keeps this in step with the server. */
  function phoneKind(raw) {
    var t = String(raw || '').trim(), d = t.replace(/\D/g, '');
    if (!d) return 'empty';
    if (/^[+]/.test(t) || /^00/.test(d)) return d.replace(/^00/, '').length >= 8 ? 'ok' : 'unclear';
    if (/^0/.test(d) || (/^972/.test(d) && d.length === 12) || (d.length === 9 && d[0] === '5')) return 'ok';
    return d.length === 10 && /^[2-9]/.test(d) ? 'us' : 'unclear';
  }
  var phoneEl = null, phoneNote = null;
  function phoneSays() {
    var k = phoneKind(fullPhone());
    if (k === 'ok' || k === 'empty') { if (phoneNote) phoneNote.hidden = true; return true; }
    if (!phoneNote) {
      phoneNote = line('mir-phone', 'color:' + errColor() + ';font-weight:600;grid-column:1/-1;flex-basis:100%;width:100%', '');
      phoneNote.setAttribute('role', 'alert');
      phoneNote.setAttribute('data-testid', 'mir-phone-country');
      // under the whole country-and-phone row: inside it the note became a third column and squeezed the phone to a sliver
      var w = shell(countrySel ? phoneEl.parentNode : phoneEl);
      w.parentNode.insertBefore(phoneNote, w.nextSibling);
      phoneNote.addEventListener('click', function (ev) {
        if (!ev.target.closest || !ev.target.closest('[data-a=plus1]')) return;
        if (countrySel) countrySel.value = '1'; else phoneEl.value = '+1 ' + phoneEl.value.trim();
        phoneEl.dispatchEvent(new Event('input', { bubbles: true }));
        phoneSays(); phoneEl.focus();
      });
    }
    var h = he();
    // Redrawn only when what it says changes: the tap on "Add +1" blurs the phone box first, and a redraw then
    // would replace the button under the finger.
    if (phoneNote.dataset.k === k + h && !phoneNote.hidden) return false;
    phoneNote.dataset.k = k + h;
    phoneNote.innerHTML = k === 'us'
      ? (h ? 'זה מספר אמריקאי? ' : 'Is this a US number? ')
        + '<button type="button" data-a="plus1" style="background:none;border:0;padding:0;color:inherit;font:inherit;text-decoration:underline;cursor:pointer;min-height:44px">' + (h ? 'הוספת 1+' : 'Add +1') + '</button>'
        + (h ? ' אחרת, הוסיפו את קידומת המדינה.' : ' If not, add your country code.')
      : (h ? 'הוסיפו קידומת מדינה, למשל 1+ לארה"ב, או 0 בתחילת מספר ישראלי.' : 'Add your country code, for example +1 for the US, or a 0 at the start of an Israeli number.');
    phoneNote.hidden = false;
    return false;
  }
  /* A country box in front of the phone (Tzvi, 2 Dec 2026: "have a country code box with a drop down"). The code is
     only ever in the box, never twice ("make sure they can't have 2 country codes"): a number typed with its own +code
     moves the code into the box. Israel is the default and changes nothing (0... or 5... is already Israeli). The full
     number is written into the field only for the moment of sending, so the page's own WhatsApp message and the
     saved order both carry it, then the field shows the local number again. */
  var COUNTRIES = [['972', 'IL'], ['1', 'US/CA'], ['44', 'UK'], ['33', 'FR'], ['61', 'AU'], ['27', 'ZA'], ['32', 'BE'],
    ['31', 'NL'], ['49', 'DE'], ['7', 'RU'], ['380', 'UA'], ['54', 'AR'], ['55', 'BR'], ['52', 'MX']];
  var countrySel = null;
  function countryBox(phone) {
    if (countrySel) return;
    var sel = document.createElement('select');
    sel.setAttribute('aria-label', he() ? 'קידומת מדינה' : 'Country code');
    sel.setAttribute('data-testid', 'mir-phone-cc');
    COUNTRIES.forEach(function (c) { var o = document.createElement('option'); o.value = c[0]; o.textContent = c[1] + ' +' + c[0]; sel.appendChild(o); });
    var row = document.createElement('span');
    row.style.cssText = 'display:flex;gap:8px;align-items:stretch;width:100%';
    phone.parentNode.insertBefore(row, phone);
    row.appendChild(sel); row.appendChild(phone);
    var cs = getComputedStyle(phone);
    ['height', 'minHeight', 'padding', 'border', 'borderRadius', 'background', 'color', 'font', 'boxSizing'].forEach(function (k) { sel.style[k] = cs[k]; });
    sel.style.flex = 'none'; sel.style.width = 'auto'; sel.style.paddingInlineEnd = '6px'; sel.style.fontSize = '16px';
    phone.style.flex = '1'; phone.style.minWidth = '0'; phone.style.width = 'auto';
    phone.setAttribute('dir', 'ltr');
    sel.addEventListener('change', function () { withCountry(); if (phoneNote && !phoneNote.hidden) phoneSays(); });
    countrySel = sel;
  }
  // A typed +code (or 00code) goes into the box; the field keeps the rest.
  function withCountry() {
    if (!countrySel) return;
    var t = phoneEl.value.trim(), d = t.replace(/\D/g, '');
    if (!/^[+]/.test(t) && !/^00/.test(d)) return;
    d = d.replace(/^00/, '');
    var hit = COUNTRIES.map(function (c) { return c[0]; }).filter(function (c) { return d.indexOf(c) === 0; })
      .sort(function (a, b) { return b.length - a.length; })[0];
    if (!hit) return;
    countrySel.value = hit;
    phoneEl.value = d.slice(hit.length);
  }
  // The number as it is sent: the box's code in front of the field, unless the field already carries one.
  function fullPhone() {
    var t = phoneEl.value.trim(), d = t.replace(/\D/g, '');
    if (!d || !countrySel || countrySel.value === '972' || /^[+]/.test(t) || /^00/.test(d)) return t;
    return '+' + countrySel.value + ' ' + d.replace(/^0+/, '');
  }
  var shownPhone = null;
  function refuse(e) {
    if (phoneEl && phoneEl.offsetParent) {
      withCountry();
      if (!phoneSays()) {
        e.preventDefault(); e.stopImmediatePropagation();
        phoneEl.scrollIntoView({ block: 'center' }); phoneEl.focus();
        return;
      }
    }
    if (!input || !input.offsetParent || EMAIL.test(input.value.trim())) return;
    e.preventDefault(); e.stopImmediatePropagation();
    clearBad();
    input.parentNode.insertBefore(line('mir-err', 'color:' + errColor() + ';font-weight:600', T().bad), input.nextSibling);
    input.focus();
  }
  // Last in line on the way out: the page's own handler reads the full number, then the field shows the local one again.
  function sendFull(e) {
    if (e.defaultPrevented || !phoneEl || !phoneEl.offsetParent) return;
    var full = fullPhone();
    if (full === phoneEl.value.trim()) return;
    shownPhone = phoneEl.value; phoneEl.value = full;
    setTimeout(function () { if (shownPhone != null) { phoneEl.value = shownPhone; shownPhone = null; } }, 0);
  }
  document.addEventListener('submit', refuse, true);
  document.addEventListener('submit', sendFull, true);
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest(SEND)) refuse(e);
  }, true);

  // ── the email goes with the order; what the server answers is kept for the step after
  var saving = null;
  var realFetch = window.fetch;
  window.fetch = function (url, opts) {
    var u = String(url), key = /\/order-form\/[^/]+\/orders$/.test(u) ? 'customer_email' : /\/gigs\/[^/]+\/book$/.test(u) ? 'contact_email' : /\/quote-requests$/.test(u) ? 'email' : '';
    if (!key || !opts || opts.method !== 'POST') return realFetch.apply(window, arguments);
    try {
      var body = JSON.parse(opts.body);
      if (!body[key] && email()) { body[key] = email(); opts = Object.assign({}, opts, { body: JSON.stringify(body) }); }
      // a page that read the phone after the send moment still sends it with the box's code
      if (phoneEl && body.customer_phone && body.customer_phone === phoneEl.value.trim() && fullPhone() !== body.customer_phone) {
        body.customer_phone = fullPhone(); opts = Object.assign({}, opts, { body: JSON.stringify(body) });
      }
    } catch (e) { /* sent as the page wrote it */ }
    var sent = realFetch.call(window, url, opts);
    saving = sent.then(function (r) { return r.ok ? r.clone().json() : null; }).catch(function () { return null; });
    return sent;
  };

  // ── where the customer goes after the order is saved
  function whatsapp(url) {
    var m = /wa\.me\/(\d+)\/?(?:\?text=(.*))?$/.exec(url);
    if (PHONE && m) location.href = 'whatsapp://send?phone=' + m[1] + (m[2] ? '&text=' + m[2] : '');
    else location.href = url;
  }
  function go(url) {
    Promise.resolve(saving).then(function (saved) {
      var track = saved && (saved.track_url || (saved.track_path && 'https://myisraelrental.com' + saved.track_path));
      if (TEXTS && track) location.href = track; else whatsapp(url);
    });
  }
  var realOpen = window.open;
  window.open = function (url, name) {
    if (url !== '' || name !== '_blank' || !(TEXTS || PHONE)) return realOpen.apply(window, arguments);
    return { location: { set href(u) { go(u); } }, close: function () {} };
  };

  // ── texts on: the form's words stop promising WhatsApp. Its contact links are still WhatsApp and keep their words.
  var THEN = 'You get a text and an email with a link to follow it.';
  var WORDS = [
    [/Your (order|request|booking) is open in WhatsApp\.[^.]*\./, 'Your $1 was sent. ' + THEN],
    [/(Your order opens in|Opens|Press send in) WhatsApp[^.]*\.?/, THEN],
    [/[,;]? ?then WhatsApp opens[^.]*\./, '. ' + THEN],
    [/WhatsApp or phone/, 'Phone'],
    [/Opening WhatsApp/, 'Sending'], [/Opened in WhatsApp/, 'Sent'],
    [/\b(Send|send|Order|order|Book|book)([^.]*?) (?:on|by|via) WhatsApp/, '$1$2'],
    [/,? ?we confirm it on WhatsApp/, ', we text you to confirm it'],
    [/\b(confirm|confirmed|added|get it)([^.]*?) on WhatsApp/, '$1$2 by text'],
    [/ בוואטסאפ/, '']
  ];
  function reword(root) {
    if (!/WhatsApp|וואטסאפ/.test(root.textContent || '')) return;
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = walk.nextNode())) {
      if (!/WhatsApp|וואטסאפ/.test(n.nodeValue) || !n.parentElement || n.parentElement.closest('script,style,a[href*="wa.me"]:not(#send),title')) continue;
      var v = WORDS.reduce(function (s, r) { return s.replace(r[0], r[1]); }, n.nodeValue);
      if (v !== n.nodeValue) n.nodeValue = v;
    }
  }
  // texts on: the order no longer opens WhatsApp, so a customer with a question gets a small link to ask there
  // (Tzvi, 13 Nov 2026: "if someone has a question they still need a way to text"). The number is the page's own
  // WhatsApp link; a page with none gets no line.
  function ask() {
    var m = null;
    [].some.call(document.querySelectorAll('a[href*="wa.me/"]'), function (l) { return (m = /wa\.me\/(\d+)/.exec(l.getAttribute('href'))); });
    var send = [].slice.call(document.querySelectorAll('form button[type=submit], ' + SEND)).filter(function (e) { return e.id !== 'placeBar'; })[0];
    if (!m || !send || document.querySelector('.mir-ask')) return;
    var p = line('mir-ask', 'opacity:.8;font-weight:400;margin-top:10px;width:100%;flex-basis:100%;grid-column:1/-1', he() ? 'יש שאלות? ' : 'Have questions? ');
    var a = document.createElement('a');
    a.href = 'https://wa.me/' + m[1]; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = he() ? 'כתבו לנו בוואטסאפ' : 'Message us on WhatsApp';
    // a 44px tap target on a phone (padding) without moving the line (the same negative margin)
    a.style.cssText = 'color:inherit;text-decoration:underline;font:inherit;font-size:inherit !important;letter-spacing:inherit;display:inline-block;padding:14px 0;margin:-14px 0';
    p.appendChild(a);
    send.parentNode.insertBefore(p, send.nextSibling);
  }
  // ── free delivery (Tzvi, 15 Nov 2026): a shop with "free delivery over" set (data-free-over on this script, from its
  // order settings) gets a thin bar under its order total, "₪X more for free delivery", then "Free delivery". A shop
  // without it gets nothing. The server waives the fee from that amount (orders.py), so this only says what it does.
  // ponytail: reads the page's own total ([data-order-total]), which on a few pages already includes the fee; shown
  // under the basket total only, not in each design's phone bar.
  function freeBar() {
    var over = Number(script && script.dataset.freeOver), tot = document.querySelector('[data-order-total]');
    if (!(over > 0) || !tot || document.querySelector('.mir-free')) return;
    var row = tot.parentElement && tot.parentElement !== document.body ? tot.parentElement : tot;
    var box = document.createElement('div'); box.className = 'mir-free'; box.setAttribute('role', 'status');
    box.style.cssText = 'display:none;margin:8px 0 4px;font-size:13px !important;line-height:1.4;font-weight:500;text-align:start;grid-column:1/-1;flex-basis:100%;width:100%';
    // the bar in the text's own colour: a faint track and a solid fill, so it fits any design
    var say = document.createElement('div'), wrap = document.createElement('div'), track = document.createElement('div'), fill = document.createElement('div');
    wrap.style.cssText = 'position:relative;height:6px;margin-top:5px';
    track.style.cssText = 'position:absolute;inset:0;border-radius:99px;background:currentColor;opacity:.18';
    fill.style.cssText = 'position:absolute;inset:0 auto 0 0;border-radius:99px;background:currentColor;transition:width .3s ease';
    wrap.appendChild(track); wrap.appendChild(fill); box.appendChild(say); box.appendChild(wrap);
    row.parentNode.insertBefore(box, row.nextSibling);
    function draw() {
      var text = tot.getAttribute('data-order-total') || tot.textContent || '';
      var goods = parseFloat(text.replace(/[^\d.]/g, '')) || 0, sym = (text.match(/[₪$€£]/) || ['₪'])[0];
      if (!goods) { box.style.display = 'none'; return; }
      box.style.display = 'block';
      var left = Math.ceil((over - goods) * 100) / 100;
      say.textContent = left > 0
        ? (he() ? 'עוד ' + sym + left + ' למשלוח חינם' : sym + left + ' more for free delivery')
        : (he() ? 'משלוח חינם' : 'Free delivery');
      fill.style.width = Math.min(100, goods / over * 100) + '%';
    }
    draw();
    new MutationObserver(draw).observe(tot, { childList: true, characterData: true, subtree: true, attributes: true });
  }
  function start() {
    freeBar();
    mount();
    if (!TEXTS) return;
    ask();
    reword(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) { reword(m.target.nodeType === 3 ? m.target.parentNode : m.target); });
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
