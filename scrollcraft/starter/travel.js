/* travel.js: one object that travels down the home page, turning as it goes (rules 3ae.2; Homespread's loaf, 30 Nov 2026).
 *
 * Built the way the award sites carry an object between sections (jjettas.com's trading card, Apple's product turns),
 * after our first version was "very glitchy" (Tzvi, 30 Nov 2026). Each line below is a glitch it had:
 *   - it follows a smoothed scroll that eases after the real one (about 0.4 s), never the raw 100 px wheel steps;
 *   - the turn is every frame of the clip on a canvas, each blended into the next; an img whose src is swapped waits on
 *     a decode and blinks, and 48 frames for a whole turn read as flipping;
 *   - every move between two stops gets scroll of its own (taken from the rests beside it, at least a fifth of a
 *     screen), or two stops close on the page made it jump 1,148 px in one frame; arrivals are never pushed further
 *     than that, or the delays add up and it reaches the last stops after the page has gone past them;
 *   - size changes by transform scale, never width (a layout every frame), and the shadow is drawn in the canvas, never a
 *     CSS drop-shadow (re-blurred every frame: 25 frames a second at 1920 wide);
 *   - it leans into its sideways speed and tips forward as it drops (pitch), both from its speed against the page, so
 *     where it rests with the page it sits still.
 * check-seams.mjs drives it with a real mouse wheel and fails a move over 150 px in one frame or a stretch under 50 fps.
 *
 * Markup, placed first in <main> or <body> (fixed, so it sits between the sections' grounds and their words; give the
 * words a higher z-index where it passes behind them):
 *   <canvas class="trv" data-travel width="640" height="640" data-frame-h="558" aria-hidden="true"></canvas>
 *   width = the frames' width; height = room for the frame plus its shadow below; data-frame-h = the frames' height.
 * CSS:  .trv { position: fixed; left: 0; top: 0; z-index: 3; width: 640px; height: auto; pointer-events: none;
 *              opacity: 0; will-change: transform, opacity; display: none; }   .trv-on .trv { display: block; }
 *   (the CSS width is the canvas width; travel.js scales it.)
 * Script:
 *   Travel({ el: canvas, count: 99, src: function (k) { return 'assets/turn/' + (k < 10 ? '0' : '') + k + '.webp'; },
 *            when: '(min-width: 1025px)',          // laptops only by default; phones keep the page as it is
 *            stops: function (v) { ... return [ {x, y, w, s, hold, turn, a}, ... ] or null },
 *            each: function (y, i, alpha) { return alpha; } });   // optional: runs every frame (an opening hand-over)
 *   A stop: x, y = the object's centre in page px; w = its width there; s = the scroll at which it arrives (usually
 *   the place's y minus half a screen; with a hold it is the middle of the rest, which runs from s - hold/2 to
 *   s + hold/2); hold = scroll it rests there for (default 0); turn = turns so far (1 = 360 degrees, about
 *   two over a whole page reads as turning, three as spinning; default 0); a = opacity (default 1). stops() gets {vw, vh, rect(el)}; rect gives
 *   an element's page box {x, y (centres), w, h, top}. Return null when a part it needs is missing: it then stays off.
 *   Returns {plan, kick, stops}: call plan() after anything that moves the page, kick() to redraw; stops() gives the
 *   stops as used (after the scroll-room pass), for a check.
 * Under reduced motion it stays off (hidden), so the page keeps its own still picture where the object would rest:
 * that picture is what holds still for 3ae.2. The frames load only when it is on, after the page.
 */
