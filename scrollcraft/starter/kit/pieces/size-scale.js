// kit piece: size-scale. Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still } = window.kit;
  // One product through its sizes at true scale. Each section.size-scale lists its sizes as data in .ss-data li
  // (text = name; data-w, data-h = real size in cm; data-price; optional data-short for the chip). data-currency = the one symbol.
  const tap = matchMedia('(max-width: 760px)');
  document.querySelectorAll('.size-scale').forEach((sec) => {
    const list = sec.querySelector('.ss-data'), pin = sec.querySelector('.ss-pin'); if (!list || !pin) return;
    const cur = sec.dataset.currency || '', img = sec.dataset.img || '', alt = sec.dataset.alt || '';
    const items = [...list.children].map((li) => ({ name: li.textContent.trim(), short: li.dataset.short || li.textContent.trim(), w: +li.dataset.w, h: +li.dataset.h, price: li.dataset.price }));
    const maxW = Math.max(...items.map((s) => s.w)), maxH = Math.max(...items.map((s) => s.h));
    const money = (s) => cur + s.price;
    const make = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };
    const stage = make(`<div class="ss-stage" aria-hidden="true"><div class="ss-pic"><img src="${img}" alt="${alt}"></div></div>`);
    const ruler = make('<div class="ss-ruler" aria-hidden="true"><span>10 cm</span></div>');
    const info = make('<div class="ss-info" aria-live="polite"><p class="ss-name"></p><p class="ss-dims"></p><p class="ss-price"></p></div>');
    const chips = make('<div class="ss-chips" role="group" aria-label="Sizes"></div>'), rail = make('<div class="ss-rail" role="group" aria-label="Sizes"></div>');
    const bChips = [], bRail = [];
    items.forEach((s, i) => {
      const c = make(`<button type="button" aria-pressed="false"><b>${s.short}</b> ${money(s)}</button>`), r = make(`<button type="button" aria-pressed="false">${s.short} <span>${money(s)}</span></button>`);
      c.onclick = () => pick(i);
      r.onclick = () => { // laptop: the rail scrolls to that size's stretch of the pin
        const span = sec.offsetHeight - innerHeight; scrollTo({ top: sec.getBoundingClientRect().top + scrollY + span * (i + .5) / items.length, behavior: still ? 'auto' : 'smooth' }); };
      chips.append(c); rail.append(r); bChips.push(c); bRail.push(r);
    });
    info.append(rail); pin.append(stage, ruler, info, chips);
    const pic = stage.firstChild, [nm, dm, pr] = info.querySelectorAll('p');
    let cur_i = -1;
    const pick = (i) => {
      if (i === cur_i) return; cur_i = i; const s = items[i];
      pic.style.setProperty('--w', s.w); pic.style.setProperty('--h', s.h);
      nm.textContent = s.name; dm.textContent = `${s.h} × ${s.w} cm`; pr.textContent = money(s);
      bChips.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); bRail.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    };
    // one pixels-per-cm for every size, from the room the biggest has, so sizes stay true to each other
    // phone: the stage is only as tall as the biggest size, so no empty band above the picture
    const fit = () => { const t = sec.dataset.ss !== 'pin'; stage.style.height = ''; const w = stage.clientWidth, h = t ? 1e9 : stage.clientHeight, ppc = Math.max(2, Math.min(w / maxW, h / maxH));
      sec.style.setProperty('--ppc', ppc.toFixed(3)); if (t) stage.style.height = (maxH * ppc).toFixed(1) + 'px'; };
    const mode = () => { sec.dataset.ss = (tap.matches || still) ? 'tap' : 'pin'; fit(); onScroll(); };
    let on = false;
    const onScroll = () => { on = false; if (sec.dataset.ss !== 'pin') return;
      const span = Math.max(1, sec.offsetHeight - innerHeight), t = Math.min(.999, Math.max(0, -sec.getBoundingClientRect().top / span)); pick(Math.floor(t * items.length)); };
    sec.style.setProperty('--n', items.length); sec.classList.add('ss-on'); pick(0);
    addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(onScroll); } }, { passive: true });
    addEventListener('resize', mode); tap.addEventListener('change', mode); mode();
  });
})();
