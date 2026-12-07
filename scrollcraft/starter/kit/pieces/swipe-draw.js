// kit piece: swipe-draw (Bawk Bawk sauces). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // swipe draw-in (Bawk Bawk sauces, 5 Dec 2026): each row of .swipe-draw draws once as it comes into view
  seen(document.querySelectorAll('.swipe-draw > *'), (el) => el.classList.add('in'), { threshold: 0.3 });
})();
