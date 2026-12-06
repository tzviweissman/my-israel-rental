#!/usr/bin/env node
/**
 * How fast a page loads for a customer on a phone with weak signal, not on our Wi-Fi (Tzvi, 5 Dec 2026, from Dylan
 * Bindrup's "How I Fix Slow Websites", docs/inspo/videos-2026-12-05). check-speed measures smoothness once loaded;
 * this measures the wait before it. Each page is opened the way Google's mobile test opens one: a 390x844 touch phone,
 * slow 4G (150 ms round trip, 1.6 Mbit/s down, 750 kbit/s up), the processor slowed 4 times, nothing cached. Then:
 *
 *   OPENING  when the biggest thing on the first screen appears (LCP). Over 4 s fails, over 2.5 s warns (Google's lines)
 *   WEIGHT   what the page downloads in its first 10 s. Over 5 MB fails, over 2.5 MB warns
 *   TAP      how long a tap on the first button or menu on the page takes to show its answer (INP).
 *            Over 500 ms fails, over 200 ms warns
 *   TOTAL    what a phone downloads in 20 s on a good connection, in real Chrome (films and videos included: slow 4G
 *            cannot show it, Finest Cut's phone took 11.7 MB, 6 Dec 2026). Over 10 MB fails, over 6 MB warns
 *
 *   node scripts/check-load.mjs <urls>       exit 1 when a page fails
 * Run by page-checks (new builds), not check-build or publish-page, so sites made before it are spared.
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.cwd() + '/')('playwright');

const urls = process.argv.slice(2);
if (!urls.length) { console.error('usage: node scripts/check-load.mjs <urls>'); process.exit(2); }
const browser = await chromium.launch();
const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
const sec = (ms) => (ms / 1000).toFixed(1) + ' s';
let bad = 0;
// One visit: when the opening appeared, what came down in 10 s, how long a tap took.
const visit = async (url) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => {
    window.__lcp = 0; window.__tap = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__tap = Math.max(window.__tap, e.duration); }).observe({ type: 'event', durationThreshold: 16 });
  });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1048576 / 8, uploadThroughput: 750 * 1024 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0, counting = true;
  cdp.on('Network.dataReceived', (e) => { if (counting) bytes += e.encodedDataLength; });
  const t0 = Date.now();
  await p.goto(url, { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(Math.max(0, 10000 - (Date.now() - t0)));
  counting = false;
  const lcp = await p.evaluate(() => window.__lcp).catch(() => 0);
  // TAP: the first button or menu toggle on the page (not a link, which would leave it)
  let tap = -1;
  const target = p.locator('button:visible, [aria-expanded]:visible, summary:visible').first();
  if (await target.count()) {
    try { await target.tap({ timeout: 3000 }); await p.waitForTimeout(1500); tap = await p.evaluate(() => window.__tap); } catch {}
  }
  await ctx.close();
  return { lcp, bytes, tap };
};
// TOTAL: one visit on a good connection in real Chrome (Playwright's own Chromium plays no H.264, so it skips videos)
const total = async (url) => {
  let b2 = browser;
  try { b2 = await chromium.launch({ channel: 'chrome' }); } catch {}
  const ctx = await b2.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');   // a new context has an empty cache; turning it off makes a video fetch its ranges twice
  let bytes = 0;
  cdp.on('Network.dataReceived', (e) => { bytes += e.encodedDataLength; });
  await p.goto(url, { waitUntil: 'commit', timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(20000);
  await ctx.close(); if (b2 !== browser) await b2.close();
  return bytes;
};
for (const url of urls) {
  // Timings swing between visits (Cakes by Tova: 6.2 s, then 3.5 s), so each page is visited twice and the better
  // of each figure counts, as check-speed counts a page heavy only when it is heavy both times.
  const a = await visit(url), z = await visit(url);
  const best = (x, y) => (x > 0 && y > 0 ? Math.min(x, y) : Math.max(x, y));
  const lcp = best(a.lcp, z.lcp), bytes = Math.min(a.bytes, z.bytes), tap = a.tap < 0 || z.tap < 0 ? Math.max(a.tap, z.tap) : Math.min(a.tap, z.tap);
  const all = await total(url);
  const why = [], warn = [];
  if (!lcp) warn.push('OPENING nothing on the first screen counted as its opening in 10 s');
  else if (lcp > 4000) why.push(`OPENING the first screen appears after ${sec(lcp)} (over 4 s): a smaller opening picture loaded first, scripts and films held back`);
  else if (lcp > 2500) warn.push(`OPENING the first screen appears after ${sec(lcp)} (aim for 2.5 s)`);
  if (bytes > 5 * 1048576) why.push(`WEIGHT ${mb(bytes)} in the first 10 s (over 5 MB): pictures as WebP at the size shown, films that wait for the scroll`);
  else if (bytes > 2.5 * 1048576) warn.push(`WEIGHT ${mb(bytes)} in the first 10 s (aim for 2.5 MB)`);
  if (all > 10 * 1048576) why.push(`TOTAL a phone downloads ${mb(all)} in 20 s (over 10 MB): phone films play a light video and fetch no frames (starter film.js); a food site plays a short loop (data-phone-loop, 3ac.1)`);
  else if (all > 6 * 1048576) warn.push(`TOTAL a phone downloads ${mb(all)} in 20 s (aim for 6 MB)`);
  if (tap > 500) why.push(`TAP a tap takes ${Math.round(tap)} ms to answer (over 500 ms): too much script running`);
  else if (tap > 200) warn.push(`TAP a tap takes ${Math.round(tap)} ms to answer (aim for 200 ms)`);
  console.log(`${why.length ? 'FAIL' : warn.length ? 'WARN' : 'ok  '} ${url}  (opening ${lcp ? sec(lcp) : '?'}, ${mb(bytes)}, tap ${tap < 0 ? 'none found' : Math.round(tap) + ' ms'}, ${mb(all)} in 20 s)`);
  for (const w of [...why, ...warn]) console.log('     ' + w);
  if (why.length) bad++;
}
await browser.close();
process.exitCode = bad ? 1 : 0;
