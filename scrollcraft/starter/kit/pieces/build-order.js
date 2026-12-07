// kit piece: build-order. Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still } = window.kit;
  // Build-your-order picture: every .build-order lists its items in <li data-name data-price data-img data-max>; this builds the
  // tray (data-slots slots, data-cols across), the rows with − / + and the total inside the .bo-go link. The link only goes onward.
  for (const sec of document.querySelectorAll('.build-order')) {
    const cur = sec.dataset.currency || '₪', money = (n) => cur + n; // the business's own currency, never converted
    const slots = +sec.dataset.slots || 6, cols = +sec.dataset.cols || 3, go = sec.querySelector('.bo-go');
    const items = [...sec.querySelectorAll('.bo-list > li')].map((li) => ({ li, name: li.dataset.name, price: +li.dataset.price, img: li.dataset.img, max: +li.dataset.max || slots }));
    const order = []; // item indexes, in the order they were added; slot k shows order[k]
    const pic = document.createElement('div'); pic.className = 'bo-pic';
    const tray = document.createElement('div'); tray.className = 'bo-tray'; tray.setAttribute('aria-hidden', 'true');
    tray.style.setProperty('--bo-cols', cols); tray.style.setProperty('--bo-rows', Math.ceil(slots / cols));
    const cells = Array.from({ length: slots }, () => { const s = document.createElement('div'); s.className = 'bo-slot'; tray.append(s); return s; });
    // an empty slot shows a faint outline of a bake (the list in turn), so the empty tray already looks like an order
    if (items.length) cells.forEach((c, k) => c.style.setProperty('--bo-ghost', `url(${JSON.stringify(new URL(items[k % items.length].img, location.href).href)})`));
    pic.append(tray); sec.querySelector('.bo-list').before(pic);
    items.forEach((it, i) => {
      it.li.className = 'bo-row';
      it.li.innerHTML = '<span><b class="bo-name"></b><span class="bo-price"></span></span><span class="bo-step"><button type="button" class="bo-minus">−</button><output class="bo-count">0</output><button type="button" class="bo-plus">+</button></span>';
      it.li.querySelector('.bo-name').textContent = it.name; it.li.querySelector('.bo-price').textContent = money(it.price);
      it.minus = it.li.querySelector('.bo-minus'); it.plus = it.li.querySelector('.bo-plus'); it.out = it.li.querySelector('.bo-count');
      it.minus.setAttribute('aria-label', 'Remove one ' + it.name); it.plus.setAttribute('aria-label', 'Add one ' + it.name + ', ' + money(it.price));
      it.minus.onclick = () => { const k = order.lastIndexOf(i); if (k >= 0) { order.splice(k, 1); draw(); } };
      it.plus.onclick = () => { if (order.length < slots && order.filter((x) => x === i).length < it.max) { order.push(i); draw(); } };
    });
    const label = go.dataset.label || sec.dataset.label || 'Continue';
    go.innerHTML = '<span class="bo-label"></span><span class="bo-total" aria-live="polite"></span>';
    const lab = go.querySelector('.bo-label'), tot = go.querySelector('.bo-total');
    go.addEventListener('click', (e) => { if (!order.length) e.preventDefault(); });
    const draw = () => {
      cells.forEach((c, k) => {
        const want = order[k], have = c.dataset.i;
        if (String(want ?? '') === (have ?? '')) return;
        c.replaceChildren(); c.classList.remove('in'); delete c.dataset.i;
        if (want === undefined) return;
        const im = document.createElement('img'); im.src = items[want].img; im.alt = ''; c.append(im); c.dataset.i = want;
        if (!still) { void c.offsetWidth; c.classList.add('in'); }
      });
      let total = 0;
      items.forEach((it, i) => { const n = order.filter((x) => x === i).length; total += n * it.price; it.out.textContent = n; it.minus.disabled = !n; it.plus.disabled = order.length >= slots || n >= it.max; });
      go.setAttribute('aria-disabled', order.length ? 'false' : 'true');
      lab.textContent = order.length ? label : (sec.dataset.empty || label);
      tot.textContent = order.length ? ' · ' + money(total) : '';
      sec.dispatchEvent(new CustomEvent('build-order', { detail: { items: items.map((it, i) => ({ name: it.name, n: order.filter((x) => x === i).length })).filter((x) => x.n), total } }));
    };
    draw();
  }
})();
