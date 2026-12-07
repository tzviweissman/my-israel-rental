/* Every button and link pressed on a hand-built business site (Tzvi, 12 Nov 2026: "track clicks on the business
   pages too"). server.js adds it with the business's slug and the page name. WhatsApp, phone, email, directions and
   the socials keep their own names; order and basket buttons count as "order"; anything else as "button" with the
   words on it, so the owner sees which ones people press. The order-tracking link ("Follow the order") is a button:
   it comes after an order, and counting it as one inflated L.A. Cholent's order taps (7 Dec 2026). Each tap carries the
   browser id (mir_vid, set by the visit beacon) so Site results counts people, not presses. The same rule is in frontend/src/utils/tapKind.js for the
   standard business page: change both together. Never a path or what was typed, only the button's own words. */
(function () {
  try {
    var me = document.currentScript, slug = me.getAttribute('data-slug'), page = me.getAttribute('data-page');
    var kindOf = function (u, label) {
      return /wa\.me|whatsapp/i.test(u) ? 'whatsapp' : /^tel:/i.test(u) ? 'phone' : /^mailto:/i.test(u) ? 'email'
        : /waze|maps\.|\/maps/i.test(u) ? 'directions' : /instagram/i.test(u) ? 'instagram'
        : /facebook|fb\.com/i.test(u) ? 'facebook' : /tiktok/i.test(u) ? 'tiktok'
        : /\/orders\/track\//i.test(u) || /follow (the|your) order|track (the|your)? ?order|מעקב/i.test(label) ? 'button'
        : /order|basket|cart|checkout/i.test(u) || /order|basket|cart|checkout|\bbuy\b|הזמ|לסל|הסל|בסל|לקנות|קנו/i.test(label) ? 'order'
        : label ? 'button' : '';
    };
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('a[href],button,[role=button],summary,input[type=submit]');
      if (!el) return;
      var label = String(el.getAttribute('aria-label') || el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      var kind = kindOf(el.href || '', label);
      if (!kind) return;
      // which section of the page (Tzvi, 6 Dec 2026: per-section taps for the parts library): its id, else its place
      // among the <section>s in <main>, the key docs/parts/site-sections.tsv uses; data-part when a build gives one
      var sec = el.closest('main section'), all = sec ? document.querySelectorAll('main section') : [];
      var section = sec ? (sec.id || String(Array.prototype.indexOf.call(all, sec) + 1)) : null;
      var pt = el.closest('[data-part]'), part = pt ? pt.getAttribute('data-part') : null;
      // and the section's own name as the owner sees it (its label, else its first heading), for the dashboard
      var hd = sec && (sec.getAttribute('aria-label') || ((function (h) { return h ? [].map.call(h.childNodes, function (n) { return n.textContent; }).join(' ') : ''; })(sec.querySelector('h1,h2,h3'))));
      var where = hd ? hd.replace(/\s+/g, ' ').trim().slice(0, 40) : null;
      fetch('/api/marketplace/business/' + slug + '/tap', {
        method: 'POST', keepalive: true,
        headers: { 'content-type': 'application/json', 'X-Visitor-Id': localStorage.getItem('mir_vid') || '', 'X-Visit-Source': sessionStorage.getItem('mir_src') || '', 'X-Visit-Lang': document.documentElement.lang || '', 'X-Visit-Ab': localStorage.getItem('mir_ab_' + slug) || '' },
        body: JSON.stringify({ kind: kind, page: page, label: label || null, section: section, part: part, where: where }),
      }).catch(function () {});
    }, true);
    // How far each visitor gets (Tzvi, 7 Dec 2026: "Do all 4"): every section of <main> (its id or place, the key
    // the taps use) and every data-part whose top comes into the upper three quarters of the screen, sent when the
    // page is hidden. One random id per page view; the server keeps one record per id and a later send only adds.
    if (!('IntersectionObserver' in window)) return;
    var view = Math.random().toString(36).slice(2, 10) + Date.now().toString(36), secs = [].slice.call(document.querySelectorAll('main section'));
    var seenS = {}, seenP = {}, sent = '';
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target, i = secs.indexOf(t);
        if (i >= 0) seenS[t.id || String(i + 1)] = 1;
        String(t.getAttribute('data-part') || '').split(/\s+/).forEach(function (p) { if (p) seenP[p] = 1; });
        io.unobserve(t);
      });
    }, { rootMargin: '0px 0px -25% 0px' });
    secs.concat([].slice.call(document.querySelectorAll('[data-part]'))).forEach(function (el) { io.observe(el); });
    var send = function () {
      var s = Object.keys(seenS), p = Object.keys(seenP), key = s.join() + '|' + p.join();
      if (key === sent || key === '|') return;
      sent = key;
      fetch('/api/marketplace/business/' + slug + '/seen', {
        method: 'POST', keepalive: true,
        headers: { 'content-type': 'application/json', 'X-Visit-Source': sessionStorage.getItem('mir_src') || '', 'X-Visit-Lang': document.documentElement.lang || '', 'X-Visit-Ab': localStorage.getItem('mir_ab_' + slug) || '' },
        body: JSON.stringify({ view: view, page: page, sections: s, parts: p }),
      }).catch(function () {});
    };
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); });
    window.addEventListener('pagehide', send);
  } catch (e) { /* no counting, the page is unchanged */ }
})();
