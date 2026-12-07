// kit piece: rotating-word (3u.7). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3u.7 One rotating word: <span class="rot" data-words="birthdays|weddings|Shabbat"></span>
  for (const rot of document.querySelectorAll('.rot[data-words]')) {
    const words = rot.dataset.words.split('|');
    rot.setAttribute('aria-hidden', 'true');
    const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = words.join(', ');
    rot.after(sr);
    rot.replaceChildren(...words.map((w, k) => { const s = document.createElement('span'); s.textContent = w; if (k) s.setAttribute('aria-hidden', 'true'); return s; }));
    const spans = [...rot.children];
    const fit = (s) => { rot.style.width = `calc(${s.getBoundingClientRect().width}px + .56em)`; };
    requestAnimationFrame(() => fit(spans[0]));
    if (still || words.length < 2) continue;
    let k = 0;
    setInterval(() => {
      if (document.hidden) return;
      const a = spans[k]; k = (k + 1) % spans.length; const b = spans[k];
      a.classList.add('out'); a.setAttribute('aria-hidden', 'true');
      b.classList.remove('out'); b.removeAttribute('aria-hidden'); fit(b);
      setTimeout(() => a.classList.remove('out'), 460);
    }, 2400);
  }
})();
