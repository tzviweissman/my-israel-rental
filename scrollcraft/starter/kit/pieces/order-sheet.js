// kit piece: order-sheet (order sheet). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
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
