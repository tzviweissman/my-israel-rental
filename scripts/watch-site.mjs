#!/usr/bin/env node
/**
 * Watch a website the way a visitor does, and measure what moves (Tzvi, 27 Nov 2026: "take a closer look at these
 * sites ... how they show the opening screen and what happens throughout the screen if things follow along", then
 * "make a video watching skill"). For each site, at 1280x800:
 *   <name>/run.webm      a video: 8 s of the opening untouched, the mouse drawing a slow circle, then a slow wheel
 *                        scroll to the bottom
 *   <name>-opening.jpg   the opening, two frames a second for 8 s, each stamped with its time
 *   <name>-mouse.jpg     the mouse circle: does anything follow the pointer?
 *   <name>-scroll.jpg    the scroll, one frame a second
 *   <name>/motion.json   every big element's place, opacity, scale and mask at each scroll step
 *   pointer (in summary.json, laptop only; added 8 Dec 2026 after the Awwwards study could not say which sites pull
 *                        toward the mouse): what FOLLOWS the pointer (stays near it as it circles), what REACTS to it
 *                        (moves while the page is still and the mouse moves; tilt, parallax), and which buttons or links
 *                        are MAGNETIC (lean toward a pointer hovering inside them). Things that move by themselves with
 *                        the mouse still are left out.
 *   summary.json         per site, measured against the page's own movement: what FOLLOWS (stays on screen while the
 *                        page moves: pinned, sticky, fixed), what moves at its OWN SPEED (parallax), what slides
 *                        SIDEWAYS, FADES, GROWS or UNMASKS as you scroll
 * Works on smooth-scroll sites (Lenis and the like): the page's movement is read from where most elements went, not
 * from scrollY. A "FULL-SCREEN" follower is a layer (a pinned film, a background, a curtain or grain); look at the
 * scroll sheet to tell which. For a single moment's movement, run scripts/video-frames.mjs on run.webm with --burst.
 *
 * summary.json also has pinnedByPixels: the top, bottom or side strip that stays the same in the picture while the
 * page scrolls, which finds what the page's code does not show (an ad bar from another site, an embedded frame, a
 * canvas; a menu bar or cookie bar shows here too, so look at the scroll sheet). With --fps 60, <name>/fast.mp4 holds
 * every repaint Chrome made, joined at 60 a second, and summary.json says the rate it really reached (as agent-browser
 * records; a page that repaints slower records slower). Run video-frames.mjs --burst on fast.mp4 for one movement.
 *
 *   node scripts/watch-site.mjs <outdir> <url> [more urls] [--fps 60] [--phone]
 *   --phone: as a phone (390 x 844, touch, a phone's user agent): no mouse circle, the page scrolled a finger's swipe
 *   at a time (1 Dec 2026: Homespread's travelling loaf and story act ran on laptops only and no recording showed it)
 *   node scripts/watch-site.mjs <outdir> --list <file of "name url" lines> [--fps 60]
 */
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Imported (for pinnedStrips) it reads no arguments and makes no folder; only a run from the command line does.
const IS_MAIN = !!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
// --fps 60 (or --fps=60, or --fps alone for 60): also capture every repaint through Chrome's screencast (what
// agent-browser records at up to 60 a second; Playwright's own video is about 25), written as <name>/fast.mp4 with the
// rate measured, for fast movements. Roughly 150 KB a frame on disk while it runs, removed once fast.mp4 is made.
const argv = IS_MAIN ? process.argv.slice(2) : [];
let FAST = 0;
for (let i = 0; i < argv.length; i++) {
  const m = /^--fps(?:=(\d+))?$/.exec(argv[i]); if (!m) continue;
  const next = !m[1] && /^\d+$/.test(argv[i + 1] || '') ? argv[i + 1] : null;
  FAST = Math.min(60, Math.max(1, Number(m[1] || next) || 60));
  argv.splice(i, next ? 2 : 1); break;
}
const PHONE = argv.includes('--phone'); if (PHONE) argv.splice(argv.indexOf('--phone'), 1);
const [outArg, ...rest] = argv;
if (IS_MAIN && (!outArg || !rest.length)) { console.error('usage: node scripts/watch-site.mjs <outdir> <url> [more] | --list <file> [--fps 60]'); process.exit(2); }
const outDir = IS_MAIN ? path.resolve(outArg) : '';
const nameOf = (u) => { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname).replace(/\W+/g, '-').replace(/-+$/, ''); };
const sites = !IS_MAIN ? [] : rest[0] === '--list'
  ? fs.readFileSync(rest[1], 'utf8').trim().split(/\r?\n/).map((l) => l.trim().split(/\s+/))
  : rest.map((u) => [nameOf(u), u]);
