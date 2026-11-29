// A preview video for the owner: scroll top to bottom at a reading pace,
// drawn frame by frame. Every frame is a function of its time: the page's
// clock (timers, requestAnimationFrame, Date), its CSS and Web animations,
// its videos and the scroll position are all set for that exact moment,
// then the frame is photographed. So it never stutters, however heavy the
// page, and two runs give the same pictures. (It replaced a live screen
// recording, 7 Oct 2026, which ran slow on heavy pages and was sped up
// afterwards to hide it.)
//
//   Run from the project folder (it uses that project's Playwright):
//   node ~/.claude/skills/build-business-page/scripts/record.mjs <url> <width> <height> <out.mp4> [seconds] [fps]
//   e.g. ... record.mjs http://localhost:4503/ 390 844 preview-phone.mp4 40
// Stops: --stop "<selector>|<seconds>[|<selector to tap>]" (repeatable). The
// scroll pauses with that element in the middle of the screen for that long,
// tapping the second selector first if given, so a pour or a choice plays out
// in full (Bun Intended, 8 Oct 2026: the owner video scrolled past the pour).
//   ... --stop "#box|6" --stop "#box|6|[data-f=chocolate]"
// seconds: the scroll itself (default 40); 2.5 s of the opening and 2.5 s
// at the end are added. fps defaults to 30. It also writes <out>-sheet.jpg,
// a contact sheet: look at it before sending the video.
// Needs ffmpeg on PATH. Every run also writes <out>-whatsapp.mp4, small enough to send (wide ones at 1080 high).
// For the owner, add --speed 1: the 1.5x default is for Tzvi's own videos.
// --expect "<words>": stop at once unless the page's title has those words (any case). Always pass it for a
// local server: Burnt's owner video ran 10 minutes on American Crust, which already held that port (25 Nov 2026).
// Every run prints the title it recorded first, either way.
//
// Re-record only what changed (Tzvi, 18 Oct 2026: "instead of rerecording
// everything if you could only rerecord the part we changed"): every run
// keeps its frames in <out>.frames/ with the plan they were drawn to. Run the
// same command again with --redo "<selector>" (repeatable) and only the
// frames where that element is on screen are drawn again; the rest come from
// the last run. Every frame is a function of its time, so the new frames drop
// into exactly the right places. If the plan changed (the page got taller or
// shorter, a stop moved, another size or length), the timeline no longer
// lines up and it says so and records everything.
//   ... record.mjs http://localhost:4523/ 390 844 out.mp4 50 --stop ".picker|2" --redo "#open"
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { chromium } = createRequire(process.cwd() + '/')('playwright');
const argv = process.argv.slice(2), STOPS = [];
for (let i = argv.indexOf('--stop'); i >= 0; i = argv.indexOf('--stop')) { STOPS.push(argv[i + 1].split('|')); argv.splice(i, 2); }
let EXPECT = '';
{ const i = argv.indexOf('--expect'); if (i >= 0) { EXPECT = argv[i + 1]; argv.splice(i, 2); } }
const REDO = [];
for (let i = argv.indexOf('--redo'); i >= 0; i = argv.indexOf('--redo')) { REDO.push(argv[i + 1]); argv.splice(i, 2); }
// Videos for Tzvi play at 1.5x (Tzvi, 6 Nov 2026: "its always slow"). A script that names its own fps (the
// showcase tiles, which cut at exact seconds) keeps real time. --speed <n> overrides either.
// --opening <seconds>: the opening holds that long and plays at real speed in the finished video, however fast the
// rest runs (29 Nov 2026: Tova's cake-E opening went by in under two seconds at 1.5x). Read before SPEED, which
// looks at argv[5].
let OPEN = 0;
{ const i = argv.indexOf('--opening'); if (i >= 0) { OPEN = Number(argv[i + 1]); argv.splice(i, 2); } }
let SPEED = argv[5] && !argv[5].startsWith('--') ? 1 : 1.5;
{ const i = argv.indexOf('--speed'); if (i >= 0) { SPEED = Number(argv[i + 1]); argv.splice(i, 2); } }
const [url, w, h, out] = [argv[0], Number(argv[1] || 390), Number(argv[2] || 844), argv[3] || 'preview.mp4'];
const secs = Number(argv[4] || 40);
// The old 7th argument was a speed-up (1.8); anything under 10 is that.
const fps = Number(argv[5]) >= 10 ? Number(argv[5]) : 30;
const HOLD = 2.5, dt = 1000 / fps;
const dir = out.replace(/\.mp4$/i, '') + '.frames';

