// kit piece: ground (P3). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // Ground follows the product (P3): the section holding the middle of the screen sets the page's colours
  const grounds = [...document.querySelectorAll('[data-ground]')];
  if (grounds.length) {
    document.body.classList.add('ground-on');
    const set = (el) => { const b = document.body.style; b.backgroundColor = el ? el.dataset.ground : ''; b.color = el ? el.dataset.ink || '' : ''; };
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) set(e.target); }, { rootMargin: '-50% 0px -50% 0px' });
    grounds.forEach((g) => io.observe(g));
    // outside every coloured section the page keeps its own ground
    const outside = () => { const m = innerHeight / 2; if (!grounds.some((g) => { const r = g.getBoundingClientRect(); return r.top <= m && r.bottom >= m; })) set(null); };
    addEventListener('scroll', outside, { passive: true }); outside();
  }
})();
