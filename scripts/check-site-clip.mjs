#!/usr/bin/env node
// Finds a website recording's best moving moment for an ad (Tzvi 1 Dec 2026, the sign-up ad: "we need to show the wow
// moment"). Of nine award sites recorded live, five came back blank (still loading), covered by a popup, or barely
// moving, and it took three rounds of contact sheets to find that out. This reads a recording, marks each moment
// blank (one flat colour) or still, and prints the window with the most movement and no blank frame.
//   node scripts/check-site-clip.mjs <recording.webm|mp4> [--len 2.4] [--cut <dir>]
//   --cut writes that window as <dir>/01.jpg... (12.5 a second, 1280x800), the frames an ad's site card plays.
// A popup is not recognised by itself: look at the cut's first and last frame before using it.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const src = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i > 0 ? args[i + 1] : d; };
const LEN = Number(opt('--len', 2.4)), FPS = 8, W = 64, H = 40;
if (!src || !fs.existsSync(src)) { console.error('usage: node scripts/check-site-clip.mjs <recording> [--len 2.4] [--cut <dir>]'); process.exit(1); }

// small grey frames, 8 a second, read as raw bytes
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-vf', `fps=${FPS},scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
const n = Math.floor(raw.length / (W * H));
const frames = [...Array(n).keys()].map((i) => raw.subarray(i * W * H, (i + 1) * W * H));
const spread = (f) => { let s = 0, q = 0; for (const v of f) { s += v; q += v * v; } const m = s / f.length; return Math.sqrt(q / f.length - m * m); };
const blank = frames.map((f) => spread(f) < 8);                     // one flat colour: a loader or an empty page
// movement that is not just the page sliding: the change left after the best up-or-down shift, so a plain scroll
// scores low and an animation (faces, cans flying, a globe turning) scores high
const diff = (a, b, dy) => { let d = 0, c = 0; for (let y = Math.max(0, dy); y < H + Math.min(0, dy); y++) for (let x = 0; x < W; x++) { d += Math.abs(a[y * W + x] - b[(y - dy) * W + x]); c++; } return d / c; };
const move = frames.map((f, i) => { if (!i) return 0; let m = Infinity; for (let dy = -12; dy <= 12; dy++) m = Math.min(m, diff(f, frames[i - 1], dy)); return m; });

const win = Math.round(LEN * FPS);
let best = null;
for (let s = 0; s + win <= n; s++) {
  if (blank.slice(s, s + win).some(Boolean)) continue;
  const m = move.slice(s + 1, s + win).reduce((a, b) => a + b, 0) / (win - 1);
  if (!best || m > best.m) best = { s, m };
}
// one character a second: _ blank, . still, : some movement, # a lot
const bar = [];
for (let s = 0; s < n; s += FPS) {
  const b = blank.slice(s, s + FPS).some(Boolean), m = Math.max(...move.slice(s, s + FPS));
  bar.push(b ? '_' : m < 1 ? '.' : m < 4 ? ':' : '#');
}
console.log(`${path.basename(src)}: ${(n / FPS).toFixed(1)} s   ${bar.join('')}   (one mark a second: _ blank . still : moving # a lot)`);
if (!best) { console.log('no window without a blank frame: record again with a longer wait'); process.exit(1); }
const start = best.s / FPS;
const verdict = best.m < 1.5 ? 'STILL: nothing really moves, pick another site or another part of it' : best.m < 6 ? 'some movement: check it is more than text sliding in' : 'strong movement';
console.log(`best ${LEN} s: from ${start.toFixed(1)} s, movement ${best.m.toFixed(1)} (${verdict})`);
const cut = opt('--cut');
if (cut) {
  fs.mkdirSync(cut, { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(start), '-i', src, '-t', String(LEN), '-vf', 'fps=12.5,scale=1280:800', '-q:v', '4', path.join(cut, '%02d.jpg')]);
  console.log(`cut ${fs.readdirSync(cut).length} frames to ${cut}`);
}
if (best.m < 1.5) process.exit(1);
