// kit base: the three things every kit piece uses. Load it before any kit/pieces/*.js (a site copies it once).
window.kit = {
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
  mouse: matchMedia('(pointer: fine)').matches,
  // fn(el) once, the first time el comes into view
  seen: (els, fn, opts) => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }), opts || { threshold: 0.4 }); els.forEach((el) => io.observe(el)); },
};
