// kit piece: receipt. Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still } = window.kit;
  // Receipt: every .receipt has choices marked data-rc-name (+ data-rc-price) inside .rc-group; the .rc-slip writes each pick as a line and the total
  // in data-currency (the business's own, never converted). The slip only shows; .rc-go links onward. Fires "receipt" with {lines,total}.
  for (const sec of document.querySelectorAll('.receipt')) {
    const cur = sec.dataset.currency || '₪', money = (n) => cur + (+n).toFixed(2).replace(/\.00$/, '');
    const slip = sec.querySelector('.rc-slip'), go = slip.querySelector('.rc-go');
    slip.insertAdjacentHTML('afterbegin', '<p class="rc-head"></p><ul class="rc-lines"></ul><p class="rc-sum"><span class="rc-total-word"></span><output class="rc-total" aria-live="polite"></output></p>');
    slip.querySelector('.rc-head').textContent = sec.dataset.title || 'Your slip';
    slip.querySelector('.rc-total-word').textContent = sec.dataset.total || 'Total'; // the brand's words: data-title, data-empty, data-total, data-foot
    if (sec.dataset.foot) { const f = document.createElement('p'); f.className = 'rc-foot'; f.textContent = sec.dataset.foot; go.before(f); }
    const ul = slip.querySelector('.rc-lines'), tot = slip.querySelector('.rc-total');
    go.addEventListener('click', (e) => { if (go.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
    const opts = [...sec.querySelectorAll('[data-rc-name]')], isIn = (o) => o.tagName === 'INPUT';
    let shown = new Set();
    // buttons the page already has: a tap toggles aria-pressed; data-rc-max (default 1) on the group keeps a pick-one group to one
    for (const o of opts) if (!isIn(o)) o.addEventListener('click', () => {
      const on = o.getAttribute('aria-pressed') !== 'true', g = o.closest('.rc-group'), max = +(g && g.dataset.rcMax) || 1;
      if (on && g) { const lit = [...g.querySelectorAll('[data-rc-name][aria-pressed="true"]')]; while (lit.length >= max) lit.shift().setAttribute('aria-pressed', 'false'); }
      o.setAttribute('aria-pressed', on); draw();
    });
    sec.addEventListener('change', draw);
    function draw() {
      const lines = opts.filter((o) => (isIn(o) ? o.checked : o.getAttribute('aria-pressed') === 'true')).map((o) => {
        const g = o.closest('.rc-group'), lg = g && g.querySelector('legend');
        return { group: (g && g.dataset.rcGroup) || (lg && lg.textContent.trim()) || '', name: o.dataset.rcName, price: +o.dataset.rcPrice || 0 };
      });
      const total = lines.reduce((s, l) => s + l.price, 0), keys = new Set(lines.map((l) => l.group + '|' + l.name));
      ul.replaceChildren();
      for (const l of lines) {
        const li = document.createElement('li');
        const a = document.createElement('span'), g = document.createElement('i'), p = document.createElement('span');
        g.className = 'rc-g'; g.textContent = l.group ? l.group + ': ' : ''; a.append(g, l.name); p.className = 'rc-p'; p.textContent = l.price ? money(l.price) : '';
        li.append(a, p);
        if (!still && !shown.has(l.group + '|' + l.name)) li.className = 'rc-new'; // only a line just chosen is written; the rest stay put
        ul.append(li);
      }
      if (!lines.length) { const li = document.createElement('li'); li.className = 'rc-none'; li.textContent = sec.dataset.empty || 'Pick to start your slip'; ul.append(li); }
      shown = keys; tot.textContent = money(total);
      go.setAttribute('aria-disabled', lines.length ? 'false' : 'true');
      sec.dispatchEvent(new CustomEvent('receipt', { detail: { lines, total } }));
    }
    draw();
  }
})();
