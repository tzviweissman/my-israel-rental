#!/usr/bin/env node
/**
 * Records a hand-over on a page (one picture becoming another, a box opening, items appearing) and reads it frame by
 * frame, so a double image or a jump is caught before Tzvi sees it (Boxed Israel, 10 Dec 2026: a code fade from the
 * box seen from above to the studio photo seen from the front made a double image, and the floating items faded in
 * pale behind the clip's square; he had to spot both: "i shouldnt need to tell you you should catch it").
 *
 *   node scripts/check-transition.mjs <url> <out dir> [--from 0] [--to 100vh] [--scroll-secs 2] [--hold 5]
 *        [--only laptop|phone]
 *
 * Opens the page on a laptop (1440x900) and a phone (390x844), waits for the opening to settle, scrolls at a steady
 * speed from --from to --to (pixels, or "vh"), then waits --hold seconds. It keeps every repaint Chrome makes, with its
 * time, and reads each one 192 wide in squares of 16 pixels, each square on its own. It fails (exit 1) on:
 *   DOUBLE  a square goes from one picture with detail to a different one, and the repaints between are mixes of the
 *           two (a code fade between two camera angles), over 8 squares at once and at least 4% of the
 *           screen (a tenth of a laptop screen, a twenty-fifth of a phone's). A fade in or out over a
 *           plain ground, or between two copies of the same picture in another tone, is not flagged. Join two angles
 *           with a generated camera move instead.
 *   JUMP    four or more squares change in one repaint, still before and still after (a picture swapped, a box
 *           replaced, a leap). Movement that starts at full speed and keeps going is not a jump. A slideshow that
 *           turns by itself on screen also reads as a swap: scroll to a spot without one, or read its strip.
 * And lists, without failing (these can be meant, or come from headless Chrome; look at the strip):
 *   STALL   a big step right after the browser drew nothing for a while, then more movement: Chrome catching up on
 *           a move it did not draw (decoding a new photo, say), or a real stutter.
 *   PALE    something already in a square sits lighter and greyer than how it ends for over 0.8 s after the scroll
 *           (behind a pale layer, or fading in too slowly).
 *   STILL   nothing moves for 1.5 s or more between two movements after the scroll (a held frame, a wait).
 * Writes <out>/<size>-sheet.jpg (4 frames a second, stamped with the time from the start of the scroll) and
 * <out>/<size>-<n>-<kind>.jpg (the repaints around each finding). The phone posts ' mir-check' in its user agent.
 * Tested on 10 Dec 2026 against a 1 s cross-fade (DOUBLE), an instant swap (JUMP), a zoom and a fade-in from a plain
 * ground (both pass), and Boxed Israel's camera-move hand-over (passes; one run in three lists a short pale moment as
 * the clip starts, which headless Chrome draws lighter than the clip's own frames). Run it more than once before
 * trusting a single result near the limit.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const FROM = opt('--from', '0'), TO = opt('--to', '100vh'), SCROLL_S = Number(opt('--scroll-secs', 2));
const HOLD_S = Number(opt('--hold', 5)), ONLY = opt('--only', '');
const [url, out] = args;
if (!url || !out) { console.error('usage: node scripts/check-transition.mjs <url> <out dir> [--from 0] [--to 100vh] [--scroll-secs 2] [--hold 5] [--only laptop|phone]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

const W = 192, T = 16;
const sizes = [['laptop', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]
  .filter(([n]) => !ONLY || n === ONLY);
if (!sizes.length) { console.error(`--only takes laptop or phone, not ${ONLY}`); process.exit(2); }

// Every repaint, as Chrome paints it, with its time (Page.startScreencast; recordVideo kept only some of a 1 s fade's
// frames on this machine, so a smooth fade read as a jump). Frames are saved as they arrive, small, so Chrome keeps up.
async function record(viewport, mobile, dir) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport, isMobile: mobile, hasTouch: mobile,
    userAgent: mobile ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 mir-check' : undefined });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url, { waitUntil: 'load' });
  const px = (v) => p.evaluate((v) => /vh$/.test(v) ? parseFloat(v) * innerHeight / 100 : parseFloat(v), v);
  const from = await px(FROM), to = await px(TO);
  await p.evaluate((y) => scrollTo(0, y), from);
  await p.waitForTimeout(1000);
  const cdp = await ctx.newCDPSession(p), times = [];
  let on = true, last = Date.now(), still = null;
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    last = Date.now();
    if (still) { still = data; } else if (on) { times.push(metadata.timestamp); fs.writeFileSync(path.join(dir, `f${String(times.length).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64')); }
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  // Wait for the opening to settle (no repaint for 0.6 s, at most 8 s; on 10 Dec 2026 Boxed's letters were still
  // gathering on the phone after 1.5 s, and their pieces read as a fade), keeping only the last picture as the start.
  still = true;
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 480, maxHeight: 1040, everyNthFrame: 1 });
  const t = Date.now(); last = t;
  while (Date.now() - last < 600 && Date.now() - t < 8000) await p.waitForTimeout(100);
  if (typeof still === 'string') { times.push(Date.now() / 1000 - 0.05); fs.writeFileSync(path.join(dir, 'f00001.jpg'), Buffer.from(still, 'base64')); }
  still = null;
  await p.waitForTimeout(300);
  const now = () => p.evaluate(() => Date.now() / 1000);
  const start = await now();
  await p.evaluate(({ from, to, ms }) => new Promise((done) => {
    const s = performance.now();
    const f = () => { const k = Math.min(1, (performance.now() - s) / ms); scrollTo(0, from + (to - from) * k); k < 1 ? requestAnimationFrame(f) : done(); };
    f();
  }), { from, to, ms: SCROLL_S * 1000 });
  const scrolled = await now();
  await p.waitForTimeout(HOLD_S * 1000);
  on = false; await cdp.send('Page.stopScreencast').catch(() => {});
  await ctx.close(); await b.close();
  return { times: times.map((t) => t - start), scrolled: scrolled - start, errors };
}

function frames(dir, n, H) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(dir, 'f%05d.jpg'), '-frames:v', String(n),
    '-vf', `scale=${W}:${H}:flags=area,format=rgb24`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg could not read the frames in ${dir}`);
  const size = W * H * 3, list = [];
  for (let o = 0; o + size <= r.stdout.length; o += size) list.push(r.stdout.subarray(o, o + size));
  return list;
}

// One square of one frame: its pixel offsets, so every measure below walks the same pixels.
function squares(H) {
  const sq = [];
  for (let ty = 0; ty + T <= H; ty += T) for (let tx = 0; tx + T <= W; tx += T) {
    const px = [];
    for (let y = ty; y < ty + T; y++) for (let x = tx; x < tx + T; x++) px.push((y * W + x) * 3);
    sq.push(px);
  }
  return sq;
}
const diff = (a, b, px) => { let s = 0; for (const o of px) s += Math.abs(a[o] - b[o]) + Math.abs(a[o + 1] - b[o + 1]) + Math.abs(a[o + 2] - b[o + 2]); return s / (px.length * 3); };
const look = (f, px) => {   // brightness, detail (spread of brightness) and colour of one square
  let s = 0, s2 = 0, c = 0;
  for (const o of px) { const l = (f[o] + f[o + 1] + f[o + 2]) / 3; s += l; s2 += l * l; c += Math.max(f[o], f[o + 1], f[o + 2]) - Math.min(f[o], f[o + 1], f[o + 2]); }
  const m = s / px.length; return { light: m, detail: Math.sqrt(Math.max(0, s2 / px.length - m * m)), colour: c / px.length };
};
// How far frame m sits along the line from a to b (t), and how far off that line it is, against the whole change (off).
// A cross-fade keeps every frame on the line (off near 0); a move or a new picture leaves it.
function along(a, b, m, px) {
  let dot = 0, nn = 0, r = 0, d = 0;
  for (const o of px) for (let k = 0; k < 3; k++) { const x = b[o + k] - a[o + k]; dot += (m[o + k] - a[o + k]) * x; nn += x * x; }
  const t = nn ? dot / nn : 0;
  for (const o of px) for (let k = 0; k < 3; k++) { r += Math.abs(m[o + k] - a[o + k] - t * (b[o + k] - a[o + k])); d += Math.abs(b[o + k] - a[o + k]); }
  return { t, off: d ? r / d : 1 };
}

// The same picture at both ends, only lighter or darker (a photo handing over to a clip that starts on it): its
// brightness follows the other's closely, so a fade between them shows no second picture.
function same(a, b, px) {
  let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
  for (const o of px) { const x = a[o] + a[o + 1] + a[o + 2], y = b[o] + b[o + 1] + b[o + 2]; sa += x; sb += y; saa += x * x; sbb += y * y; sab += x * y; }
  const n = px.length, va = saa / n - (sa / n) ** 2, vb = sbb / n - (sb / n) ** 2;
  return va > 0 && vb > 0 && (sab / n - sa * sb / n / n) / Math.sqrt(va * vb) > 0.85;
}

// Each square is read on its own: a change runs from the last repaint where it sat still to the next one where it sits
// still again, within 1.5 s. Squares that never settle (a float drifting, a film playing) or change for longer (a long
// scroll scene) are left alone.
function analyse(F, tm, sq, holdAt) {
  const found = [], dt = (i) => Math.min(1 / 30, Math.max(1 / 120, tm[i] - tm[i - 1]));
  const d = F.map((f, i) => (i ? sq.map((px) => diff(F[i - 1], f, px)) : sq.map(() => 0)));
  const moving = d.map((row, i) => row.map((v) => i > 0 && v / (dt(i) * 60) > 0.8));
  const jumps = [], doubles = [], stalls = [];
  sq.forEach((px, s) => {
    for (let p = 1; p < F.length; p++) {
      if (!moving[p][s] || moving[p - 1][s]) continue;
      let q = p; while (q + 1 < F.length && moving[q + 1][s]) q++;
      const a = p - 1, b = q + 1; p = q;
      if (b >= F.length || tm[b] - tm[a] > 1.5 || diff(F[a], F[b], px) < 20) continue;
      // DOUBLE: both ends have detail, and most frames between are mixes of the two. Not only the middle of the fade:
      // Chrome can skip it (a 0.26 s gap while it decoded the new photo, 10 Dec 2026), leaving frames near each end.
      if (look(F[a], px).detail < 10 || look(F[b], px).detail < 10 || same(F[a], F[b], px)) continue;
      let mid = 0, mix = 0; const ts = new Map();
      for (let m = a + 1; m < b; m++) { const { t, off } = along(F[a], F[b], F[m], px); if (t > 0.05 && t < 0.95) { mid++; ts.set(m, t); if (off < 0.4) mix++; } }
      if (mid && mix / mid >= 0.6 && tm[b] - tm[a] >= 0.15) doubles.push({ s, i: a + 1, j: b - 1, ts });
    }
  });
  // A fade dims one whole picture at once, so at any repaint its squares sit at about the same point between the two
  // pictures; a move or a zoom puts neighbouring squares at very different points.
  const together = (g) => {
    const at = new Map();
    for (const x of g) for (const [m, t] of x.ts) at.set(m, [...(at.get(m) || []), t]);
    const spread = [...at.values()].filter((v) => v.length >= 3).map((v) => Math.max(...v) - Math.min(...v)).sort((p, q) => p - q);
    return !spread.length || spread[Math.floor(spread.length / 2)] <= 0.25;
  };
  // JUMP: one repaint carries nearly all of a square's change, while the repaints around it barely move (a picture
  // swapped, a box replaced, a leap). A fade that Chrome drew unevenly keeps changing around its big step.
  sq.forEach((px, s) => {
    for (let i = 1; i < F.length; i++) {
      const big = d[i][s];
      if (big <= 30) continue;
      const around = Math.max(...[i - 2, i - 1, i + 1, i + 2].filter((j) => j >= 1 && j < F.length).map((j) => d[j][s]));
      if (around >= 0.2 * big || big < 0.85 * diff(F[Math.max(0, i - 3)], F[Math.min(F.length - 1, i + 2)], px)) continue;
      // Settled a third of a second later, it was a swap or a leap. Followed by more movement, it is a movement that
      // starts at full speed (fine), or, after a gap with no repaint, Chrome catching up on a move it did not draw.
      let k = i; while (k + 1 < F.length && tm[k] - tm[i] < 0.3) k++;
      if (k > i && diff(F[i], F[k], px) < 0.15 * big) jumps.push({ s, i }); else if (tm[i] - tm[i - 1] >= 0.08) stalls.push({ s, i });
    }
  });
  const group = (list, kind, text, least = 4) => {
    list.sort((x, y) => x.i - y.i);
    for (let k = 0; k < list.length;) {
      let e = k; const end = () => Math.max(...list.slice(k, e + 1).map((x) => x.j ?? x.i));
      while (e + 1 < list.length && list[e + 1].i <= end() + 1) e++;
      const n = new Set(list.slice(k, e + 1).map((x) => x.s)).size;
      if (n >= least && (kind !== 'DOUBLE' || together(list.slice(k, e + 1)))) found.push({ kind, i: list[k].i, j: end(), text: text(n) });
      k = e + 1;
    }
  };
  group(doubles, 'DOUBLE', (n) => `${n} squares fade from one detailed picture into another: a double image while it lasts`, Math.max(8, Math.ceil(sq.length * 0.04)));   // light changing over a few squares of a film is not a double image
  group(stalls, 'STALL', (n) => `${n} squares change in one step after the browser drew nothing for a while: a stutter, or a jump; look`);
  group(jumps, 'JUMP', (n) => `${n} squares change in one repaint between two still moments: a swap or a leap`);
  const add = (kind, i, j, text) => { const last = found.findLast((f) => f.kind === kind); if (last && i - last.j <= 2) last.j = j; else found.push({ kind, i, j, text }); };
  // PALE and STILL: after the scroll, where the layout no longer moves under the recording.
  const endLook = sq.map((px) => look(F.at(-1), px)), since = sq.map(() => null);
  for (let i = holdAt; i < F.length; i++) {
    let pale = 0;
    sq.forEach((px, s) => {
      const l = look(F[i], px), e = endLook[s];   // something is there already (not empty ground), but washed out
      const is = e.detail + e.colour > 25 && l.detail > 0.3 * e.detail && l.light > e.light + 15 && l.detail + l.colour < 0.65 * (e.detail + e.colour);
      since[s] = is ? (since[s] ?? tm[i]) : null; if (is && tm[i] - since[s] > 0.8) pale++;
    });
    if (pale >= Math.max(3, Math.ceil(sq.length * 0.03))) add('PALE', i, i, `${pale} squares lighter and greyer than how they end, for over 0.8 s`);
  }
  let last = -1;
  for (let i = Math.max(1, holdAt); i < F.length; i++) if (moving[i].some(Boolean)) {
    if (last >= 0 && tm[i] - tm[last] >= 1.5) add('STILL', last, i, `nothing moves for ${(tm[i] - tm[last]).toFixed(1)} s, then it moves again`);
    last = i;
  }
  return found.filter((f) => tm[f.j] >= 0);   // the repaints before the scroll are only the starting picture
}

const ff = (a, cwd) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a.slice(0, -1), '-update', '1', a.at(-1)], { cwd, encoding: 'utf8' }); if (r.status) console.log(`LOOK  ffmpeg: ${r.stderr.trim().split('\n').at(-1)}`); };
let failed = 0;
for (const [name, viewport, mobile] of sizes) {
  const dir = path.resolve(out, `${name}-rec`);
  const r = await record(viewport, mobile, dir), tm = r.times;
  const H = Math.round(W * viewport.height / viewport.width / 2) * 2;
  if (tm.length < 2) { console.log(`LOOK  ${name}: the page drew ${tm.length} picture(s) the whole time, so there is no hand-over to read`); continue; }
  const F = frames(dir, tm.length, H), after = tm.findIndex((t) => t > r.scrolled + 0.15);
  const found = analyse(F, tm, squares(H), after < 0 ? F.length : after);
  // the sheet: every repaint held until the next, read at 4 a second, stamped with the time after the scroll starts
  const fr = (i) => `file '${dir.split(path.sep).join('/')}/f${String(i + 1).padStart(5, '0')}.jpg'`;
  const list = tm.map((t, i) => `${fr(i)}\nduration ${Math.max(0.001, (tm[i + 1] ?? t + 0.1) - t).toFixed(4)}`).join('\n');
  fs.writeFileSync(path.join(dir, 'list.txt'), `ffconcat version 1.0\n${list}\n${fr(tm.length - 1)}\n`);
  const t0 = tm[0], len = tm.at(-1) - t0;
  const stamp = `drawtext=fontfile=arial.ttf:text='%{eif\\:trunc(max(0\\,t+${t0.toFixed(3)}))\\:d}.%{eif\\:mod(trunc(max(0\\,t+${t0.toFixed(3)})*10)\\,10)\\:d}s':x=8:y=8:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=4`;
  ff(['-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf', `fps=4,${stamp},scale=360:-2,tile=6x${Math.ceil((len + 0.5) * 4 / 6)}:padding=4:color=0x1e1e1e`, '-frames:v', '1', path.resolve(out, `${name}-sheet.jpg`)], fs.existsSync('C:/Windows/Fonts') ? 'C:/Windows/Fonts' : dir);   // drawtext finds arial.ttf there without a fontconfig file
  found.forEach((f, n) => {
    const a = Math.max(0, f.i - 4), m = Math.min(tm.length, f.j + 5, a + 27) - a;   // at most three rows of nine
    ff(['-start_number', String(a + 1), '-i', 'f%05d.jpg', '-vf', `select=lt(n\\,${m}),scale=360:-2,tile=9x${Math.ceil(m / 9)}:padding=4:color=0x1e1e1e`, '-frames:v', '1', path.resolve(out, `${name}-${n + 1}-${f.kind.toLowerCase()}.jpg`)], dir);
    const bad = f.kind === 'DOUBLE' || f.kind === 'JUMP'; if (bad) failed++;
    console.log(`${bad ? 'FAIL' : 'LOOK'}  ${name} ${f.kind.padEnd(6)} ${tm[f.i].toFixed(1)}-${tm[f.j].toFixed(1)} s after the scroll starts: ${f.text}  (${name}-${n + 1}-${f.kind.toLowerCase()}.jpg)`);
  });
  for (const e of r.errors) console.log(`LOOK  ${name} page error: ${e}`);
  console.log(`${name}: ${F.length} repaints read, ${found.length ? found.length + ' finding(s)' : 'smooth'}; sheet ${path.resolve(out, `${name}-sheet.jpg`)}`);
}
console.log(failed ? `${failed} transition problem(s): fix before showing` : 'every transition is smooth (look at the sheets too)');
process.exit(failed ? 1 : 0);
