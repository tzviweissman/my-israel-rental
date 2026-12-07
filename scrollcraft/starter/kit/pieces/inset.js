// kit piece: inset (3as.5). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3as.5 Pinned inset photo and 3as.8 plan to real: --p runs 0 to 1 while the section's pinned screen is held
  const pinned = [...document.querySelectorAll('.inset')];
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
})();
