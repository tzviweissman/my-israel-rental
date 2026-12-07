// kit piece: chips (3v.13). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3v.13 Picture chips: <div class="chips"><button data-pic="1"> beside <div class="swap"><img>…
  for (const chips of document.querySelectorAll('.chips[data-for]')) {
    const imgs = [...document.getElementById(chips.dataset.for).children];
    const btns = [...chips.querySelectorAll('button')];
    btns.forEach((b, k) => b.addEventListener('click', () => {
      btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === k)));
      imgs.forEach((im, j) => im.classList.toggle('on', j === k));
    }));
  }
})();
