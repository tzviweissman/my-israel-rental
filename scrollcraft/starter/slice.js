/* slice.js: the sliced word, for any page of a designed site (load it after the page: <script src="slice.js"></script>). */
// The sliced word (rules 3ai menu; from the mushroom site Tzvi sent on 30 Nov 2026, "i like how the letters form and
// unform"; first built for Homespread's GRAINHAUS, dip names and HOMESPREAD). A giant word with data-slice is cut into
// five level strips that slide in from alternate sides and lock into the word:
//   data-slice          builds as it scrolls in, and is whole once all of it is on the screen (or the page has ended)
//   data-slice="inout"  also breaks apart again as it leaves the top of the screen
//   data-slice="on"     builds each time it gains the class "on" (a tab's word), not with the scroll
//   data-slice="manual" cut, then left to the page's own script, which sets --slp (act.js's words)
// window.Slice(el) cuts one more word the same way (act.js builds its words after the page); it is null under
// reduced motion, when every word stands whole.
// Plain words only (no links or buttons inside: the strips copy it). The word stays readable to screen readers; give
// it aria-hidden="true" when the same words are said elsewhere (a backdrop word). Under reduced motion it stands whole.
// CSS in site.css (.sliced; --slp is how far it has built, 0 to 1).
(function () {
  window.Slice = null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cut = function (el) {
    if (el.classList.contains('sliced')) return;
    var h = el.innerHTML, out = '<span class="sl-z">' + h + '</span>';
    for (var i = 0; i < 5; i++) out += '<span class="sl" aria-hidden="true" style="--d:' + (i % 2 ? 1 : -1) + ';clip-path:inset(' + (i * 20 - .4) + '% -3% ' + ((4 - i) * 20 - .4) + '% -3%)">' + h + '</span>';
    el.innerHTML = out; el.classList.add('sliced');
    if (el.dataset.slice === 'on') {
      el.classList.add('sl-on');
      new MutationObserver(function () {   // a new "on": its strips slide in again
        if (!el.classList.contains('on')) return;
        el.style.setProperty('--slp', '0'); void el.offsetWidth; el.style.removeProperty('--slp');
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    }
  };
  window.Slice = cut;
  var all = document.querySelectorAll('[data-slice]');
  [].forEach.call(all, cut);
  var live = [].filter.call(all, function (el) { return el.dataset.slice !== 'on' && el.dataset.slice !== 'manual'; }), ticking = false;
  if (!live.length) return;
  var follow = function () {
    ticking = false;
    var end = scrollY >= document.documentElement.scrollHeight - innerHeight - 2;
    live.forEach(function (el) {
      var r = el.getBoundingClientRect(); if (!r.height) return;
      var come = end ? 1 : (innerHeight - r.top) / Math.max(r.height, innerHeight * .3);
      var go = el.dataset.slice === 'inout' ? (r.bottom - innerHeight * .08) / (innerHeight * .35) : 1;
      el.style.setProperty('--slp', Math.max(0, Math.min(1, come, go)).toFixed(3));
    });
  };
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(follow); } }, { passive: true });
  addEventListener('resize', follow);
  follow();
})();
