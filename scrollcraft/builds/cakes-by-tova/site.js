// The parts every page of a designed site shares (page rules 3k): the menu
// bar and its phone menu, the header and phone bar on scroll, the reveals,
// and a basket kept between pages. From scrollcraft/starter: copy into the
// build, set BASKET_KEY, and keep business-only code in the page itself.
document.body.classList.remove('no-js');
(function () {
  // two baskets: the shop is in shekels (weekly menu and Chanukah), the gifts page in dollars (sent from abroad);
  // one order is one currency (backend orders.py), so they never share a basket
  var BASKET_KEY = /gifts(\.html)?$/.test(location.pathname) ? 'cbt-gifts-v1' : 'cbt-basket-v1';
  window.siteBasket = {
    get: function () { try { return JSON.parse(localStorage.getItem(BASKET_KEY)) || {}; } catch (e) { return {}; } },
    set: function (b) { try { localStorage.setItem(BASKET_KEY, JSON.stringify(b)); } catch (e) {} showCount(b); }
  };
  function showCount(b) {
    var n = 0; for (var k in b) n += +b[k] || 0;
    var c = document.getElementById('count'); if (!c) return;
    c.hidden = !n; c.textContent = n; c.setAttribute('aria-label', n + ' in your order');
  }
  showCount(window.siteBasket.get());

  var nav = document.getElementById('nav'), btn = document.getElementById('menu-btn');
  function setMenu(open) { nav.classList.toggle('shown', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; }
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('shown')); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });

  // the phone bar shows after the first screen and hides at the order form (#order or #book)
  var top = document.getElementById('top'), bar = document.getElementById('bar'), form = document.getElementById('order') || document.getElementById('book'), tick = 0;
  var shop = !!document.getElementById('cat');
  function frame() {
    tick = 0;
    var vh = innerHeight, has = document.body.classList.contains('has-basket');
    top.classList.toggle('solid', scrollY > 10);
    // once something is in the basket the bar stays, as the phone's way to the basket (review 12 Nov, Gremier).
    // On the shop page it shows only then: an empty basket bar there says nothing (shop research, 13 Nov 2026).
    if (bar) bar.classList.toggle('on', (has || (!shop && scrollY > vh * .5)) && (!form || form.getBoundingClientRect().top > vh * .75));
  }
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(frame); }, { passive: true });
  frame();

  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
  [].forEach.call(document.querySelectorAll('.rev'), function (el) { io.observe(el); });

  // An Add link anywhere (data-add="<item>") puts one in the basket; its href opens the order page.
  [].forEach.call(document.querySelectorAll('[data-add]'), function (a) {
    a.addEventListener('click', function () { if (window.CAT) return;   // a shop page's catalog.js adds it, with a toast
      var b = window.siteBasket.get(); if (!b[a.dataset.add]) b[a.dataset.add] = 1; window.siteBasket.set(b); });
  });
})();
// a short confirmation after an Add ("Added: <name>"), used by catalog.js. It never floats over the page (a toast
// covered the cards' prices and Add buttons, review 12 Nov): screen readers hear it, and catalog.js shows it in the
// menu bar's basket button on a laptop and in the phone bar.
window.siteToast = (function () {
  var el = document.createElement('div'); el.className = 'sr-only'; el.setAttribute('role', 'status'); document.body.appendChild(el);
  return function (msg) { el.textContent = msg; document.dispatchEvent(new CustomEvent('site:added', { detail: msg })); };
})();
