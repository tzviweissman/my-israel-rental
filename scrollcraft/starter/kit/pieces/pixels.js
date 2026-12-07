// kit piece: pixels (3as.4). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3as.4 Pixel dissolve (from paulkalkbrenner.net, 30 Nov 2026): as a full-bleed photo leaves the screen, blocks in
  // the next section's ground fill its lower edge in a ragged staircase, so the photo breaks up into the next section.
  // Last child of the photo's section: <div class="pixels" data-pixels="14x6" style="--to: #EFE9DC" aria-hidden="true"></div>
  // A phone gets about half the columns (bigger blocks). Reduced motion: no blocks, the plain edge.
  for (const px of document.querySelectorAll('.pixels[data-pixels]')) {
    if (still) { px.remove(); continue; }
    let [cols, rows] = px.dataset.pixels.split('x').map(Number);
    if (innerWidth < 700) cols = Math.max(4, Math.round(cols / 2));
    px.style.setProperty('--cols', cols); px.style.setProperty('--rows', rows);
    // a cell's turn: the lower its row the sooner, with some randomness so the edge is ragged, not a straight wipe
    const cells = Array.from({ length: cols * rows }, (_, k) => {
      const i = document.createElement('i'); const row = Math.floor(k / cols);
      i.dataset.at = ((rows - 1 - row) / rows * 0.8 + Math.random() * 0.25).toFixed(3); return i;
    });
    px.replaceChildren(...cells);
    const sec = px.parentElement; let on = false;
    const draw = () => {
      on = false; const b = sec.getBoundingClientRect().bottom;
      // 0 while the section's bottom is at the screen's bottom, 1 once it reaches the top third
      const p = Math.min(1, Math.max(0, (innerHeight - b) / (innerHeight * 0.66)));
      for (const c of cells) c.classList.toggle('on', p > c.dataset.at);
    };
    addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(draw); } }, { passive: true });
    draw();
  }
})();
