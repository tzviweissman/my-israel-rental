// A designed site follows the owner's dashboard (Tzvi, 29 Nov 2026, from Cakes by Tova: "how can we allow a business
// to edit or add photos ... a holiday section that she can switch ... very user friendly"). frontend/server.js adds this
// with #mir-live-listings: the listings that are switched on, each with its products (backend page_edits.py), and the
// baseline, each product and its dashboard photo when the site was published (scripts/site-baseline.mjs). Only what
// the owner changed SINCE then changes the site, so an approved site stays as approved until its owner edits.
//   1. A product photo set or changed in the dashboard since replaces the one the site was built with, everywhere.
//   2. A product removed since, or whose listing was switched off (paused), leaves the site: its cards, and any
//      [data-mir-listing="<listing id>"] (a holiday section, a picker tab) with the menu links to it. Switching the
//      listing back on brings them back. Nothing to learn: it is the same switch as on the listing.
//   3. A listing the site was not built with (a new holiday, say) gets its own section in the site's
//      [data-mir-holiday] place: its name, its photo and its products, each opening the shop to order.
// Without the data (an older server, a failed lookup) the page stays exactly as built.
(function () {
  var el = document.getElementById('mir-live-listings'), D;
  try { D = JSON.parse(el.textContent); } catch (e) { return; }
  var L = D && D.listings, base = (D && D.baseline) || {};
  if (!Array.isArray(L) || !L.length) return;
  var CAT = window.CAT, items = (CAT && CAT.items) || [], on = {}, prod = {};
  L.forEach(function (l) { on[l.id] = l; (l.products || []).forEach(function (p) { prod[p.id] = p; }); });
  var byId = {}; items.forEach(function (it) { byId[it.id] = it; });
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // 1. photos
  Object.keys(prod).forEach(function (id) {
    var p = prod[id]; if (!p.image || p.image === base[id]) return;
    if (byId[id]) byId[id].img = p.image;
    [].forEach.call(document.querySelectorAll('img[src*="assets/p/' + id + '."], img[data-src*="assets/p/' + id + '."]'), function (im) {
      im.removeAttribute('srcset'); im.src = p.image; im.style.objectFit = im.style.objectFit || 'cover';
    });
  });
  // a product added in the dashboard is ordered from its own listing
  items.forEach(function (it) { if (!it.gig && prod[it.id]) it.gig = prod[it.id].gig_id; });

  // 2. listings switched off
  // hidden by style too: a site's own display rule beats the hidden attribute
  var hide = function (n) { if (n) { n.hidden = true; n.style.setProperty('display', 'none', 'important'); n.setAttribute('data-mir-off', ''); } };
  [].forEach.call(document.querySelectorAll('[data-mir-listing]'), function (n) {
    if (on[n.getAttribute('data-mir-listing')]) return;
    hide(n);
    if (n.id) [].forEach.call(document.querySelectorAll('a[href$="#' + n.id + '"]'), function (a) { hide(a.closest('li') || a); });
  });
  // gone since the baseline: removed, or its listing switched off (an item never live, built from a flyer, stays)
  var offIds = Object.keys(base).filter(function (id) { return !prod[id]; });
  offIds.forEach(function (id) {
    if (byId[id]) byId[id].out = true;
    [].forEach.call(document.querySelectorAll('[data-id="' + id + '"], [data-add="' + id + '"], [data-add^="' + id + '::"]'), function (n) {
      hide(n.closest('[data-mir-card], .pc, article, li') || n);
    });
  });
  // a group of the shop left with no card goes too
  [].forEach.call(document.querySelectorAll('.grp, [data-mir-group]'), function (g) {
    var cards = g.querySelectorAll('.pc, article, li, [data-mir-card]');
    if (cards.length && ![].some.call(cards, function (c) { return !c.hasAttribute('data-mir-off') && !c.hidden; })) hide(g);
  });

  // 3. a listing the site was not built with gets a section of its own
  var slot = document.querySelector('[data-mir-holiday]'); if (!slot) return;
  var known = {}; items.forEach(function (it) { if (it.gig) known[it.gig] = 1; });
  [].forEach.call(document.querySelectorAll('[data-mir-listing]'), function (n) { known[n.getAttribute('data-mir-listing')] = 1; });
  [].forEach.call(document.querySelectorAll('[data-gig]'), function (n) { known[n.getAttribute('data-gig')] = 1; });
  var shop = slot.getAttribute('data-shop') || 'shop.html', sym = function (c) { return c === 'USD' ? '$' : c === 'EUR' ? '€' : '₪'; };
  var fresh = L.filter(function (l) { return l.store && !known[l.id] && (l.products || []).some(function (p) { return p.in_stock && p.price > 0; }); });
  fresh.forEach(function (l) {
    var ps = l.products.filter(function (p) { return p.in_stock && p.price > 0; }).slice(0, 8);
    var sec = document.createElement('section');
    sec.className = 'mir-holiday ' + (slot.getAttribute('data-class') || '');
    sec.setAttribute('aria-label', l.title);
    sec.innerHTML = '<div class="mh-head">' + (l.image ? '<img class="mh-ph" src="' + esc(l.image) + '" alt="" loading="lazy">' : '') +
      '<h2 class="mh-t">' + esc(l.title) + '</h2></div><ul class="mh-list">' + ps.map(function (p) {
        var img = p.image || l.image;
        return '<li data-mir-card><a class="mh-card" href="' + esc(shop) + '#cat">' +
          (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : '') +
          '<span class="mh-n">' + esc(p.name) + '</span><span class="mh-p">' + (p.price_kind === 'from' ? 'from ' : '') + sym(p.currency) + p.price + '</span></a></li>';
      }).join('') + '</ul><p class="mh-more"><a class="btn" href="' + esc(shop) + '#cat">Order</a></p>';
    slot.appendChild(sec);
  });
  if (fresh.length) slot.hidden = false;
})();
