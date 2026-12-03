// A clean video of a page or site idea, to send to the owner: full quality, no cursor, no test moves.
//
//   node scripts/record-owner-video.mjs <url> [--out name] [--laptop|--phone|--both] [--type "<selector>=<text>"]
//        [--scroll "<selector>"] [--scroll-ms 7000] [--wait 5000] [--hold 2500] [--click "<sel>|<sel>"] [--click-ms 1400]
//
// What it does, in order: opens the page and lets its opening play (--wait ms); if --type is given, clears that field
// and types the text one letter at a time; then scrolls slowly and evenly (eased, --scroll-ms) to the end of the
// --scroll element, or to the end of the page; holds (--hold ms) and fades out. It also writes <name>-<kind>-sheet.jpg:
// 12 frames of the scroll, taken from the video itself, to look at before sending (Tzvi, 2 Dec 2026: a spill that
// showed in page stills was missing from the video; look at what the owner will see). --both (the default) makes
// <name>-laptop.mp4 (1440x900) and <name>-phone.mp4 (390x844 at 2x, a touch phone, upright), because most owners
// watch on a phone and the page lays itself out differently there. Before a phone video it warns when the biggest thing on
// the first screen covers under a quarter of it, which reads small in an owner's hand.
//
// Why not Playwright's own video: it is low quality and runs at about 25 frames a second. This takes Chrome's own
// repaints (screencast) with their real times and joins them at 30 a second, so motion plays at true speed.
// The graphics card is switched on: without it a canvas page measured 9 frames a second and looked broken when it
// was not (Spelled Out, Boxed Israel, 2 Dec 2026). Headless only; a visible window cannot start from Claude's shell.
// A live-site visit adds " mir-check" to the browser name, so it is not counted as a visitor.
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium, devices } = createRequire(path.join(root, 'package.json'))('playwright');

const argv = process.argv.slice(2);
const url = argv.find(a => /^https?:|^file:/.test(a));
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = k => argv.includes('--' + k);
if (!url) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 9).join('\n')); process.exit(1); }
const name = opt('out', 'owner-video').replace(/\.mp4$/, '');
const kinds = flag('laptop') ? ['laptop'] : flag('phone') ? ['phone'] : ['laptop', 'phone'];
const WAIT = +opt('wait', 5000), HOLD = +opt('hold', 2500), SCROLL_MS = +opt('scroll-ms', 7000);
const typeArg = opt('type', null), scrollSel = opt('scroll', null);

