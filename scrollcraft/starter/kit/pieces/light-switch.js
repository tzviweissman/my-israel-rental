// kit piece: light-switch. Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // Light switch (O9): the lit picture (.ls-lit) is shown through a mask over the dim one. Laptop: a soft circle follows the pointer.
  // Phone: one sweep left to right by itself, then lit. The button (.ls-switch) lights or dims the whole room. Reduced motion: lit.
  // Optional spots (data-ls-spots on .ls-room, data-ls-spots-tall for the phone picture): [[x%, y%, r%], ...] measured on the
  // picture. Then the room lights spot by spot (bulbs, candles, windows) on both laptop and phone, and the switch plays it back.
  const DARK = 'linear-gradient(transparent,transparent)', GAP = 55, GROW = 420, WASH = 700;
  const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
  for (const sec of document.querySelectorAll('.light-switch')) {
    const lit = sec.querySelector('.ls-lit'), room = sec.querySelector('.ls-room'), sw = sec.querySelector('.ls-switch');
    if (!lit || !room || !sw || still) continue; // no script or reduced motion: the CSS shows the room lit
    const mask = (v) => { lit.style.webkitMaskImage = v; lit.style.maskImage = v; };
    const phone = () => matchMedia('(max-width: 760px)').matches;
    let spots = null;
    try { spots = JSON.parse((phone() && room.dataset.lsSpotsTall) || room.dataset.lsSpots || 'null'); } catch { spots = null; }
    let on = false, raf = 0;
    const label = () => { sw.setAttribute('aria-pressed', String(on)); sw.querySelector('span').textContent = (on ? sw.dataset.on : sw.dataset.off) || sw.textContent; sec.classList.toggle('ls-on', on); };
    const set = (v) => { on = v; mask(on ? 'none' : ''); label(); };
    const done = () => { raf = 0; sec.classList.remove('ls-near'); set(true); };
    // the picture covers the room (object-fit: cover), so each spot is placed from the picture's real size and object-position
    const img = lit.querySelector('img');
    const paint = (t) => {
      const W = room.clientWidth, H = room.clientHeight, iw = img.naturalWidth || W, ih = img.naturalHeight || H, s = Math.max(W / iw, H / ih);
      const [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => v.endsWith('%') ? parseFloat(v) / 100 : 0.5);
      const w = iw * s, h = ih * s, x0 = (W - w) * px, y0 = (H - h) * py, parts = [];
      spots.forEach(([x, y, r], i) => { const k = ease((t - i * GAP) / GROW); if (k <= 0) return; r = r / 100 * w;
        parts.push(`radial-gradient(circle ${(r * (1.1 + 5 * k)).toFixed(1)}px at ${(x0 + x / 100 * w).toFixed(1)}px ${(y0 + y / 100 * h).toFixed(1)}px,rgba(0,0,0,${k.toFixed(3)}) ${(r * 1.2).toFixed(1)}px,transparent 100%)`); });
      const a = ease((t - spots.length * GAP - GROW + WASH / 2) / WASH).toFixed(3);
      parts.push(`linear-gradient(rgba(0,0,0,${a}),rgba(0,0,0,${a}))`); mask(parts.join(','));
    };
    const END = () => spots.length * GAP + GROW + WASH / 2;
    const bulbs = (dir = 1) => { cancelAnimationFrame(raf); sec.classList.add('ls-near'); const t0 = performance.now();
      const step = (now) => { const t = dir > 0 ? now - t0 : END() - (now - t0) * 2.2; paint(t);
        if (dir > 0 && t >= END()) return done();
        if (dir < 0 && t <= 0) { raf = 0; mask(DARK); return; }
        raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step); };
    const sweep = () => { const t0 = performance.now(), D = 1600; sec.classList.add('ls-near');
      const step = (now) => { const p = Math.min(1, (now - t0) / D), e = 1 - (1 - p) ** 3;
        mask(`linear-gradient(90deg,#000 ${(e * 130 - 30).toFixed(1)}%,transparent ${(e * 130).toFixed(1)}%)`);
        if (p < 1) raf = requestAnimationFrame(step); else done(); };
      raf = requestAnimationFrame(step); };
    sec.classList.add('ls-js');
    sw.addEventListener('click', () => {
      if (spots) { on = !on; label(); if (on) bulbs(1); else { sec.classList.add('ls-near'); bulbs(-1); } return; }
      cancelAnimationFrame(raf); raf = 0; sec.classList.remove('ls-near'); set(!on); });
    label();
    const reveal = spots ? () => bulbs(1) : (phone() || !mouse) ? sweep : null;
    if (reveal) { mask(DARK); sec.classList.add('ls-near'); seen([room], reveal, { threshold: 0.3 }); } // dark until it plays, never lit first
    if (!phone() && mouse) { // pointer light while the room is off
      room.addEventListener('pointermove', (e) => { if (on || raf) return; const r = room.getBoundingClientRect(), R = Math.max(140, r.width * 0.2);
        mask(`radial-gradient(circle ${R}px at ${e.clientX - r.left}px ${e.clientY - r.top}px,#000 30%,transparent 100%)`); sec.classList.add('ls-near'); });
      room.addEventListener('pointerleave', () => { if (!on && !raf) sec.classList.remove('ls-near'); });
    }
  }
})();
