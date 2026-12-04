#!/usr/bin/env node
/**
 * Is the page smooth on a phone? (Tzvi, 26-27 Oct 2026: "the pages arent so smooth on mobile",
 * then "how can we get it right more often the first time": a measured limit, not a rule to remember.)
 *
 *   node scripts/check-speed.mjs <url> [more urls]
 *
 * Each page on a phone-sized Chrome (390x844, 3x pixels) slowed 4x, which is about what an iPhone gives
 * a web page: scroll the first three screens a frame at a time and time each frame, then leave it alone
 * for 2 s and measure how busy it stays. Fails (exit 1) with:
 *   HEAVY  the average scrolled frame takes over LIMIT_MS (a plain page takes ~17; the openings that
 *          stuttered on Tzvi's phone took 56 to 284; the fixed ones 17 to 35)
 *   BUSY   the page keeps working over IDLE_PCT% of the time while nobody touches it (a loop that never
 *          stops, clips playing out of sight: Whipped Cup was 94%, L.A. Cholent 98%)
 * Both are timing measures, so publish-page runs this once more before a failure counts. And other sessions' browsers
 * make a page look heavy (Cakes by Tova, 29 Nov 2026: 134 ms busy, 33 ms alone), so each page waits until the computer
 * is quiet (under QUIET_PCT% busy, up to 3 minutes), and a HEAVY page is measured once more after another wait: it
 * counts only if it is heavy both times; a BUSY page likewise counts only if busy both times. Each line says how busy the computer was.
 * Run from the repo (it uses its Playwright).
 */
import { createRequire } from 'node:module';
import os from 'node:os';
const { chromium } = createRequire(process.cwd() + '/')('playwright');

const LIMIT_MS = 45, IDLE_PCT = 30, QUIET_PCT = 40;
// how busy the whole computer is over one second, every core counted
const cpuTimes = () => os.cpus().reduce((a, c) => { const t = c.times; a.busy += t.user + t.nice + t.sys + t.irq; a.all += t.user + t.nice + t.sys + t.irq + t.idle; return a; }, { busy: 0, all: 0 });
const load = async () => { const a = cpuTimes(); await new Promise((r) => setTimeout(r, 1000)); const z = cpuTimes(); return Math.round((z.busy - a.busy) / Math.max(1, z.all - a.all) * 100); };
const waitQuiet = async () => {
  let pct = await load();
  for (let waited = 0; pct > QUIET_PCT && waited < 180; waited += 11) { await new Promise((r) => setTimeout(r, 10000)); pct = await load(); }
  return pct;
};
const urls = process.argv.slice(2);
if (!urls.length) { console.error('usage: node scripts/check-speed.mjs <url> [more urls]'); process.exit(2); }
const b = await chromium.launch();
let bad = 0;
const measure = async (url) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  try {
    const before = await waitQuiet();
    await p.goto(url, { waitUntil: 'load', timeout: 90000 });
    // first pictures and fonts in, and a phone opening that plays by itself (4 to 8 s, rules 3ac.1) has finished:
    // what loads or plays later is the page's own business
    await p.waitForTimeout(9000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Performance.enable');
    const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const a = await m(); await p.waitForTimeout(2000); const z = await m();
    const idle = Math.round((z.TaskDuration - a.TaskDuration) / (z.Timestamp - a.Timestamp) * 100);
    const ms = await p.evaluate(async () => {
      document.documentElement.style.scrollBehavior = 'auto';
      const target = Math.min(document.documentElement.scrollHeight - innerHeight, innerHeight * 3), steps = 90;
      if (target < innerHeight * 0.5) return null;   // nothing to scroll
      const t0 = performance.now();
      for (let i = 1; i <= steps; i++) { scrollTo(0, Math.round(target * i / steps)); await new Promise((r) => requestAnimationFrame(() => r())); }
      return (performance.now() - t0) / steps;
    });
    return { ms, idle, before };
  } finally { await ctx.close(); }
};
for (const url of urls) {
  const name = url.replace(/^https?:\/\/[^/]+\//, '') || url;
  try {
    let { ms, idle, before } = await measure(url);
    if (idle > IDLE_PCT) {   // busy once: the same page read 27% and 38% on one day (Rendrly, 4 Dec 2026), so measure again
      const first = idle;
      ({ ms, idle, before } = await measure(url));
      if (idle <= IDLE_PCT) console.log(`${name}: ${first}% busy at first, ${idle}% the second time: not counted`);
    }
    if (ms != null && ms > LIMIT_MS) {   // heavy once: wait for a quiet computer and measure again
      const first = Math.round(ms);
      ({ ms, idle, before } = await measure(url));
      if (ms <= LIMIT_MS) console.log(`${name}: ${first} ms/frame at first, ${Math.round(ms)} the second time (the computer was busy): not counted`);
    }
    if (ms != null && ms > LIMIT_MS) { bad++; console.log(`HEAVY  ${name}: ${Math.round(ms)} ms a scrolled frame on a slowed phone (limit ${LIMIT_MS}). Look for: a picture decoded on every frame (draw only when the frame changes, keep a few decoded), styles rewritten every frame (write only what changed; never set a CSS custom property on a parent of many elements per frame), layout read after each write, a canvas larger than its pictures, many pieces moved by style each frame (tie them to the scroll with animations instead, as the home opening does), a big picture inside every piece (give each only its own part)`); }
    if (idle > IDLE_PCT) { bad++; console.log(`BUSY   ${name}: ${idle}% busy while nobody touches it (limit ${IDLE_PCT}%). Look for: a requestAnimationFrame loop that never stops (run it only while its scene is on screen and moving), clips playing out of sight, text rewritten every frame`); }
    console.log(`${name}: ${ms == null ? 'no scroll' : Math.round(ms) + ' ms/frame'}, idle ${idle}%, computer ${before}% busy before${before > QUIET_PCT ? ' (never got quiet in 3 minutes: run it again later if it failed)' : ''}`);
  } catch (e) {
    bad++; console.log(`BROKEN ${url}: ${e.message.split('\n')[0]}`);
  }
}
await b.close();
console.log(bad ? `speed: ${bad} problem(s)` : 'speed: every page is smooth on a slowed phone');
process.exit(bad ? 1 : 0);
