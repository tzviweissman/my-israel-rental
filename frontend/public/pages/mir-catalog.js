/*
 * A designed page's catalogue, drawn from the business's own products
 * (Tzvi, 14 Oct 2026: owners mark items out of stock and back in stock,
 * and add or remove items, from the dashboard, and the page follows).
 *
 * frontend/server.js adds this script and the products (#mir-live-products,
 * from GET /api/marketplace/business/<slug>/page-edits) to any page that has
 * a [data-mir-catalog] element. Without them the page keeps the list that
 * was typed into it, so nothing breaks when the API is slow or down.
 *
 * The page supplies the look; this script only fills it in:
 *
 *   <div data-mir-catalog data-wa="972535386042" data-href="order.html?add={name}"
 *        data-msg="Hi, I'd like to order the {name} ({price})."
 *        data-other="More gifts" data-out="Out of stock">
 *     <div data-mir-list> ...the typed-in list, replaced when live data exists... </div>
 *     <template data-mir-group><h3 data-f="group"></h3><ul data-f="items"></ul></template>
 *     <template data-mir-item>
 *       <li><a data-f="link"><img data-f="img" alt=""><b data-f="name"></b><span data-f="price"></span></a></li>
 *   (data-f="desc", optional: the product's description from the dashboard; removed when it has none)
 *     </template>
 *   </div>
 *
 * data-href (optional) sends a tap to the page's order page with the item
 * added; without it a tap opens WhatsApp asking for that item (data-wa).
 *
 * Sections follow each product's "group" in the order they first appear
 * (products with none go under data-other, last). An item out of stock is
 * kept, greyed by the page's own .is-out style, with data-out in place of
 * its price and no link, so nobody asks for what cannot be sold.
 */
