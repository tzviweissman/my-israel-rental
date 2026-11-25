// What's the occasion? (rules 3ah.5, from the Pinterest "Cake Truffle" design's choose-your-mood row): a tap on an
// occasion shows its photo, her three bakes for it and its button. Shabbat is chosen in the HTML, so the section is whole
// with no script; arrow keys move between the occasions as tabs do.
(function () {
  var tabs = [].slice.call(document.querySelectorAll('.oc-t')); if (!tabs.length) return;
  function pick(t) {
    var k = t.dataset.k;
    tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1;
      var p = document.getElementById('oc-' + x.dataset.k); if (p) p.hidden = !on; });
    [].forEach.call(document.querySelectorAll('.oc-ph'), function (im) { var on = im.dataset.k === k; if (on && im.loading === 'lazy') im.loading = 'eager'; im.classList.toggle('on', on); });
  }
  tabs.forEach(function (t, i) {
    t.tabIndex = i ? -1 : 0;
    t.addEventListener('click', function () { pick(t); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); pick(n);
    });
  });
  // the other photos load once the page has, so a tap never waits on one
  addEventListener('load', function () { [].forEach.call(document.querySelectorAll('.oc-ph'), function (im) { im.loading = 'eager'; }); });
})();

// The Chanukah box (3ad.1): half dozen or dozen, one of her four fillings or assorted. The box shows that many of her
// doughnuts, the lid says what is in it, the tag swings to her price, and Add puts that exact box in the basket.
(function () {
  var box = document.querySelector('.dbox'); if (!box || !window.CAT) return;
  var names = { jel: 'Jelly', coo: 'Cookies N Cream', cus: 'Custard', lem: 'Lemon Meringue' };
  var lid = box.querySelector('.lid'), tag = box.querySelector('.ptag'), add = document.getElementById('d-add');
  function set() {
    var n = box.dataset.n, f = box.dataset.f, key = f === 'mix' ? box.dataset.mix + '::n' + n : box.dataset.dn + '::' + f + n;
    lid.textContent = n + (f === 'mix' ? ' doughnuts, assorted flavours' : ' ' + names[f] + ' doughnuts');
    tag.innerHTML = CAT.money(CAT.unit(key)) + '<small>about ' + CAT.money(Math.floor(CAT.unit(key) / +n)) + ' each</small>';   // per piece, rounded down (3u.3)
    tag.classList.remove('swing'); void tag.offsetWidth; tag.classList.add('swing');
    // her own photos only: assorted shows her chocolate star and menorah doughnuts between the dusted ones (her assorted
    // photo); a flavour she has no photo of says the picture is her jelly doughnuts (24 Nov 2026, reviewer)
    [].forEach.call(box.querySelectorAll('.dn'), function (d, i) { d.src = 'assets/dn' + (f === 'mix' && i % 2 === 0 ? 4 + (i >> 1) % 2 : i % 4) + '.webp'; });
    box.querySelector('.pic-note').hidden = f === 'mix' || f === 'jel';
    var sl = box.querySelector('.slots'); sl.classList.remove('go'); void sl.offsetWidth; sl.classList.add('go');   // every doughnut drops in again: none vanishes in one frame
    // the saving for the filling chosen, from her prices: one flavour 90 against 2 x 50, assorted 95 against 2 x 55 (rounded down)
    var six = CAT.unit(f === 'mix' ? box.dataset.mix + '::n6' : box.dataset.dn + '::' + f + '6'), doz = CAT.unit(f === 'mix' ? box.dataset.mix + '::n12' : box.dataset.dn + '::' + f + '12');
    document.getElementById('d-save').textContent = 'A dozen is ' + CAT.money(doz) + ', ' + Math.floor(Math.round((1 - doz / (2 * six)) * 10000) / 100) + '% less than two half dozens.';
    add.dataset.add = key; add.setAttribute('aria-label', 'Add the box: ' + lid.textContent + ', ' + CAT.money(CAT.unit(key)));
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('.dpick button'); if (!b) return;
    var k = b.dataset.n ? 'n' : 'f';
    [].forEach.call(b.parentNode.querySelectorAll('button'), function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
    box.dataset[k] = b.dataset[k]; set();
  });
  set();
})();

