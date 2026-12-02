#!/usr/bin/env node
/**
 * How a page FEELS to scroll on a phone, as one measured line the judges are given (Tzvi, 2 Dec 2026: "Yes, build
 * them", after Homespread was judged 4.0 from stills while its phone drew 8 to 12 pictures a second; the idea is the
 * Awwwards jury skill's, where measurements are evidence beside the screenshots; rules 3aj.4).
 *
 *   node scripts/check-feel.mjs <url> [--out feel.json] [--cpu 4] [--runs 3]   (about three minutes; --runs 1 for a quick look)
 *
 * A 390x844 phone in the installed Chrome with this computer's graphics chip (the bundled browser draws everything on
 * the processor and its numbers mean nothing), the processor slowed four times, scrolled the way a thumb does: a flick
 * with its glide every 1.5 s, to the bottom or 40 flicks, three times over (the middle run is kept). In each screen of scroll the frames that came late are
 * counted (late: 30 pictures a second or fewer; very late: 20 or fewer), and the worst screen decides:
 *   SMOOTH  nothing to cap
 *   ROUGH   on the worst screen three frames in ten are very late
 *   SLOW    on the worst screen six in ten are very late
 * The limits sit just above what Awwwards Sites of the Day read here on 2 Dec 2026 (worst screen very late: Odyssee
 * 18%, ESR Bespoke 19%, Homespread 25%; Sweet Tape 97% and Homespread slowed twelve times 65% are SLOW), so ROUGH means
 * rougher than an award site. Half or more of the frames were "late" on all of them, so late frames are reported and
 * cap nothing.
 *   UNMEASURED  no graphics chip, or the page does not scroll by touch (it moves itself): caps nothing
 * Prints "Feel: ..." (judge-pack puts it in the brief and judges.mjs caps motion from it) and always exits 0: it
 * measures, the judging decides.
 * ponytail: the limits are set from six pages on one computer (docs/judge-juries.json has the award sites' own
 * readings), and a computer busy with other work reads worse: change ROUGH_BAD / SLOW_BAD here if phones in
 * hand disagree.
 */
import fs from 'node:fs';
import { chromium, devices } from 'playwright';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const out = opt('--out'), CPU = Number(opt('--cpu', 4)), url = args[0];
if (!url) { console.error('usage: node scripts/check-feel.mjs <url> [--out feel.json] [--cpu 4] [--runs 3]'); process.exit(2); }
const LATE_MS = 25, BAD_MS = 42;                        // a frame that missed 60 a second; one at 20 a second or worse
const ROUGH_BAD = 0.3, SLOW_BAD = 0.6;                  // shares of the worst screen's frames that are very late
const W = 390, H = 844;
const done = (r) => { if (out) fs.writeFileSync(out, JSON.stringify(r, null, 1)); console.log(r.line); process.exit(0); };

// three runs, the middle one kept (2 Dec 2026: the same Homespread page read 19% and 25% very late on its worst screen
// minutes apart, with other work running on the computer): one busy moment cannot flip the verdict
const RUNS = Number(opt('--runs', 3));
if (RUNS > 1) {
  const { spawnSync } = await import('node:child_process'), os = await import('node:os'), path = await import('node:path');
  const rs = [];
  for (let i = 0; i < RUNS; i++) {
    const tmp = path.join(os.tmpdir(), `feel-${process.pid}-${i}.json`);
    spawnSync(process.execPath, [new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), url, '--runs', '1', '--cpu', String(CPU), '--out', tmp], { timeout: 240000 });
    try { rs.push(JSON.parse(fs.readFileSync(tmp, 'utf8'))); fs.rmSync(tmp); } catch { /* a run that wrote nothing is left out */ }
  }
  const ok = rs.filter((r) => r.verdict !== 'UNMEASURED').sort((a, z) => a.worstBad - z.worstBad);
  if (!ok.length) done(rs[0] || { url, verdict: 'UNMEASURED', line: 'Feel: UNMEASURED (no run finished)' });
  const r = ok[ok.length >> 1];
  r.runs = ok.map((x) => x.worstBad);
  r.line += ` The middle of ${ok.length} runs (worst screen very late: ${ok.map((x) => Math.round(x.worstBad * 100) + '%').join(', ')}).`;
  done(r);
}