// the preview server must answer before any browser starts (26 Nov 2026: a stopped server crashed three runs in ways
// that looked like faults in the tools)
if (/^https?:/i.test(url)) { try { await fetch(url, { signal: AbortSignal.timeout(8000) }); } catch { console.error(`${url} does not answer: start the preview server first (node scripts/serve-builds.mjs 8991)`); process.exit(2); } }
const b = await chromium.launch();
// A phone-sized video is recorded as a phone (touch, no hover), so what the
// page shows touch screens (a button filled at rest, open captions) is what
// the owner sees; without it, hover-only styles showed outline buttons that
// no phone ever draws (Michal Yodaiken, 7 Oct 2026).
const phone = w < 600;
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone });
// Media plays only when we say so: play() is noted, not started, and each
// frame moves a "playing" video on by exactly one frame. A video the page
// scrubs itself (setting currentTime from the scroll) is left to the page.
await ctx.addInitScript(() => {
  // Real timers, kept before the page clock replaces them (waits below are
  // for real things: a decoded video frame, a loaded picture).
  window.__wait = window.setTimeout.bind(window);
  const P = HTMLMediaElement.prototype;
  P.play = function () { this.__wants = true; this.dispatchEvent(new Event('play')); this.dispatchEvent(new Event('playing')); return Promise.resolve(); };
  const pause = P.pause; window.__pause = pause; P.pause = function () { this.__wants = false; return pause.call(this); };
  Object.defineProperty(P, 'paused', { configurable: true, get() { return !this.__wants; } });
});
const p = await ctx.newPage();
// Chrome's own capture: Playwright's screenshot waits for a settled page
// each time (~0.75 s a frame); this takes the frame as drawn (~0.1 s).
const cdp = await ctx.newCDPSession(p);
await p.clock.install({ time: new Date('2026-01-01T09:00:00Z') });
await p.goto(url, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
const title = await p.title();
console.log(`recording "${title}" from ${url}`);
if (EXPECT && !title.toLowerCase().includes(EXPECT.toLowerCase())) {
  console.error(`STOPPED: the page at ${url} is "${title}", not "${EXPECT}". Another site may hold that port; serve this one on a free port.`);
  await b.close(); process.exit(2);
}
// A video the page moves by the scroll needs a server that sends part of a file (Range): Python's http.server sends the
// whole file, the video cannot jump, and Burnt's film stood on its first frame through a whole check (25 Nov 2026).
for (const src of await p.evaluate(() => [...document.querySelectorAll('video')].map((v) => v.currentSrc || v.src).filter(Boolean))) {
  const r = await fetch(src, { headers: { Range: 'bytes=0-1' } }).catch(() => null);
  if (r && r.status !== 206) {
    console.error(`STOPPED: ${src} came back whole (${r.status}), so the video cannot jump to a moment. Serve the build with node scripts/serve-builds.mjs.`);
    await b.close(); process.exit(2);
  }
}

// One step of the page's own time, then everything that runs on its own is
// set for that moment, and we wait (in real time) until it is ready to draw.
async function step(ms, extra = 0) {
  await p.clock.runFor(ms);
  ms += extra;   // frames skipped by --redo moved the clock but not the page's own animations
  await p.evaluate(async (ms) => {
    const seen = (window.__rec ||= new WeakMap());
    for (const a of document.getAnimations()) {
      // a scroll-led animation (animation-timeline: view() or scroll()) follows the scroll we set, and refuses a time
      // in ms: setting one crashed Bawk Bawk's recording (29 Nov 2026)
      if (a.timeline && typeof DocumentTimeline !== 'undefined' && !(a.timeline instanceof DocumentTimeline)) continue;
      // A new animation starts at 0, not at however far real time took it.
      seen.set(a, seen.has(a) ? seen.get(a) + ms : 0);
      a.pause(); a.currentTime = seen.get(a);
    }
    const waits = [];
    for (const v of document.querySelectorAll('video')) {
      // An autoplay video starts on its own clock too: stop that, so it moves
      // only by our frames (it ran at double speed before, 8 Oct 2026).
      if (v.autoplay && v.__wants === undefined) { v.__wants = true; window.__pause.call(v); }
      if (v.readyState < 1) continue;
      // A server that does not answer Range requests (python -m http.server) gives a video nothing to seek in, so
      // every frame stayed on the first picture (American Crust's phone film, 25 Nov 2026). The whole file as a blob
      // is always seekable: load it once, then go on.
      const sk = v.seekable, upTo = sk.length ? sk.end(sk.length - 1) : 0;   // no Range: seekable is 0 to 0
      if (v.__wants && v.duration && upTo < v.duration - 0.1 && !v.__blob && v.currentSrc) {
        v.__blob = true;
        waits.push(fetch(v.currentSrc).then((r) => r.blob()).then((bl) => new Promise((r) => {
          v.addEventListener('loadeddata', r, { once: true }); __wait(r, 5000);
          v.src = URL.createObjectURL(bl); v.__last = 0;
        })).catch(() => {}));
        continue;
      }
      if (v.__wants && v.__last === v.currentTime) {
        const d = v.duration || 0, next = v.currentTime + ms / 1000;
        v.currentTime = v.loop && d ? next % d : Math.min(next, d || next);
      }
      // Seeked is not painted: wait for the new picture itself.
      if (v.seeking) waits.push(new Promise((r) => {
        const done = () => (v.requestVideoFrameCallback ? (v.requestVideoFrameCallback(() => r()), __wait(r, 250)) : r());
        v.addEventListener('seeked', done, { once: true }); __wait(r, 1500);
      }));
      v.__last = v.currentTime;
    }
    // Pictures that came into view (lazy loading) must be in before the shot.
    for (const i of document.images) {
      const r = i.getBoundingClientRect();
      // at most 3 s each: a decode that never settles hung Cakes by Tova's phone video for three hours (29 Nov 2026)
      if (!i.complete && r.bottom > 0 && r.top < innerHeight) waits.push(Promise.race([i.decode().catch(() => {}), new Promise((ok) => __wait(ok, 3000))]));
    }
    await Promise.all(waits);
  }, ms);
}

// Let the page settle for real (network, the first layout) before frame 0.
await p.waitForLoadState('networkidle').catch(() => {});
await step(0);
const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const holdN = Math.round(HOLD * fps), scrollN = Math.round(secs * fps);
const legs = [];
for (const [sel, hold, tap] of STOPS) {
  const y = await p.evaluate((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, r.top + scrollY - (innerHeight - r.height) / 2)); }, sel);
  legs.push({ y: Math.round(y), hold: Number(hold || 3), tap, sel });
}
legs.push({ y: max, hold: 0 });
const plan = JSON.stringify({ w, h, fps, secs, stops: STOPS, max, legs, open: OPEN, speed: SPEED });
const planFile = join(dir, 'plan.json');
let partial = false;
if (REDO.length) {
  const old = existsSync(planFile) ? readFileSync(planFile, 'utf8') : '';
  if (old === plan) partial = true;
  else console.log(old ? 'the page or the plan changed since the last recording: recording everything' : 'no earlier recording to reuse: recording everything');
}
if (!partial) { rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); }
let n = 0, redrawn = 0, pend = 0, curY = 0, atY = 0, tick = dt, lastShot = Date.now();
// A frame that never comes stops the run with the reason, not hours later (29 Nov 2026: Tova's phone video sat on
// frame 756 for three hours waiting on one photo).
const watchdog = setInterval(() => {
  if (Date.now() - lastShot < 60000) return;
  console.error(`STOPPED: no frame drawn for a minute (stuck after frame ${n}, scrolled to ${curY}px). Something on the page never finished loading.`);
  process.exit(3);
}, 5000);
// Where the --redo elements sit on the page (the plan is unchanged, so the
// layout is too): a reused frame is skipped without touching the page at all.
const zones = REDO.length ? await p.evaluate((sels) => sels.flatMap((s) => [...document.querySelectorAll(s)].map((e) => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; })), REDO) : [];
const inZone = (y) => zones.some(([t, b]) => t < y + h && b > y);
const shot = async (y = curY) => {
  curY = y;
  const f = join(dir, `${String(n++).padStart(5, '0')}.jpg`);
  if (partial && existsSync(f) && !inZone(y)) { pend += tick; return; }
  if (y !== atY) { await p.evaluate((y) => scrollTo(0, y), y); atY = y; }
  await step(tick + pend); pend = 0; redrawn++; lastShot = Date.now();
  // Chrome's capture ignores the pixel density unless given a clip with a
  // scale: without it every video was drawn at half sharpness and the words
  // looked soft on a phone or a sharp laptop (Tzvi, 7 Nov 2026).
  const sy = await p.evaluate(() => scrollY);
  writeFileSync(f, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true, clip: { x: 0, y: sy, width: w, height: h, scale: 2 } })).data, 'base64'));
};
// Burst sheets (29 Nov 2026): the judges open pictures, not videos, and a contact sheet of twelve frames over 40 s
// misses what moves for a second (Clean Plus: the phone filling in, the dot driving the map read as "little
// motion"). Each still moment (the opening and every --stop) keeps its frame range; six frames of it go on one sheet.
const BURSTS = [{ name: 'opening', from: 0 }];
// the opening at real speed: the page's clock moves 1/SPEED of a frame per frame, so the speed-up cancels out
if (OPEN) { tick = dt / SPEED; for (let i = 0; i < Math.round(OPEN * fps * SPEED); i++) await shot(); tick = dt; }
else for (let i = 0; i < holdN; i++) await shot();
BURSTS[0].to = n - 1;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
if (!STOPS.length) {
  for (let i = 1; i <= scrollN; i++) {
    const t = i / scrollN;
    await shot(Math.round(max * (0.15 * t + 0.85 * ease(t))));
  }
} else {
  // Glide from stop to stop (time shared by distance), hold at each.
  let y0 = 0;
  const dist = legs.reduce((a, l, i) => a + Math.abs(l.y - (i ? legs[i - 1].y : 0)), 0) || 1;
  for (const l of legs) {
    const frames = Math.max(Math.round(fps * 0.8), Math.round(scrollN * Math.abs(l.y - y0) / dist));
    for (let i = 1; i <= frames; i++) await shot(Math.round(y0 + (l.y - y0) * ease(i / frames)));
    y0 = l.y;
    // the burst starts a second before arrival: a count-up started by scrolling in had ended by the hold (29 Nov 2026)
    const from = Math.max(0, n - fps);
    if (l.tap) { if (atY !== l.y) { await p.evaluate((y) => scrollTo(0, y), l.y); atY = l.y; } await p.evaluate((s) => document.querySelector(s)?.click(), l.tap); }
    for (let i = 0; i < Math.round(l.hold * fps); i++) await shot();
    if (l.sel && n - from >= 6) BURSTS.push({ name: l.sel.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, ''), from, to: n - 1, tap: n - Math.round(l.hold * fps) });
  }
}
for (let i = 0; i < holdN; i++) await shot();
clearInterval(watchdog);
await ctx.close(); await b.close();
writeFileSync(planFile, plan);

execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', join(dir, '%05d.jpg'),
  '-vf', `setpts=PTS/${SPEED},fps=${fps},scale=trunc(iw/2)*2:trunc(ih/2)*2`, '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out]);
// The video has n / SPEED frames, not n: counting the drawn frames left the last four of twelve tiles black, and a
// judge read them as "nothing happens" (Clean Plus, 28 Nov 2026).
const every = Math.max(1, Math.floor(n / SPEED / 12));
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', out, '-vf', `select=not(mod(n\\,${every})),scale=-2:540,tile=6x2`,
  '-frames:v', '1', out.replace(/\.mp4$/i, '') + '-sheet.jpg']);
// Six frames crowded where things change: the arrival, then just after it (a tick or a pop is over in half a second,
// and evenly spread frames missed it: the Clean Plus judges saw no tick and scored motion 3, 29 Nov 2026), then the end.
const still = [];
const bursts = BURSTS.map((bu, k) => {
  const f = out.replace(/\.mp4$/i, '') + `-burst-${k + 1}-${bu.name}.jpg`, len = bu.to - bu.from, at = (bu.tap ?? bu.from) - bu.from;
  const picks = [...new Set([0, at, at + fps * 0.15, at + fps * 0.4, at + fps, len].map((x) => Math.min(len, Math.round(x))))];
  while (picks.length < 6) picks.splice(picks.length - 1, 0, Math.round((picks[picks.length - 2] + len) / 2));
  const file = (i) => join(dir, String(bu.from + i).padStart(5, '0') + '.jpg');
  // the frames are drawn from a fixed clock, so a frame where nothing moved is byte for byte the one before it
  if (new Set(picks.map((i) => readFileSync(file(i)).toString('base64'))).size === 1) still.push(f);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-start_number', String(bu.from), '-i', join(dir, '%05d.jpg'),
    '-vf', `select=${picks.map((i) => `eq(n\\,${i})`).join('+')},scale=-2:540,tile=3x2`, '-fps_mode', 'passthrough', '-frames:v', '1', f]);
  return f;
});
// A copy small enough to send on WhatsApp (Cakes by Tova, 18 Nov 2026: crf 18 gave 19 MB for 57 s; crf 27 gave
// 3.6 MB with no visible loss). Wide videos too, at 1080 high (Burnt, 25 Nov 2026: the laptop video was 28 MB,
// over WhatsApp's 16 MB; 1080p at crf 27 gave 4.5 MB).
const wa = out.replace(/\.mp4$/i, '') + '-whatsapp.mp4';
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', out, ...(phone ? [] : ['-vf', 'scale=-2:1080']), '-c:v', 'libx264',
  '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', wa]);
// The frames stay in <out>.frames/ for the next --redo.
const mb = f => (statSync(f).size / 1048576).toFixed(1) + ' MB';
console.log(`wrote ${out} (${mb(out)}, ${n} frames at ${fps} fps, ${partial ? redrawn + ' drawn again, ' + (n - redrawn) + ' reused' : 'all drawn'}) and its contact sheet` +
  `; ${wa} (${mb(wa)}) is the one to send on WhatsApp` +
  `\nburst sheets for the judges (six frames of each still moment, in time order): ${bursts.join(', ')}`);
if (still.length) console.log(`WARNING nothing moves in ${still.join(', ')}: the judges will score its motion low. Tap something with --stop "<sel>|<s>|<tap>", or move the stop to where the motion is.`);
