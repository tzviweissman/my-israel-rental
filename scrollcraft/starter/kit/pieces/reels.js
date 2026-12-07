// kit piece: reels (3as.7). Needs kit/base.js first. How it works: kit/README.md.
(() => {
  const { still, mouse, seen } = window.kit;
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
})();
