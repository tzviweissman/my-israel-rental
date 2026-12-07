// kit piece: tabs-numbers (3v.17). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still } = window.kit;
  const NUM = /^(\D*)(\d[\d,]*)(\D*)$/;
  // digits count up to the new figure; anything else fades in; reduced motion swaps instantly
  const put = (el, to) => {
    cancelAnimationFrame(el._tn);
    const a = NUM.exec(el.textContent.trim()), b = NUM.exec(to);
    if (still || el.textContent.trim() === to) { el.textContent = to; return; }
    if (a && b) {
      const from = +a[2].replace(/,/g, ''), end = +b[2].replace(/,/g, ''), t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 450), v = Math.round(from + (end - from) * (1 - Math.pow(1 - k, 3)));
        el.textContent = k < 1 ? b[1] + v + b[3] : to;
        if (k < 1) el._tn = requestAnimationFrame(step);
      };
      el._tn = requestAnimationFrame(step);
    } else { el.textContent = to; el.animate([{ opacity: 0, transform: 'translateY(.35em)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' }); }
  };
  document.querySelectorAll('.tabs-numbers').forEach((root, n) => {
    const tabs = [...root.querySelectorAll('[role="tab"]')], panel = root.querySelector('[role="tabpanel"]');
    const glow = root.querySelector('.tn-glow'), fields = [...root.querySelectorAll('[data-tn-field]')];
    panel.id = panel.id || 'tn-p' + n;
    const pick = (k, first) => {
      const t = tabs[k], vals = JSON.parse(t.dataset.tn || '{}');
      tabs.forEach((x, j) => { x.setAttribute('aria-selected', String(j === k)); x.tabIndex = j === k ? 0 : -1; });
      panel.setAttribute('aria-labelledby', t.id);
      if (glow) glow.style.setProperty('--tn-glow', t.dataset.glow || '');
      fields.forEach((f) => { const v = vals[f.dataset.tnField]; if (v == null) return; f.classList.toggle('tn-word', !/\d/.test(v)); first ? (f.textContent = v) : put(f, String(v)); });
      // only the tab row scrolls, and only when the visitor chose: scrollIntoView at load would move the whole page
      if (!first) { const row = t.parentElement; row.scrollTo({ left: t.offsetLeft - (row.clientWidth - t.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); }
    };
    tabs.forEach((t, k) => {
      t.id = t.id || 'tn-t' + n + '-' + k; t.setAttribute('aria-controls', panel.id);
      t.addEventListener('click', () => pick(k));
      t.addEventListener('keydown', (e) => {
        const j = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (j == null) return;
        e.preventDefault(); const m = (j + tabs.length) % tabs.length; tabs[m].focus(); pick(m);
      });
    });
    pick(Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')), true);
  });
})();