(function () {
  var holder = document.getElementById('mir-live-products');
  if (!holder) return;
  var products;
  try { products = JSON.parse(holder.textContent || '[]'); } catch (e) { return; }
  if (!Array.isArray(products) || !products.length) return;

  var SYM = { USD: '$', ILS: '₪', EUR: '€', GBP: '£' };
  function money(n, cur) {
    var v = Number(n);
    var s = Number.isInteger(v) ? String(v) : v.toFixed(2);
    var sym = SYM[cur] || '';
    return sym ? sym + s : s + ' ' + (cur || '');
  }
  var HE = (document.documentElement.lang || '').indexOf('he') === 0;
  function priceText(p, ask) {
    // a price of 0, or a product priced on request (price_kind quote): ask, never "$0"
    if (p.price_kind === 'quote' || !(Number(p.price) > 0)) return ask;
    // sizes at different prices: "from" the cheapest one in stock (20 Nov 2026)
    var zp = (p.options || []).filter(function (o) { return o.in_stock !== false; }).map(function (o) { return Number(o.price) > 0 ? Number(o.price) : Number(p.price); });
    if (zp.length > 1 && Math.min.apply(null, zp) !== Math.max.apply(null, zp)) return (HE ? 'החל מ-' : 'from ') + money(Math.min.apply(null, zp), p.currency);
    var t = money(p.price, p.currency);
    if (p.price_to != null && Number(p.price_to) > Number(p.price)) t += (HE ? ' עד ' : ' to ') + money(p.price_to, p.currency);
    else if (p.price_kind === 'from') t = (HE ? 'החל מ-' : 'from ') + t;
    return t;
  }

  document.querySelectorAll('[data-mir-catalog]').forEach(function (cat) {
    var list = cat.querySelector('[data-mir-list]');
    var tGroup = cat.querySelector('template[data-mir-group]');
    var tItem = cat.querySelector('template[data-mir-item]');
    if (!list || !tGroup || !tItem) return;
    var wa = (cat.getAttribute('data-wa') || '').replace(/\D/g, '');
    var href = cat.getAttribute('data-href') || '';
    var msg = cat.getAttribute('data-msg') || '';
    var other = cat.getAttribute('data-other') || '';
    var outLabel = cat.getAttribute('data-out') || 'Out of stock';
    var askLabel = cat.getAttribute('data-ask') || 'Ask for the price';

    // the photo each product had in the typed-in list, by name: a product with no photo in the dashboard keeps the
    // site's own (Cakes by Tova, 30 Nov 2026: none of her products has a dashboard photo, so every shop card was blank)
    // and its section: a product with no group in the dashboard stays in the section it was built in, and one added since
    // joins its listing's section. A page built from some of the business's listings (Tova's shop in shekels, her gifts
    // page in dollars) keeps to their currencies, so the live list no longer mixed the two pages into one section.
    var built = {}, key = function (n) { return String(n || '').trim().toLowerCase(); };
    list.querySelectorAll('li').forEach(function (li) {
      var nm = li.querySelector('[data-f="name"]'), im = li.querySelector('img'), gp = li.closest('.grp, [data-c]');
      var gh = gp && (gp.getAttribute('data-c') || ((gp.querySelector('[data-f="group"], h2, h3') || {}).textContent || '').trim());
      if (nm) built[key(nm.textContent)] = { src: im && im.getAttribute('src'), group: gh || '' };
    });
    // by currency, not listing, so a listing she adds later (a holiday menu in shekels) still shows in the shop
    var cur = {}, gigGroup = {};
    products.forEach(function (p) { var b = built[key(p.name)]; if (!b) return; cur[p.currency || ''] = 1; if (p.gig_id && !(p.gig_id in gigGroup)) gigGroup[p.gig_id] = b.group; });
    var mine = Object.keys(cur).length ? products.filter(function (p) { return cur[p.currency || '']; }) : products;
    var order = [], groups = {};
    mine.forEach(function (p) {
      var b = built[key(p.name)];
      var g = p.group || (b && b.group) || gigGroup[p.gig_id] || other;
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push(p);
    });
    // the unnamed section always last
    if (groups[other] && order[order.length - 1] !== other) {
      order.splice(order.indexOf(other), 1); order.push(other);
    }

    var frag = document.createDocumentFragment(), n = 0;
    order.forEach(function (g) {
      var gNode = tGroup.content.cloneNode(true);
      var head = gNode.querySelector('[data-f="group"]');
      if (head) { if (g) head.textContent = g; else head.remove(); }
      var ul = gNode.querySelector('[data-f="items"]');
      groups[g].forEach(function (p) {
        var it = tItem.content.cloneNode(true);
        var li = it.firstElementChild;
        var price = priceText(p, askLabel);
        var name = it.querySelector('[data-f="name"]'); if (name) name.textContent = p.name;
        var ds = it.querySelector('[data-f="desc"]'); if (ds) { if (p.description) ds.textContent = p.description; else ds.remove(); }
        var pr = it.querySelector('[data-f="price"]'); if (pr) pr.textContent = p.in_stock ? price : outLabel;
        var img = it.querySelector('[data-f="img"]');
        var src = p.image || (built[key(p.name)] || {}).src;
        if (img) { if (src) { img.src = src; img.alt = p.name; } else img.remove(); }
        var a = it.querySelector('[data-f="link"]');
        if (a) {
          if (p.in_stock && href && p.price_kind !== 'quote') {
            // the page's own order page, with this item added
            a.href = href.replace('{name}', encodeURIComponent(p.name));
            a.setAttribute('aria-label', p.name + ', ' + price + '. Add it to your order');
          } else if (p.in_stock && wa) {
            a.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent((Number(p.price) > 0 ? msg : msg.replace(' ({price})', '')).replace('{name}', p.name).replace('{price}', price));
            a.target = '_blank'; a.rel = 'noopener';
            a.setAttribute('aria-label', p.name + ', ' + price + '. Ask for it on WhatsApp');
          } else {
            // no link for what cannot be ordered: the same box, as plain content
            var box = document.createElement('div');
            box.className = a.className;
            while (a.firstChild) box.appendChild(a.firstChild);
            a.replaceWith(box);
          }
        }
        if (!p.in_stock && li) li.classList.add('is-out');
        if (li) li.style.setProperty('--i', String(n++ % 4));
        ul.appendChild(it);
      });
      frag.appendChild(gNode);
    });
    list.replaceChildren(frag);
    list.setAttribute('data-mir-live', '');
  });
})();
