// The opening film that follows the scroll (page rules 3h; Tzvi, 22 Oct 2026: "i like the scrolling rather
// than just a video because once the video ends they cant see it again"). From The Brown Box and American
// Crust, which each wrote it by hand. Copy into the build and include it after site.js.
//
// Markup (the section is tall, its stage sticks while the film plays):
//   <section class="film" id="film" data-frames="150" data-src="assets/film" data-video="assets/film/opening-{k}.mp4" data-marks="0.4,0.59">
//     <div class="stage"><canvas aria-hidden="true"></canvas> ...words, button... </div>
//   </section>
// CSS: .film { height: 380vh; position: relative }  .film .stage { position: sticky; top: 0; height: 100svh;
//      overflow: hidden }  .film canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }
//      @media (prefers-reduced-motion: reduce) { .film { height: 100svh } }
// Frames: <data-src>/d/0001.webp ... (laptop, 16:9) and <data-src>/m/0001.webp ... (phone, 9:16), made from
// the joined film with ffmpeg (american-crust/gen/film.sh is the worked example). data-marks are scroll
// points (0 to 1) where chapters begin: the section gets c2, c3 ... as each is passed, and loses it on the way
// back, so CSS can light each chapter's words. Frames load in passes (every 8th, 4th, 2nd, all) so the film
// scrubs at once and sharpens; the nearest decoded frame is drawn, never a blank. Reduced motion: last frame.
// Smooth on a slowed phone (American Crust, 28 Oct 2026; Krysp, 31 Oct: 137 ms a frame with plain images): frames arrive
// as files and are decoded off the main thread (createImageBitmap of a blob) only around the current one; only decoded
// frames are drawn, only when the frame changes, at their own size on a canvas CSS scales to cover.
// Played as real video (3 Nov 2026, rules 3h.22, check-film-video): data-video names two files, {k} = d (laptop 16:9) or
// m (phone, the frames' crop), H.264 with every frame a keyframe so any moment shows at once:
//   ffmpeg -i opening.mp4 -vf scale=1920:-2 -c:v libx264 -g 1 -crf 24 -pix_fmt yuv420p -an -movflags +faststart opening-d.mp4
// The phone file only plays (never scrubbed), so it keeps normal keyframes, half the size (Finest Cut 10.4 to 4.9 MB):
//   ffmpeg -i opening.mp4 -vf scale=720:-2 -c:v libx264 -g 48 -crf 24 -pix_fmt yuv420p -an -movflags +faststart opening-m.mp4
// The frames stay: the picture until the video can play, the fallback without it, and reduced motion's last frame.
// On a phone the film plays by itself in one screen (rules 3ac.1; Tzvi, 16 Nov 2026: "i thought we dont do scroll on
// mobile", then "All sites, as a rule"): the section is 100svh, the video plays at its own speed (the frames by time
// until it can), the chapters light as it goes and it holds its last frame. A laptop still follows the scroll.
// Phone loop (6 Dec 2026, option): data-phone-loop="assets/film/loop-m.mp4" gives a phone a short light loop of the film's
// best moment instead of the whole film; it repeats, all chapters show at once, a laptop is unchanged. Cut it with:
//   ffmpeg -ss 2.5 -t 3 -i opening-m.mp4 -c:v libx264 -g 48 -crf 24 -pix_fmt yuv420p -an -movflags +faststart loop-m.mp4
// Edges (3 Dec 2026, Boxed Israel): a film placed on the page, narrower than the screen, fades its edges into the page
// (mask: radial-gradient(closest-side, #000 72%, transparent 100%)), because a generated clip's ground is never exactly the
// page's and showed as a pale rectangle on a laptop. A full-bleed film (its stage as wide as the screen) keeps hard edges.
// data-edge="fade" or data-edge="bleed" on the section decides it instead.
// One film for laptops and one for phones (mir-meat, 9 Dec 2026): data-only="d" or "m" on each; each runs only at its
// size (phone up to 860 px) and CSS hides the other. A phone film placed below the first screen adds data-when-seen: it
// starts when half of it is in view, not at load. data-seconds sets how long a phone film plays (default 4 to 8 s from
// the frame count); a 14.7 s film with 60 frames was squeezed into 4 s, a blink nobody saw.
(function () {
  [].forEach.call(document.querySelectorAll('.film[data-frames]'), function (film) {
    var cv = film.querySelector('canvas'); if (!cv) return;
    // a site with one film for laptops and one for phones (data-only="d" or "m", mir-meat 9 Dec 2026): each runs only at its size
    var phone = innerWidth <= 860;
    if (film.dataset.only && (film.dataset.only === 'm') !== phone) return;
    // a next section marked data-over slides up over the last screen of the film (rules 3an.6): the film ends a screen early
    var over = film.nextElementSibling && film.nextElementSibling.hasAttribute('data-over') && innerWidth > 760 && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 2 : 1;
    var bleed = film.dataset.edge ? film.dataset.edge === 'bleed' : cv.parentNode.getBoundingClientRect().width >= innerWidth - 2;
    var edge = function (el) { if (!bleed) el.style.webkitMaskImage = el.style.maskImage = 'radial-gradient(closest-side,#000 72%,transparent 100%)'; };
    edge(cv);
    var cx = cv.getContext('2d'), N = +film.dataset.frames, src = film.dataset.src || 'assets/film';
    var marks = (film.dataset.marks || '').split(',').filter(Boolean).map(Number);
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var kind = film.dataset.only || (innerWidth <= 760 ? 'm' : 'd'), blobs = new Array(N), p = 0, raf = 0;
    var auto = !still && kind === 'm', t0 = performance.now(), T = +film.dataset.seconds * 1000 || Math.min(8000, Math.max(4000, N / 24 * 1000));   // 4 to 8 s (3ac.1); data-seconds sets it (a long film with few frames was squeezed into 4 s, mir-meat 9 Dec 2026)
    if (auto) film.style.height = '100svh';
    var loop = auto && film.dataset.phoneLoop;
    // the clock starts once the page has loaded, so a slow phone sees the story from its start
    // a phone film below the first screen (data-when-seen) starts when half of it is in view, not at load
    var gate = auto && film.hasAttribute('data-when-seen'), seenYet = !gate, startV = null;
    if (gate) { t0 = Infinity; new IntersectionObserver(function (es, o) { if (!es[0].isIntersecting) return; o.disconnect(); seenYet = true; t0 = performance.now(); paint(); if (startV) startV(); }, { threshold: 0.5 }).observe(film); }
    else if (auto && document.readyState !== 'complete') { t0 = Infinity; addEventListener('load', function () { t0 = performance.now(); paint(); }); }
    function url(i) { return src + '/' + kind + '/' + String(i + 1).padStart(4, '0') + '.webp'; }
    cv.style.background = 'url(' + url(still ? N - 1 : 0) + ') center / cover no-repeat';
    var order = [], seen = {}, vid = false;
    [8, 4, 2, 1].forEach(function (st) { for (var i = 0; i < N; i += st) if (!seen[i]) { seen[i] = 1; order.push(i); } });
    if (still) order = [N - 1];
    // The first screen comes first (Tzvi, 5 Dec 2026, check-load): the first frame is the section's background picture,
    // and the other frames and the video start downloading only once the page has loaded. Fetched at once, Finest Cut's
    // film took 6 MB of a slow phone's first 10 s before its opening could show.
    var later = function (fn) { if (document.readyState === 'complete') setTimeout(fn, 0); else addEventListener('load', function () { setTimeout(fn, 0); }); };
    // A phone with a video plays the video, so it fetches no frames (Finest Cut: 7 MB saved); they load only if the
    // video fails or has not started 4 s after the page loaded (iPhone low-power mode blocks autoplay).
    var framing = false;
    function frames() { if (framing) return; framing = true; (function next(k) {
      var batch = order.slice(k, k + 6), left = batch.length; if (!left || vid) return;
      batch.forEach(function (i) {
        // loaded as a picture, not fetch(): a sandboxed preview (the claude.ai artifact on a phone) can refuse fetch of its own files
        var im = new Image(); im.decoding = 'async';
        im.onload = im.onerror = function () { if (im.naturalWidth) blobs[i] = im; if (--left === 0) { draw(); next(k + 6); } };
        im.src = url(i);
      });
    })(0); }
    if (auto && (film.dataset.video || loop)) later(function () { setTimeout(function () { if (!vid) frames(); }, 4000); }); else later(frames);
    var fw = 0, fh = 0, shown = -1, bmp = {}, asked = {}, WIN = 8;
    function keep(f) {
      for (var k in asked) if (Math.abs(k - f) > WIN) { if (bmp[k] && bmp[k].close) bmp[k].close(); delete bmp[k]; delete asked[k]; }
      for (var i = Math.max(0, f - WIN); i <= Math.min(N - 1, f + WIN); i++) if (blobs[i] && !asked[i]) (function (i) {
        asked[i] = 1;
        createImageBitmap(blobs[i]).then(function (b) {
          if (!asked[i]) { if (b.close) b.close(); return; }
          bmp[i] = b; if (!fw) { fw = b.width; fh = b.height; size(); } else draw();
        }).catch(function () {});
      })(i);
    }
    function nearest(f) { for (var d = 0; d < N; d++) { if (bmp[f - d]) return f - d; if (bmp[f + d]) return f + d; } return -1; }
    // Smooth at any scroll speed (Tzvi, 3 Nov 2026: "the motions dont look smooth"): the picture eases toward the scroll
    // position (the scroll itself is never changed) and two neighbouring frames are blended by the fraction between them,
    // so a slow scroll shows motion instead of a step every few frames.
    var pos = -1, last = '';
    function draw() {
      if (vid) return;
      var target = (still ? 1 : p) * (N - 1);
      pos = pos < 0 || still ? target : pos + (target - pos) * 0.22;
      if (Math.abs(target - pos) < 0.02) pos = target;
      var f0 = Math.floor(pos), a = pos - f0, f;
      keep(f0); f = bmp[f0] ? f0 : nearest(f0);
      if (f < 0) return;
      var b = f === f0 && a > 0.03 && bmp[f0 + 1] ? f0 + 1 : -1, key = f + ':' + (b < 0 ? 0 : Math.round(a * 20));
      if (key !== last) {
        last = key; shown = f;
        cx.globalAlpha = 1; cx.drawImage(bmp[f], 0, 0);
        if (b >= 0) { cx.globalAlpha = a; cx.drawImage(bmp[b], 0, 0); cx.globalAlpha = 1; }
      }
      if (pos !== target && !raf) raf = requestAnimationFrame(paint);
    }
    // the canvas is the frame's own size and CSS scales it (object-fit: cover): no scaling on every draw
    function size() { if (fw && (cv.width !== fw || cv.height !== fh)) { cv.width = fw; cv.height = fh; } shown = -1; last = ''; draw(); }
    function paint() {
      raf = 0;
      var r = film.getBoundingClientRect(), span = film.offsetHeight - innerHeight * over;
      p = still ? 1 : auto ? Math.min(1, (performance.now() - t0) / T) : Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
      chapters(loop && vid ? 1 : p);
      draw();
      if (auto && p < 1 && !vid && !raf) raf = requestAnimationFrame(paint);
    }
    function chapters(q) { marks.forEach(function (m, i) { film.classList.toggle('c' + (i + 2), q >= m); }); }
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });

    // Played as real video, tied exactly to the scroll (data-video; Tzvi, 3 Nov 2026: "it still doesnt look so smooth like
    // the video i sent you", then 4 Nov: "its not playing in sync with scrolling"). Every scroll position is one moment of
    // the film: the video is never played, only moved to the eased scroll position, and it is encoded with every frame a
    // keyframe (-g 1) so each move shows at once. A first version played it and steered its speed: on a slow scroll it
    // ran ahead, stopped and started, and stood still 57% of the time. The frames above stay as the picture until the
    // video can play, the fallback without it, and reduced motion's still; they stop once the video shows.
    if ((film.dataset.video || loop) && !still) later(function () {
      var v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.src = loop || film.dataset.video.replace('{k}', kind); v.loop = !!loop; v.poster = url(0); v.setAttribute('aria-hidden', 'true');
      v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0';
      edge(v); cv.parentNode.appendChild(v);
      var ready = false, on = 0, rest = 0, shownT = -1;
      if (auto) {
        // a phone loads no video data until it is played, so it is played at once and shown when it runs; a long film is
        // sped up to last T, so the story ends within 8 s (RBS Cleaning's is 15 s)
        v.addEventListener('loadedmetadata', function () { if (v.duration && !loop) v.playbackRate = Math.max(1, v.duration / (T / 1000)); });
        v.addEventListener('playing', function () {
          if (ready) return; ready = true; vid = true;
          if (p > 0 && v.duration && !loop) v.currentTime = p * v.duration;
          v.style.opacity = 1; cv.style.visibility = 'hidden';
          for (var k in bmp) if (bmp[k] && bmp[k].close) bmp[k].close(); bmp = {}; blobs = [];
          if (loop) { chapters(1); return; }
          (function lit() { chapters(v.ended ? 1 : v.currentTime / (v.duration || 1)); if (!v.ended) requestAnimationFrame(lit); })();
        });
        startV = function () { var go = v.play(); if (go && go.catch) go.catch(function () { frames(); }); };   // autoplay refused (iPhone low power): the frames at once
        if (seenYet) startV();
      }
      v.addEventListener('canplaythrough', function () {
        if (ready || auto) return; ready = true; v.pause(); v.style.opacity = 1; vid = true; cv.style.visibility = 'hidden';
        for (var k in bmp) if (bmp[k] && bmp[k].close) bmp[k].close(); bmp = {}; blobs = [];   // the frames are not needed now
        addEventListener('scroll', wake, { passive: true }); wake();
      });
      v.addEventListener('error', function () { v.remove(); frames(); });
      function wake() { rest = 0; if (!on) { on = 1; requestAnimationFrame(follow); } }
      function follow() {
        var r = film.getBoundingClientRect(), span = film.offsetHeight - innerHeight * over, dur = v.duration || 1;
        var want = Math.min(1, Math.max(0, -r.top / Math.max(1, span))) * (dur - 0.05);
        shownT = shownT < 0 ? want : shownT + (want - shownT) * 0.2;          // ease toward the scroll: no jolts from a wheel
        if (Math.abs(want - shownT) < 0.004) shownT = want;
        if (!v.seeking && Math.abs(v.currentTime - shownT) > 0.004) v.currentTime = shownT;
        if (shownT === want && !v.seeking) rest++; else rest = 0;
        if (rest > 20) { on = 0; return; }
        requestAnimationFrame(follow);
      }
    });
    addEventListener('resize', size);
    size(); paint();
  });
})();
