// kit piece: worlds (3aq.4). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3aq.4 Product worlds: a tab (or the arrow keys) chooses a product; its colour wipes across, its word and the
  // product swap. It turns on its own every 4.5 s until the visitor chooses, and never while the tab is hidden.
  for (const sec of document.querySelectorAll('[data-worlds]')) {
    const worlds = [...sec.querySelectorAll('.world')], tabs = [...sec.querySelectorAll('.worlds-tabs button')];
    const wipe = sec.querySelector('.worlds-wipe'), word = sec.querySelector('.worlds-word');
    let k = -1, auto = !still;
    const show = (n) => {
      if (n === k) return; k = n; const w = worlds[n];
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === n)); t.tabIndex = j === n ? 0 : -1; });
      worlds.forEach((x, j) => { x.classList.toggle('on', j === n); x.setAttribute('aria-hidden', String(j !== n)); });
      if (w.dataset.ink) sec.style.setProperty('--w-ink', w.dataset.ink);
      sec.style.setProperty('--w-next', w.dataset.colour);
      sec.classList.remove('go'); void wipe.offsetWidth; sec.classList.add('go');
      setTimeout(() => { sec.style.setProperty('--w-bg', w.dataset.colour); }, still ? 0 : 620);
      word.classList.add('out');
      setTimeout(() => { word.textContent = w.dataset.word || ''; word.style.setProperty('--w-len', Math.max(4, word.textContent.length)); word.classList.remove('out'); }, still ? 0 : 300);
    };
    tabs.forEach((t, j) => {
      t.addEventListener('click', () => { auto = false; show(j); });
      t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); auto = false; const n = (k + d + tabs.length) % tabs.length; show(n); tabs[n].focus(); });
    });
    show(0); sec.style.setProperty('--w-bg', worlds[0].dataset.colour);
    setInterval(() => { if (auto && !document.hidden) show((k + 1) % worlds.length); }, 4500);
  }
})();