// Her photos from abroad are loose prints: a tap turns one over to what it is and its price (3af.3)
[].forEach.call(document.querySelectorAll('.print'), function (b) { b.addEventListener('click', function () { b.classList.toggle('flip'); }); });

// One of her doughnuts rolls down the margin beside the menu and drops into the Chanukah box (3ae.2): it turns as
// you scroll, and as the box comes up it fades and the box's doughnuts drop in. Still under reduced motion.
(function () {
  var roll = document.querySelector('.roll'), menu = document.getElementById('menu'), box = document.querySelector('.box'); if (!roll || !menu || !box) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, was = false, ask = false;
  function step() {
    ask = false;
    var h = innerHeight, m = menu.getBoundingClientRect(), b = box.getBoundingClientRect(), on = m.top < h * 0.5 && b.top > h * 0.6;
    if (on && roll.loading === 'lazy') roll.loading = 'eager';
    roll.classList.toggle('on', on);
    if (!reduce) roll.style.transform = 'rotate(' + (scrollY * 0.3).toFixed(1) + 'deg)';
    if (was && !on && b.top <= h * 0.6 && b.bottom > 0) { var sl = box.querySelector('.slots'); sl.classList.remove('go'); void sl.offsetWidth; sl.classList.add('go'); }
    was = on;
  }
  addEventListener('scroll', function () { if (!ask) { ask = true; requestAnimationFrame(step); } }, { passive: true });
  step();
})();

// The split opening (Tzvi's pick, 23 Nov 2026): once the page has loaded, her name splits and opens onto the cake.
// With no script the page shows the cake and words at once (.no-js in gen/tova.css).
(function () {
  var r = document.getElementById('film'); if (!r) return;
  function go() { requestAnimationFrame(function () { r.classList.add('open'); }); }
  // opens once the page has loaded and her font is in (review, 23 Nov 2026), never later than 1.5 s for the font
  function ready() { if (document.body.classList.contains('fonts')) go(); else setTimeout(ready, 50); }
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
// Motion pass: the weekly flyer's cards come in as a short wave when scrolled to. Hidden only once this script has run,
// so without it (or under no IntersectionObserver) the cards simply show.
(function () {
  var fl = [].slice.call(document.querySelectorAll('.flyer')); if (!fl.length || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -10% 0px' });
  fl.forEach(function (f) { f.classList.add('mo-pre'); io.observe(f); });
})();

// the example message under "How do I order?" is written from the visitor's own basket once it holds something, as the
// real WhatsApp will be (review, 25 Nov 2026); empty, it keeps the example of a challah and a babka
(function () {
  var l = document.getElementById('wa-l'); if (!l || !window.CAT || !CAT.label || !window.siteBasket) return;
  var ex = l.innerHTML;
  function draw(b) {
    var rows = []; for (var k in b) if (+b[k] && CAT.label(k)) rows.push('• ' + (+b[k]) + ' × ' + CAT.label(k) + ' (' + (CAT.by[CAT.base(k)].size === 'from' ? 'from ' : '') + CAT.money(b[k] * CAT.unit(k)) + ')');
    if (!rows.length) { l.innerHTML = ex; return; }
    if (rows.length > 4) rows = rows.slice(0, 3).concat('• and ' + (rows.length - 3) + ' more');   // the chat stays one screen (review, 25 Nov 2026)
    l.textContent = ''; rows.forEach(function (r, i) { if (i) l.appendChild(document.createElement('br')); l.appendChild(document.createTextNode(r)); });
  }
  var set0 = window.siteBasket.set; window.siteBasket.set = function (b) { set0(b); draw(b); };
  draw(window.siteBasket.get());
})();
