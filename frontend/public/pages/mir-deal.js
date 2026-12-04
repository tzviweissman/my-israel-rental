// The special deal (Tzvi, 29 Nov 2026: "allow them to advertise a special deal on their site"). The owner writes it in
// the dashboard (WebsiteHelp.jsx, backend businesses.py SiteDeal); frontend/server.js adds this with window.MIR_DEAL to
// every page of a designed site while it runs. A card in the corner, in the site's own fonts: the deal's words, its
// code to copy if it has one, and a button to the item (or the shop). Closed for the visit with its x. It names no
// price of its own: the item's price is the listing's, so what it shows is what the order charges.
(function () {
  var d = window.MIR_DEAL; if (!d || !d.title || document.getElementById('mir-deal')) return;
  var he = (document.documentElement.lang || '').indexOf('he') === 0 || document.documentElement.dir === 'rtl';
  var key = 'mir-deal:' + d.title + (d.code || '');
  try { if (sessionStorage.getItem(key)) return; } catch (e) { /* show it */ }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var sym = function (c) { return c === 'USD' ? '$' : c === 'EUR' ? '€' : '₪'; };
  var p = d.product;
  // the button: the item on this page if it is here, else the site's shop or menu page, else no button
  var here = p && document.querySelector('[data-id="' + p.id + '"], [data-add="' + p.id + '"], [data-add^="' + p.id + '::"]');
  var shopLink = [].filter.call(document.querySelectorAll('a[href]'), function (a) { return /(^|\/)(shop|order|menu)[^/]*\.html/i.test(a.getAttribute('href')); })[0];
  var ends = d.ends_on && new Date(d.ends_on + 'T12:00:00').toLocaleDateString(he ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long' });
  var card = document.createElement('aside');
  card.id = 'mir-deal'; card.dir = 'auto'; card.setAttribute('aria-label', he ? 'מבצע' : 'Special deal');
  card.innerHTML = (p && p.image ? '<img src="' + esc(p.image) + '" alt="">' : '') + '<div class="md-b">' +
    '<p class="md-k">' + (he ? 'מבצע' : 'Special deal') + (ends ? ' · ' + (he ? 'עד ' : 'until ') + esc(ends) : '') + '</p>' +
    '<p class="md-t">' + esc(d.title) + '</p>' + (d.text ? '<p class="md-x">' + esc(d.text) + '</p>' : '') +
    (p ? '<p class="md-p">' + esc(p.name) + ', ' + sym(p.currency) + p.price + '</p>' : '') +
    (d.code ? '<button type="button" class="md-code" aria-label="' + (he ? 'העתקת הקוד ' : 'Copy the code ') + esc(d.code) + '">' + (he ? 'קוד: ' : 'Code: ') + '<b>' + esc(d.code) + '</b></button>' : '') +
    (here || shopLink ? '<a class="md-go" href="' + (here ? '#' : esc(shopLink.getAttribute('href'))) + '">' + (p ? (he ? 'למוצר' : 'See it') : (he ? 'להזמנה' : 'Order')) + '</a>' : '') +
    '</div><button type="button" class="md-x-btn" aria-label="' + (he ? 'סגירה' : 'Close') + '">&times;</button>';
  var css = document.createElement('style');
  css.textContent = '#mir-deal{position:fixed;z-index:2147483000;inset-inline-end:16px;bottom:calc(16px + env(safe-area-inset-bottom));width:min(340px,calc(100vw - 32px));display:flex;gap:12px;align-items:flex-start;padding:14px 10px 14px 14px;border-radius:16px;background:#fff;color:#111827;font-size:15px;line-height:1.4;font-family:inherit;box-shadow:0 18px 40px -16px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.06)}' +
    '#mir-deal img{width:64px;height:64px;border-radius:10px;object-fit:cover;flex:none}#mir-deal .md-b{flex:1;min-width:0}#mir-deal p{margin:0}' +
    '#mir-deal .md-k{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#6b7280}#mir-deal .md-t{font-weight:700;font-size:17px;margin:2px 0}#mir-deal .md-x{font-size:14px;color:#374151}#mir-deal .md-p{font-size:14px;margin-top:4px}' +
    '#mir-deal .md-code{all:unset;cursor:pointer;display:inline-block;margin-top:8px;padding:11px 12px;line-height:20px;min-height:44px;box-sizing:border-box;border:1px dashed #9ca3af;border-radius:8px;font-size:14px}' +
    '#mir-deal .md-go{display:inline-flex;align-items:center;min-height:44px;margin-top:8px;margin-inline-start:0;padding:0 16px;border-radius:999px;background:#111827;color:#fff;font-weight:700;text-decoration:none}' +
    '#mir-deal .md-code + .md-go{margin-inline-start:8px}#mir-deal .md-x-btn{all:unset;cursor:pointer;min-width:44px;min-height:44px;display:grid;place-items:center;border-radius:10px;font-size:22px;line-height:1;margin:-10px -4px 0 0}' +
    '#mir-deal :focus-visible{outline:2px solid #167AB8;outline-offset:2px}html.mir-deal-on #mir-notice{bottom:calc(16px + env(safe-area-inset-bottom) + var(--mir-deal-h,0px))}' +
    '@media (max-width:560px){#mir-deal{inset-inline:16px;width:auto}}';
  document.head.appendChild(css);
  document.body.appendChild(card);
  document.documentElement.classList.add('mir-deal-on');
  var fit = function () { document.documentElement.style.setProperty('--mir-deal-h', (card.offsetHeight + 12) + 'px'); };
  fit(); addEventListener('resize', fit);
  card.querySelector('.md-x-btn').onclick = function () { card.remove(); document.documentElement.classList.remove('mir-deal-on'); try { sessionStorage.setItem(key, 1); } catch (e) { /* closed for now */ } };
  var c = card.querySelector('.md-code');
  if (c) c.onclick = function () { try { navigator.clipboard.writeText(d.code); c.firstChild.textContent = he ? 'הועתק: ' : 'Copied: '; } catch (e) { /* the code is on screen */ } };
  var go = card.querySelector('.md-go');
  if (go && here) go.onclick = function (e) { e.preventDefault(); here.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
})();
