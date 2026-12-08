// kit piece: turn3d (8 Dec 2026). Needs kit/base.js first. How it works: kit/README.md.
// A flat product built in CSS 3D (front photo, optional back, edges made here) turns as the section scrolls past.
// data-t3-axis="y" (default) turns it like a card held up; "flat" lays it down and spins it like a board on a turntable.
// No generated clip needed (travel.js needs a 360 clip from turn360.py). Reduced motion: it rests at its first angle.
(() => {
  const R = Math.PI / 180;
  for (const sec of document.querySelectorAll('.turn3d')) {
    const obj = sec.querySelector('.t3-obj'); if (!obj) continue;
    const add = (cls, parent = obj) => { const e = document.createElement('i'); e.className = cls; e.setAttribute('aria-hidden', 'true'); parent.append(e); return e; };
    if (!obj.querySelector('.t3-back')) add('t3-face t3-back');
    const edges = { r: add('t3-face t3-edge t3-r'), b: add('t3-face t3-edge t3-b'), l: add('t3-face t3-edge t3-l'), t: add('t3-face t3-edge t3-t') };
    const front = obj.querySelector('.t3-front'), back = obj.querySelector('.t3-back');
    const shadow = sec.querySelector('.t3-shadow') || add('t3-shadow', obj.parentElement);
    const gloss = parseFloat(getComputedStyle(sec).getPropertyValue('--t3-gloss')) > 0;  // no gloss: its position is not set each frame
    const flat = sec.dataset.t3Axis === 'flat', turns = +sec.dataset.t3Turns || 1, start = +(sec.dataset.t3Start ?? (flat ? -18 : -24));
    // how much a face darkens when its outward direction is a degrees from the viewer
    const shade = (a, max = 0.6) => (max * (1 - Math.max(0, Math.cos(a * R)))).toFixed(3);
    // Safari can draw the back over the front even with backface-visibility hidden (8 Dec 2026, check-kit's iPhone
    // picture showed the name mirrored), so the face turned away is hidden here, only when it flips
    let facing = null;
    const face = (frontOn) => { if (frontOn === facing) return; facing = frontOn; front.style.visibility = frontOn ? '' : 'hidden'; back.style.visibility = frontOn ? 'hidden' : ''; };
    const pose = (p) => {
      const a = start + 360 * turns * p, lift = Math.sin(p * Math.PI);
      if (flat) {
        // lying down at 60 deg: the top is lit, the edge nearest the viewer (bottom) brightest
        obj.style.transform = `translateX(var(--t3-x)) scale(var(--t3-scale)) translateY(${(-18 * lift).toFixed(1)}px) rotateX(60deg) rotateZ(${a.toFixed(2)}deg)`;
        front.style.setProperty('--sh', '0'); face(true);
        for (const [k, base] of [['b', 0], ['r', 90], ['t', 180], ['l', 270]]) edges[k].style.setProperty('--sh', shade(base + a + 20, 0.55));
        if (gloss) front.style.setProperty('--gx', `${(50 + 40 * Math.sin(a * R)).toFixed(1)}%`);
      } else {
        obj.style.transform = `translateX(var(--t3-x)) scale(var(--t3-scale)) rotateX(${(10 * lift - 4).toFixed(2)}deg) rotateY(${a.toFixed(2)}deg)`;
        face(Math.cos(a * R) >= 0);
        front.style.setProperty('--sh', shade(a + 15)); back.style.setProperty('--sh', shade(a + 195));
        edges.r.style.setProperty('--sh', shade(a + 105)); edges.l.style.setProperty('--sh', shade(a - 75));
        edges.t.style.setProperty('--sh', '0.15'); edges.b.style.setProperty('--sh', '0.45');
        if (gloss) front.style.setProperty('--gx', `${(((a % 360) + 360) % 360 / 3.6).toFixed(1)}%`);
        shadow.style.setProperty('--sx', (0.25 + 0.75 * Math.abs(Math.cos(a * R))).toFixed(3));
      }
    };
    pose(0);
    if (kit.still) continue;
    // follows a smoothed scroll, so 100 px wheel steps turn it smoothly; the frame loop runs only while it catches up
    let cur = 0, raf = 0;
    const target = () => { const r = sec.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); };
    const tick = () => { const t = target(); cur += (t - cur) * 0.14; if (Math.abs(t - cur) < 0.0004) cur = t; pose(cur); raf = cur === t ? 0 : requestAnimationFrame(tick); };
    const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { addEventListener('scroll', go, { passive: true }); go(); } else removeEventListener('scroll', go); }).observe(sec);
  }
})();
