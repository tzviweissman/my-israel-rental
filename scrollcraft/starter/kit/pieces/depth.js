// kit piece: depth (3u.6). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3u.6 Depth: laptops with a mouse only; each piece moves at its own speed against the scroll
  const deep = [...document.querySelectorAll('[data-depth]')];
  if (deep.length && !still && matchMedia('(min-width: 1024px) and (pointer: fine)').matches) {
    let on = false;
    const move = () => { on = false; const y = scrollY; for (const el of deep) el.style.transform = `translate3d(0, ${(-(Number(el.dataset.depth) - 1) * y).toFixed(1)}px, 0)`; };
    addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(move); } }, { passive: true });
  }
})();
