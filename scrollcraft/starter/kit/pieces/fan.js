// kit piece: fan (3v.9). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // 3v.9 Fanned photos: the mouse across the section spreads them; without a mouse they spread once in view
  for (const fan of document.querySelectorAll('.fan')) {
    const imgs = [...fan.children], mid = (imgs.length - 1) / 2;
    imgs.forEach((im, k) => { im.style.setProperty('--i', (k - mid).toFixed(2)); im.style.zIndex = String(100 - Math.round(Math.abs(k - mid) * 10)); });
    if (still) { fan.style.setProperty('--s', '0.7'); continue; }
    const zone = fan.closest('section, header, .hero') || fan;
    if (mouse) zone.addEventListener('pointermove', (e) => { const r = zone.getBoundingClientRect(); fan.style.setProperty('--s', (0.25 + 0.75 * (e.clientX - r.left) / r.width).toFixed(3)); });
    else seen([fan], () => fan.style.setProperty('--s', '0.8'));
  }
})();
