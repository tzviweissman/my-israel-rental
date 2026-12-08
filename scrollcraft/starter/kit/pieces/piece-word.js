// piece-word: a word drawn in the business's own product pieces, packed close, each with its own soft shadow (lifted
// from Boxed Israel's treatWord, 8 Dec 2026, where her name was spelled in her own treats). Needs base.js.
//   kit.pieceWord(host, word, {full})  draws into host's canvas.pw (made if missing). full: the host's whole width,
//     else 48% of it on a laptop. host data-src="a.webp,b.webp": the pieces (cut-outs with a clear ground), used in
//     turn; data-font="900 {s}px Urbanist": the face; data-max="190": the largest letter size in px. A new word
//     settles in left to right over about half a second; the first word and reduced motion are drawn at once.
//   kit.pieceWordPair(left, right, word)  the word cut in two (first half the longer), each half in its own host,
//     at ONE letter size: each host is sized by its letter count, then the taller canvas is scaled to the shorter.
//     Boxed Israel needed four tries by hand to stop SAV and TA coming out at two sizes. Place the two hosts yourself
//     (the gap between them is where the product drops in).
(function () {
  const cache = {};
  const load = (srcs) => cache[srcs] ||= Promise.all(srcs.split(',').map((u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u.trim(); })));
  async function pieceWord(host, word, opt = {}) {
    const srcs = host.dataset.src || '', FONT = host.dataset.font || '900 {s}px Urbanist', font = (s) => FONT.replace('{s}', s);
    const im = (await load(srcs)).filter(Boolean); if (!im.length) return;
    await document.fonts.load(font(200));
    let c = host.querySelector('canvas.pw'), first = false;
    if (!c) { first = true; c = document.createElement('canvas'); c.className = 'pw'; c.setAttribute('aria-hidden', 'true'); host.prepend(c); }
    const changed = !first && c.dataset.w && c.dataset.w !== word; c.dataset.w = word;
    const lap = innerWidth > 1024, Wc = Math.floor(opt.full ? host.clientWidth : lap ? Math.min(620, host.clientWidth * 0.48) : host.clientWidth - 40);
    let fs = Math.min(+host.dataset.max || (lap ? 190 : 150), Wc * 1.42 / Math.max(3, word.length));
    const o = document.createElement('canvas'), g = o.getContext('2d'); o.width = Wc; o.height = 400;
    g.font = font(fs); g.letterSpacing = fs * 0.08 + 'px'; const tw = g.measureText(word).width; if (tw > Wc * 0.84) fs *= Wc * 0.84 / tw;
    // pad: room above the top row, and Hc room under the line for a round S or O, so no piece is cut flat
    const Hc = Math.ceil(fs * 0.9), D = Math.min(2, devicePixelRatio || 1), st = Math.max(8, fs / 13), pad = Math.ceil(st * 1.2);
    c.width = Wc * D; c.height = (Hc + pad) * D; c.style.width = Wc + 'px'; c.style.height = Hc + pad + 'px';
    o.height = Hc; g.font = font(fs); g.letterSpacing = fs * 0.08 + 'px'; g.lineWidth = fs * 0.07; g.lineJoin = 'round';
    g.fillText(word, fs * 0.1, fs * 0.74); g.strokeText(word, fs * 0.1, fs * 0.74);   // fattened, so a T's stem holds pieces too
    const d = g.getImageData(0, 0, Wc, Hc).data, x = c.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0);
    const s2 = Math.round(st * 1.55), spr = im.map((m) => { const q = document.createElement('canvas'); q.width = q.height = Math.ceil(s2 * 1.5 * D); const z = q.getContext('2d'); z.scale(D, D);
      z.shadowColor = 'rgba(30,40,40,.45)'; z.shadowBlur = s2 * 0.18; z.shadowOffsetX = s2 * 0.06; z.shadowOffsetY = s2 * 0.12; z.drawImage(m, s2 * 0.25, s2 * 0.25, s2, s2); return q; });
    const P = []; let k = 0;
    for (let y = 0; y < Hc; y += st) for (let X = (Math.round(y / st) % 2) * st / 2; X < Wc; X += st) {
      if (d[(Math.round(y) * Wc + Math.round(X)) * 4 + 3] < 128) continue;
      k = (k * 5 + 3) % spr.length; P.push([X, y, spr[k], ((X * 13 + y * 7) % 11 - 5) / 30]);
    }
    const paint = (t) => { x.clearRect(0, 0, Wc, Hc + pad); for (const [X, y, q, a] of P) {
      const u = t === null ? 1 : Math.max(0, Math.min(1, (t - X / Wc * 300) / 260)); if (u <= 0) continue; const e = 1 - Math.pow(1 - u, 3), sc = 0.7 + 0.3 * e;
      x.save(); x.globalAlpha = e; x.translate(X, y + pad - (1 - e) * st * 0.8); x.rotate(a); x.drawImage(q, -s2 * 0.75 * sc, -s2 * 0.75 * sc, s2 * 1.5 * sc, s2 * 1.5 * sc); x.restore(); } };
    if (!changed || kit.still) { paint(null); return; }
    const t0 = performance.now(), step = () => { const t = performance.now() - t0; paint(t); if (t < 600) requestAnimationFrame(step); else paint(null); }; requestAnimationFrame(step);
  }
  async function pieceWordPair(left, right, word) {
    const k = Math.ceil(word.length / 2), parts = [word.slice(0, k), word.slice(k)], hosts = [left, right];
    // the same letter size asked of both: each host as wide as its own letters need at that size
    const fs = Math.floor(Math.min(+left.dataset.max || 300, left.clientWidth * 1.42 / Math.max(3, k)));
    hosts.forEach((h, i) => { h.dataset.max = fs; h.style.width = Math.ceil(fs * Math.max(3, parts[i].length) / 1.42) + 'px'; h.querySelector('canvas.pw')?.remove(); });
    await Promise.all(hosts.map((h, i) => pieceWord(h, parts[i], { full: true })));
    // a half the fit rule still drew larger is scaled down to the other's height (the left one keeps its right edge)
    const cs = hosts.map((h) => h.querySelector('canvas.pw')).filter(Boolean); if (cs.length < 2) return;
    const hs = cs.map((c) => parseFloat(c.style.height)), t = Math.min(...hs);
    cs.forEach((c, i) => { if (hs[i] <= t) return; const w = parseFloat(c.style.width), nw = w * t / hs[i]; if (i === 0) c.style.marginLeft = w - nw + 'px'; c.style.width = nw + 'px'; c.style.height = t + 'px'; });
  }
  kit.pieceWord = pieceWord; kit.pieceWordPair = pieceWordPair;
})();
