// Orders closed (Tzvi, 29 Nov 2026, from Cakes by Tova: "close orders for the week"). The owner's "Pause orders"
// switch in the dashboard (PauseOrders.jsx, backend orders.py pause_of) already refuses orders, and every page shows
// the notice (page_edits.py paused_notice, #mir-notice from frontend/server.js). Without this, a visitor could still
// fill a basket and only be refused at the end. So while the pause is in force every Add button is dimmed and
// stopped, and a tap brings the notice back (it may have been closed) with a nudge. Asking on WhatsApp still works.
(function () {
  if (!window.MIR_PAUSED) return;
  var css = document.createElement('style');
  css.textContent = 'html.mir-paused [data-add]{opacity:.45;cursor:not-allowed}#mir-notice.nudge{animation:mir-nudge .4s}' +
    '@keyframes mir-nudge{25%{translate:-6px 0}75%{translate:6px 0}}@media (prefers-reduced-motion:reduce){#mir-notice.nudge{animation:none}}';
  document.head.appendChild(css);
  document.documentElement.classList.add('mir-paused');
  // the notice is written after this script, so it is kept once the page is parsed (before anyone can close it)
  var kept = null;
  document.addEventListener('DOMContentLoaded', function () { kept = document.getElementById('mir-notice'); });
  // the site's own capture listeners are on elements, not the document, so this runs before any basket sees the tap
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-add]'); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (kept && !kept.isConnected) document.body.appendChild(kept);
    if (kept) { kept.classList.remove('nudge'); void kept.offsetWidth; kept.classList.add('nudge'); }
  }, true);
})();