if (IS_MAIN) fs.mkdirSync(outDir, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 mir-check';
const UA_PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 mir-check';

// in the page: the big boxes, media, headings and fixed or sticky things on screen now
const SAMPLE = () => {
  if (!window.__mk) { window.__mk = new Map(); window.__n = 0; }
  const out = [], vw = innerWidth, vh = innerHeight;
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 30 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
    const s = getComputedStyle(el), tag = el.tagName;
    const media = /^(IMG|VIDEO|CANVAS|SVG|PICTURE)$/.test(tag), head = /^H[1-3]$/.test(tag), pos = s.position;
    if (!(media || head || r.width * r.height > 0.03 * vw * vh || pos === 'fixed' || pos === 'sticky')) continue;
    if (!window.__mk.has(el)) window.__mk.set(el, ++window.__n);
    out.push({ id: window.__mk.get(el), tag, pos, cls: (typeof el.className === 'string' ? el.className : '').slice(0, 40),
      txt: (head ? el.textContent : (el.alt || el.getAttribute('aria-label') || '')).trim().replace(/\s+/g, ' ').slice(0, 50),
      t: Math.round(r.top), l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height),
      op: +s.opacity, tf: s.transform === 'none' ? null : s.transform, clip: s.clipPath !== 'none' ? s.clipPath.slice(0, 40) : '' });
  }
  return { y: scrollY, els: out };
};

