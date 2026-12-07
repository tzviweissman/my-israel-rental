// kit piece: iris (3v.11). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3v.11 Circle reveal: opens from where the mouse enters; a tap toggles it on a phone
  for (const fig of document.querySelectorAll('.iris')) {
    fig.addEventListener('pointerenter', (e) => { const r = fig.getBoundingClientRect(); fig.style.setProperty('--x', `${e.clientX - r.left}px`); fig.style.setProperty('--y', `${e.clientY - r.top}px`); });
    if (!mouse) fig.addEventListener('click', () => fig.classList.toggle('on'));
  }
})();
