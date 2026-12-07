// kit piece: light-switch. Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // Light switch (O9): the lit picture (.ls-lit) is shown through a mask over the dim one. Laptop: a soft circle follows the pointer.
  // Phone: one sweep left to right by itself, then lit. The button (.ls-switch) lights or dims the whole room. Reduced motion: lit.
  for (const sec of document.querySelectorAll('.light-switch')) {
    const lit = sec.querySelector('.ls-lit'), room = sec.querySelector('.ls-room'), sw = sec.querySelector('.ls-switch');
    if (!lit || !room || !sw || still) continue; // no script or reduced motion: the CSS shows the room lit
    const mask = (v) => { lit.style.webkitMaskImage = v; lit.style.maskImage = v; };
    const phone = () => matchMedia('(max-width: 760px)').matches;
    let on = false, raf = 0;
    const label = () => { sw.setAttribute('aria-pressed', String(on)); sw.querySelector('span').textContent = (on ? sw.dataset.on : sw.dataset.off) || sw.textContent; sec.classList.toggle('ls-on', on); };
    const set = (v) => { on = v; mask(on ? 'none' : ''); label(); };
    sec.classList.add('ls-js');
    sw.addEventListener('click', () => { cancelAnimationFrame(raf); sec.classList.remove('ls-near'); set(!on); });
    if (phone() || !mouse) { // the one sweep, once in view
      on = false; label(); sec.classList.add('ls-near');
      seen([room], () => { const t0 = performance.now(), D = 1600;
        const step = (now) => { const p = Math.min(1, (now - t0) / D), e = 1 - (1 - p) ** 3;
          mask(`linear-gradient(90deg,#000 ${(e * 130 - 30).toFixed(1)}%,transparent ${(e * 130).toFixed(1)}%)`);
          if (p < 1) raf = requestAnimationFrame(step); else { sec.classList.remove('ls-near'); set(true); } };
        raf = requestAnimationFrame(step); }, { threshold: 0.3 });
    } else { // pointer light
      on = false; label();
      room.addEventListener('pointermove', (e) => { if (on) return; const r = room.getBoundingClientRect(), R = Math.max(140, r.width * 0.2);
        mask(`radial-gradient(circle ${R}px at ${e.clientX - r.left}px ${e.clientY - r.top}px,#000 30%,transparent 100%)`); sec.classList.add('ls-near'); });
      room.addEventListener('pointerleave', () => sec.classList.remove('ls-near'));
    }
  }
})();
