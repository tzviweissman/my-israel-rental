// kit piece: card-grow (P15). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // Card grows into the next scene (P15): --k follows the scroll through the tall section, eased at both ends
  const grows = [...document.querySelectorAll('.card-grow')];
  if (grows.length && !still) {
    let on = false;
    const open = () => { on = false; for (const g of grows) {
      const span = g.offsetHeight - innerHeight, t = Math.min(1, Math.max(0, -g.getBoundingClientRect().top / Math.max(1, span)));
      g.style.setProperty('--k', (t * t * (3 - 2 * t)).toFixed(4)); } };
    addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(open); } }, { passive: true });
    addEventListener('resize', open); open();
  }
})();
