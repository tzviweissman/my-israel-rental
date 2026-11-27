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
    // her own photo, large (26 Nov 2026, judges: the six cut-out circles "looked pasted on"): her assorted doughnuts for
    // assorted, her filled doughnuts for one flavour; it fades across when the photo changes
    var ph = box.querySelector('.box-ph'), src = 'assets/p/' + (f === 'mix' ? box.dataset.mix : box.dataset.dn) + '.webp';
    if (ph.getAttribute('src') !== src) { ph.classList.remove('in'); void ph.offsetWidth; ph.src = src; ph.alt = f === 'mix' ? 'Her assorted filled doughnuts' : 'Her filled doughnuts dusted with powdered sugar'; ph.classList.add('in'); }
    // the photo shows more doughnuts than a box holds: the note says what is pictured and how many come (26 Nov 2026, reviewer)
    var note = box.querySelector('.pic-note'); note.hidden = false;
    note.textContent = 'Pictured: her ' + (f === 'mix' ? 'assorted' : 'jelly') + ' doughnuts. Your box holds ' + n + '.';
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
