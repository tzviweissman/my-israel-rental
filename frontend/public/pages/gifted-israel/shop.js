// Gifted Israel's shop: the filter tiles, the product sheet (finish, nusach, engraving) and the order in three
// steps, saved to MyIsraelRental before WhatsApp opens (rules 3k). The order flow is Bake away's, tested.
(function () {
  var GI = window.GI, by = GI.by, money = GI.money;
  var BIN = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // the order is written out on WhatsApp to +972 55-331-1744 (their flyer, with the WhatsApp sign)
  var WA = '972553311744', GIG = '75512153-f18d-47b4-9daf-ffbed495089a';
  var API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8001/api' : '/api';
  var byName = {}; GI.items.forEach(function (it) { byName[it.name.toLowerCase()] = it; });

  // ── category tiles: go to that group, nothing below moves ──
  var filters = document.getElementById('filters');
  function groupOf(c) { return [].slice.call(document.querySelectorAll('#cat .grp')).filter(function (g) { return (g.querySelector('h2') || {}).textContent === c; })[0]; }
  function jump(c, smooth) { var g = groupOf(c); if (g) g.scrollIntoView({ block: 'start', behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); }

  // ── the product sheet ──
  var sheet = document.getElementById('sheet'), cur = null, n = 1;
  function itemOf(a) {
    var id = a.dataset.id; if (id && by[id]) return by[id];
    var nm = (a.querySelector('[data-f="name"]') || {}).textContent || '';   // a card drawn from the live shop
    return byName[nm.trim().toLowerCase()];
  }
  function open(it) {
    cur = it; n = 1;
    document.getElementById('sh-img').src = '/pages/gifted-israel/assets/p/' + it.id + '.webp';
    document.getElementById('sh-img').alt = it.name;
    document.getElementById('sh-name').textContent = it.name;
    document.getElementById('sh-pr').textContent = money(it.price);
    document.getElementById('sh-desc').textContent = it.desc;
    document.getElementById('sh-spec').innerHTML = it.spec.filter(function (s) { return !(it.nusach && s[0] === 'Nusach'); }).map(function (s) { return '<dt>' + s[0] + '</dt><dd>' + s[1].replace(/</g, '&lt;') + '</dd>'; }).join('')
      + (it.finish1 ? '<dt>Finish</dt><dd>' + it.finish1 + '</dd>' : '');
    var h = '';
    if (it.finish.length) h += '<fieldset class="opt-g"><legend>Finish</legend><div class="chips">' + it.finish.map(function (f, i) { return '<label class="chip"><input type="radio" name="fin" value="' + f + '"' + (i ? '' : ' checked') + '>' + f + '</label>'; }).join('') + '</div></fieldset>';
    if (it.nusach) h += '<fieldset class="opt-g"><legend>Nusach</legend><div class="chips">' + ['Ashkenaz', 'Sefard'].map(function (f, i) { return '<label class="chip"><input type="radio" name="nus" value="' + f + '"' + (i ? '' : ' checked') + '>' + f + '</label>'; }).join('') + '</div></fieldset>';
    if (it.engrave) h += '<div class="opt-g"><label class="opt-l" for="sh-engr">Engraving (optional)</label><input class="fld" id="sh-engr" maxlength="28" autocomplete="off" placeholder="A name or a date"><p class="hint">Your wording goes on the order as a note. We confirm it, and any cost, with you on WhatsApp before we engrave. Engraving is not in the total shown.</p></div>';
    document.getElementById('sh-opts').innerHTML = h || '<p class="hint">One piece, nothing to choose.</p>';
    label();
    sheet.showModal(); document.body.style.overflow = 'hidden';
    history.replaceState(null, '', '?p=' + it.id + location.hash);
  }
  function choice(name) { var r = sheet.querySelector('input[name=' + name + ']:checked'); return r ? r.value : ''; }
  function shKey() { var e = document.getElementById('sh-engr'); return GI.key(cur.id, choice('fin'), choice('nus'), e ? e.value.trim() : ''); }
  function label() {
    document.getElementById('sh-n').textContent = n;
    var b = document.getElementById('sh-add');
    b.lastElementChild.textContent = (cur.out ? 'Out of stock' : 'Add' + (n > 1 ? ' ' + n : '') + ', ' + money(n * cur.price));
    b.disabled = !!cur.out;
  }
  function close() { if (sheet.open) sheet.close(); }
  sheet.addEventListener('close', function () { document.body.style.overflow = ''; history.replaceState(null, '', location.pathname + location.hash); });
  document.getElementById('sh-x').addEventListener('click', close);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
  sheet.querySelector('.step').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; n = Math.max(1, Math.min(20, n + (+b.dataset.d))); label(); });
  document.getElementById('sh-add').addEventListener('click', function () { var k = shKey(); GI.add(k, n); q[k] = window.siteBasket.get()[k]; update(); close(); });
  // a phone bottom sheet closes by swiping it down, as well as by its Close button (rules 3e.17)
  var y0 = null;
  sheet.addEventListener('touchstart', function (e) { y0 = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  sheet.addEventListener('touchend', function (e) { if (y0 !== null && e.changedTouches[0].clientY - y0 > 90) close(); y0 = null; });
  document.getElementById('cat').addEventListener('click', function (e) {
    var a = e.target.closest('.pc-a'); if (!a) return; var it = itemOf(a); if (!it) return; e.preventDefault(); open(it);
  });

  document.getElementById('st-add').addEventListener('click', function () { var it = byName['diamond menorah'], k = GI.key(it.id); GI.add(k, 1); q[k] = window.siteBasket.get()[k]; update(); });

  // ── the basket and the order steps ──
  var saved = window.siteBasket.get(), q = {};
  Object.keys(saved).forEach(function (k) { if (by[GI.split(k).id]) q[k] = Math.max(0, Math.min(20, +saved[k] || 0)); });
  var step = 1, send = document.getElementById('send');
  function pickup() { return document.querySelector('input[name=ful]:checked').value === 'pickup'; }
  // The listing (GET /order-form) is the price list: prices, stock, the delivery fee and the delivery areas come from it, and the
  // total shown is the total the server saves (goods plus the delivery fee). FALLBACK is used only if the listing does not answer.
  var LIVE = null, FALLBACK = { delivery_fee: null };
  function st() { return LIVE ? (LIVE.settings || {}) : FALLBACK; }
  function areas() { return (LIVE && LIVE.business && LIVE.business.areas) || []; }
  function nationwide() { return !!(LIVE && LIVE.business && LIVE.business.serves_nationwide); }
  function canDeliver() { return !LIVE || (st().delivery_on !== false && (nationwide() || areas().length > 0)); }
  // the city the server wants: none for a business that serves the whole country, else the one area, or the one chosen
  function cityOut() { if (!LIVE || pickup() || nationwide()) return undefined; var a = areas(); if (a.length > 1) { var c = document.getElementById('city'); return c ? c.value : a[0].slug; } return a[0] ? a[0].slug : undefined; }
  function areaFee() { return (st().area_fees || {})[cityOut() || '']; }
  function fee() { if (!total() || pickup()) return 0; var s = st(); if (s.free_over && total() >= Number(s.free_over)) return 0; var af = areaFee(); return Number(af != null ? af : (s.delivery_fee || 0)); }
  function feeSet() { var s = st(); return s.delivery_fee != null || areaFee() != null || !!(s.free_over && total() >= Number(s.free_over)); }
  function feeSaid() { return fee() ? money(fee()) : feeSet() ? 'free' : 'confirmed on WhatsApp, not in the total'; }
  function grand() { return total() + fee(); }
  // delivery the listing cannot take (switched off, or no area and not nationwide) is not offered: pickup is chosen for them and
  // the reason is said. A business with several areas gets an area choice.
  function applyDelivery() {
    var del = document.querySelector('input[name=ful][value=delivery]'), pk = document.querySelector('input[name=ful][value=pickup]'), group = document.querySelector('.ful');
    var note = document.getElementById('h-nodel'), a = areas();
    if (!canDeliver()) {
      del.disabled = true; pk.checked = true;
      if (!note) { note = document.createElement('p'); note.className = 'hint'; note.id = 'h-nodel'; group.parentNode.insertBefore(note, group.nextSibling); }
      note.textContent = 'Delivery cannot be ordered on the site right now. Pickup is free, or message us on WhatsApp to arrange a delivery.';
    } else { del.disabled = false; if (note) note.remove(); }
    var need = !!LIVE && canDeliver() && !nationwide() && a.length > 1, box = document.getElementById('w-city');
    if (need && !box) {
      box = document.createElement('div'); box.id = 'w-city';
      box.innerHTML = '<label class="f" for="city">Delivery area</label><select class="fld" id="city">' + a.map(function (x) { return '<option value="' + x.slug + '">' + x.label + '</option>'; }).join('') + '</select>';
      var w = document.getElementById('w-addr'); w.insertBefore(box, w.firstChild);
      box.querySelector('select').addEventListener('change', function () { update(); });
    }
    if (box) box.hidden = !need;
    var h = document.getElementById('h-fee');
    if (h && st().delivery_fee != null) h.textContent = h.textContent.replace(/We confirm the fee on WhatsApp\./, 'Delivery is ' + money(Number(st().delivery_fee)) + (st().free_over ? ', free over ' + money(Number(st().free_over)) : '') + '.');
  }
  function loadLive() {
    fetch(API + '/marketplace/order-form/' + GIG).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return;
      LIVE = j;
      (j.products || []).forEach(function (p) { var it = by[p.id]; if (it) { if (p.price != null) it.price = Number(p.price); it.out = p.in_stock === false; } });
      applyDelivery(); update(); check(false); drawStep();
    }).catch(function () {});
  }
  function total() { var t = 0; for (var k in q) t += q[k] * GI.unit(k); return t; }
  // finish and nusach are real options on the listing's product (see LISTING-CHANGES.json), the id is their lower-case names joined by a dash
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-'); }
  function optId(k) { var s = GI.split(k), it = by[s.id], p = []; if (!it) return undefined; if (it.finish.length && s.finish) p.push(slug(s.finish)); if (it.nusach && s.nusach) p.push(slug(s.nusach)); return p.length ? p.join('-') : undefined; }
  function engrNote(k) { var e = GI.split(k).engr; return e ? 'Engrave: “' + e + '”' : ''; }
  function update() {
    var html = '', mini = '';
    for (var k in q) if (q[k]) {
      var nm = GI.label(k), en = engrNote(k);
      html += '<li class="bl"><span><span>' + nm + (en ? '<br><small>' + en.replace(/</g, '&lt;') + '</small>' : '') + '</span><span class="step sm"><button type="button" data-k="' + k + '" data-d="-1" aria-label="One fewer ' + nm + '">−</button><output>' + q[k] + '</output><button type="button" data-k="' + k + '" data-d="1" aria-label="One more ' + nm + '">+</button></span></span><span class="bl-r">' + money(q[k] * GI.unit(k)) + '<button type="button" class="rm" data-rm="' + k + '" aria-label="Remove ' + nm + ' from the basket">' + BIN + '</button></span></li>';
      mini += '<li><span>' + q[k] + ' × ' + nm + '</span><span>' + money(q[k] * GI.unit(k)) + '</span></li>';
    }
    document.getElementById('sum-list').innerHTML = html || '<li><span>Your basket is empty. Tap a piece above to add it.</span></li>';
    if (total() && !pickup()) mini += '<li><span>Delivery</span><span>' + feeSaid() + '</span></li>';
    // engraving is a note on the order, never a price in the total: the shop confirms the wording and any cost with the customer
    var eng = false; for (var ke in q) if (q[ke] && GI.split(ke).engr) eng = true;
    if (eng) mini += '<li><span>Engraving is confirmed with you on WhatsApp before we engrave. It is not in this total.</span></li>';
    document.getElementById('sum-mini').innerHTML = mini || '<li><span>Nothing yet</span></li>';
    document.getElementById('total').textContent = money(grand());
    var s = {}; for (var k2 in q) if (q[k2]) s[k2] = q[k2]; window.siteBasket.set(s);
    document.getElementById('order').classList.toggle('is-empty', !total());   // an empty basket is one line
    steppers();
    drawStep();
  }
  function v(id) { return document.getElementById(id).value.trim(); }
  function mark(id, msg) { var w = document.getElementById('w-' + id) || document.getElementById('c-' + id); if (w) w.classList.toggle('bad', !!msg); document.getElementById('e-' + id).textContent = msg || ''; }
  // the first day offered is tomorrow, a Saturday moves to Sunday (their lead time is asked in OWNER-QUESTIONS.md)
  function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  var first = new Date(Date.now() + 864e5); if (first.getDay() === 6) first = new Date(first.getTime() + 864e5);
  var minDay = iso(new Date(Date.now() + 864e5)), when = document.getElementById('when');
  when.min = minDay; if (!when.value) when.value = iso(first);
  function check(show, upto) {
    var ok = true, e; upto = upto || 3;
    e = total() ? '' : 'Add a piece to your basket'; if (e) ok = false; if (show || !e) mark('items', e);
    if (upto < 2) return ok;
    e = pickup() ? '' : !canDeliver() ? 'Delivery cannot be ordered on the site right now. Choose pickup, or message us on WhatsApp.' : !v('addr') ? 'Where should we deliver?' : st().min_order && total() < Number(st().min_order) ? 'Delivery needs an order of at least ' + money(Number(st().min_order)) + '. Add something, or choose pickup.' : ''; if (e) ok = false; if (show || !e) mark('addr', e);
    e = !v('when') ? 'Choose the day' : v('when') < minDay ? 'The first day we can do is ' + new Date(minDay + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : ''; if (e) ok = false; if (show || !e) mark('when', e);
    document.getElementById('first-day').hidden = !(v('when') && v('when') < minDay);
    if (upto < 3) return ok;
    e = v('me') ? '' : 'Your name, please'; if (e) ok = false; if (show || !e) mark('me', e);
    e = /\d{9,}/.test(v('ph').replace(/\D/g, '')) ? '' : 'A phone number we can reach you on'; if (e) ok = false; if (show || !e) mark('ph', e);
    return ok;
  }
  document.getElementById('first-day').addEventListener('click', function () { when.value = minDay; check(false); drawStep(); });
  ['addr', 'when', 'me', 'ph'].forEach(function (id) { document.getElementById(id).addEventListener('input', function () { check(false); drawStep(); }); });
  function dayName(opt) { return new Date(v('when') + 'T12:00').toLocaleDateString('en-GB', opt); }
  [].forEach.call(document.querySelectorAll('input[name=ful]'), function (i) { i.addEventListener('change', function () { update(); }); });
  function itemised() { var out = []; for (var k in q) if (q[k]) { var en = engrNote(k); out.push('• ' + q[k] + ' × ' + GI.label(k) + ' (' + money(q[k] * GI.unit(k)) + ')' + (en ? ', ' + en : '')); } return out; }
  function save(notes) {
    var ls = []; for (var k in q) if (q[k]) ls.push({ product_id: GI.split(k).id, qty: q[k], option_id: optId(k) });
    var post = fetch(API + '/marketplace/order-form/' + GIG + '/orders', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lines: ls, fulfilment: pickup() ? 'pickup' : 'delivery', city: cityOut(), address: pickup() ? undefined : v('addr'), date: v('when'), customer_name: v('me'), customer_phone: v('ph'), notes: notes }) })
      .then(function (r) { return r.json().then(function (j) { return r.ok ? j : { error: (typeof j.detail === 'string' && j.detail) || 'It could not be saved.' }; }, function () { return r.ok ? null : { error: 'It could not be saved.' }; }); }).catch(function () { return null; });
    return Promise.race([post, new Promise(function (res) { setTimeout(function () { res(null); }, 5000); })]);
  }
  var sending = false;
  document.getElementById('form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    if (step < 3) { if (!check(true, step)) { var b1 = document.querySelector('.ostep:not([hidden]) .bad .fld'); if (b1) b1.focus(); return; } go(step + 1, true); return; }
    if (!check(true)) { for (var s1 = 1; s1 <= 3; s1++) if (!check(false, s1)) { check(true, s1); go(s1, true); break; } var bad = document.querySelector('.ostep:not([hidden]) .bad .fld'); if (bad) bad.focus(); return; }
    var out = ['Hi Gifted Israel, I would like to order:'].concat(itemised());
    if (v('note')) out.push('Notes: ' + v('note'));
    if (!pickup()) out.push('Delivery: ' + feeSaid());
    out.push('Total: ' + money(grand()) + (!pickup() && !fee() && !feeSet() ? ' plus delivery' : ''));
    out.push((pickup() ? 'Pickup (please send me the address)' : 'Delivery to: ' + v('addr')));
    out.push((pickup() ? 'Pickup day: ' : 'Delivery day: ') + dayName({ weekday: 'long', day: 'numeric', month: 'long' }));
    out.push('Name: ' + v('me') + ', ' + v('ph'));
    var text = out.join('\n'), notes = itemised().concat([v('note'), 'Sent from the Gifted Israel site by WhatsApp']).filter(Boolean).join('\n');
    sending = true; send.setAttribute('aria-busy', 'true');
    var tab = window.open('', '_blank');
    save(notes).then(function (ok) {   // saved first (rules 3k); if saving fails WhatsApp still opens
      if (ok && ok.track_url) text += '\n\nFollow the order: ' + ok.track_url;
      var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
      if (tab) tab.location.href = url; else location.href = url;
      sending = false; send.removeAttribute('aria-busy');
      var failed = !ok || !!ok.error, sent = document.getElementById('sent');
      sent.textContent = failed ? 'Your order did not go through on the site (it was not saved' + (ok && ok.error ? ': ' + ok.error : '') + '). It is open in WhatsApp instead: please send that message so we get it.' : 'Thanks, ' + v('me').split(/\s+/)[0] + '. Your order is open in WhatsApp. Send the message there so we get it.'; sent.hidden = false; sent.setAttribute('role', failed ? 'alert' : 'status'); sent.classList.toggle('bad', failed);
    });
  });
  document.getElementById('sum-list').addEventListener('click', function (e) {
    var r = e.target.closest('button[data-rm]'); if (r) { q[r.dataset.rm] = 0; update(); check(false); return; }
    var b = e.target.closest('button[data-k]'); if (!b) return; q[b.dataset.k] = Math.max(0, Math.min(20, q[b.dataset.k] + (+b.dataset.d))); update(); check(false);
  });
  var STEP_BTN = ['', 'Continue to delivery or pickup', 'Continue to your details', ''],
    STEP_NOTE = ['', 'Next: delivery or pickup, and the day.', 'Next: your name and phone.', 'Opens WhatsApp with your order written out, to send to Gifted Israel.'];
  function drawStep() {
    [].forEach.call(document.querySelectorAll('.ostep'), function (el) { el.hidden = +el.dataset.s !== step; });
    [].forEach.call(document.querySelectorAll('#steps li'), function (li, i) { li.className = i + 1 < step ? 'is-done' : i + 1 === step ? 'is-now' : ''; if (i + 1 === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    var pk = pickup(); document.getElementById('w-addr').hidden = pk; document.getElementById('h-pick').hidden = !pk; document.getElementById('when-l').textContent = pk ? 'Pickup day' : 'Delivery day';
    var day = v('when') ? dayName({ weekday: 'long' }) : '';
    send.lastElementChild.textContent = step < 3 ? STEP_BTN[step] : (total() ? (day ? 'Send for ' + day : 'Send order on WhatsApp') + ', ' + money(grand()) : 'Send order on WhatsApp');
    send.classList.toggle('idle', !check(false, step));
    document.getElementById('send-note').textContent = STEP_NOTE[step];
    document.getElementById('back').hidden = step === 1;
    var where = document.getElementById('sum-where'); where.hidden = step < 3 || (!pickup() && !v('addr'));
    if (!where.hidden) where.textContent = (pickup() ? 'Pickup' : 'To ' + v('addr')) + (v('when') ? ', ' + dayName({ weekday: 'short', day: 'numeric', month: 'short' }) : '');
  }
  function go(s, push) {
    if (s > 1 && !check(false, s - 1)) s = 1; if (s > 2 && !check(false, 2)) s = 2;
    step = s; drawStep();
    if (push) { history.pushState({ step: s }, '', location.search + (s === 1 ? '#order' : '#order-' + s)); document.getElementById('order').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); var f = document.querySelector('.ostep:not([hidden]) .fld'); if (f && s > 1) setTimeout(function () { f.focus({ preventScroll: true }); }, 350); }
  }
  addEventListener('popstate', function () { var m = /#order-(\d)/.exec(location.hash); go(m ? +m[1] : 1, false); });
  document.getElementById('back').addEventListener('click', function () { history.back(); });
  document.getElementById('steps').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b && +b.dataset.go < step) go(+b.dataset.go, true); });

  var qs = new URLSearchParams(location.search);
  if (qs.get('c')) addEventListener('load', function () { showAll(); jump(qs.get('c'), false); });
  update(); loadLive();
  var m0 = /#order-(\d)/.exec(location.hash); if (m0) go(+m0[1], false);
  var pick = by[qs.get('p')] || byName[(qs.get('add') || '').toLowerCase()];
  if (pick) open(pick);


  var CAT = GI, cat = document.getElementById('cat');
  var T = function (en) { return en; };
  var ORD = document.getElementById('order').dataset, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STEP = 24, limit = STEP, query = '', hideOut = false;
  var $$ = function (sel, root) { return [].slice.call((root || cat).querySelectorAll(sel)); };
  var groups = function () { return $$('.grp:not(.grp-pop)'); };
  var gName = function (g) { return g.dataset.c || ((g.querySelector('h2') || {}).textContent || '').trim(); };
  function itemOf(pc) {
    var a = pc.querySelector('[data-id]'), b = pc.querySelector('[data-add]');
    var id = (a && a.dataset.id) || (b && b.dataset.add);
    return (id && CAT.by[id]) || byName[((pc.querySelector('[data-f="name"]') || {}).textContent || '').trim().toLowerCase()];
  }
  function isOut(pc) { var it = itemOf(pc); return pc.classList.contains('is-out') || !!(it && it.out); }

  // the live catalogue (mir-catalog.js) draws cards from its template, which has no "+": give each one back. A piece with a
  // finish or a nusach to choose opens the sheet instead of adding straight away.
  function choose(it) { return !!(it.finish.length || it.nusach); }
  function arm() {
    $$('.grp:not(.grp-pop) .pc').forEach(function (pc, i) {
      var it = itemOf(pc); if (!it) return;
      var a = pc.querySelector('.pc-a'); if (a && !a.dataset.id) a.dataset.id = it.id;
      if (!pc.dataset.o) pc.dataset.o = i;
      if (pc.querySelector('.pc-q') || isOut(pc)) return;
      var w = document.createElement('span'); w.className = 'pc-q';
      w.innerHTML = '<button class="pc-add" type="button" data-q="1">+</button><span class="step pc-step" hidden><button type="button" data-d="-1">\u2212</button><output></output><button type="button" data-d="1">+</button></span>';
      var add = w.firstChild, st = w.lastChild;
      add.setAttribute('aria-label', (choose(it) ? 'Choose a finish for ' : 'Add ') + it.name + ', ' + money(it.price));
      st.firstChild.setAttribute('aria-label', 'One fewer ' + it.name); st.lastChild.setAttribute('aria-label', 'One more ' + it.name);
      pc.appendChild(w);
    });
  }
  // \u2212 n + in place of the "+" once a plain piece is in the basket; back to 0 brings the "+" back
  function steppers() {
    [].forEach.call(document.querySelectorAll('.pc-q'), function (w) {
      var it = itemOf(w.parentNode); if (!it) return;
      var add = w.firstChild, st = w.lastChild, n = choose(it) ? 0 : (+window.siteBasket.get()[GI.key(it.id)] || 0), had = !st.hidden;
      var had2 = document.activeElement === add;
      add.hidden = n > 0; st.hidden = !n; st.querySelector('output').textContent = n;
      st.querySelector('output').setAttribute('aria-label', n + ' in your basket');
      if (had2 && n) st.lastChild.focus();
      if (had && !n && st.contains(document.activeElement)) add.focus();
    });
  }
  cat.addEventListener('click', function (e) {
    var b = e.target.closest('.pc-q button'); if (!b) return;
    var it = itemOf(b.closest('.pc')); if (!it) return;
    if (b.dataset.q) {
      if (choose(it)) { open(it); return; }
      var k = GI.key(it.id); GI.add(k, 1); q[k] = window.siteBasket.get()[k]; update(); return;
    }
    var k2 = GI.key(it.id); q[k2] = Math.max(0, Math.min(20, (q[k2] || 0) + (+b.dataset.d))); update();
  });
  function sizeIt() {
    var n = $$('.grp:not(.grp-pop) .pc').length;
    cat.classList.remove('size-s', 'size-m', 'size-l');
    cat.classList.add(n <= 6 ? 'size-s' : n <= 40 ? 'size-m' : 'size-l');
    // one kind, or a handful of products: no category row
    filters.hidden = groups().length < 2 || n <= 6;
    return n;
  }

  // ── the category row: one line that stays at the top and lights up the kind you are looking at ──
  var chips = filters.querySelector('.chips');
  function drawChips() {
    var gs = groups();
    chips.innerHTML = '';
    if (gs.length > 4) {
      var all = document.createElement('button'); all.className = 'chip chip-all'; all.type = 'button';
      all.setAttribute('aria-haspopup', 'dialog');
      all.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span></span>';
      all.lastChild.textContent = T('All', 'הכל'); all.setAttribute('aria-label', T('All kinds', 'כל הסוגים'));
      chips.appendChild(all);
    }
    gs.forEach(function (g) {
      var c = document.createElement('button'); c.className = 'chip'; c.type = 'button'; c.dataset.c = gName(g); c.textContent = gName(g);
      chips.appendChild(c);
    });
  }
  var lit = null;
  function light() {
    if (filters.hidden) return;
    var line = filters.getBoundingClientRect().bottom + 12, now = null;
    groups().forEach(function (g) { if (!g.hidden && g.getBoundingClientRect().top <= line) now = g; });
    if (!now) now = groups().filter(function (g) { return !g.hidden; })[0];
    var name = now ? gName(now) : null; if (name === lit) return; lit = name;
    $$('.chip[data-c]', chips).forEach(function (c) {
      var on = c.dataset.c === name; c.classList.toggle('is-on', on);
      if (!on) { c.removeAttribute('aria-current'); return; }
      c.setAttribute('aria-current', 'true');
      // keep it in sight inside the row, without moving the page
      var r = c.getBoundingClientRect(), box = chips.getBoundingClientRect();
      if (r.left < box.left + 8) chips.scrollBy({ left: r.left - box.left - 24, behavior: reduce ? 'auto' : 'smooth' });
      else if (r.right > box.right - 8) chips.scrollBy({ left: r.right - box.right + 24, behavior: reduce ? 'auto' : 'smooth' });
    });
  }
  var tick = 0;
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(function () { tick = 0; light(); }); }, { passive: true });

  // ── "All": every kind, with how many it has ──
  var kinds = document.createElement('dialog'); kinds.className = 'sheet kinds'; kinds.setAttribute('aria-labelledby', 'kinds-h');
  kinds.innerHTML = '<span class="grab" aria-hidden="true"></span><button class="sh-close" type="button">×</button><div class="sh-in"><h2 id="kinds-h"></h2><ul class="kinds-l"></ul></div>';
  kinds.querySelector('h2').textContent = T('Everything in the shop', 'כל מה שיש בחנות');
  kinds.querySelector('.sh-close').setAttribute('aria-label', T('Close', 'סגירה'));
  document.body.appendChild(kinds);
  function openKinds() {
    var ul = kinds.querySelector('.kinds-l'); ul.innerHTML = '';
    groups().forEach(function (g) {
      var li = document.createElement('li'), b = document.createElement('button'), n = $$('.pc', g).length;
      b.type = 'button'; b.dataset.c = gName(g); b.innerHTML = '<span></span><span class="n"></span>';
      b.firstChild.textContent = gName(g); b.lastChild.textContent = n;
      b.setAttribute('aria-label', gName(g) + ', ' + n + T(' items', ' פריטים'));
      if (gName(g) === lit) b.setAttribute('aria-current', 'true');
      li.appendChild(b); ul.appendChild(li);
    });
    kinds.showModal(); document.body.style.overflow = 'hidden';
  }
  kinds.addEventListener('close', function () { document.body.style.overflow = ''; });
  kinds.addEventListener('click', function (e) {
    if (e.target === kinds || e.target.closest('.sh-close')) { kinds.close(); return; }
    var b = e.target.closest('button[data-c]'); if (!b) return;
    kinds.close(); goKind(b.dataset.c);
  });
  filters.addEventListener('click', function (e) { if (e.target.closest('.chip-all')) { openKinds(); return; } var c = e.target.closest('.chip[data-c]'); if (c) goKind(c.dataset.c); });
  function goKind(name) {
    showAll();
    var g = groups().filter(function (x) { return gName(x) === name; })[0];
    if (g) g.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }

  // ── search, sort, sold out and Show more ──
  var tools = document.createElement('div'); tools.className = 'shop-tools';
  var none = document.createElement('p'); none.className = 'no-res'; none.setAttribute('role', 'status'); none.hidden = true;
  var more = document.createElement('button'); more.className = 'btn-line more'; more.type = 'button'; more.hidden = true;
  function buildTools(n) {
    tools.innerHTML = '';
    if (n >= 20) {
      var lab = document.createElement('label'); lab.className = 'sr-only'; lab.htmlFor = 'shop-q'; lab.textContent = T('Search the shop', 'חיפוש בחנות');
      var inp = document.createElement('input'); inp.type = 'search'; inp.id = 'shop-q'; inp.className = 'fld shop-q'; inp.autocomplete = 'off';
      inp.placeholder = T('Search ' + n + ' items', 'חיפוש ב-' + n + ' פריטים'); inp.setAttribute('enterkeyhint', 'search');
      inp.value = query;
      inp.addEventListener('input', function () { query = inp.value.trim().toLowerCase(); apply(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
      tools.append(lab, inp);
    }
    if (n > 40) {
      var row = document.createElement('div'); row.className = 'tools-row';
      var sl = document.createElement('label'); sl.className = 'sr-only'; sl.htmlFor = 'shop-sort'; sl.textContent = T('Sort', 'מיון');
      var sel = document.createElement('select'); sel.id = 'shop-sort'; sel.className = 'fld shop-sort';
      [['', T('Our order', 'הסדר שלנו')], ['up', T('Price, low to high', 'מחיר, מהנמוך לגבוה')], ['down', T('Price, high to low', 'מחיר, מהגבוה לנמוך')]]
        .forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); });
      sel.addEventListener('change', function () { sortBy(sel.value); });
      row.append(sl, sel);
      if ($$('.pc').some(isOut)) {
        var ch = document.createElement('label'); ch.className = 'chip';
        ch.innerHTML = '<input type="checkbox" id="shop-out"><span></span>'; ch.lastChild.textContent = T('Hide sold out', 'בלי מה שאזל');
        ch.firstChild.checked = hideOut;
        ch.firstChild.addEventListener('change', function (e) { hideOut = e.target.checked; apply(); });
        row.appendChild(ch);
      }
      tools.appendChild(row);
    }
    if (tools.childNodes.length) filters.before(tools); else tools.remove();
  }
  function priceOf(pc) { var it = itemOf(pc); return it ? it.price : 0; }
  function sortBy(how) {
    $$('.grp:not(.grp-pop) ul').forEach(function (ul) {
      var cs = $$('.pc', ul);
      cs.sort(function (a, b) { return how === 'up' ? priceOf(a) - priceOf(b) : how === 'down' ? priceOf(b) - priceOf(a) : a.dataset.o - b.dataset.o; });
      cs.forEach(function (c) { ul.appendChild(c); });
    });
    apply();
  }
  function showAll() { if (limit !== Infinity) { limit = Infinity; apply(); } }
  function apply() {
    var big = cat.classList.contains('size-l'), cap = big && !query ? limit : Infinity, shown = 0, matched = 0;
    groups().forEach(function (g) {
      var vis = 0;
      $$('.pc', g).forEach(function (pc) {
        var it = itemOf(pc), text = ((pc.textContent || '') + ' ' + (it ? it.desc || '' : '')).toLowerCase();
        var ok = (!query || text.indexOf(query) >= 0) && !(hideOut && isOut(pc));
        if (ok) { matched++; if (++shown > cap) ok = false; }
        pc.hidden = !ok; if (ok) vis++;
      });
      g.hidden = !vis;
    });
    var pop = cat.querySelector('.grp-pop'); if (pop) pop.hidden = !!query || hideOut;
    var left = matched - Math.min(matched, cap);
    more.hidden = !left; more.textContent = T('Show more (' + left + ' more)', 'להציג עוד (' + left + ')');
    none.hidden = matched > 0;
    if (!matched) {
      none.textContent = T('Nothing matches “' + query + '”. ', 'לא מצאנו “' + query + '”. ');
      var wa = document.createElement('a'); wa.href = 'https://wa.me/' + ORD.wa + '?text=' + encodeURIComponent(T('Hi, do you have ', 'היי, יש לכם ') + query + '?');
      wa.target = '_blank'; wa.rel = 'noopener'; wa.textContent = T('Ask ' + ORD.name + ' on WhatsApp', 'לשאול את ' + ORD.name + ' בוואטסאפ');
      none.appendChild(wa);
    }
    lit = null; light();
  }
  more.addEventListener('click', function () {
    var first = $$('.grp:not(.grp-pop) .pc').filter(function (pc) { return pc.hidden; })[0];
    limit += STEP; apply();
    var f = first && first.querySelector('.pc-a'); if (f) f.focus({ preventScroll: true });
  });

  // ── "Most ordered", from real orders only ──
  function popular() {
    var old = cat.querySelector('.grp-pop'); if (old) old.remove();
    if (cat.classList.contains('size-s')) return;
    var list; try { list = JSON.parse((document.getElementById('mir-popular') || {}).textContent || '[]'); } catch (e) { list = []; }
    var seen = {}, picks = [];
    (Array.isArray(list) ? list : []).forEach(function (k) {
      var it = CAT.by[k] || byName[String(k).toLowerCase()]; if (!it || seen[it.id]) return;
      var pc = $$('.grp:not(.grp-pop) .pc').filter(function (c) { var x = itemOf(c); return x && x.id === it.id && !isOut(c); })[0];
      if (pc) { seen[it.id] = 1; picks.push(pc); }
    });
    if (picks.length < 3) return;
    var g = document.createElement('div'); g.className = 'grp grp-pop';
    g.innerHTML = '<h2></h2><ul class="cards rail"></ul>'; g.firstChild.textContent = T('Most ordered', 'הכי מוזמנים');
    picks.slice(0, 8).forEach(function (pc) {
      var c = pc.cloneNode(true); c.hidden = false; c.removeAttribute('data-o');
      [].forEach.call(c.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
      g.lastChild.appendChild(c);
    });
    (cat.querySelector('[data-mir-list]') || cat).prepend(g);
  }

  function start() {
    arm();
    var n = sizeIt();
    drawChips(); buildTools(n); popular();
    steppers();
    var last = groups().pop();
    if (last) { last.after(none); none.after(more); }
    apply();
  }
  window.SHOP = { showAll: showAll, refresh: start };
  start();
  // the live catalogue (mir-catalog.js) and the real "Most ordered" (#mir-popular) come at the end of <body>, after this
  addEventListener('DOMContentLoaded', start);
})();
