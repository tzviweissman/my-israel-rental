// kit piece: plan-real (3as.8). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3as.5 Pinned inset photo and 3as.8 plan to real: --p runs 0 to 1 while the section's pinned screen is held
  const pinned = [...document.querySelectorAll('.plan-real')];
  if (pinned.length && !still) {
    let on = false;
    const draw = () => {
      on = false;
      for (const sec of pinned) {
        const r = sec.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
        sec.firstElementChild.style.setProperty('--p', p.toFixed(3));
      }
    };
    addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(draw); } }, { passive: true });
    addEventListener('resize', draw); draw();
  }
  // 3as.8 no drawing given: draw one from the photo (grey, its edges found, turned into dark lines on the paper)
  for (const pin of document.querySelectorAll('.pr-pin')) {
    if (pin.querySelector('.pr-plan')) continue;
    // drawn once into a picture (6 Dec 2026): as a live SVG filter it was redrawn every frame and a slowed phone dropped
    // half its frames (check-kit STUTTER); the same grey, edges and dark lines, worked out once on a canvas
    const real = pin.querySelector('.pr-real'), plan = document.createElement('img');
    plan.className = 'pr-plan'; plan.alt = ''; plan.setAttribute('aria-hidden', 'true'); pin.prepend(plan);
    const make = () => {
      const w = Math.min(1400, real.naturalWidth), h = Math.round(real.naturalHeight * w / real.naturalWidth); if (!w) return;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); cx.drawImage(real, 0, 0, w, h);
      const im = cx.getImageData(0, 0, w, h), d = im.data, g = new Float32Array(w * h);
      for (let k = 0; k < w * h; k++) g[k] = (d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2]) / 765;
      // softened first (two 3x3 averages, by hand: Safari ignores canvas blur), so grain is not traced as lines
      for (let pass = 0; pass < 2; pass++) { const t = g.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x;
        g[k] = (t[k - w - 1] + t[k - w] + t[k - w + 1] + t[k - 1] + t[k] + t[k + 1] + t[k + w - 1] + t[k + w] + t[k + w + 1]) / 9; } }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let e = 0;
        if (x && y && x < w - 1 && y < h - 1) { const k = y * w + x; e = 8 * g[k] - g[k - 1] - g[k + 1] - g[k - w] - g[k + w] - g[k - w - 1] - g[k - w + 1] - g[k + w - 1] - g[k + w + 1]; }
        const a = Math.max(0, Math.abs(e) - 0.02), o = (y * w + x) * 4, v = Math.max(0, Math.min(1, 1 - 9 * a));   // faint edges dropped
        d[o] = d[o + 1] = v * 255; d[o + 2] = Math.min(255, (1 - 8 * a) * 255); d[o + 3] = 255;
      }
      cx.putImageData(im, 0, 0); cv.toBlob((b) => { if (b) plan.src = URL.createObjectURL(b); }, 'image/webp', 0.85);
    };
    if (real.complete && real.naturalWidth) make(); else real.addEventListener('load', make, { once: true });
  }
})();
