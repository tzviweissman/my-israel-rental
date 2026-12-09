/*
 * KasherMyBnb: what every page shares. The order is kept in this tab
 * (sessionStorage) as it moves through Choose, Details and Review, so a
 * visitor can go back a step without losing anything and never signs in.
 * Prices are theirs (their listing): whole kitchen $350, pots, cutlery and
 * utensils $180, oven cleaning and kashering +$40, a new frying pan $15.
 * The order is sent as a WhatsApp message to their number, which is how
 * their listing takes bookings; they confirm the day and time there.
 */
(function () {
  'use strict';
  var WA = '972584031989';
  var KEY = 'kmb-order';
  // pictures load from this script's own folder: on the live site the page is /business/... but the files are /pages/<slug>/
  var HERE = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : '';
  var PRICE = { kitchen: 350, pots: 180, oven: 40, pan: 15 };
  // The live prices from their listing, when the site server adds them
  // (frontend/server.js, #mir-live-prices), so a price changed in their
  // dashboard is the price this order adds up.
  try {
    var live = JSON.parse((document.getElementById('mir-live-prices') || {}).textContent || '{}');
    if (live['Kashering Kitchen'] > 0) PRICE.kitchen = live['Kashering Kitchen'];
    if (live['Kashering of Pots, Cutlery & Utensils'] > 0) PRICE.pots = live['Kashering of Pots, Cutlery & Utensils'];
  } catch (e) { /* the prices as written */ }
  var NAMES = { kitchen: 'Whole kitchen', pots: 'Pots, cutlery and utensils', oven: 'Oven cleaning and kashering', pan: 'New frying pan' };
  var EMPTY = { track: '', kitchen: false, pots: false, oven: false, pans: 0, date: '', time: '', place: '', city: '', address: '', name: '', phone: '', notes: '' };

  function load() {
    var o = {};
    try { o = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) { o = {}; }
    var out = {};
    Object.keys(EMPTY).forEach(function (k) { out[k] = o[k] !== undefined ? o[k] : EMPTY[k]; });
    if (!/^\d\d:\d\d$/.test(out.time)) out.time = '';  // an older choice (Morning, Evening) is not a start time
    return out;
  }
  function save(o) { try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private window: the page still works */ } }

  function lines(o) {
    var l = [];
    if (o.kitchen) l.push([NAMES.kitchen, PRICE.kitchen, 'kitchen']);
    if (o.kitchen && o.oven) l.push([NAMES.oven, PRICE.oven, 'oven']);
    if (o.pots) l.push([NAMES.pots, PRICE.pots, 'pots']);
    if (o.pans > 0) l.push([NAMES.pan + (o.pans > 1 ? ' × ' + o.pans : ''), PRICE.pan * o.pans, 'pan']);
    return l;
  }
  function total(o) { return lines(o).reduce(function (s, x) { return s + x[1]; }, 0); }
  function money(n) { return '$' + n; }
  function when(o) {
    if (!o.date) return o.time || '';
    var d = new Date(o.date + 'T12:00:00');
    var day = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    return day + (o.time ? ' at ' + o.time : '');
  }
  function where(o) {
    if (o.place === 'jerusalem') return 'Jerusalem' + (o.address ? ', ' + o.address : '');
    if (o.place === 'elsewhere') return (o.city || 'Elsewhere in Israel') + (o.address ? ', ' + o.address : '');
    return '';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // The summary on every order page, and the phone's bottom bar.
  function paintSummary(o) {
    var l = lines(o), t = total(o);
    document.querySelectorAll('[data-lines]').forEach(function (ul) {
      var had = ul._kmbKeys, keys = {};
      var html = l.length ? l.map(function (x) {
        keys[x[2]] = 1;
        var fresh = had && !had[x[2]] ? ' class="is-new"' : '';
        var pic = x[2] === 'kitchen' ? 'kitchen' : x[2] === 'pots' ? 'pots' : '';
        return '<li' + fresh + '>' + (pic ? '<img class="th" src="' + HERE + 'assets/' + pic + '.webp" alt="" width="44" height="44">' : '<span class="th th--none"></span>') +
          '<span class="nm">' + esc(x[0]) + '</span><span class="pr">' + money(x[1]) + '</span>' +
          '<button type="button" class="rm" data-rm="' + x[2] + '" aria-label="Remove ' + esc(x[0]) + ' from the booking"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button></li>';
      }).join('')
        : '<li class="empty">Nothing chosen yet</li>';
      var w = when(o), p = where(o);
      if (w) html += '<li class="meta"><span>When</span><span>' + esc(w) + '</span></li>';
      if (p) html += '<li class="meta"><span>Where</span><span>' + esc(p) + '</span></li>';
      ul._kmbKeys = keys;
      ul.innerHTML = html;
    });
    document.querySelectorAll('[data-total]').forEach(function (b) { b.textContent = money(t); });
    document.querySelectorAll('[data-fee]').forEach(function (p) { p.hidden = o.place !== 'elsewhere'; });
  }

  function message(o) {
    var m = ['Hi KasherMyBnb, I would like to book:'];
    lines(o).forEach(function (x) { m.push('• ' + x[0] + ' (' + money(x[1]) + ')'); });
    if (o.codeText) m.push(o.codeText);
    m.push('Total: ' + money(o.after != null ? o.after : total(o)) + (o.place === 'elsewhere' ? ', plus any travel fee you tell me' : ''));
    if (when(o)) m.push('When: ' + when(o));
    if (where(o)) m.push('Where: ' + where(o));
    if (o.notes) m.push('Notes: ' + o.notes);
    m.push('Name: ' + o.name);
    if (o.phone) m.push('Phone: ' + o.phone);
    if (o.track) m.push('', 'Follow the booking: ' + o.track);
    return m.join('\n');
  }
  // Saved on MyIsraelRental before WhatsApp opens (page rules 3k). The start times are the ones in their listing
  // (Sunday to Friday evenings, 18:00 to 23:00), and the booking is made on the tier the visitor chose.
  var API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8001/api' : '/api', GIG = 'd2a374fd-a0cd-49ca-9c8d-f7ff258b838c';
  var TIER = { kitchen: 'Kashering Kitchen', pots: 'Kashering of Pots, Cutlery & Utensils', oven: 'Oven cleaning and kashering', pan: 'New frying pan' };
  // The listing is what is saved. Only the tiers that exist on it are booked, one booking per tier chosen, and
  // no amount is sent (the saved price is the tier's price). Anything chosen that the listing has no tier for yet
  // (the oven and the pan, see LISTING-CHANGES.json) is written out in the message of the first booking.
  function listed() {
    return fetch(API + '/marketplace/gigs/' + GIG).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (g) { var t = g && g.tiers && g.tiers.map(function (x) { return x.name; }); return t && t.length ? t : [TIER.kitchen, TIER.pots]; })
      .catch(function () { return [TIER.kitchen, TIER.pots]; });
  }
  // resolves { track, failed }: failed is true when any booking did not save (the page then says so)
  function submit(o) {
    var full = message({ ...o, codeText: '', after: null }).split('\n').slice(1).join('\n');
    var save = listed().then(function (names) {
      var ls = lines(o), jobs = [], extra = [];
      ls.forEach(function (x) { if (names.indexOf(TIER[x[2]]) >= 0) jobs.push(x); else extra.push(x[0] + ' (' + money(x[1]) + ')'); });
      if (!jobs.length) return { track: '', failed: true };
      return Promise.all(jobs.map(function (x, i) {
        var msg = i === 0 ? full + (extra.length ? '\nAlso asked for, price to confirm: ' + extra.join(', ') : '')
          : 'Part of the same order as the first booking. Asked for: ' + x[0];
        return fetch(API + '/marketplace/gigs/' + GIG + '/book', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ tier_name: TIER[x[2]], preferred_date: o.date, time_slot: o.time, guest_name: o.name, contact_phone: o.phone, message: msg, lang: 'en', discount_code: i === 0 ? (o.code || null) : null }) })
          .then(function (r) { return r.ok ? r.json() : r.text().then(function (t) { console.warn('booking not saved', r.status, t); return null; }); })
          .catch(function (err) { console.warn('booking not saved', err); return null; });
      })).then(function (res) { return { track: res[0] && res[0].track_path ? 'https://myisraelrental.com' + res[0].track_path : '', failed: res.some(function (j) { return !j; }) }; });
    });
    return Promise.race([save, new Promise(function (res) { setTimeout(function () { res({ track: '', failed: true }); }, 5000); })]);
  }
  function waLink(o) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(message(o)); }

  // The bar's own link to this page is marked as the current one.
  var here = location.pathname.replace(/\/$/, '').split('/').pop().replace(/\.html$/, '');
  document.querySelectorAll('.menu a').forEach(function (a) {
    var to = (a.getAttribute('href') || '').replace(/\/$/, '').split('/').pop().replace(/\.html$/, '');
    if (to && to === here) a.setAttribute('aria-current', 'page');
  });

  // The summary thumbnails are drawn when a choice is made; load them first so none pops in late.
  ['kitchen', 'pots'].forEach(function (n) { var i = new Image(); i.src = '/pages/kashermybnb-kashering-services/assets/' + n + '.webp'; });

  // Remove one line from the booking: the kitchen takes its oven add-on with it.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-rm]');
    if (!b) return;
    var o = load(), k = b.getAttribute('data-rm');
    if (k === 'kitchen') { o.kitchen = false; o.oven = false; }
    else if (k === 'oven') o.oven = false;
    else if (k === 'pots') o.pots = false;
    else if (k === 'pan') o.pans = 0;
    save(o);
    if (document.querySelector('[data-svc]')) document.dispatchEvent(new Event('kmb-change'));
    else location.reload();
  });

  window.KMB = { API: API, GIG: GIG, load: load, save: save, lines: lines, total: total, money: money, when: when, where: where, paint: paintSummary, waLink: waLink, submit: submit, message: message, PRICE: PRICE, NAMES: NAMES };
})();
// the phone's booking dock steps aside while the footer is on screen, so it never covers the footer text
(function () {
  var f = document.querySelector('.foot.big'), d = document.querySelector('.dock');
  if (!f || !d || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (e) { d.style.visibility = e[0].isIntersecting ? 'hidden' : ''; }, { threshold: 0.05 }).observe(f);
})();
// the Pages menu on phones (kitchen and pots pages)
(function () {
  var b = document.getElementById('menuBtn'), p = document.getElementById('menuPanel');
  if (!b || !p) return;
  function set(o) { p.hidden = !o; b.setAttribute('aria-expanded', String(o)); }
  b.addEventListener('click', function () { set(p.hidden); });
  document.getElementById('menuClose').addEventListener('click', function () { set(false); b.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  p.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
})();
