/* act.js: the story act, a pinned stage of scenes round one object (rules 3ai menu; Homespread's loaf, 30 Nov 2026).
 *
 * After Tzvi's six reference sites ("everything is connected and flows from one scene into the next") and two judges
 * on Homespread: the object stays the hero in the middle of the screen, each scene is something done to it, one giant
 * word and one line a screen, the ground changes colour as one sweep from under it, and every word is whole. One
 * stage sticks under the menu bar for the act's length in screens; the scenes run on it; then it lets go.
 *
 * Markup, where the act goes (the scene layers are built from the data; pieces are the site's own):
 *   <section class="story-act" aria-hidden="true">      aria-hidden: every word on it is said again below
 *   (story-act, never act: .act is the button row on many of our sites, and the starter's rule would hide it)
 *     <div class="act-st">
 *       <img class="act-piece" data-act-in="2.6,2.72" data-act-out="4.6,5" src="..." alt="" style="left:30%;top:85%;height:16%">
 *     </div>
 *   </section>
 *   Pieces: anything inside .act-st, placed by the site (absolute, % of the stage). data-act-in="a,b" sets it down
 *   (fades in and comes down 4% of the stage) between screens a and b; data-act-out="c,d" takes it away again.
 * Script, after slice.js (which cuts the giant words) and travel.js:
 *   var act = Act({ el: section, when: '(min-width: 1025px)', origin: '50% 80%',   // the circle grows from here
 *     scenes: [ { to: 1.1, ground: '#F2EFE8', ink: '#111827', word: 'GRAINHAUS', line: 'A crisp golden crust' },
 *               { to: 2.3, ground: '#3D2416', ink: '#F4E9D8', word: 'GRAINHAUS', line: 'and a soft, airy crumb' },
 *               { to: 3.4, ground: '#4A5B2A', ink: '#fff', word: 'Five dips', line: 'No sugar added.', side: 'right' } ],
 *     end: 5,                                   // screens it stays pinned (default: the last scene's end)
 *     handover: { piece: '.my-halves', to: '#bread .photo', at: 5, over: .9 },   // optional
 *     drive: 'self' });                         // or 'travel': call act.run(y) from Travel's each(y), so the two share one scroll
 *   A scene: to = the screen it ends at (it starts where the last ended, the first at 0); ground and ink = its colours
 *   (each new ground grows as a circle from under the object over .45 of a screen); word = its giant word (top band,
 *   built from slice.js's strips over the scene's first .3 screen when it differs from the last, broken as the next one
 *   comes); line = its one line (at most about 24 characters a line), on the other side; side 'right' puts the word right.
 *   Returns { plan, run, at(t), t(), S0, SH, centre() } or null when off: at(t) is the scroll of screen t, for
 *   travel.js stops; centre() the stage's middle on the screen ({x, y}, y 56% down), where the object holds.
 * Off (display: none) below `when` and under reduced motion: the page below says everything the act says.
 */
