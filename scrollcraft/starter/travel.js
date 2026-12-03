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
 *   - it leans into its sideways speed and tips forward as it drops (pitch), both from its speed against where it
 *     rests, so a resting object sits still;
 *   - the turn runs at one steady rate (spin), never a different speed between each pair of stops and none while it
 *     rests, and its frames are even steps of the turn (turn360.py), since the clip eases in and out ("its not
 *     turning smoothly");
 *   - it holds its place on the screen while the page moves past, and rides with the page only where it sits in a
 *     scene (ride), or every rest carried it half off the top of the screen; it fades out before a fixed menu bar
 *     (clear), so it is never seen cut;
 *   - every frame is held as a decoded bitmap at the size it is shown (Travel.bitmap). A frame kept as an <img> was
 *     decoded again at the moment it was drawn, up to a third of a second each on a phone: 9 of 14 seconds of scrolling
 *     went on decoding, at ten frames a second (Tzvi, 1 Dec 2026: "glitchy ... hard to scroll"; Chrome's trace);
 *   - on a phone it trails the finger less (0.2 s: the glide after a flick is already smooth), and it is not planned
 *     again when only the height changes there (the address bar hiding mid-scroll moved every stop under the finger).
 *   - with glide.js on (<body data-glide>, laptops) the page itself eases and the object follows it exactly: an object
 *     that eased over a page still jumping in wheel steps never quite agreed with it (the Helio & Co page, 2 Dec 2026).
 * check-seams.mjs drives it with a real mouse wheel and fails a move over 150 px in one frame or a stretch under 50 fps;
 * check-travel.mjs fails it cut by the bar or a screen edge, readable words over it, or a stop with a bad scroll.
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
 *            each: function (y, i, alpha) { return alpha; },   // optional: runs every frame (an opening hand-over)
 *            spin: 2,      // optional, and best: turns from the end of the first rest to the last stop at one steady
 *                          // rate (stops' turn ignored); a stop with face: true bends it to land on a whole turn there
 *            clear: function () { return menuBar.getBoundingClientRect().bottom; },   // optional: fades it out under a fixed bar
 *            swell: .12,   // optional: up to 12% bigger in the middle of each move, so it comes nearer as it crosses
 *            idle: true }); // optional: hovers and leans to the pointer while at rest (not at a face or a: 0 stop)
 *   A stop: x, y = the object's centre in page px; w = its width there; s = the scroll at which it arrives (usually
 *   the place's y minus half a screen; with a hold it is the middle of the rest, which runs from s - hold/2 to
 *   s + hold/2); hold = scroll it rests there for (default 0); turn = turns so far (1 = 360 degrees, about
 *   two over a whole page reads as turning, three as spinning; default 0); a = opacity (default 1); ride = true where it
 *   sits in the page (in a photo) and scrolls away with it; otherwise it holds its place on the screen, y - s, while
 *   the page moves past (the last stop always rides); face = true lands it on a whole turn (its front) there. stops() gets {vw, vh, rect(el)}; rect gives
 *   an element's page box {x, y (centres), w, h, top}. Return null when a part it needs is missing: it then stays off.
 *   Returns {plan, kick, stops}: call plan() after anything that moves the page, kick() to redraw; stops() gives the
 *   stops as used (after the scroll-room pass), for a check. Each one is also pushed to window.TRAVELS, which is how
 *   check-travel.mjs reads them (a stop with a NaN place once kept the loaf from ever reaching its bowl, unseen).
 * One still picture instead of turning frames (3 Dec 2026, Boxed Israel's box carried from the opening to a doorstep,
 * which had to hand-write the path): Travel({ el: canvas, still: 'assets/box.webp' or an <img>, stops: ... }) takes
 * no count or src; the picture is drawn at the canvas width by data-frame-h, so give it the picture's shape. Spin and
 * turn do nothing to it; the lean, tip, arc and shadow still apply. To change the picture later (the visitor picks
 * another box): travel.swap('assets/box-2.webp' or an <img>); the old one stays until the new one is decoded.
 * Under reduced motion it stays off (hidden), so the page keeps its own still picture where the object would rest:
 * that picture is what holds still for 3ae.2. The frames load only when it is on, after the page.
 */
