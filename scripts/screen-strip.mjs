#!/usr/bin/env node
/**
 * One picture of a whole page, screen by screen at a laptop size (1280x800), left to right in rows of four, so a
 * review starts from what the visitor sees rather than from the code (17 Nov 2026: comparing eight sites side by
 * side showed in one look that every site had the same menu bar, steps and closing band; until then there was no
 * such picture and a script had to be written for it). publish-page writes it for every check, as
 * <build>/screens.jpg; it never blocks a publish.
 *
 *   node scripts/screen-strip.mjs <url> <out.jpg> [max screens, default 16] [--size 1000x700]
 *   --size: a narrower window (1000x700 is a side pane); the judges get both (Tzvi, 29 Nov 2026: the Clean Plus phone
 *   looked wrong in his side pane and no judge had seen that width)
 *   --flow: the whole page every half screen instead (default up to 40 tiles), so the judges see how each section hands
 *   over to the next (rules 3aj.4, 1 Dec 2026: Boxed Israel's per-section stills hid two screens of empty ground and a
 *   map uncovered and flooded in the same half screen; only a half-screen sheet showed them). Tiles are labelled with
 *   how far down the page they are, and nothing is cut where a section starts.
 */
import fs from 'node:fs';
import { chromium } from 'playwright';

const rest = process.argv.slice(2), si = rest.indexOf("--size"), SIZE = si >= 0 ? rest.splice(si, 2)[1] : "1280x800";
const FLOW = rest.includes("--flow");
const [url, out, maxArg] = rest.filter((a) => a !== "--consent" && a !== "--flow");
if (!url || !out) { console.error('usage: node scripts/screen-strip.mjs <url> <out.jpg> [max screens]'); process.exit(2); }
const MAX = Number(maxArg) || (FLOW ? 40 : 16), [W, H] = SIZE.split("x").map(Number), cols = 4, tw = 480, th = 300;
// the preview server must answer before any browser starts (26 Nov 2026: a stopped server crashed three runs in ways
// that looked like faults in the tools)
if (/^https?:/i.test(url)) { try { await fetch(url, { signal: AbortSignal.timeout(8000) }); } catch { console.error(`${url} does not answer: start the preview server first (node scripts/serve-builds.mjs 8991)`); process.exit(2); } }
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: W, height: H } });
await p.goto(url, { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(1200);
// the first screen is taken once its arrival has finished, not part way through it (25 Nov 2026: judges scored a
// half-arrived opening as dim); endless animations are skipped, and the wait never runs past 8 s
const settle = (ms) => p.evaluate((ms) => Promise.race([
  Promise.all(document.getAnimations().filter((a) => { const t = a.effect?.getComputedTiming?.(); return t && Number.isFinite(t.endTime); }).map((a) => a.finished.catch(() => {}))),
  new Promise((r) => setTimeout(r, ms)),
]), ms).catch(() => {});
await settle(8000);
// --consent: decline a cookie or age wall before the first screen, the most private choice first (29 Nov 2026: 31 of 60
// saved venue sites were cookie pop-ups over every screen). Never on our own sites, which have none.
// run twice: some walls arrive seconds after load (Briogeo's cookie bar, 29 Nov 2026)
const clearWalls = async () => {
  for (const t of [/reject all/i, /^reject/i, /decline/i, /only (necessary|essential)/i, /necessary only/i, /deny/i, /^(ok|okay|got it|close|accept)$/i, /i am (over|21|18)|^yes$|enter/i]) {
    for (const f of p.frames()) {
      const b = f.getByRole('button', { name: t }).first();
      if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(800); break; }
    }
  }
  // then a newsletter or discount box: Escape, then its own close button, only inside a dialog or a fixed box, so a
  // page's menu is never pressed (29 Nov 2026: about a third of 741 saved shops were lost to such boxes)
  await p.keyboard.press('Escape').catch(() => {});
  await p.waitForTimeout(500);
  const closed = await p.evaluate(() => {
    const big = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.08; };
    const boxes = [...document.querySelectorAll('[role=dialog], [aria-modal=true], dialog[open], body *')].filter((e) => {
      const s = getComputedStyle(e); return (e.matches('[role=dialog], [aria-modal=true], dialog[open]') || s.position === 'fixed') && s.display !== 'none' && s.visibility !== 'hidden' && big(e) && !e.matches('header, nav, header *, nav *');
    });
    const word = /^(×|✕|x|close|no,? thanks|no thank you|not now|maybe later|skip|dismiss)$/i;
    let n = 0;
    for (const box of boxes) {
      const b = [...box.querySelectorAll('button, [role=button], a')].find((x) => word.test((x.getAttribute('aria-label') || x.innerText || x.title || '').trim()) || /close|dismiss/i.test(x.getAttribute('aria-label') || '') || /(^|[-_ ])close([-_ ]|$)/i.test(x.className?.baseVal ?? x.className ?? ''));
      if (b) { b.click(); n++; }
    }
    return n;
  }).catch(() => 0);
  if (closed) await p.waitForTimeout(800);
};
if (process.argv.includes('--consent')) { await clearWalls(); await p.waitForTimeout(2500); await clearWalls(); }
// walk down the page once as a visitor would, so every lazy photo is fetched and drawn before the screens are taken
for (let y = 0, end = await p.evaluate(() => document.documentElement.scrollHeight); y < end; y += 400) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(120); }
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(600); await settle(3000);
// each screen starts where a section starts, just under the fixed menu bar, as a visitor stops there (20 Nov 2026: cut
// at even steps, a judge read "headings clipped under the menu bar" that were only the sheet's cuts); a section taller
// than the screen gets a further stop every screen, labelled as the same section scrolled further (26 Nov 2026: a judge
// read a pinned section's two screens as "the same section shown twice"). Too many stops: an even sample of them.
const found = await p.evaluate((H) => {
  const bar = [...document.querySelectorAll('header, nav, .top')].find((e) => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().top <= 0);
  const barH = bar ? bar.getBoundingClientRect().height : 0, max = document.documentElement.scrollHeight - innerHeight;
  const root = document.querySelector('main') || document.body, out = [{ y: 0, start: 0, end: 0 }];
  for (const el of [...root.children, document.querySelector('footer')].filter(Boolean)) {
    if (el.offsetHeight < 60 || getComputedStyle(el).position === 'fixed') continue;
    const top = el.getBoundingClientRect().top + scrollY - barH, end = top + barH + el.offsetHeight;
    for (let y = top; y < top + el.offsetHeight - 80; y += H - barH) out.push({ y: Math.max(0, Math.min(max, Math.round(y))), start: Math.round(y), end, more: y > top });
  }
  // a short section the screen before already showed whole gets no screen of its own: shown twice, judges read it as
  // the same band repeated (Cakes by Tova, 23 Nov 2026, the closing band)
  out.sort((a, b) => a.y - b.y);
  const ys = [];
  for (const s of out) { const last = ys[ys.length - 1]; if (!ys.length || (s.y - last.y > 120 && s.end > last.y + H)) ys.push(s); }
  return { barH, ys };
}, H);
const { barH } = found;
const flowYs = FLOW ? await p.evaluate((H) => { const max = document.documentElement.scrollHeight - innerHeight, o = []; for (let y = 0; y <= max; y += H / 2) o.push({ y: Math.round(y), start: Math.round(y) }); return o; }, H) : null;
const stops = flowYs || found.ys;
const n = Math.min(MAX, stops.length);
const pick = stops.length <= MAX ? stops : Array.from({ length: n }, (_, i) => stops[Math.round((i * (stops.length - 1)) / (n - 1))]);
// each screen is cut where the next one starts, so a short section at the bottom of one screen and the top of the
// next is not shown twice (Cakes by Tova, 23 Nov 2026: both judges marked detail down for a "repeated" closing band
// that is on the page once); the cut part is left dark
const shots = [];
for (const [i, { y, start, more }] of pick.entries()) {
  await p.evaluate((y) => window.scrollTo(0, y), y);
  // and every later screen once what its scroll started has finished (26 Nov 2026, main: Clean Plus's map was taken
  // before its route had drawn); 600 ms first so scroll-started animations exist
  if (FLOW) await p.waitForTimeout(450); else { await p.waitForTimeout(600); await settle(7000); }
  // every picture on the screen shown before the shot (Cakes by Tova, 23 Nov 2026: two card photos not yet drawn read as
  // "empty tiles" to both judges); up to 8 s, then the shot is taken as it is
  await p.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 8000)), Promise.all([...document.images].filter((i) => {
    const b = i.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight && b.width > 0;
  }).map((i) => (i.complete ? i.decode() : new Promise((r) => { i.onload = i.onerror = r; }).then(() => i.decode())).catch(() => {})))]));
  // decoded is not yet drawn: after a jump, headless Chromium can shoot a lazy photo's box empty (Cakes by Tova, 25 Nov
  // 2026: two gift boxes loaded and decoded still came out as blank pink tiles, and both judges marked detail down)
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.waitForTimeout(400);
  // the last screen cannot scroll as far as its section's top (the page ends): it starts where that section starts, and
  // the screen before ends there, so no section shows a cut-off half in two tiles (24 Nov 2026: judges read a cut closing
  // band and a stray "Where Jerusalem" line that were the sheet's cuts)
  const skip = start > y ? Math.min(H - 120, start + barH - y) : 0, upTo = i + 1 < pick.length ? Math.min(H, pick[i + 1].start + barH - y) : H;
  const part = !FLOW && (skip > 0 || (upTo < H - 40 && upTo > barH + 80));
  const clip = part ? { x: 0, y: skip, width: W, height: Math.max(80, upTo - skip) } : undefined;
  shots.push({ b: (await p.screenshot({ type: 'jpeg', quality: 70, clip })).toString('base64'), h: part ? Math.round((clip.height * th) / H) : th, more });
}
const sheet = await browser.newPage({ viewport: { width: cols * (tw + 8) + 8, height: Math.ceil(n / cols) * (th + 8) + 8 } });
await sheet.setContent(`<body style="margin:0;padding:4px;background:#111;display:flex;flex-wrap:wrap">${shots.map((s, i) =>
  `<div style="position:relative;margin:4px;width:${tw}px;height:${th}px;background:#222"><img src="data:image/jpeg;base64,${s.b}" style="width:${tw}px;height:${s.h}px;display:block">${s.h < th - 30 ? `<i style="display:block;padding:8px 10px;font:italic 12px sans-serif;color:#888">not the page: this screen was cut where the next one starts</i>` : ''}<b style="position:absolute;left:6px;top:4px;font:12px sans-serif;color:#fff;background:#000a;padding:1px 5px">${i + 1}${FLOW ? ` · ${(pick[i].y / H).toFixed(1)} screens down` : s.more ? ' · same section as before, scrolled further (anything pinned stays put)' : ''}</b></div>`).join('')}</body>`);
await sheet.screenshot({ path: out, type: 'jpeg', quality: 80, fullPage: true });
await browser.close();
console.log(`${out}: ${n} screens of ${url}`);