// in the page: every element on screen bigger than 12 px, its box and a short name, for the pointer probe
const PSNAP = () => {
  if (!window.__pk) { window.__pk = new WeakMap(); window.__pn = 0; }
  const o = {};
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width < 12 || r.height < 12 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    if (!window.__pk.has(el)) window.__pk.set(el, ++window.__pn);
    const btn = /^(A|BUTTON)$/.test(el.tagName) || el.getAttribute('role') === 'button';
    const cls = typeof el.className === 'string' ? el.className.trim().split(/s+/)[0] : '';
    o[window.__pk.get(el)] = [r.left + r.width / 2, r.top + r.height / 2, Math.round(r.width), Math.round(r.height),
      el.tagName.toLowerCase() + (cls ? '.' + cls.slice(0, 30) : '') + (btn ? ` "${el.textContent.trim().replace(/s+/g, ' ').slice(0, 24)}"` : ''), btn];
  }
  return { y: scrollY, o };
};
const shift = (a, b, id) => (a.o[id] && b.o[id]) ? [b.o[id][0] - a.o[id][0], b.o[id][1] - a.o[id][1]] : [0, 0];
const movedBy = (a, b, id, min = 3) => { const [dx, dy] = shift(a, b, id); return Math.abs(dx) >= min || Math.abs(dy) >= min; };
// The mouse circles the page held still, then hovers inside up to 10 buttons and links. ponytail: 250 ms after each
// stop, so an effect slower than that to start is missed, and only the first screen is probed.
export async function pointerProbe(p) {
  const res = { follows: new Set(), reacts: new Set(), magnetic: new Set() };
  await p.mouse.move(640, 400); await p.waitForTimeout(500);
  const a = await p.evaluate(PSNAP); await p.waitForTimeout(700); const b = await p.evaluate(PSNAP);
  const self = new Set(Object.keys(b.o).filter((id) => movedBy(a, b, id, 2)));   // moves with the mouse still: not the pointer's doing
  const near = {}, moves = {}; let prev = b;
  for (let k = 1; k <= 40; k++) {
    const x = 640 + 300 * Math.cos(k / 40 * 2 * Math.PI), y = 400 + 200 * Math.sin(k / 40 * 2 * Math.PI);
    await p.mouse.move(x, y); await p.waitForTimeout(40);
    if (k % 10) continue;
    await p.waitForTimeout(250);
    const s = await p.evaluate(PSNAP);
    if (Math.abs(s.y - prev.y) < 2) for (const id in s.o) {
      if (self.has(id) || !movedBy(prev, s, id)) continue;
      moves[id] = (moves[id] || 0) + 1;
      const [cx, cy, w, h] = s.o[id];
      if (w < 300 && h < 300 && Math.hypot(cx - x, cy - y) < 90) near[id] = (near[id] || 0) + 1;
    }
    prev = s;
  }
  for (const id in near) if (near[id] >= 3) res.follows.add(prev.o[id][4]);
  for (const id in moves) if (moves[id] >= 2 && !(near[id] >= 3) && prev.o[id]) res.reacts.add(prev.o[id][4]);
  // magnetic: from just outside a button to inside its top right, the button (or something in it) moves toward the pointer
  await p.mouse.move(640, 400); await p.waitForTimeout(400);
  const now = await p.evaluate(PSNAP);
  const btns = Object.keys(now.o).filter((id) => now.o[id][5] && !self.has(id) && now.o[id][2] < 400 && now.o[id][3] < 200
    && now.o[id][0] > 40 && now.o[id][0] < 1240 && now.o[id][1] > 30 && now.o[id][1] < 770).slice(0, 10);
  for (const id of btns) {
    const [cx, cy, w, h, name] = now.o[id];
    await p.mouse.move(cx - w / 2 - 50, cy, { steps: 4 }); await p.waitForTimeout(350);
    const out = await p.evaluate(PSNAP);
    await p.mouse.move(cx + w * 0.35, cy - h * 0.3, { steps: 6 }); await p.waitForTimeout(400);
    const inn = await p.evaluate(PSNAP);
    if (Math.abs(inn.y - out.y) > 1) break;   // the page scrolled: stop here
    // the button and what sits inside its box
    const inside = Object.keys(out.o).filter((j) => { const q = out.o[j]; return Math.abs(q[0] - cx) < w / 2 && Math.abs(q[1] - cy) < h / 2; });
    if ([id, ...inside].some((j) => { const [dx, dy] = shift(out, inn, j); return dx >= 2 && dy <= 0; })) res.magnetic.add(name);
  }
  const lists = Object.fromEntries(Object.entries(res).map(([k, v]) => [k, [...v].slice(0, 8)]));
  return { ...lists, counts: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.size])) };
}