(function () {
  window.Travel = function (o) {
    var tv = o.el;
    if (!tv || !tv.getContext || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    var ctx = tv.getContext('2d'), wide = matchMedia(o.when || '(min-width: 1025px)'), N = o.count || 0, onClass = o.onClass || 'trv-on';
    var W0 = tv.width, FH = +tv.dataset.frameH || tv.height, frames = [];
    tv.style.transformOrigin = '50% ' + (FH / 2 / tv.height * 100).toFixed(2) + '%';   // turn and scale about its own centre
    var stops = [], vh = 0, cur = scrollY, lastT = 0, lastX = null, lastY = null, tilt = 0, pitch = 0, lastDrawn = '', running = false;
    var rect = function (el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height, top: r.top + scrollY }; };
    var ease = function (u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
    var lerp = function (a, b, u) { return a + (b - a) * u; };
    var clamp = function (v, m) { return Math.max(-m, Math.min(m, v)); };
    var shade = function () {   // a soft oval shadow under the frame
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(40,26,12,.34)'); g.addColorStop(1, 'rgba(40,26,12,0)');
      ctx.save(); ctx.translate(W0 * .53, FH * .93); ctx.scale(W0 * .46, FH * .12); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    var paint = function (turn) {   // the frame for this turn, blended with the next by how far between them it is
      var f = (((turn % 1) + 1) % 1) * N, i0 = Math.floor(f) % N, i1 = (i0 + 1) % N, k = f - Math.floor(f);
      for (var g = 1; !frames[i0] && g < N; g++) { var j = (i0 + (g % 2 ? -1 : 1) * Math.ceil(g / 2) + N) % N; if (frames[j]) { i0 = j; i1 = j; } }
      var A = frames[i0], B = i1 !== i0 ? frames[i1] : null, key = i0 + ':' + (B ? k.toFixed(2) : 0);
      if (!A || key === lastDrawn) return;
      lastDrawn = key; ctx.clearRect(0, 0, tv.width, tv.height); shade();
      ctx.globalAlpha = 1; ctx.drawImage(A, 0, 0, W0, FH);
      if (B && k > .02) { ctx.globalAlpha = k; ctx.drawImage(B, 0, 0, W0, FH); ctx.globalAlpha = 1; }
    };
    var plan = function () {
      vh = innerHeight; stops = [];
      var s = wide.matches && N ? o.stops({ vw: innerWidth, vh: vh, rect: rect }) : null;
      document.documentElement.classList.toggle(onClass, !!(s && s.length));
      if (!s || !s.length) return;
      if (!frames.length) for (var f = 0; f < N; f++) (function (k) {
        var im = new Image(); frames[k] = null;
        var ready = new Promise(function (ok, no) { im.onload = ok; im.onerror = no; }); im.src = o.src(k);
        // a frame that fails is skipped: paint() draws the nearest one that loaded
        ready.then(function () { return im.decode ? im.decode() : null; }).then(function () { frames[k] = im; lastDrawn = ''; kick(); }, function () {});
      })(f);
      s.forEach(function (t) { t.hold = t.hold || 0; t.turn = t.turn || 0; if (t.a == null) t.a = 1; });   // a missing field once left it stuck or unseen
      var raw = s.map(function (t) { return (t.raw = t.s); });   // raw: where the page put it, kept for a check
      // scroll of its own for every move (see the top): a long move first takes it from the rests either side of it
      // (0.6 px of scroll for each px it crosses on screen, measured where the page put the stops, never from a moved
      // arrival, which fed on itself), and only what the rests cannot give moves the arrival later
      for (var k = 1; k < s.length; k++) {
        var P = s[k - 1], S = s[k], gap = function () { return (S.s - S.hold / 2) - (P.s + P.hold / 2); };
        // a move it makes unseen (from a stop at a: 0 to another) needs only to keep the order, so it takes up any delay
        var want = !P.a && !S.a ? 1 : Math.max(vh * .2, Math.hypot(S.x - P.x, (S.y - raw[k]) - (P.y - raw[k - 1])) * .6);
        if (gap() < want) S.hold = Math.max(0, S.hold - 2 * (want - gap()));
        if (gap() < want) P.hold = Math.max(0, P.hold - 2 * (want - gap()));
        if (gap() < want) S.s += want - gap();
      }
      stops = s; cur = scrollY; lastX = lastY = null; lastDrawn = ''; kick();
    };
    var draw = function (now) {
      running = false;
      if (!stops.length) return;
      var dt = Math.min(.05, lastT ? (now - lastT) / 1000 : 1 / 60); lastT = now;
      var target = scrollY; cur += (target - cur) * (1 - Math.pow(.0025, dt));   // closes most of the gap in about 0.4 s
      if (Math.abs(target - cur) < .3) cur = target;
      var y = cur, i = 0;
      while (i < stops.length - 1 && y > stops[i + 1].s - stops[i + 1].hold / 2) i++;
      var A = stops[i], B = stops[Math.min(i + 1, stops.length - 1)], from = A.s + A.hold / 2, to = B.s - B.hold / 2;
      var u = B === A || y <= from ? 0 : Math.min(1, (y - from) / Math.max(1, to - from)), e = ease(u);
      var x = lerp(A.x, B.x, e), py = lerp(A.y, B.y, e), w = lerp(A.w, B.w, e), turn = lerp(A.turn, B.turn, u), al = lerp(A.a, B.a, e);
      if (o.each) { var r = o.each(y, i, al); if (typeof r === 'number') al = r; }
      // a lift between stops (an arc, not a straight slide)
      var lift = Math.sin(Math.PI * u) * vh * .06 * (B === A ? 0 : 1), pageY = py - lift;
      var vx = lastX === null ? 0 : (x - lastX) / Math.max(dt, 1 / 120), vy = lastY === null ? 0 : (pageY - lastY) / Math.max(dt, 1 / 120);
      lastX = x; lastY = pageY;
      var damp = 1 - Math.pow(.02, dt);
      tilt += (clamp(vx * .012, 12) - tilt) * damp;
      pitch += (clamp(-vy * .01, 14) - pitch) * damp;   // dropping tips the top towards you, rising tips it back
      var sc = w / W0;
      tv.style.opacity = al.toFixed(3);
      tv.style.transform = 'translate3d(' + (x - W0 / 2).toFixed(1) + 'px,' + (pageY - scrollY - FH / 2).toFixed(1) + 'px,0) scale(' + sc.toFixed(4)
        + ') perspective(' + (W0 * 2) + 'px) rotateX(' + pitch.toFixed(2) + 'deg) rotate(' + tilt.toFixed(2) + 'deg)';
      paint(turn);
      if (cur !== target || Math.abs(tilt) > .05 || Math.abs(pitch) > .05) kick();
    };
    function kick() { if (!running) { running = true; requestAnimationFrame(draw); } }
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', plan); wide.addEventListener('change', plan);
    if (document.readyState === 'complete') plan(); else addEventListener('load', plan);
    if (document.fonts) document.fonts.ready.then(function () { if (document.readyState === 'complete') plan(); });
    return { plan: plan, kick: kick, stops: function () { return stops; } };
  };
})();
