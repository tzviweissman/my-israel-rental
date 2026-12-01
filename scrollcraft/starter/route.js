/* route.js: a line drawing of the business's own product rides a winding route down the left of the screen for the
 * whole page, leaning into its turns, and changes with the story, one beat per section (rules 3au.3; kit option,
 * never a default). From OHM in docs/inspo/videos-2026-12-01, where one drawn bike carries the page in a new form on
 * every screen, and first built on Boxed Israel v18 (1 Dec 2026), where one judge's "remember" became the box on its
 * route. For a product with one clear outline (a box, a bottle, a cake, a bike, a key); it is code, no paid picture.
 *
 * Markup, anywhere in <body> (it is fixed):
 *   <div class="route-ride" data-route aria-hidden="true">
 *     <svg class="route-line" viewBox="0 0 60 1000" preserveAspectRatio="none"><path d="M30,0 C20,110 40,230 30,340 S20,560 30,670 S40,880 30,1000"/></svg>
 *     <div class="route-obj"><svg viewBox="...">  the site's own drawing; parts carry classes the site's CSS shows or
 *       moves per state, e.g. .route-ride[data-state="open"] .lid { transform: rotate(-118deg) }  </svg>
 *       <span class="route-word"></span></div>
 *   </div>
 * Script (after the page):
 *   Route({ el: document.querySelector('[data-route]'),
 *           beats: [ { id: 'hero', word: 'Sent', state: 'closed' }, { id: 'menu', word: 'Chosen', state: 'open', dark: true }, ... ],
 *           start: function () { return scrollY > innerHeight * .8; },   // optional: when it appears (after an opening that has its own object)
 *           on: function (id) { return id; } })                         // optional: correct the section, e.g. under a pinned overlap
 *   beats: one per section, in page order, by element id; dark: true where the ground under it is dark (it draws in
 *   the light ink there). The section it reads is the first, in page order, still reaching past the middle of the
 *   screen, so a section pinned over the next one counts until it has gone (Boxed Israel: the map waits over the
 *   inside section, and a "last section started" rule drew the box cream on cream).
 * CSS: in site.css (.route-ride). Words keep clear with --route-gutter (150px) as their left padding on laptops; the
 *   drawing and its word stay between 4 and 130 px from the edge (measured on Boxed Israel at 1440 wide).
 * Laptops only (min-width 1025px); off under reduced motion. window.ROUTES holds each one, for a check.
 */
(function () {
  window.Route = function (o) {
    var el = o.el;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    var path = el.querySelector('.route-line path'), obj = el.querySelector('.route-obj'), word = el.querySelector('.route-word');
    var len = path.getTotalLength(), sm = null, wide = matchMedia('(min-width: 1025px)');
    var beats = o.beats.filter(function (b) { return document.getElementById(b.id); });
    function section() {
      var mid = innerHeight / 2, id = beats[beats.length - 1].id;
      for (var i = 0; i < beats.length; i++) { if (document.getElementById(beats[i].id).getBoundingClientRect().bottom > mid) { id = beats[i].id; break; } }
      return o.on ? o.on(id) : id;
    }
    function draw() {
      var on = wide.matches && (!o.start || o.start());
      el.classList.toggle('on', on);
      if (!wide.matches) return;
      var t = Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
      sm = sm === null ? t : sm + (t - sm) * 0.18;   // eases behind the wheel, so it glides instead of stepping
      var line = el.querySelector('.route-line').getBoundingClientRect(), H = line.height;
      var p = path.getPointAtLength(sm * len), q = path.getPointAtLength(Math.min(len, sm * len + 8));
      var x = line.left + p.x * line.width / 60, y = line.top + p.y * H / 1000;
      var ang = Math.atan2((q.y - p.y) * H / 1000, (q.x - p.x) * line.width / 60) * 180 / Math.PI - 90;
      obj.style.transform = 'translate(' + (x - obj.offsetWidth / 2).toFixed(1) + 'px,' + (y - obj.offsetHeight / 2).toFixed(1) + 'px) rotate(' + (ang * 0.6).toFixed(1) + 'deg)';
      var id = section(), b = beats.filter(function (x) { return x.id === id; })[0] || beats[0];
      el.dataset.state = b.state || ''; el.classList.toggle('dark', !!b.dark);
      if (word && word.textContent !== b.word) word.textContent = b.word || '';
      if (Math.abs(t - sm) > 0.0005) requestAnimationFrame(draw);
    }
    addEventListener('scroll', function () { requestAnimationFrame(draw); }, { passive: true });
    addEventListener('resize', draw);
    draw();
    var api = { draw: draw, el: el, beats: beats };
    (window.ROUTES = window.ROUTES || []).push(api);
    return api;
  };
})();