(function () {
  var clamp01 = function (v) { return Math.max(0, Math.min(1, v)); };
  var ease = function (u) { return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
  var range = function (s) { if (!s) return null; var p = s.split(',').map(Number); return p.length === 2 && p.every(isFinite) ? p : null; };
  window.Act = function (o) {
    var el = o.el; if (!el || !o.scenes || !o.scenes.length) return null;
    var wide = matchMedia(o.when || '(min-width: 1025px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
    var st = el.querySelector('.act-st'), origin = o.origin || '50% 80%';
    var scenes = o.scenes.map(function (s, k) { return Object.assign({ from: k ? o.scenes[k - 1].to : 0 }, s); });
    var END = o.end || scenes[scenes.length - 1].to;
    // one ground layer a scene, under the pieces, each with its own word and line in its own ink, so the words change
    // colour exactly at the circle's edge
    var layers = scenes.map(function (s, k) {
      var g = document.createElement('div'); g.className = 'act-g' + (s.side === 'right' ? ' right' : '');
      g.style.background = s.ground; g.style.color = s.ink || '';
      if (k) g.style.clipPath = 'circle(0 at ' + origin + ')';
      if (s.word) { var w = document.createElement('p'); w.className = 'act-w'; w.setAttribute('data-slice', 'manual'); w.textContent = s.word; g.appendChild(w); }
      if (s.line) { var l = document.createElement('p'); l.className = 'act-l'; l.textContent = s.line; g.appendChild(l); }
      st.insertBefore(g, st.children[k] || null);
      if (s.word && window.Slice) window.Slice(g.querySelector('.act-w'));
      return g;
    });
    var pieces = [].slice.call(st.querySelectorAll('.act-piece')).map(function (e) { return { el: e, in: range(e.dataset.actIn), out: range(e.dataset.actOut) }; });
    var api = { S0: 0, SH: 0, W: 0, top: 0, now: 0 };
    var on = function () { return wide.matches && !still.matches; };
    api.plan = function () {
      document.documentElement.classList.toggle('story-act-on', on());
      if (!on()) return;
      var hd = document.querySelector(o.bar || 'header'); api.top = hd ? hd.getBoundingClientRect().bottom : 0;
      api.SH = st.clientHeight; api.W = innerWidth;
      el.style.setProperty('--act-sh', api.SH + 'px'); el.style.setProperty('--act-len', END + 1);
      api.S0 = el.getBoundingClientRect().top + scrollY - api.top;   // the scroll at which it sticks
      // each giant word whole in 62% of the width
      layers.forEach(function (g) { var e = g.querySelector('.act-w'); if (!e) return; e.style.fontSize = '';
        var z = e.querySelector('.sl-z') || e, f = parseFloat(getComputedStyle(e).fontSize), sw = z.offsetWidth || e.scrollWidth;
        if (sw > api.W * .62) e.style.fontSize = f * api.W * .62 / sw + 'px'; });
      api.run(api.now || scrollY);
    };
    api.at = function (t) { return api.S0 + t * api.SH; };
    api.t = function () { return api.SH ? (api.now - api.S0) / api.SH : 0; };
    api.centre = function () { return { x: api.W / 2, y: api.top + .56 * api.SH }; };
    // one frame of the act at scroll y
    api.run = function (y) {
      api.now = y; if (!on() || !api.SH) return;
      var t = (y - api.S0) / api.SH, R = Math.hypot(api.W / 2, api.SH) + 2;
      layers.forEach(function (g, k) {
        var s = scenes[k];
        if (k) g.style.clipPath = 'circle(' + (R * ease(clamp01((t - s.from) / .45))).toFixed(1) + 'px at ' + origin + ')';
        var w = g.querySelector('.act-w'); if (!w) return;
        // a word builds once for the run of scenes that share it (a later layer with the same word only recolours it at
        // the circle's edge): over the run's first .3 screen, or whole by 0 when it opens the act (it builds as the stage
        // comes up); it breaks over .3 screen as the next new word comes, or as the stage lets go
        var j = k, m = k;
        while (j > 0 && scenes[j - 1].word === s.word) j--;
        while (m < scenes.length - 1 && scenes[m + 1].word === s.word) m++;
        var b = j ? clamp01((t - scenes[j].from) / .3) : clamp01((t + .25) / .25);
        var keep = 1 - clamp01((t - (m < scenes.length - 1 ? scenes[m + 1].from : END)) / .3);
        w.style.setProperty('--slp', (b * keep).toFixed(3));
      });
      pieces.forEach(function (p) {
        var a = p.in ? ease(clamp01((t - p.in[0]) / Math.max(.01, p.in[1] - p.in[0]))) : 1;
        if (p.out) a *= 1 - clamp01((t - p.out[0]) / Math.max(.01, p.out[1] - p.out[0]));
        p.el.style.opacity = a.toFixed(3); p.el.style.translate = '0 ' + ((1 - a) * -.04 * api.SH).toFixed(1) + 'px';
      });
      // the hand-over: as the stage lets go, a piece holds its place on the screen and moves into the next section's
      // picture box as it rises to meet it, sideways and smaller first, so it never leaves the screen on the way
      var h = o.handover, hp = h && st.querySelector(h.piece), box = h && document.querySelector(h.to);
      if (hp && box) {   // measured against the real scroll, as the boxes it reads are, never the smoothed one
        var at0 = h.at != null ? h.at : END, over = h.over || .9, u = (scrollY - api.S0) / api.SH - at0;
        if (u <= 0) hp.style.transform = '';
        else {
          var sr = st.getBoundingClientRect(), br = box.getBoundingClientRect();
          var cur = hp.style.transform; hp.style.transform = ''; var base = hp.getBoundingClientRect(); hp.style.transform = cur;
          var hold = Math.max(0, api.top - sr.top);   // what the stage has scrolled since it let go
          var z = Math.min(br.width / base.width, br.height / base.height), side = ease(clamp01(u / (over * .45))), go = ease(clamp01(u / over));
          var tx = br.left + br.width / 2 - (base.left + base.width / 2), ty = br.top + br.height / 2 - (base.top + base.height / 2);
          hp.style.transform = 'translate(' + (tx * side).toFixed(1) + 'px,' + (hold + (ty - hold) * go).toFixed(1) + 'px) scale(' + (1 + (z - 1) * side).toFixed(4) + ')';
        }
      }
    };
    // its own smoothed scroll (travel.js's sum), unless travel.js drives it from each(y)
    if (o.drive !== 'travel') {
      var cur = scrollY, last = 0, busy = false;
      var tick = function (now) {
        busy = false; var dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60); last = now;
        cur += (scrollY - cur) * (1 - Math.pow(.0025, dt)); if (Math.abs(scrollY - cur) < .3) cur = scrollY;
        api.run(cur); if (cur !== scrollY) kick();
      };
      var kick = function () { if (!busy) { busy = true; requestAnimationFrame(tick); } };
      addEventListener('scroll', kick, { passive: true });
    }
    addEventListener('resize', api.plan); wide.addEventListener('change', api.plan);
    if (document.readyState === 'complete') api.plan(); else addEventListener('load', api.plan);
    (window.ACTS = window.ACTS || []).push(api);   // for checks
    return api;
  };
})();
