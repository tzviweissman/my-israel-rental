// Three of the 3ai.2 choices from the Awwwards study (rules 3an.8, 3an.9, 3an.11). Copy into a build only when
// its CONCEPT.md picks one, include it after site.js; each part does nothing unless its marker is on the page.
// The CSS is in site.css under "rules 3an.8 to 3an.11". All three are laptop only and plain with reduced motion.
//
// 3an.8, the opening photo shrinks into a frame (Vineyard):
//   <section class="shrink" data-shrink>
//     <div class="shrink-stage"><img class="shrink-pic" src="assets/open.webp" alt="...">
//       <div class="shrink-words"><h2>...</h2><p>...</p></div></div>
//   </section>
//   The section is two screens tall; its picture fills the screen, then scales into a frame on the left third
//   while the words write in on the right. On a phone: the photo, then the words.
//
// 3an.9, one colour panel per product line (MyFrida): needs no script, only site.css.
//   <section class="panels" data-products>
//     <article class="panel" style="--panel:#F4C7B8; --panel-ink:#3B1D14"><img ...><h2>Strawberry</h2>
//       <p class="price">₪38</p><a class="btn" data-add="strawberry" href="order.html">Add</a></article>
//     ... 3 to 6 panels, each colour taken from its own product (3g.19)
//   </section>
//
// 3an.10, the same giant name opens and closes the page (ESR): needs no script. Put the footer's
//   <p class="giant" aria-hidden="true">Name</p> in the opening too, unchanged; the h1 that says the offer stays.
//
// 3an.11, a trail that follows the visitor (House of Giants):
//   <body data-trail="assets/crumb.svg"> ... <div class="trail-end rev">(the product or mascot, near the end)</div>
//   Marks go down the margins, one every 260 px, skipping any spot over words, a photo or a control; each shows
//   when the visitor scrolls to it. Only where the margin is at least 70 px wide.
(function () {
  var big = matchMedia('(min-width: 861px) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!big) return;

  // 3an.8: --p goes 0 to 1 while the section's first screen scrolls past
  var shrink = [].slice.call(document.querySelectorAll('[data-shrink]')), tick = 0;
  function frame() {
    tick = 0;
    shrink.forEach(function (s) {
      var p = Math.min(1, Math.max(0, -s.getBoundingClientRect().top / innerHeight));
      s.style.setProperty('--p', p.toFixed(3));
    });
  }
  if (shrink.length) {
    document.documentElement.classList.add('has-shrink');
    addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(frame); }, { passive: true });
    frame();
  }

  // 3an.11
  var src = document.body.dataset.trail;
  if (!src) return;
  var layer = document.createElement('div');
  layer.className = 'trail'; layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -15% 0px' });
  var SIZE = 34, STEP = 260;
  function place() {
    io.disconnect(); layer.textContent = '';
    var doc = document.documentElement, sy = scrollY;
    // everything a mark must not touch, in page coordinates
    var keep = [].slice.call(document.querySelectorAll('h1,h2,h3,h4,p,li,a,button,input,select,textarea,label,img,picture,video,canvas,svg,figure,iframe,.giant'))
      .filter(function (e) { return !layer.contains(e); })
      .map(function (e) { var b = e.getBoundingClientRect(); return { l: b.left - 12, r: b.right + 12, t: b.top + sy - 12, b: b.bottom + sy + 12, w: b.width }; })
      .filter(function (b) { return b.w > 0; });
    // a sticky piece (the shrinking photo, the panels, a film stage) moves over its whole section, so the
    // section is kept clear end to end
    [].forEach.call(document.querySelectorAll('body *'), function (e) {
      if (getComputedStyle(e).position !== 'sticky' || !e.parentElement) return;
      var b = e.parentElement.getBoundingClientRect();
      keep.push({ l: -1e4, r: 1e5, t: b.top + sy - 12, b: b.bottom + sy + 12, w: b.width });
    });
    var hits = function (x, y) { return keep.some(function (k) { return x + SIZE > k.l && x < k.r && y + SIZE > k.t && y < k.b; }); };
    var end = (document.querySelector('.trail-end') || document.querySelector('footer') || doc).getBoundingClientRect().top + sy;
    for (var y = innerHeight * 0.9, i = 0; y < end - SIZE; y += STEP, i++) {
      var left = i % 2 === 0, x = left ? 18 + (i % 4) * 6 : doc.clientWidth - SIZE - 18 - (i % 4) * 6;
      if (hits(x, y)) continue;
      var m = document.createElement('img');
      m.src = src; m.alt = ''; m.className = 'trail-mark';
      m.style.left = x + 'px'; m.style.top = y + 'px'; m.style.setProperty('--turn', (left ? -14 : 14) + 'deg');
      layer.appendChild(m); io.observe(m);
    }
  }
  addEventListener('load', place);
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(place, 200); });
})();
