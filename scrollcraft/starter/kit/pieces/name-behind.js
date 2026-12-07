// kit piece: name-behind (O7). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // Name behind the subject (O7): a laptop's mouse shifts the name and the cut-out apart; a phone keeps them still
  if (mouse && !still) for (const nb of document.querySelectorAll('.name-behind')) {
    const word = nb.querySelector('.nb-word'), obj = nb.querySelector('.nb-obj');
    nb.addEventListener('pointermove', (e) => { const r = nb.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      if (word) word.style.transform = `translate(${(-x * 24).toFixed(1)}px, ${(-y * 10).toFixed(1)}px)`;
      if (obj) obj.style.transform = `translate(${(x * 28).toFixed(1)}px, ${(y * 12).toFixed(1)}px)`; });
    nb.addEventListener('pointerleave', () => { if (word) word.style.transform = ''; if (obj) obj.style.transform = ''; });
  }
})();