const label = (e) => `${e.tag.toLowerCase()}${e.cls ? '.' + e.cls.split(' ')[0] : ''}${e.txt ? ' "' + e.txt.slice(0, 30) + '"' : ''}`;
const scaleOf = (tf) => { const m = tf && tf.match(/matrix\(([^)]+)\)/); if (!m) return 1; const v = m[1].split(',').map(Number); return Math.hypot(v[0], v[1]); };
export function analyse(j) {
  const S = (j.samples || []).slice(1);   // the first sample is the opening, before the mouse and the scroll
  const track = new Map();
  let scrolled = 0, steps = 0;
  for (let i = 1; i < S.length; i++) {
    const prev = new Map(S[i - 1].els.map((e) => [e.id, e]));
    // the page's own move this step: the commonest top change of elements seen in both samples
    const d = {};
    for (const e of S[i].els) { const p = prev.get(e.id); if (p && p.pos !== 'fixed') { const k = Math.round((e.t - p.t) / 10) * 10; d[k] = (d[k] || 0) + 1; } }
    const shift = +(Object.entries(d).sort((a, b) => b[1] - a[1])[0] || [0])[0];
    if (shift > -40) continue;   // the page did not move this step
    scrolled += -shift; steps++;
    for (const e of S[i].els) { const p = prev.get(e.id); if (!p) continue;
      if (!track.has(e.id)) track.set(e.id, []);
      track.get(e.id).push({ shift, dt: e.t - p.t, dl: e.l - p.l, dop: e.op - p.op, dsc: scaleOf(e.tf) - scaleOf(p.tf), dclip: e.clip !== p.clip, e }); }
  }
  const res = { follows: [], ownSpeed: [], sideways: [], fades: [], grows: [], unmask: [] };
  for (const t of track.values()) {
    const e = t[t.length - 1].e;
    if (e.op < 0.1) continue;   // invisible
    const layer = (e.pos === 'fixed' || e.pos === 'absolute') && e.w >= 1200 && e.h >= 760;
    const bar = e.t < 110 && e.h < 140;   // the menu bar
    const still = t.filter((x) => Math.abs(x.dt) < 12).length;
    if (still >= 3 && !bar && e.w * e.h > 0.04 * 1280 * 800) res.follows.push(`${layer ? 'FULL-SCREEN ' : ''}${label(e)} (${e.pos}, stays ${still} of ${t.length} steps, ${e.w}x${e.h})`);
    const odd = t.filter((x) => Math.abs(x.dt) >= 12).map((x) => x.dt / x.shift).filter((r) => (r > 0.15 && r < 0.85) || r > 1.15);
    if (odd.length >= 3) res.ownSpeed.push(`${label(e)} (moves ${(odd.reduce((a, b) => a + b, 0) / odd.length).toFixed(2)}x the scroll)`);
    if (t.filter((x) => Math.abs(x.dl) > 30).length >= 2) res.sideways.push(`${label(e)} (${t.reduce((a, x) => a + x.dl, 0)} px sideways)`);
    if (t.some((x) => Math.abs(x.dop) > 0.15)) res.fades.push(label(e));
    if (t.filter((x) => Math.abs(x.dsc) > 0.03).length >= 2) res.grows.push(`${label(e)} (scale ${scaleOf(t[0].e.tf).toFixed(2)} to ${scaleOf(e.tf).toFixed(2)})`);
    if (t.filter((x) => x.dclip).length >= 2) res.unmask.push(label(e));
  }
  const fixed = [...new Set(S.flatMap((s) => s.els.filter((e) => e.pos === 'fixed' && !(e.t < 110 && e.h < 140)).map(label)))];
  return { url: j.url, scrolledPx: scrolled, steps, fixedBig: fixed.slice(0, 6), ...Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.slice(0, 8)])),
    counts: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.length])) };
}

const FONTS = 'C:/Windows/Fonts';   // ffmpeg runs from here so drawtext finds arial.ttf without a fontconfig file
const stamp = "drawtext=fontfile=arial.ttf:text='%{pts\\:hms}':x=8:y=8:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=4";
function sheets(name, dir, marks) {
  const v = path.join(dir, 'run.webm'); if (!fs.existsSync(v)) return;
  const m = Object.fromEntries(marks.map(([t, s]) => [s.split(' after')[0], +t]));
  const t0 = m.loaded ?? 0, tm = m['mouse circle done'] ?? t0 + 10, te = m['scroll done'] ?? tm + 30;
  const part = (from, len, fps, cols, file) => { const n = Math.max(1, Math.ceil(len * fps));
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(from), '-t', String(len), '-i', v, '-vf', `fps=${fps},${stamp},scale=400:-2,tile=${cols}x${Math.ceil(n / cols)}:padding=6:color=0x1e1e1e`, '-frames:v', '1', path.join(outDir, file)], { cwd: fs.existsSync(FONTS) ? FONTS : dir }); };
  part(t0, 8, 2, 4, `${name}-opening.jpg`);
  part(t0 + 8, Math.max(1, tm - t0 - 8), 2, 5, `${name}-mouse.jpg`);
  part(tm, Math.min(60, Math.max(2, te - tm)), 1, 5, `${name}-scroll.jpg`);
}

