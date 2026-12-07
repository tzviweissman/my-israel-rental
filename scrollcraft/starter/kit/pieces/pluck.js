// kit piece: pluck. Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // pluck (Aaron Kaluszyner T3): a pointer, or a finger, crossing a line sets it ringing with a decaying wave.
  // Listeners are passive on the section (touch-action: pan-y in CSS), so vertical page scroll is never blocked; a tap crosses nothing.
  document.querySelectorAll('.pluck').forEach((sec) => {
    const cv = sec.querySelector('.pl-cv'); if (!cv) return;
    const cx = cv.getContext('2d'), n = Math.max(1, +sec.dataset.lines || 6), vert = sec.dataset.dir === 'v';
    const L = Array.from({ length: n }, () => ({ a: 0, t0: 0, p: .5 }));
    let W = 0, H = 0, dpr = 1, raf = 0, on = false, last = null;
    const along = () => (vert ? H : W), across = () => (vert ? W : H), pos = (i) => across() * (i + 1) / (n + 1);
    const off = (s, u, now) => { // shape while ringing: first two modes from where it was plucked, dying away
      const t = (now - s.t0) / 1000, e = s.a * Math.exp(-t * 3); if (e < .25) return 0; const x = u / along();
      return e * (Math.sin(Math.PI * x) * Math.cos(2 * Math.PI * 6 * t) + .35 * Math.sin(2 * Math.PI * x) * Math.sin(2 * Math.PI * s.p) * Math.cos(2 * Math.PI * 11 * t));
    };
    const draw = (now) => {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      const st = getComputedStyle(sec); cx.strokeStyle = st.getPropertyValue('--pl-color').trim() || '#167AB8'; cx.lineWidth = parseFloat(st.getPropertyValue('--pl-width')) || 2; cx.lineCap = 'round';
      const step = Math.max(10, along() / 90); let live = false;
      L.forEach((s, i) => {
        cx.beginPath();
        for (let u = 0; u <= along() + step; u += step) { const d = off(s, u, now); if (d) live = true; vert ? (u ? cx.lineTo(pos(i) + d, u) : cx.moveTo(pos(i) + d, u)) : (u ? cx.lineTo(u, pos(i) + d) : cx.moveTo(u, pos(i) + d)); }
        cx.stroke();
      });
      return live;
    };
    const loop = (now) => { raf = 0; if (on && draw(now)) raf = requestAnimationFrame(loop); }; // stops itself once every line is still
    const size = () => {
      const r = cv.getBoundingClientRect(); if (r.width < 2) return;
      dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; draw(performance.now());
    };
    new ResizeObserver(size).observe(sec);
    new IntersectionObserver((es) => es.forEach((e) => { on = e.isIntersecting; if (on) size(); })).observe(sec);
    if (still) return; // reduced motion: drawn still, never plucked
    const move = (e) => {
      if (!on || (e.pointerType === 'mouse' && !mouse)) return;
      const r = cv.getBoundingClientRect(), v = vert ? e.clientX - r.left : e.clientY - r.top, u = vert ? e.clientY - r.top : e.clientX - r.left;
      if (last !== null) L.forEach((s, i) => { if ((last - pos(i)) * (v - pos(i)) < 0) { s.t0 = performance.now(); s.a = Math.min(14, 4 + Math.abs(v - last) * .5); s.p = Math.max(.08, Math.min(.92, u / along())); if (!raf) raf = requestAnimationFrame(loop); } });
      last = v;
    };
    const end = () => { last = null; };
    sec.addEventListener('pointermove', move, { passive: true });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach((k) => sec.addEventListener(k, end, { passive: true }));
  });
})();