(function () {
  // a picture ready to draw: decoded once, off the page's own thread, at w x h (the size it is shown), and kept so.
  // Where the page may not fetch its own files (a sandboxed preview), the bitmap is made from an <img> instead; where
  // there are no bitmaps at all, a decoded <img> is what is left.
  var bitmap = function (url, w, h) {
    var size = { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' };
    var made = function (from) { return createImageBitmap(from, size).catch(function () { return createImageBitmap(from); }); };
    var plain = function () {
      var im = new Image(); im.src = url;
      return (im.decode ? im.decode() : new Promise(function (ok, no) { im.onload = ok; im.onerror = no; }))
        .then(function () { return window.createImageBitmap ? made(im).catch(function () { return im; }) : im; });
    };
    if (!window.createImageBitmap || !window.fetch) return plain();
    return fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(made).catch(plain);
  };
  var touch = matchMedia('(pointer: coarse)').matches;
  window.Travel = function (o) {
    var tv = o.el;
    if (!tv || !tv.getContext || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    var ctx = tv.getContext('2d'), wide = matchMedia(o.when || '(min-width: 1025px)'), N = o.still ? 1 : o.count || 0, onClass = o.onClass || 'trv-on';
    var W0 = tv.width, FH = +tv.dataset.frameH || tv.height, frames = [];
    tv.style.transformOrigin = '50% ' + (FH / 2 / tv.height * 100).toFixed(2) + '%';   // turn and scale about its own centre
    var stops = [], vh = 0, cur = scrollY, lastT = 0, lastX = null, lastY = null, tilt = 0, pitch = 0, lastDrawn = '', running = false;
    var still = o.still, url = function (k) { return still ? still.currentSrc || still.src || still : o.src(k); }, bw = 0;
    var load = function (k) {   // a frame that fails is skipped: paint() draws the nearest one that loaded
      var was = still;
      bitmap(url(k), bw, Math.round(FH * bw / W0)).then(function (im) { if (was === still) { frames[k] = im; lastDrawn = ''; kick(); } }, function () {});
    };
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
      // the frames at the widest it is ever shown here (two device px a CSS px at most), never wider than they are
      bw = Math.min(W0, Math.ceil(Math.max.apply(null, s.map(function (t) { return t.w || 0; })) * Math.min(devicePixelRatio || 1, 2)) || W0);
      if (!frames.length) for (var f = 0; f < N; f++) { frames[f] = null; load(f); }
      s.forEach(function (t) { t.hold = t.hold || 0; t.turn = t.turn || 0; if (t.a == null) t.a = 1; });   // a missing field once left it stuck or unseen
      var raw = s.map(function (t) { return (t.raw = t.s); });   // raw: where the page put it, kept for a check
      s.forEach(function (t, k) { t.sy = t.y - t.s; if (k === s.length - 1) t.ride = true; });   // its place on the screen; the last one stays in the page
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
      if (o.spin != null) {   // the turn's marks: the end of the first rest, each facing stop, the last stop
        var s0 = s[0].s + s[0].hold / 2, s1 = s[s.length - 1].s, at = function (v) { return o.spin * (v - s0) / Math.max(1, s1 - s0); };
        marks = [{ s: s0, t: 0 }];
        // a facing stop holds its front through its rest (a mark at each end of it); an unseen last stop (a: 0) adds no
        // turn of its own, so the loaf is still on its front where something else takes over from it (a break, a photo)
        s.forEach(function (t, k) {
          if (!t.face || k === 0 || k === s.length - 1 || t.s - t.hold / 2 <= marks[marks.length - 1].s) return;
          var w = Math.max(marks[marks.length - 1].t + 1, Math.round(at(t.s)));
          marks.push({ s: t.s - t.hold / 2, t: w }); if (t.hold) marks.push({ s: t.s + t.hold / 2, t: w });
        });
        var last = s[s.length - 1], prev = marks[marks.length - 1];
        marks.push({ s: Math.max(s1, prev.s + 1), t: Math.max(prev.t + (last.a ? 1 : 0), Math.round(o.spin)) });
      }
      stops = s; cur = scrollY; lastX = lastY = null; lastDrawn = ''; kick();
    };
    // spin: the turn at a steady rate for the whole way (o.spin turns from the end of the first rest to the last stop),
    // so it never stops on a rest or speeds up between close stops; a stop with face: true lands on a whole turn (the
    // frames' first, front view), the rate bending a little either side of it (Tzvi, 30 Nov: "its not turning smoothly",
    // then the loaf landed beside the breads showing its underside); without o.spin, each stop's own turn
    var marks = [];
    var spin = function (y, A, B, u) {
      if (o.spin == null) return lerp(A.turn, B.turn, u);
      if (y <= marks[0].s) return 0;
      for (var k = 1; k < marks.length; k++) if (y <= marks[k].s) return lerp(marks[k - 1].t, marks[k].t, (y - marks[k - 1].s) / Math.max(1, marks[k].s - marks[k - 1].s));
      return marks[marks.length - 1].t;
    };
    var draw = function (now) {
      running = false;
      if (!stops.length) return;
      var dt = Math.min(.05, lastT ? (now - lastT) / 1000 : 1 / 60); lastT = now;
      var target = scrollY; var glides = window.Glide && window.Glide.on;   // glide.js already eases the page itself: follow it exactly
      cur = glides ? target : cur + (target - cur) * (1 - Math.pow(touch ? .00001 : .0025, dt));   // else closes most of the gap in about 0.4 s (0.2 s under a finger)
      if (Math.abs(target - cur) < .3) cur = target;
      var y = cur, i = 0;
      while (i < stops.length - 1 && y > stops[i + 1].s - stops[i + 1].hold / 2) i++;
      var A = stops[i], B = stops[Math.min(i + 1, stops.length - 1)], from = A.s + A.hold / 2, to = B.s - B.hold / 2;
      var u = B === A || y <= from ? 0 : Math.min(1, (y - from) / Math.max(1, to - from)), e = ease(u);
      var x = lerp(A.x, B.x, e), w = lerp(A.w, B.w, e), turn = spin(y, A, B, u), al = lerp(A.a, B.a, e);
      var bar = o.clear ? o.clear() : 0;   // read before each() writes styles: a read after them lays the page out twice a frame
      if (o.each) { var r = o.each(y, i, al); if (typeof r === 'number') al = r; }
      // where it sits on the screen: a stop holds still on the screen while the page moves past it, the way the award
      // sites keep their object in view (DRIP's bottle, the jellyfish); a riding stop sits in the page (in a photo) and
      // moves with it. Before this every rest rode with the page, so a long rest carried it half off the top (Tzvi, 30 Nov)
      var at = function (t) { return t.ride ? t.y - scrollY : t.sy; };
      var ride = lerp(A.ride ? 1 : 0, B.ride ? 1 : 0, e);
      var lift = Math.sin(Math.PI * u) * vh * .06 * (B === A ? 0 : 1), sy = lerp(at(A), at(B), e) - lift;   // an arc, not a slide
      if (o.swell && B !== A) w *= 1 + Math.sin(Math.PI * u) * o.swell;   // nearer mid-flight, as the Melli bee grows 12% between its spots
      // a held move is kept whole on the screen: below the menu bar (o.clear()), above the bottom and inside both sides
      if (!A.ride && !B.ride) {
        var hh = w * FH / W0 / 2 + 12, hw = w / 2 + 12, vw = innerWidth;
        sy = Math.max(bar + hh, Math.min(vh - hh, sy)); x = Math.max(hw, Math.min(vw - hw, x));
      }
      var ref = sy + ride * scrollY;   // ref: still where it rests, on the screen or in the page
      // where it rides up with the page towards the menu bar (o.clear(): the bar's bottom on the screen), it fades out
      // over the last third of its height before it, gone as it touches, so it is never seen cut (Tzvi, 30 Nov: "half
      // cut off on top"); a held move never gets there (above)
      if (o.clear && ride > 0) { var fh = w * FH / W0, near = bar + fh * .3 - (sy - fh / 2); if (near > 0) al *= Math.max(0, 1 - near / (fh * .3)); }
      var vx = lastX === null ? 0 : (x - lastX) / Math.max(dt, 1 / 120), vy = lastY === null ? 0 : (ref - lastY) / Math.max(dt, 1 / 120);
      lastX = x; lastY = ref;
      var damp = 1 - Math.pow(.02, dt);
      tilt += (clamp(vx * .012, 12) - tilt) * damp;
      pitch += (clamp(-vy * .01, 14) - pitch) * damp;   // dropping tips the top towards you, rising tips it back
      var sc = w / W0;
      // idle: it hovers a little and leans towards the pointer while nothing is scrolled, as the Melli bee and the
      // jellyfish do (two slow sines, a few px). None at a stop where something else takes its exact place (face, or
      // a: 0), so a hand-over never jumps; none once it is unseen, so the loop stops
      var life = o.idle ? lerp(A.face || !A.a ? 0 : 1, B.face || !B.a ? 0 : 1, e) : 0, idle = life > 0 && al > .05 && sy + FH * sc / 2 > 0 && sy - FH * sc / 2 < vh, ix = 0, iy = 0, ir = 0;
      if (idle) {
        var tt = now / 1000, ks = 1 - Math.exp(-dt * 2); pt.sx += (pt.x - pt.sx) * ks; pt.sy += (pt.y - pt.sy) * ks;
        ix = (Math.sin(tt * 1.3) * 3 + pt.sx * 10) * life; iy = ((Math.sin(tt * 2.1) * .006 + Math.sin(tt * 3.7) * .002) * vh + pt.sy * 6) * life;
        ir = (Math.sin(tt * 1.7) * .8 + pt.sx * 2) * life;
      }
      tv.style.opacity = al.toFixed(3);
      tv.style.transform = 'translate3d(' + (x + ix - W0 / 2).toFixed(1) + 'px,' + (sy + iy - FH / 2).toFixed(1) + 'px,0) scale(' + sc.toFixed(4)
        + ') perspective(' + (W0 * 2) + 'px) rotateX(' + pitch.toFixed(2) + 'deg) rotate(' + (tilt + ir).toFixed(2) + 'deg)';
      paint(turn);
      if (cur !== target || Math.abs(tilt) > .05 || Math.abs(pitch) > .05 || idle) kick();
    };
    function kick() { if (!running) { running = true; requestAnimationFrame(draw); } }
    var pt = { x: 0, y: 0, sx: 0, sy: 0 };   // the pointer, -1 to 1 across the screen (a mouse only)
    if (o.idle && !touch) addEventListener('pointermove', function (e) { pt.x = e.clientX / innerWidth * 2 - 1; pt.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    addEventListener('scroll', kick, { passive: true });
    // on a phone a change of height alone is its address bar hiding or showing: the stops stay as they are
    var lastW = innerWidth;
    addEventListener('resize', function () { if (touch && innerWidth === lastW) return; lastW = innerWidth; plan(); });
    wide.addEventListener('change', plan);
    if (document.readyState === 'complete') plan(); else addEventListener('load', plan);
    if (document.fonts) document.fonts.ready.then(function () { if (document.readyState === 'complete') plan(); });
    var api = { plan: plan, kick: kick, stops: function () { return stops; },
      swap: function (pic) { still = pic; if (frames.length) load(0); } };   // still mode: a new picture
    (window.TRAVELS = window.TRAVELS || []).push(api);   // for check-travel.mjs
    return api;
  };
  window.Travel.bitmap = bitmap;   // for a page's other scroll-played frames (a closing clip)
})();
