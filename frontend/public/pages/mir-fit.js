/*
 * Keeps what an owner moved or enlarged in the page editor inside a phone screen (Tzvi, 8 Dec 2026: "when they add
 * something on laptop we should try to make it fit on phone like lovable does"). Hadassah Prys dragged a heading on
 * the laptop view; with no phone move of its own the laptop move held on phones and the page scrolled 62 px sideways.
 *
 * Loaded by frontend/server.js on a live page with editor moves, and always in the editor. Below 768 px, each
 * element with a translate or scale that sticks out past the screen's edge is made narrower if it is too wide, then
 * slid back inside. Nothing else is touched, and nothing runs on a laptop. mir-editor.js also writes a phone version
 * of each new laptop move (fitPhone there); this is the guard for older moves and for what that guess gets wrong.
 */
(function () {
  'use strict';
  var PAD = 8, queued = false;
  function fit() {
    queued = false;
    var done = document.querySelectorAll('[data-mir-fit]');
    for (var i = 0; i < done.length; i++) {
      done[i].style.removeProperty('translate'); done[i].style.removeProperty('scale'); done[i].removeAttribute('data-mir-fit');
    }
    if (window.innerWidth >= 768) return;
    var W = document.documentElement.clientWidth, els = document.querySelectorAll('[data-mir-key]');
    for (var j = 0; j < els.length; j++) {
      var el = els[j], cs = getComputedStyle(el);
      if (cs.translate === 'none' && cs.scale === 'none') continue;
      var r = el.getBoundingClientRect();
      if (!r.width || (r.left >= 0 && r.right <= W)) continue;
      var t = cs.translate === 'none' ? ['0px', '0px'] : cs.translate.split(' ');
      var x = parseFloat(t[0]) || 0, y = t[1] || '0px';
      if (r.width > W - 2 * PAD) {
        var s = cs.scale === 'none' ? 1 : parseFloat(cs.scale) || 1;
        el.style.setProperty('scale', String(Math.round(s * (W - 2 * PAD) / r.width * 1000) / 1000), 'important');
        r = el.getBoundingClientRect();
      }
      var dx = r.left < PAD ? PAD - r.left : r.right > W - PAD ? W - PAD - r.right : 0;
      el.style.setProperty('translate', Math.round(x + dx) + 'px ' + y, 'important');
      el.setAttribute('data-mir-fit', '');
    }
  }
  function later() { if (!queued) { queued = true; requestAnimationFrame(fit); } }
  later();
  window.addEventListener('load', later);
  window.addEventListener('resize', later);
  // A gallery or a list filled in after load changes the page's height; the editor rewrites #mir-edits as the owner drags.
  if (window.ResizeObserver) new ResizeObserver(later).observe(document.body || document.documentElement);
  new MutationObserver(later).observe(document.head, { childList: true, subtree: true, characterData: true });
})();
