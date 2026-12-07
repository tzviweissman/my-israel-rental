// kit piece: row-pics (M2). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // Menu row shows its picture (M2): thumbnails are made from data-pic; a laptop's mouse swaps the one preview
  for (const list of document.querySelectorAll('.row-pics')) {
    const rows = [...list.querySelectorAll('li[data-pic]')], prev = list.parentElement.querySelector('.rp-preview');
    for (const li of rows) { const t = document.createElement('img'); t.className = 'rp-thumb'; t.src = li.dataset.pic; t.alt = ''; t.loading = 'lazy'; t.decoding = 'async'; li.prepend(t); }
    if (!prev || !rows.length) continue;
    const show = (li) => { rows.forEach((r) => r.classList.toggle('on', r === li)); prev.src = li.dataset.pic; prev.alt = li.dataset.alt || ''; };
    show(rows[0]);
    rows.forEach((li) => li.addEventListener('pointerenter', () => { if (mouse) show(li); }));
  }
})();
