// kit piece: scroll-list (8 Dec 2026). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  for (const sec of document.querySelectorAll('.scroll-list')) {
    const pics = [...sec.querySelectorAll('.sl-frame img')], rows = [...sec.querySelectorAll('.sl-list > li')];
    // the phone's own picture for each line (shown by the CSS where the frame is not)
    rows.forEach((li, i) => { const p = pics[i]; if (!p) return; const c = p.cloneNode(); c.className = 'sl-own'; c.loading = 'lazy'; li.prepend(c); });
    let cur = -1;
    const pick = (i) => { if (i === cur) return;
      pics.forEach((p, k) => { p.classList.toggle('was', k === cur); p.classList.toggle('on', k === i); });
      rows.forEach((r, k) => r.classList.toggle('on', k === i)); cur = i; };
    pick(0);
    // the line crossing the middle of the screen is the one shown
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) pick(rows.indexOf(e.target)); }),
      { rootMargin: '-48% 0px -48% 0px' });
    rows.forEach((r) => io.observe(r));
  }
})();
