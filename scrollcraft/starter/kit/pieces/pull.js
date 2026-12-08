// kit piece: pull (8 Dec 2026). Needs kit/base.js first. How it works: kit/README.md.
// Things that lean toward the pointer (19 of 40 Awwwards winners have a custom pointer; the pull is what makes it felt).
//   <a class="btn" data-pull="0.35"><span data-pull-in>Order</span></a>   leans up to 0.35 of the way to the pointer
//       within data-pull-r px (default 90) of its edge; data-pull-in moves half as much again, so the words lead
//       the button; data-pull-tilt="8" also tips it up to 8 degrees.
//   <div data-pull-scene><img data-pull-depth="24"> <img data-pull-depth="-10"></div>   layers shift with the
//       pointer anywhere over the scene, up to that many px; opposite signs read as near and far.
// A mouse only, and never with less motion asked for. Every element goes back to rest when the pointer leaves.
(() => {
  const { still, mouse } = window.kit;
  if (still || !mouse) return;
  const items = [...document.querySelectorAll('[data-pull]')], scenes = [...document.querySelectorAll('[data-pull-scene]')];
  if (!items.length && !scenes.length) return;
  let x = -1e4, y = -1e4, on = false;
  const draw = () => {
    on = false;
    for (const el of items) {
      const r = el.getBoundingClientRect(), R = Number(el.dataset.pullR) || 90;
      const near = x > r.left - R && x < r.right + R && y > r.top - R && y < r.bottom + R;
      const s = Number(el.dataset.pull) || .35, dx = near ? (x - (r.left + r.width / 2)) * s : 0, dy = near ? (y - (r.top + r.height / 2)) * s : 0;
      const tilt = Number(el.dataset.pullTilt) || 0;
      el.style.transform = near ? `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)${tilt ? ` rotateX(${(-dy / r.height * tilt).toFixed(2)}deg) rotateY(${(dx / r.width * tilt).toFixed(2)}deg)` : ''}` : '';
      for (const c of el.querySelectorAll('[data-pull-in]')) c.style.transform = near ? `translate(${(dx * .5).toFixed(1)}px,${(dy * .5).toFixed(1)}px)` : '';
    }
    for (const sc of scenes) {
      const r = sc.getBoundingClientRect(), inside = x > r.left && x < r.right && y > r.top && y < r.bottom;
      const fx = inside ? (x - r.left) / r.width - .5 : 0, fy = inside ? (y - r.top) / r.height - .5 : 0;
      for (const l of sc.querySelectorAll('[data-pull-depth]')) { const d = Number(l.dataset.pullDepth) || 0;
        l.style.translate = inside ? `${(fx * d * 2).toFixed(1)}px ${(fy * d * 2).toFixed(1)}px` : ''; }
    }
  };
  const ask = () => { if (!on) { on = true; requestAnimationFrame(draw); } };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; x = e.clientX; y = e.clientY; ask(); }, { passive: true });
  document.addEventListener('pointerleave', () => { x = y = -1e4; ask(); });
  addEventListener('scroll', ask, { passive: true });
})();
