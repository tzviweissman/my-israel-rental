// kit piece: occasion (3ah.5). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
  // .occasion: .oc-tabs[role=tablist] > button[role=tab], .oc-fig > img, .oc-panels > .oc-p[role=tabpanel]; the Nth of each belong together.
  // The first panel and photo are chosen in the HTML, so the section is whole with no script. Arrows, Home and End move between tabs.
  for (const sec of document.querySelectorAll('.occasion')) {
    const tabs = [...sec.querySelectorAll('.oc-tabs [role="tab"]')];
    const imgs = [...sec.querySelectorAll('.oc-fig img')], panels = [...sec.querySelectorAll('.oc-p')];
    const pick = (k) => tabs.forEach((t, j) => {
      const on = j === k;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      if (panels[j]) panels[j].hidden = !on;
      if (imgs[j]) { imgs[j].loading = 'eager'; imgs[j].classList.toggle('on', on); }
    });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => {
        const j = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (j === undefined) return;
        e.preventDefault(); const n = (j + tabs.length) % tabs.length; tabs[n].focus(); pick(n);
      });
    });
    pick(Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')));
    // the other photos load once the page has, so a tap never waits on one
    addEventListener('load', () => imgs.forEach((im) => { im.loading = 'eager'; }));
  }
})();