// anything that breaks mid-run (a page that reloads itself, Chrome dying under the slowed processor) is a page not measured, never a crash
const broke = (e) => done({ url, verdict: 'UNMEASURED', line: `Feel: UNMEASURED (the browser failed while scrolling: ${String(e && e.message || e).split('\n')[0].slice(0, 120)})` });
process.on('uncaughtException', broke); process.on('unhandledRejection', broke);
let b;
try { b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }); }
catch { done({ url, verdict: 'UNMEASURED', line: 'Feel: UNMEASURED (Chrome is not installed on this computer)' }); }
const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, userAgent: devices['iPhone 13'].userAgent + ' mir-check' });
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
try { await p.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch { /* a page that never finishes loading is still scrolled */ }
await p.waitForTimeout(6000);
const geo = await p.evaluate(() => {
  let chip = '';
  try { const gl = document.createElement('canvas').getContext('webgl'); chip = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); } catch { /* no webgl */ }
  window.__log = []; const tick = (now) => { window.__log.push([now, scrollY]); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  return { chip, total: document.documentElement.scrollHeight - innerHeight, vh: innerHeight };
});
if (!geo.chip || /swiftshader|llvmpipe|software/i.test(geo.chip)) { await b.close(); done({ url, verdict: 'UNMEASURED', line: 'Feel: UNMEASURED (no graphics chip in this browser, so its frame times mean nothing)' }); }
if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
// a medium flick: the finger drags 30% of the screen in 130 ms and lets go, and the same touch carries on at a speed
// that dies away over 0.9 s, about one screen in all, as an iPhone's glide does (headless Chrome has no momentum of
// its own, and its synthesizeScrollGesture does nothing on an emulated phone)
let y = 0, flicks = 0;
for (; y < geo.total - 4 && flicks < 40; flicks++) {
  const tp = (yy) => [{ x: W / 2, y: yy }]; let fy = H * .7, v = H * .30 / 130, prev = Date.now();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(fy) });
  for (let el = 0; el < 1030;) { await p.waitForTimeout(8); const now = Date.now(), dt = now - prev; prev = now; el += dt;
    if (el > 130) v *= Math.pow(.004, dt / 900); fy -= v * dt; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(fy) }); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(500);
  const y1 = await p.evaluate(() => scrollY); if (y1 - y < 2) break; y = y1;
}
const log = await p.evaluate(() => window.__log);
await b.close();

const by = {}, all = [];
for (let i = 1; i < log.length; i++) {
  if (Math.abs(log[i][1] - log[i - 1][1]) < .5) continue;   // only frames in which the page moved
  const ms = log[i][0] - log[i - 1][0]; all.push(ms); (by[Math.floor(log[i][1] / geo.vh)] ||= []).push(ms);
}
// counted, not averaged: frames come in steps of 16.7 ms, so a middle frame is 16.7, 33.3 or 50 and nothing between,
// and one long hitch drags an average (Odyssee's first screen averaged 53 ms with 5% of its frames late)
const share = (a, ms) => a.filter((v) => v > ms).length / a.length;
const screens = Object.entries(by).filter(([, v]) => v.length >= 8).map(([k, v]) => ({ n: Number(k) + 1, late: share(v, LATE_MS), bad: share(v, BAD_MS) }));
if (!screens.length) done({ url, verdict: 'UNMEASURED', line: 'Feel: UNMEASURED (the page did not scroll under a thumb: it moves itself, or a gate covers it)' });
const w = screens.reduce((a, s) => (s.bad > a.bad || (s.bad === a.bad && s.late > a.late) ? s : a));
const verdict = w.bad >= SLOW_BAD ? 'SLOW' : w.bad >= ROUGH_BAD ? 'ROUGH' : 'SMOOTH';
const pc = (v) => Math.round(v * 100);
const r = { url, verdict, late: +share(all, LATE_MS).toFixed(3), bad: +share(all, BAD_MS).toFixed(3), worstScreen: w.n, worstLate: +w.late.toFixed(3), worstBad: +w.bad.toFixed(3),
  screens: Math.round(geo.total / geo.vh) + 1, perScreen: screens.map((s) => [s.n, pc(s.late), pc(s.bad)]), frames: all.length, flicks, cpu: CPU, chip: geo.chip };
r.line = `Feel: ${verdict}, on a phone (390x844, processor slowed ${CPU} times, ${flicks} thumb flicks): over the whole page ${pc(r.late)}% of frames came late (30 pictures a second or fewer) and ${pc(r.bad)}% very late (20 or fewer); on the worst screen (screen ${w.n} of ${r.screens}) ${pc(w.late)}% late and ${pc(w.bad)}% very late.`;
done(r);
