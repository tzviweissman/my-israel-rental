// Pieces from the seven videos of 29 Oct 2026 (rules 3u). Copy the part a site uses into its site.js.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 3u.5 Arrival: plays once, on a page with no film opening, unless motion is off
  if (!still && document.querySelector('[data-arrive]')) document.documentElement.classList.add('arrive-go');

  // 3u.6 Depth: laptops with a mouse only; each piece moves at its own speed against the scroll
  const deep = [...document.querySelectorAll('[data-depth]')];
  if (deep.length && !still && matchMedia('(min-width: 1024px) and (pointer: fine)').matches) {
    let on = false;
    const move = () => { on = false; const y = scrollY; for (const el of deep) el.style.transform = `translate3d(0, ${(-(Number(el.dataset.depth) - 1) * y).toFixed(1)}px, 0)`; };
    addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(move); } }, { passive: true });
  }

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

  // ---- 31 Oct 2026 pieces (rules 3v): options, a site copies only what it uses ----
  const mouse = matchMedia('(pointer: fine)').matches;
  const seen = (els, fn, opts) => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }), opts || { threshold: 0.4 }); els.forEach((el) => io.observe(el)); };

  // swipe draw-in (Bawk Bawk sauces, 5 Dec 2026): each row of .swipe-draw draws once as it comes into view
  seen(document.querySelectorAll('.swipe-draw > *'), (el) => el.classList.add('in'), { threshold: 0.3 });

  // 3v.8 Light on the cards: one listener on the row, so the neighbours' borders light up too
  if (mouse) for (const row of document.querySelectorAll('.glow-cards')) {
    row.addEventListener('pointermove', (e) => {
      for (const c of row.children) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }
    });
  }

  // 3v.9 Fanned photos: the mouse across the section spreads them; without a mouse they spread once in view
  for (const fan of document.querySelectorAll('.fan')) {
    const imgs = [...fan.children], mid = (imgs.length - 1) / 2;
    imgs.forEach((im, k) => { im.style.setProperty('--i', (k - mid).toFixed(2)); im.style.zIndex = String(100 - Math.round(Math.abs(k - mid) * 10)); });
    if (still) { fan.style.setProperty('--s', '0.7'); continue; }
    const zone = fan.closest('section, header, .hero') || fan;
    if (mouse) zone.addEventListener('pointermove', (e) => { const r = zone.getBoundingClientRect(); fan.style.setProperty('--s', (0.25 + 0.75 * (e.clientX - r.left) / r.width).toFixed(3)); });
    else seen([fan], () => fan.style.setProperty('--s', '0.8'));
  }

  // 3v.10 Rolling letters: <a><span class="roll">Order</span></a>. Hebrew rolls word by word.
  for (const el of document.querySelectorAll('.roll')) {
    const text = el.textContent, he = /[֐-׿]/.test(text);
    el.setAttribute('aria-label', text);
    el.replaceChildren(...(he ? text.split(/(\s+)/) : [...text]).map((ch, k) => { const s = document.createElement('span'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--k', k); return s; }));
  }

  // 3v.11 Circle reveal: opens from where the mouse enters; a tap toggles it on a phone
  for (const fig of document.querySelectorAll('.iris')) {
    fig.addEventListener('pointerenter', (e) => { const r = fig.getBoundingClientRect(); fig.style.setProperty('--x', `${e.clientX - r.left}px`); fig.style.setProperty('--y', `${e.clientY - r.top}px`); });
    if (!mouse) fig.addEventListener('click', () => fig.classList.toggle('on'));
  }

  // 3v.12 Curtain between the site's own pages. Never for new tabs, other sites, #spots or downloads.
  if (!still) {
    const cur = document.createElement('div'); cur.className = 'curtain'; cur.setAttribute('aria-hidden', 'true');
    cur.append(...[0, 1, 2, 3].map((k) => { const i = document.createElement('i'); i.style.setProperty('--k', k); return i; }));
    document.body.append(cur);
    const html = document.documentElement;
    try { if (sessionStorage.getItem('curtain')) { sessionStorage.removeItem('curtain'); html.classList.add('arriving'); setTimeout(() => html.classList.remove('arriving'), 1000); } } catch (_) {}
    addEventListener('pageshow', () => html.classList.remove('leaving'));
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash) || !/\.html$|\/$/.test(url.pathname)) return;
      e.preventDefault();
      try { sessionStorage.setItem('curtain', '1'); } catch (_) {}
      html.classList.add('leaving');
      setTimeout(() => { location.href = url.href; }, 650);
    });
  }

  // 3v.13 Picture chips: <div class="chips"><button data-pic="1"> beside <div class="swap"><img>…
  for (const chips of document.querySelectorAll('.chips[data-for]')) {
    const imgs = [...document.getElementById(chips.dataset.for).children];
    const btns = [...chips.querySelectorAll('button')];
    btns.forEach((b, k) => b.addEventListener('click', () => {
      btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === k)));
      imgs.forEach((im, j) => im.classList.toggle('on', j === k));
    }));
  }

  // 3aq.4 Product worlds: a tab (or the arrow keys) chooses a product; its colour wipes across, its word and the
  // product swap. It turns on its own every 4.5 s until the visitor chooses, and never while the tab is hidden.
  for (const sec of document.querySelectorAll('[data-worlds]')) {
    const worlds = [...sec.querySelectorAll('.world')], tabs = [...sec.querySelectorAll('.worlds-tabs button')];
    const wipe = sec.querySelector('.worlds-wipe'), word = sec.querySelector('.worlds-word');
    let k = -1, auto = !still;
    const show = (n) => {
      if (n === k) return; k = n; const w = worlds[n];
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === n)); t.tabIndex = j === n ? 0 : -1; });
      worlds.forEach((x, j) => { x.classList.toggle('on', j === n); x.setAttribute('aria-hidden', String(j !== n)); });
      if (w.dataset.ink) sec.style.setProperty('--w-ink', w.dataset.ink);
      sec.style.setProperty('--w-next', w.dataset.colour);
      sec.classList.remove('go'); void wipe.offsetWidth; sec.classList.add('go');
      setTimeout(() => { sec.style.setProperty('--w-bg', w.dataset.colour); }, still ? 0 : 620);
      word.classList.add('out');
      setTimeout(() => { word.textContent = w.dataset.word || ''; word.style.setProperty('--w-len', Math.max(4, word.textContent.length)); word.classList.remove('out'); }, still ? 0 : 300);
    };
    tabs.forEach((t, j) => {
      t.addEventListener('click', () => { auto = false; show(j); });
      t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); auto = false; const n = (k + d + tabs.length) % tabs.length; show(n); tabs[n].focus(); });
    });
    show(0); sec.style.setProperty('--w-bg', worlds[0].dataset.colour);
    setInterval(() => { if (auto && !document.hidden) show((k + 1) % worlds.length); }, 4500);
  }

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

  // 3as.5 Pinned inset photo and 3as.8 plan to real: --p runs 0 to 1 while the section's pinned screen is held
  const pinned = [...document.querySelectorAll('.inset, .plan-real')];
  if (pinned.length && !still) {
    let on = false;
    const draw = () => {
      on = false;
      for (const sec of pinned) {
        const r = sec.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
        sec.firstElementChild.style.setProperty('--p', p.toFixed(3));
      }
    };
    addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(draw); } }, { passive: true });
    addEventListener('resize', draw); draw();
  }
  // 3as.8 no drawing given: draw one from the photo (grey, its edges found, turned into dark lines on the paper)
  for (const pin of document.querySelectorAll('.pr-pin')) {
    if (pin.querySelector('.pr-plan')) continue;
    if (!document.getElementById('pr-pencil')) document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="pr-pencil" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/><feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true"/><feComponentTransfer><feFuncR type="linear" slope="-5" intercept="1"/><feFuncG type="linear" slope="-5" intercept="1"/><feFuncB type="linear" slope="-4.4" intercept="1"/></feComponentTransfer></filter></svg>');
    const plan = pin.querySelector('.pr-real').cloneNode();
    plan.className = 'pr-plan'; plan.alt = ''; plan.setAttribute('aria-hidden', 'true'); plan.style.filter = 'url(#pr-pencil)';
    pin.prepend(plan);
  }

  // 3as.7 Customers' videos: each plays muted while most of it is on screen; the round button turns its sound on
  const reels = document.querySelectorAll('.reels video');
  if (reels.length) {
    const seen = new IntersectionObserver((es) => { for (const e of es) e.isIntersecting && !still ? e.target.play().catch(() => {}) : e.target.pause(); }, { threshold: 0.6 });
    for (const v of reels) {
      v.muted = true; v.loop = true; v.playsInline = true; if (still) v.controls = true; seen.observe(v);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sound'; b.textContent = '🔇'; b.setAttribute('aria-label', 'Sound on');
      b.onclick = () => { for (const o of reels) if (o !== v) o.muted = true; v.muted = !v.muted; if (!v.muted) v.play();
        for (const x of document.querySelectorAll('.reels .sound')) { const m = x.parentElement.querySelector('video').muted; x.textContent = m ? '🔇' : '🔊'; x.setAttribute('aria-label', m ? 'Sound on' : 'Sound off'); } };
      v.after(b);
    }
  }

  // WhatsApp phone: waPhone(el).set(lines) makes the chat match the list, new lines landing one at a time after
  // typing dots, removed ones shrinking away; the first bubble (the greeting) is kept. Reduced motion: no dots, no motion.
  window.waPhone = (el) => {
    const chat = el.querySelector('.waphone-chat'); let queue = Promise.resolve();
    const wait = (ms) => new Promise((r) => setTimeout(r, still ? 0 : ms));
    return { set(lines) {
      queue = queue.then(async () => {
        const have = [...chat.querySelectorAll('.waphone-msg:not(:first-child)')];
        for (const m of have) if (!lines.includes(m.textContent)) { m.classList.add('out'); await wait(170); m.remove(); }
        for (const line of lines) {
          if ([...chat.children].some((m) => m.textContent === line)) continue;
          let dots; if (!still) { dots = document.createElement('li'); dots.className = 'waphone-typing'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i><i></i><i></i>'; chat.append(dots); await wait(380); dots.remove(); }
          const m = document.createElement('li'); m.className = 'waphone-msg' + (still ? '' : ' in'); m.textContent = line; chat.append(m);
        }
      });
      return queue;
    } };
  };

  // ---- Order sheet (Tzvi, 7 Dec 2026; kit option, new sites): <body data-order-sheet> opens the site's shop page in a
  // sheet over the page the visitor is on, instead of loading a new page; data-order-sheet="order" for an order page
  // not called shop. Back, Escape and the close button close it, and the basket count follows what was added. The shop
  // page itself, opened with ?sheet=1, drops its menu bar, footer and phone bar. Site results: 229 shop-page opens
  // became 8 orders over 30 days, the biggest drop of the funnel.
  const inSheet = new URLSearchParams(location.search).has('sheet');
  if (inSheet) {
    document.documentElement.classList.add('in-sheet');
    // Escape inside the shop closes the sheet, unless one of the shop's own sheets is open (it closes that first)
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) parent.history.back(); });
  }
  else if (document.body.hasAttribute('data-order-sheet')) {
    const want = document.body.dataset.orderSheet || 'shop';
    const nameOf = (u) => u.pathname.split('/').pop().replace(/\.html$/, '');
    let dlg = null;
    const shut = () => { if (!dlg || !dlg.open) return; dlg.close(); document.documentElement.classList.remove('sheet-open'); if (window.siteBasket) siteBasket.set(siteBasket.get()); };
    const open = (u) => {
      if (!dlg) {
        dlg = document.createElement('dialog'); dlg.className = 'order-sheet';
        dlg.innerHTML = '<div class="os-bar"><button type="button" class="os-close" aria-label="Close">&times;</button></div>';
        document.body.append(dlg);
        dlg.querySelector('.os-close').addEventListener('click', () => history.back());
        dlg.addEventListener('cancel', (e) => { e.preventDefault(); history.back(); });
        dlg.addEventListener('click', (e) => { if (e.target === dlg) history.back(); });
        addEventListener('popstate', shut);
      }
      u.searchParams.set('sheet', '1');
      // a new frame each time, its address set before it joins the page: changing a frame's address would add a
      // step to the browser's history, and Back would then go back inside the sheet instead of closing it
      dlg.querySelector('iframe')?.remove();
      const fr = document.createElement('iframe'); fr.title = 'Order'; fr.src = u.href; dlg.append(fr);
      dlg.showModal(); document.documentElement.classList.add('sheet-open');
      history.pushState({ sheet: 1 }, '');
    };
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || nameOf(u) !== want) return;
      e.preventDefault(); open(u);
    });
  }

})();
