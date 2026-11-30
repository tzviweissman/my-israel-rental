#!/usr/bin/env node
/**
 * One part of the home page leads into the next (Tzvi, 18 Nov 2026: "make things go from one page into the next",
 * from the 17 Nov videos; rules 3ae). Ours stop every section at a straight edge, so the page reads as a stack of boxes.
 *
 * On the home page (index.html or /) at a laptop (1366x800), the top-level sections of <main> (or <body>):
 *   CROSS   at least one picture, film or object (img, video, canvas, svg, picture, or anything marked data-cross)
 *           sits across the line between two neighbouring sections, at least 48 px into each (3ae.1)
 *   TRAVEL  one element marked data-travel stays in view while you scroll at least a screen and a half, and the
 *           section under the middle of the screen is a different one when it is last seen than when it is first
 *           seen: one object that goes down the page with you (3ae.2)
 *   SMOOTH  the data-travel object, driven by a real mouse wheel (100 px notches, about 12 a second, to the bottom),
 *           never moves more than 150 px in a 60th of a second while it shows, and no more than 1 in 20 runs of 30
 *           frames average under 50 frames a second (Homespread, 30 Nov 2026: TRAVEL passed while the loaf jumped 1,148 px in one frame and
 *           fell to 25 fps when large; Tzvi: "very glitchy"). The starter's travel.js is built to pass it.
 * A page of fewer than three such sections is not judged.
 * Since 22 Nov 2026 both are choices (rules 3ai.2): CROSS is judged only on a page with a data-cross mark, TRAVEL
 * only on one with data-travel. A page that marks neither passes.
 *
 * Passes on: none found yet (18 Nov 2026: Graza, Omsom, Blue Bottle, Diaspora, Flamingo Estate, Brightland,
 * Boomball and Monarque fail CROSS; Era Residence passed but its picture showed only a loading screen). Look at
 * the first site built to 3ae.
 *
 *   node scripts/check-seams.mjs <url> [more urls]      exit 1 on a home page that fails
 *   node scripts/check-seams.mjs --self-test           proves it passes a page that has both and fails one that has neither
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const INTO = 48;

async function judge(browser, url) {
  const p = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  try {
    await p.goto(url, { waitUntil: 'load', timeout: 45000 });
    await p.waitForTimeout(400);
    // scroll through once so lazy pictures and reveals are in their final place
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 600) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(60); }
    const tops = () => p.evaluate(() => {
      let root = document.querySelector('main') || document.body;
      // a shop that wraps the whole page in one div (Olipop, Omsom, Blue Bottle): go down to where the sections are
      const kids = (r) => [...r.children].filter((e) => e.offsetHeight > 60 && !/^(SCRIPT|STYLE|HEADER|NAV|FOOTER)$/.test(e.tagName));
      while (kids(root).length < 3 && kids(root).length && kids(root).sort((a, b) => b.offsetHeight - a.offsetHeight)[0].offsetHeight > 0.6 * root.offsetHeight)
        root = kids(root).sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
      return [...root.children].filter((e) => !/^(SCRIPT|STYLE|HEADER|NAV|NOSCRIPT|TEMPLATE)$/.test(e.tagName)
        && getComputedStyle(e).position !== 'fixed' && e.offsetHeight > 60)
        .map((e) => { const r = e.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, name: e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') }; });
    });
    const secs = await tops();
    if (secs.length < 3) return { url, skip: true };
    const cross = await p.evaluate(({ secs, INTO }) => {
      const lines = secs.slice(1).map((s, i) => ({ y: s.top, between: `${secs[i].name} / ${s.name}` }));
      for (const m of document.querySelectorAll('img, video, canvas, svg, picture, [data-cross]')) {
        const cs = getComputedStyle(m); if (cs.visibility === 'hidden' || +cs.opacity < 0.1) continue;
        let fixed = false; for (let x = m; x; x = x.parentElement) if (getComputedStyle(x).position === 'fixed') { fixed = true; break; }
        if (fixed) continue;
        // only the part that shows: cut by every ancestor that hides its overflow (an opening film taller than its
        // section is clipped at the line, which first read as three false crossings, 18 Nov 2026)
        const b = m.getBoundingClientRect(); let top = b.top, bottom = b.bottom;
        for (let x = m.parentElement; x && x !== document.body; x = x.parentElement) {
          const o = getComputedStyle(x); if (!/hidden|clip|auto|scroll/.test(o.overflowY + o.overflow)) continue;
          const r = x.getBoundingClientRect(); top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom);
        }
        if (b.width < 60 || bottom - top < 60) continue;
        top += scrollY; bottom += scrollY;
        for (const l of lines) if (top <= l.y - INTO && bottom >= l.y + INTO) return `${l.between} at ${Math.round(l.y)} px`;
      }
      return null;
    }, { secs, INTO });
    // TRAVEL: sample every half screen
    const travel = { marked: await p.$('[data-travel]') !== null, span: 0, from: null, to: null };
    if (travel.marked) {
      let first = null, last = null;
      for (let y = 0; y < H; y += 400) {
        await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(80);
        const s = await p.evaluate((secs) => {
          const m = document.querySelector('[data-travel]'); const r = m.getBoundingClientRect(); const cs = getComputedStyle(m);
          const seen = r.bottom > 0 && r.top < innerHeight && r.width > 0 && cs.visibility !== 'hidden' && +cs.opacity >= 0.1;
          const mid = scrollY + innerHeight / 2; const under = secs.find((x) => mid >= x.top && mid < x.bottom);
          return { seen, at: scrollY, under: under ? under.name : null };
        }, secs);
        if (s.seen) { first ??= s; last = s; }
      }
      if (first) Object.assign(travel, { span: last.at - first.at, from: first.under, to: last.under });
      Object.assign(travel, await wheel(p, H));
    }
    return { url, cross, crossMarked: await p.$('[data-cross]') !== null, travel, needSpan: 1.5 * 800 };
  } catch (e) { return { url, error: e.message.split('\n')[0] }; } finally { await p.close(); }
}

// SMOOTH: scroll back to the top, then wheel down the page logging the travelling object every animation frame
const JUMP = 150, FPS = 50;
async function wheel(p, H) {
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__trv = []; const m = document.querySelector('[data-travel]');
    const tick = (t) => { const r = m.getBoundingClientRect(), cs = getComputedStyle(m);
      window.__trv.push([t, r.left + r.width / 2, r.top + r.height / 2, r.width > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity >= .05]);
      if (!window.__trvStop) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await p.mouse.move(683, 400);
  for (let y = 0; y < H; y += 100) { await p.mouse.wheel(0, 100); await p.waitForTimeout(80); }
  await p.waitForTimeout(1200);
  const log = await p.evaluate(() => { window.__trvStop = true; return window.__trv; });
  let jump = 0, jumpAt = 0, slow = 0;
  for (let i = 1; i < log.length; i++) {
    if (!log[i][3] && !log[i - 1][3]) continue;
    // appearing or vanishing counts only as a move when it was seen in both frames
    // per 60th of a second, so one frame the machine dropped (a 35 ms gap) is not read as a jump of the page's making
    if (log[i][3] && log[i - 1][3]) { const j = Math.hypot(log[i][1] - log[i - 1][1], log[i][2] - log[i - 1][2]) * 16.7 / Math.max(16.7, log[i][0] - log[i - 1][0]); if (j > jump) { jump = j; jumpAt = Math.round(log[i][0]); } }
  }
  // frame rate only while it shows: every run of 30 frames in a row in which it shows in all of them; it fails when
  // more than 1 in 20 of those runs are under 50 a second (one busy moment of the machine running the check is not
  // the page: Homespread passed twice and failed once at 41 fps on the same build, 30 Nov 2026)
  let run = 0, runs = 0, slowRuns = 0, worst = 0;
  for (let i = 1; i < log.length; i++) { run = log[i][3] && log[i - 1][3] ? run + 1 : 0;
    if (run >= 30) { const ms = (log[i][0] - log[i - 30][0]) / 30; runs++; if (1000 / ms < FPS) { slowRuns++; worst = Math.max(worst, ms); } } }
  if (slowRuns > runs / 20) slow = worst;
  const shown = log.filter((r) => r[3]);
  return { jump: Math.round(jump), jumpAt, slowMs: +slow.toFixed(1), frames: shown.length };
}

function report(r) {
  if (r.error) { console.log(`SEAMS  ${r.url}\n  LOAD: ${r.error}`); return false; }
  if (r.skip) { console.log(`${r.url}: fewer than three sections, not judged`); return true; }
  const why = [];
  // 3ae is a choice since 22 Nov 2026 (rules 3ai.2): each is judged only when the page marks it (data-cross, data-travel)
  if (!r.cross && r.crossMarked) why.push(`CROSS: the page marks data-cross, but nothing sits across a line between two sections (a picture or object at least ${INTO} px into each, 3ae.1)`);
  const t = r.travel;
  if (t.marked && (t.span < r.needSpan || !t.from || t.from === t.to)) why.push(`TRAVEL: [data-travel] is in view for ${t.span} px of scroll (${t.from} to ${t.to}); it must stay ${r.needSpan} px and reach another section (3ae.2)`);
  if (t.marked && t.frames && t.jump > JUMP) why.push(`SMOOTH: [data-travel] moved ${t.jump} px between two frames (${t.jumpAt} ms into a real wheel scroll); at most ${JUMP}. Give each move scroll of its own and follow a smoothed scroll (scrollcraft/starter/travel.js)`);
  if (t.marked && t.frames && t.slowMs) why.push(`SMOOTH: [data-travel] ran under ${FPS} frames a second in more than 1 in 20 stretches of 30 frames (down to ${Math.round(1000 / t.slowMs)}). No CSS filter on it and no width changes (scale it), as in scrollcraft/starter/travel.js`);
  if (r.cross) why.push(`(crosses ${r.cross})`);
  if (why.length > (r.cross ? 1 : 0)) { console.log(`SEAMS  ${r.url}\n  ${why.join('\n  ')}`); return false; }
  console.log(`${r.url}: checked (crosses ${r.cross}; travels ${t.from} to ${t.to}${t.frames ? `, biggest move ${t.jump} px a frame` : ''})`);
  return true;
}

if (process.argv[2] === '--self-test') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'seams-'));
  const sec = (id, bg, extra = '') => `<section id="${id}" style="height:900px;background:${bg};position:relative">${extra}</section>`;
  const good = `<!doctype html><body style="margin:0"><main>${sec('a', '#eee')}${sec('b', '#123', '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" style="position:absolute;bottom:-120px;left:40%;width:240px;height:240px">')}${sec('c', '#fff')}${sec('d', '#333')}</main>
    <div data-travel style="position:fixed;right:20px;top:300px;width:80px;height:80px;background:red"></div></body>`;
  const bad = `<!doctype html><body style="margin:0"><main>${sec('a', '#eee', '<div style="overflow:hidden;height:900px;position:relative"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" style="position:absolute;top:700px;width:240px;height:400px"></div>')}${sec('b', '#123')}${sec('c', '#fff')}</main><div data-travel style="width:80px;height:80px;background:red"></div></body>`;
  // the same good page, but its travelling object leaps across the screen at one scroll point (SMOOTH)
  const jumpy = good.replace('</body>', '<script>var d=document.querySelector("[data-travel]");addEventListener("scroll",function(){d.style.right=scrollY>1200?"1100px":"20px"})</script></body>');
  fs.writeFileSync(path.join(dir, 'jumpy-index.html'), jumpy);
  // and one whose every frame takes 35 ms of work (under 30 frames a second)
  fs.writeFileSync(path.join(dir, 'slow-index.html'), good.replace('</body>', '<script>(function f(){var t=performance.now();while(performance.now()-t<35);requestAnimationFrame(f)})()</script></body>'));
  fs.writeFileSync(path.join(dir, 'good-index.html'), good); fs.mkdirSync(path.join(dir, 'bad')); fs.writeFileSync(path.join(dir, 'bad', 'index.html'), bad);
  const browser = await chromium.launch();
  const g = await judge(browser, pathToFileURL(path.join(dir, 'good-index.html')).href);
  const b = await judge(browser, pathToFileURL(path.join(dir, 'bad', 'index.html')).href);
  const j = await judge(browser, pathToFileURL(path.join(dir, 'jumpy-index.html')).href);
  const sl = await judge(browser, pathToFileURL(path.join(dir, 'slow-index.html')).href);
  await browser.close(); fs.rmSync(dir, { recursive: true, force: true });
  // a page that marks neither is not judged; one that marks data-travel and does not travel still fails
  const plain = { url: 'plain', cross: null, crossMarked: false, travel: { marked: false, span: 0, from: null, to: null }, needSpan: 1200 };
  const ok = g.cross && g.travel.span >= g.needSpan && g.travel.from !== g.travel.to && !b.cross && !(b.travel.span >= b.needSpan && b.travel.from !== b.travel.to) && report(plain) && !report(b)
    && g.travel.frames > 30 && g.travel.jump <= JUMP && report(g) && j.travel.jump > JUMP && !report(j) && sl.travel.slowMs > 20 && !report(sl);
  console.log(ok ? 'self-test: passes the page with both, fails the page with neither, the one whose object jumps and the slow one' : `self-test FAILED\n${JSON.stringify({ g, b, j, sl }, null, 1)}`);
  process.exit(ok ? 0 : 1);
}

const urls = process.argv.slice(2).filter((u) => /(\/|index\.html)(\?.*)?$/.test(u));
if (!process.argv[2]) { console.error('usage: node scripts/check-seams.mjs <url> [more urls] | --self-test'); process.exit(2); }
const browser = await chromium.launch();
let bad = 0;
for (const u of urls) if (!report(await judge(browser, u))) bad++;
await browser.close();
process.exit(bad ? 1 : 0);
