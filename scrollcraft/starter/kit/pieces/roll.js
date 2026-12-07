// kit piece: roll (3v.10). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3v.10 Rolling letters: <a><span class="roll">Order</span></a>. Hebrew rolls word by word.
  for (const el of document.querySelectorAll('.roll')) {
    const text = el.textContent, he = /[֐-׿]/.test(text);
    el.setAttribute('aria-label', text);
    el.replaceChildren(...(he ? text.split(/(\s+)/) : [...text]).map((ch, k) => { const s = document.createElement('span'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--k', k); return s; }));
  }
})();
