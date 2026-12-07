// kit piece: glow-cards (3v.8). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3v.8 Light on the cards: one listener on the row, so the neighbours' borders light up too
  if (mouse) for (const row of document.querySelectorAll('.glow-cards')) {
    row.addEventListener('pointermove', (e) => {
      for (const c of row.children) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }
    });
  }
})();
