// kit piece: arrival (3u.5). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3u.5 Arrival: plays once, on a page with no film opening, unless motion is off
  if (!still && document.querySelector('[data-arrive]')) document.documentElement.classList.add('arrive-go');
})();
