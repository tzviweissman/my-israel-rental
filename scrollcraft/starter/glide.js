/* glide.js: the page itself moves smoothly, and small pieces drift past faster than it (from the "Helio & Co" bottle page,
 * Tzvi, 2 Dec 2026: one smoothed scroll drives the page and its object together, and chillies pass at 1.5 times the page).
 * Two options, each off until the page asks for it. Neither runs under reduced motion.
 *
 * 1. The glide: <body data-glide>. On a laptop (a mouse or trackpad), a turn of the wheel no longer jumps the page 100 px
 *    at a time: the page eases to where the wheel sent it, closing most of the gap in about 0.4 s (Lenis's feel, lerp
 *    0.085 a frame). A travelling object (travel.js) then follows the page exactly, since the page is already smooth;
 *    before, the object eased while the page under it jumped. Phones keep their own scrolling, which already glides.
 *    Left alone: zooming (ctrl + wheel), a sideways wheel, a wheel over anything that scrolls inside the page (a basket
 *    sheet, a list), and a page that is locked while a sheet is open. The keyboard, the scrollbar and links to a place
 *    on the page scroll as they always did, and the glide picks up from wherever they leave the page.
 *    ponytail: the wheel only. If a build needs snapping, a horizontal glide or scroll inside a scaled frame, load Lenis.
 *
 * 2. The drift: <img data-drift="1.5" data-spin> on any piece placed in the page (a cut-out ingredient, a roll, a leaf).
 *    It moves 1.5 times as fast as the page, so it reads as nearer than the page behind it; it sits where the page put
 *    it at the moment it crosses the middle of the screen. data-spin turns it a little as it goes (0.00045 rad a px;
 *    data-spin="-1" the other way). Give it pointer-events: none, a z-index under the words, and keep it decorative
 *    (aria-hidden, alt=""), inside a section with overflow: clip, so a piece on its way never widens or lengthens the
 *    page. Only real things the business sells or uses, cut from its own photos (rules, added copies).
 *    Call window.Glide.plan() after anything that moves the page.
 */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, G = window.Glide = { on: false, plan: function () {} };
  if (reduce) return;

  // ── the drift
  var bits = [].slice.call(document.querySelectorAll('[data-drift]')).map(function (el) {
    return { el: el, k: (+el.dataset.drift || 1.5) - 1, spin: el.hasAttribute('data-spin') ? (+el.dataset.spin || 1) * .00045 : 0, y: 0, h: 0 };
  });
  var ticking = false;
  var drift = function () {
    ticking = false; var vh = innerHeight, mid = scrollY + vh / 2;
    bits.forEach(function (b) {
      var d = mid - b.y, far = Math.abs(d) > vh + b.h;   // d: how far the page has gone past its resting place
      // far from the screen it sits where the page put it: a piece left pushed thousands of px away made the page longer
      if (far) { if (!b.far) { b.far = true; b.el.style.translate = ''; b.el.style.rotate = ''; } return; }
      b.far = false;
      b.el.style.translate = '0 ' + (-d * b.k).toFixed(1) + 'px';
      if (b.spin) b.el.style.rotate = (d * b.spin).toFixed(4) + 'rad';
    });
  };
  G.plan = function () {
    bits.forEach(function (b) { b.el.style.translate = ''; b.el.style.rotate = ''; var r = b.el.getBoundingClientRect(); b.y = r.top + scrollY + r.height / 2; b.h = r.height; b.far = false; });
    drift();
  };
  if (bits.length) {
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
    var w0 = innerWidth; addEventListener('resize', function () { if (innerWidth !== w0) { w0 = innerWidth; G.plan(); } });
    if (document.readyState === 'complete') G.plan(); else addEventListener('load', G.plan);
  }

  // ── the glide
  if (!document.body.hasAttribute('data-glide') || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  G.on = true;
  var target = scrollY, cur = scrollY, sent = scrollY, running = false, last = 0;
  var scrollsInside = function (el) {
    for (; el && el.nodeType === 1 && el !== document.body && el !== document.documentElement; el = el.parentNode) {
      var o = getComputedStyle(el).overflowY; if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  };
  var locked = function () { return getComputedStyle(document.documentElement).overflowY === 'hidden' || getComputedStyle(document.body).overflowY === 'hidden'; };
  var step = function (now) {
    running = false;
    // something else moved the page since the last step (a key, a link easing there): let it, and carry on from it
    if (Math.abs(scrollY - sent) > 1) { target = cur = sent = scrollY; last = 0; return; }
    var dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60); last = now;
    cur += (target - cur) * (1 - Math.pow(.005, dt));
    if (Math.abs(target - cur) < .4) cur = target;
    sent = cur; scrollTo({ top: cur, behavior: 'instant' });   // instant: the starter's own CSS smooth scroll would ease it twice
    if (cur !== target) go(); else last = 0;
  };
  function go() { if (!running) { running = true; requestAnimationFrame(step); } }
  addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || scrollsInside(e.target) || locked()) return;
    e.preventDefault();
    var dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    target = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, target + dy)); go();
  }, { passive: false });
  // anything else that moved the page (keys, the scrollbar, a link): carry on from there
  addEventListener('scroll', function () { if (Math.abs(scrollY - sent) > 2) { target = cur = sent = scrollY; } }, { passive: true });
})();
