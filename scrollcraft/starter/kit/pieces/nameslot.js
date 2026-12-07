// kit piece: nameslot (3as.3). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3as.3 Photo in the name (from paulkalkbrenner.net and Form Studio, 30 Nov 2026): the opening photo fills the
  // screen, shrinks within about 1.4 s into a slot between the words of the name, then the slot keeps changing photo.
  // <h1 class="nameslot"><span>Bun</span> <span class="nameslot-pic"><img src alt="…"><img src alt=""></span> <span>Intended</span></h1>
  for (const pic of document.querySelectorAll('.nameslot-pic')) {
    const imgs = [...pic.querySelectorAll('img')];
    imgs[0]?.classList.add('on');
    if (still || !imgs[0]) continue;
    // a full-screen copy of the first photo shrinks onto the slot: drawn big and made smaller, so it stays sharp
    // (scaling the small slot up blurred it on a phone)
    const big = document.createElement('div'); big.className = 'nameslot-big'; big.setAttribute('aria-hidden', 'true');
    big.append(imgs[0].cloneNode()); big.firstChild.alt = ''; document.body.append(big);
    pic.style.visibility = 'hidden';
    setTimeout(() => {
      const r = pic.getBoundingClientRect();
      Object.assign(big.style, { top: `${r.top}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: getComputedStyle(pic).borderRadius });
      // done on the first transition's end, or after 1.5 s if the tab was hidden and no transition ran
      const done = () => { pic.style.visibility = ''; big.remove(); };
      big.addEventListener('transitionend', done, { once: true }); setTimeout(done, 1500);
    }, 450);
    if (imgs.length < 2) continue;
    let k = 0;
    setTimeout(() => setInterval(() => {
      if (document.hidden) return;
      // the new photo fades in over the old one, which goes only once it is covered (no flash of the first between)
      const was = imgs[k]; k = (k + 1) % imgs.length; imgs[k].classList.add('on');
      setTimeout(() => was.classList.remove('on'), k ? 550 : 0);
    }, 2200), 1600);
  }
})();