const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const kind of kinds) {
  const phone = kind === 'phone';
  const base = phone ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } };
  const ua = (base.userAgent || (await browser.newPage().then(async p => { const u = await p.evaluate(() => navigator.userAgent); await p.close(); return u; }))) + ' mir-check';
  const context = await browser.newContext({ ...base, userAgent: ua });
  const pg = await context.newPage();
  const cdp = await context.newCDPSession(pg);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'owner-video-'));
  const times = [];
  cdp.on('Page.screencastFrame', async f => {
    fs.writeFileSync(path.join(dir, String(times.length).padStart(5, '0') + '.jpg'), Buffer.from(f.data, 'base64'));
    times.push(f.metadata.timestamp);
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
  });
  const W = base.viewport.width * (base.deviceScaleFactor || 1), H = base.viewport.height * (base.deviceScaleFactor || 1);
  await pg.goto('about:blank');
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H });
  await pg.goto(url, { waitUntil: 'load' });
  const firstPageFrame = times.length;               // frames before this are the blank tab
  await pg.waitForTimeout(WAIT);
  if (phone) {
    // How much of the phone's first screen the biggest thing on it covers (its outline box): ink that differs from the
    // page's edge colour, joined into blobs. Under a quarter reads small in an owner's hand (Spelled Out's one-line
    // SAVTA covered 10%, 2 Dec 2026). A warning only: the video is still made.
    const shot = 'data:image/png;base64,' + (await pg.screenshot()).toString('base64');
    const share = await pg.evaluate(src => new Promise(done => { const im = new Image(); im.onload = () => {
      const w = Math.round(im.width / 8), h = Math.round(im.height / 8), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data;
      const at = i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], edge = [];
      for (let x = 0; x < w; x++) edge.push(at(x), at((h - 1) * w + x));
      const bg = [0, 1, 2].map(k => edge.map(p => p[k]).sort((a, b) => a - b)[edge.length >> 1]);
      const ink = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const p = at(i); ink[i] = Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 100; }
      const seen = new Uint8Array(w * h), R = 14; let best = 0;   // R: gaps of up to 14 cells (56 css px) still join, so a word, or a big name on two lines, is one blob
      for (let s = 0; s < w * h; s++) { if (!ink[s] || seen[s]) continue;
        let x0 = w, y0 = h, x1 = 0, y1 = 0; const st = [s]; seen[s] = 1;
        while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
          for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X;
            if (X >= 0 && Y >= 0 && X < w && Y < h && ink[j] && !seen[j]) { seen[j] = 1; st.push(j); } } }
        best = Math.max(best, (x1 - x0 + 1) * (y1 - y0 + 1)); }
      done(best / (w * h)); }; im.src = src; }), shot);
    if (share < .25) console.log(`warning: on the phone the biggest thing on the first screen covers only ${Math.round(share * 100)}% of it; under 25% reads small in an owner's hand. Make it bigger on phones before sending.`);
  }
  if (typeArg) {
    const [sel, ...rest] = typeArg.split('='), text = rest.join('=');
    await pg.click(sel); await pg.waitForTimeout(500);
    await pg.fill(sel, ''); await pg.dispatchEvent(sel, 'input'); await pg.waitForTimeout(900);
    for (const c of text) { await pg.keyboard.type(c); await pg.waitForTimeout(500); }
    await pg.waitForTimeout(2600);
    await pg.evaluate(() => document.activeElement && document.activeElement.blur());
  }
  const scrollFrame = times.length;
  await pg.evaluate(([sel, D]) => new Promise(done => {
    const el = sel && document.querySelector(sel);
    const end = el ? el.getBoundingClientRect().top + scrollY + el.offsetHeight - innerHeight : document.documentElement.scrollHeight - innerHeight;
    const from = scrollY, t0 = performance.now();
    (function f() {
      const u = Math.min(1, (performance.now() - t0) / D), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      scrollTo(0, from + (end - from) * e); u < 1 ? requestAnimationFrame(f) : done();
    })();
  }), [scrollSel, SCROLL_MS]);
  // --click "<sel>|<sel>|...": after the scroll, taps each in turn, --click-ms apart (default 1400), so a switcher or tabs
  // show in the owner's video too (Boxed Israel's box buttons needed a one-off script, 3 Dec 2026). The sheet covers them
  for (const sel of (opt('click', '') || '').split('|').filter(Boolean)) {
    await pg.locator(sel).first().click(); await pg.waitForTimeout(+opt('click-ms', 1400));
  }
  const scrollEndFrame = times.length;
  await pg.waitForTimeout(HOLD);
  await cdp.send('Page.stopScreencast');
  await context.close();

  const ts = times.slice(firstPageFrame), list = [];
  ts.forEach((t, i) => { list.push(`file '${path.join(dir, String(i + firstPageFrame).padStart(5, '0') + '.jpg').replace(/\\/g, '/')}'`, `duration ${((ts[i + 1] ?? t + .04) - t).toFixed(4)}`); });
  fs.writeFileSync(path.join(dir, 'list.txt'), list.join('\n'));
  const len = ts.at(-1) - ts[0], out = path.resolve(`${name}-${kind}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
    '-vf', `fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,fade=t=out:st=${Math.max(0, len - .8).toFixed(2)}:d=0.8,format=yuv420p`,
    '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', '-an', out]);
  fs.rmSync(dir, { recursive: true, force: true });
  const s0 = (times[scrollFrame] ?? ts[0]) - ts[0], s1 = (times[scrollEndFrame - 1] ?? ts.at(-1)) - ts[0], sheet = out.replace(/.mp4$/, "-sheet.jpg");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", s0.toFixed(2), "-t", Math.max(.5, s1 - s0).toFixed(2), "-i", out,
    "-vf", `fps=${(12 / Math.max(.5, s1 - s0)).toFixed(4)},scale=${phone ? 200 : 360}:-2,tile=6x2`, "-frames:v", "1", sheet]);
  const gaps = ts.slice(1).map((t, i) => t - ts[i]);
  console.log(`${kind}: ${out}  ${len.toFixed(1)} s, ${ts.length} repaints (${Math.round(ts.length / len)} a second while recording; a still page sends none), longest gap ${Math.round(Math.max(...gaps) * 1000)} ms
  look at the scroll before sending: ${sheet}`);
}
await browser.close();
