// kit piece: curtain (3v.12). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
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
})();