// What stays put, read from the pictures, not the page's code (28 Nov 2026): an ad bar from another site, an embedded
// frame or a canvas never shows in SAMPLE, so on lapa.ninja a bar pinned to the bottom all the way down was missed.
// The scroll part of run.webm at 4 frames a second, as a 256x160 grey copy, cut into 8x8 squares. A step counts only
// when the page really scrolled: the middle of the new frame matches the old one shifted up by some rows far better
// than unshifted (a playing film on a still page does not count). A square stays when it has something drawn in it
// (not a flat ground, which looks the same wherever the page is) and is unchanged in most of those steps. Nearby
// squares are joined (a gap of one, so an ad whose middle animates is one group), and each group is reported by its
// bounding box in screen pixels. Hints, like the rest: a long vertical rule or a repeating pattern can also look still.
export function pinnedStrips(frames, w = 256, h = 160, W = 1280, H = 800) {
  const C = 8, gw = w / C, gh = h / C;
  const cell = (f, cx, cy) => { let s = 0, mn = 255, mx = 0; for (let y = cy * C; y < cy * C + C; y++) for (let x = cx * C; x < cx * C + C; x++) { const v = f[y * w + x]; s += v; if (v < mn) mn = v; if (v > mx) mx = v; } return { mean: s / (C * C), range: mx - mn }; };
  const diff = (a, b, x0, x1, y0, y1) => { let s = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) s += Math.abs(a[y * w + x] - b[y * w + x]); return s / ((x1 - x0) * (y1 - y0)); };
  const x0m = Math.round(w * 0.2), x1m = Math.round(w * 0.8), y0m = Math.round(h * 0.3), y1m = Math.round(h * 0.6);
  const shifted = (a, b, k) => { let s = 0; for (let y = y0m; y < y1m; y++) for (let x = x0m; x < x1m; x++) s += Math.abs(a[(y + k) * w + x] - b[y * w + x]); return s / ((x1m - x0m) * (y1m - y0m)); };
  const scrolled = (a, b) => {   // did the page content move up between a and b?
    const d0 = diff(a, b, x0m, x1m, y0m, y1m); if (d0 < 5) return false;
    let best = Infinity; for (let k = 1; k <= Math.round(h * 0.35); k++) best = Math.min(best, shifted(a, b, k));
    return best < d0 * 0.5;
  };
  const stays = new Array(gw * gh).fill(0);
  let moved = 0;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    if (!scrolled(a, b)) continue;
    moved++;
    for (let cy = 0; cy < gh; cy++) for (let cx = 0; cx < gw; cx++) {
      const cb = cell(b, cx, cy);
      if (cb.range > 24 && diff(a, b, cx * C, cx * C + C, cy * C, cy * C + C) < 2) stays[cy * gw + cx]++;
    }
  }
  if (moved < 3) return [`not read: the page scrolled in only ${moved} of ${Math.max(0, frames.length - 1)} steps (blocked, a gate, or a page that moves by itself)`];
  const on = stays.map((n) => n >= 3 && n >= 0.6 * moved), seen = new Array(on.length).fill(false), out = [];
  for (let k = 0; k < on.length; k++) {
    if (!on[k] || seen[k]) continue;
    let x0 = gw, x1 = 0, y0 = gh, y1 = 0, n = 0; const q = [k]; seen[k] = true;
    while (q.length) { const c = q.pop(), cx = c % gw, cy = (c / gw) | 0; n++; x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = cx + dx, ny = cy + dy, nk = ny * gw + nx;   // a gap of one square (an animating part) still joins
        if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && on[nk] && !seen[nk]) { seen[nk] = true; q.push(nk); } } }
    if (n < 3) continue;
    const sx = W / gw, sy = H / gh, box = { x: Math.round(x0 * sx), y: Math.round(y0 * sy), w: Math.round((x1 - x0 + 1) * sx), h: Math.round((y1 - y0 + 1) * sy) };
    const where = box.y + box.h / 2 < H * 0.25 ? 'top' : box.y + box.h / 2 > H * 0.75 ? 'bottom' : 'middle';
    out.push({ where, ...box, squares: n });
  }
  return out.sort((a, b) => b.squares - a.squares).slice(0, 6)
    .map((b) => `${b.w}x${b.h} at the ${b.where} (x ${b.x}, y ${b.y}) stays while the page scrolls (${moved} moves read)`);
}
function framesOf(video, from, len, w = 256, h = 160) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(from), '-t', String(len), '-i', video, '-vf', `fps=4,scale=${w}:${h},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
  const buf = r.stdout || Buffer.alloc(0), n = Math.floor(buf.length / (w * h));
  return Array.from({ length: n }, (_, i) => buf.subarray(i * w * h, (i + 1) * w * h));
}

// Every repaint, as Chrome paints it (Page.startScreencast sends a frame per repaint, acknowledged one by one), saved
// as it arrives so a long run never fills memory, then joined at FAST frames a second with each frame held until
// the next one came. The rate actually reached is reported: a page that repaints slower records slower.
async function startFast(ctx, p, dir) {
  const fdir = path.join(dir, 'fast'); fs.rmSync(fdir, { recursive: true, force: true }); fs.mkdirSync(fdir);
  const cdp = await ctx.newCDPSession(p), times = [];
  let stopped = false;   // frames already on their way when the screencast stops are dropped, not written to a removed folder
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    if (stopped) return;
    fs.writeFileSync(path.join(fdir, `f${String(times.length).padStart(6, '0')}.jpg`), Buffer.from(data, 'base64'));
    times.push(metadata.timestamp);
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 1280, maxHeight: 800, everyNthFrame: 1 });
  return { async stop() {
    stopped = true;
    await cdp.send('Page.stopScreencast').catch(() => {});
    if (times.length < 2) { fs.rmSync(fdir, { recursive: true, force: true }); return { frames: times.length, error: 'fewer than two frames came' }; }
    const name = (i) => `f${String(i).padStart(6, '0')}.jpg`;
    // the concat reader uses a duration only when another file follows, so the last frame is listed twice
    const list = times.map((t, i) => `file '${name(i)}'\nduration ${Math.max(0.001, (times[i + 1] ?? t + 1 / FAST) - t).toFixed(4)}`).join('\n') + `\nfile '${name(times.length - 1)}'`;
    fs.writeFileSync(path.join(fdir, 'list.txt'), `ffconcat version 1.0\n${list}\n`);
    const out = path.join(dir, 'fast.mp4');
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-vf', `fps=${FAST},scale=trunc(iw/2)*2:trunc(ih/2)*2`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', out], { cwd: fdir, encoding: 'utf8' });
    const secs = times[times.length - 1] - times[0];
    // the busiest second: how close a moving moment came to the asked rate
    let peak = 0; for (let i = 0, j = 0; i < times.length; i++) { while (times[i] - times[j] > 1) j++; peak = Math.max(peak, i - j + 1); }
    fs.rmSync(fdir, { recursive: true, force: true });
    const made = r.status === 0 && fs.existsSync(out);
    return { frames: times.length, seconds: +secs.toFixed(1), averageFps: +(times.length / Math.max(secs, 0.001)).toFixed(1), peakFps: peak,
      ...(made ? { file: 'fast.mp4' } : { error: `ffmpeg did not make fast.mp4: ${(r.stderr || r.error?.message || '').trim().slice(0, 160)}` }) };
  } };
}

const summary = {};
async function one(b, [name, url]) {
  const dir = path.join(outDir, name); fs.mkdirSync(dir, { recursive: true });
  const vp = PHONE ? { width: 390, height: 844 } : { width: 1280, height: 800 };
  const ctx = await b.newContext({ viewport: vp, userAgent: PHONE ? UA_PHONE : UA, recordVideo: { dir, size: vp }, ...(PHONE ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const p = await ctx.newPage();
  const log = { name, url, marks: [] }, t0 = Date.now(), samples = [];
  let fast = null;
  const mark = (m) => log.marks.push([((Date.now() - t0) / 1000).toFixed(1), m]);
  try {
    if (FAST) fast = await startFast(ctx, p, dir);   // inside the try: a failed screencast ends this site, not the run
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    mark('loaded');
    await p.waitForTimeout(8000);
    mark('opening done');
    samples.push(await p.evaluate(SAMPLE));
    // accept a cookie bar so it does not cover the scroll
    await p.evaluate(() => { for (const el of document.querySelectorAll('button, a')) { if (/^(accept|accept all|agree|ok|got it|allow all|i agree|accept cookies)$/i.test(el.textContent.trim())) { el.click(); break; } } }).catch(() => {});
    if (!PHONE) try { log.pointer = await pointerProbe(p); } catch (e) { log.pointer = { error: e.message.slice(0, 120) }; }
    if (!PHONE) for (let a = 0; a <= 40; a++) { await p.mouse.move(640 + 300 * Math.cos(a / 40 * 2 * Math.PI), 400 + 200 * Math.sin(a / 40 * 2 * Math.PI)); await p.waitForTimeout(40); }
    mark('mouse circle done');
    if (!PHONE) await p.mouse.move(640, 400);
    let same = 0, last = '';
    for (let i = 0; i < 70; i++) {
      // a phone has no wheel: a swipe moves the page about half a screen, smoothly
      if (PHONE) { await p.evaluate(() => scrollBy({ top: innerHeight * .5, behavior: 'smooth' })); await p.waitForTimeout(450); }
      else for (let k = 0; k < 4; k++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(90); }
      await p.waitForTimeout(250);
      const s = await p.evaluate(SAMPLE);
      samples.push(s);
      const sig = s.y + ':' + s.els.slice(0, 12).map((e) => e.t).join(',');
      if (sig === last) { if (++same >= 3) break; } else same = 0;
      last = sig;
    }
    mark(`scroll done after ${samples.length - 1} steps`);
  } catch (e) { log.error = e.message.slice(0, 120); }
  log.samples = samples;
  if (fast) log.fast = await fast.stop();
  await ctx.close();
  const vid = fs.readdirSync(dir).find((f) => f.endsWith('.webm') && f !== 'run.webm');
  if (vid) fs.renameSync(path.join(dir, vid), path.join(dir, 'run.webm'));
  fs.writeFileSync(path.join(dir, 'motion.json'), JSON.stringify(log));
  sheets(name, dir, log.marks);
  summary[name] = analyse(log);
  const m = Object.fromEntries(log.marks.map(([t, s]) => [s.split(' after')[0], +t]));
  const tm = m['mouse circle done'], te = m['scroll done'];
  summary[name].pinnedByPixels = tm && te && fs.existsSync(path.join(dir, 'run.webm')) ? pinnedStrips(framesOf(path.join(dir, 'run.webm'), tm, te - tm)) : [];
  if (log.fast) summary[name].fast = log.fast;
  if (log.pointer) summary[name].pointer = log.pointer;
  const c = summary[name].counts;
  console.log(`${name}: ${log.error || 'ok'}, ${Math.max(0, samples.length - 1)} scroll steps; follows ${c.follows}, own speed ${c.ownSpeed}, sideways ${c.sideways}, fades ${c.fades}, grows ${c.grows}, unmasks ${c.unmask}; pinned by pixels: ${summary[name].pinnedByPixels.join('; ') || 'none'}${!log.pointer ? '' : log.pointer.error ? `; pointer: ${log.pointer.error}` : `; pointer: follows ${log.pointer.counts.follows}, reacts ${log.pointer.counts.reacts}, magnetic ${log.pointer.counts.magnetic}`}${!log.fast ? '' : log.fast.error ? `; fast: ${log.fast.error}` : `; fast: ${log.fast.frames} frames, ${log.fast.averageFps} a second on average, ${log.fast.peakFps} at the busiest`}`);
}

if (IS_MAIN) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const q = [...sites];
  await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(b, q.shift()); }));
  await b.close();
  fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 1));
  console.log('summary:', path.join(outDir, 'summary.json'));
}
