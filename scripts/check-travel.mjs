// check-travel.mjs: the object that travels down a home page (travel.js, data-travel; rules 3ae.2) is always seen whole
// and clear. Made from Homespread's loaf (30 Nov 2026): Tzvi saw it "half cut off on top of the screen", words crossed
// it, and a stop placed on the dip bowl had no place at all (NaN), so the loaf never reached the bowl and nothing said so.
//
//   node scripts/check-travel.mjs <url> [more urls] [--concept <build>/CONCEPT.md]
//        every page with [data-travel] at 1280x720, 1440x900 and 1920x1080, and every page with it or a story act on a
//        phone (390x844, touch) and a tablet (768x1024); a build's CONCEPT.md is found by the address's first folder
//        when serve-builds serves this checkout's builds (/<build>/), otherwise give it with --concept (publish-page does)
//   node scripts/check-travel.mjs --self-test          passes a clean page; fails one cut off, one with words over it,
//        one with a bad stop, one whose object never shows on a phone, and one wider than a phone
//
// Fails, one line each (the scroll and the size where it was seen):
//   CUT    the object shows (opacity over .02) cut by the fixed menu bar or a screen edge, except where it rides with
//          the page in a scene (a stop with ride: true at either end of its move: it leaves with that photo)
//   WORDS  readable words (not aria-hidden: giant backdrop words are) overlap it, beyond its cut-out's own margin
//   STOP   a stop from window.TRAVELS (travel.js pushes each one) has no number for its place, size or scroll, or
//          arrives at a scroll not later than the stop before it
//   PHONE  on a phone the travelling object never shows and no story act runs, while CONCEPT.md's "- phones:" line has
//          no quoted yes from Tzvi for that (1 Dec 2026: Homespread's loaf and act ran on laptops only, so on his phone
//          nothing moved, and every phone check had only asked that it "look as before"; rules 3aj.28)
//   WIDE   at 390 or 768 wide the page is wider than the screen at some point of the scroll (it can be dragged
//          sideways), with the element that sticks out named (Homespread's act halves made the phone page 547 wide)
// A page without [data-travel] or a story act is not judged.
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACT = '[data-travel], .story-act, .hs-act, [data-act]';   // a travelling object or a story act (act.js, Homespread's own)

let SIZES = [[1280, 720], [1440, 900], [1920, 1080]];
let STEP = 80;   // px of scroll between looks

// what is on the screen at this scroll: the object's frame box (not the shadow room under it), its opacity, the fixed
// bar's bottom, whether its move rides with the page, and the first readable words over it
const LOOK = () => {
  const m = document.querySelector('[data-travel]'), cs = getComputedStyle(m), r = m.getBoundingClientRect();
  const fh = m.dataset.frameH && m.height ? +m.dataset.frameH / m.height : 1;
  const box = { left: r.left, right: r.right, top: r.top, bottom: r.top + r.height * fh };
  const a = cs.display === 'none' || cs.visibility === 'hidden' ? 0 : +cs.opacity;
  let bar = 0;   // the menu bar: a seen fixed or sticky strip across the top
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e); if (s.position !== 'fixed' && s.position !== 'sticky') continue;
    if (e === m || e.closest('[data-travel]') || s.visibility === 'hidden' || +s.opacity < .1) continue;
    const q = e.getBoundingClientRect(); if (q.top <= 1 && q.height > 20 && q.height < innerHeight * .25 && q.width > innerWidth * .5) bar = Math.max(bar, q.bottom);
  }
  const t = (window.TRAVELS && window.TRAVELS[0]) ? window.TRAVELS[0].stops() : [];
  let ride = false;
  if (t.length) { let i = 0; while (i < t.length - 1 && scrollY > t[i + 1].s - (t[i + 1].hold || 0) / 2) i++; ride = !!(t[i].ride || (t[i + 1] || t[i]).ride || i === t.length - 1); }
  let words = null;
  if (a > .02) {
    // every piece of text, by the boxes of its letters (a Range), never its element's box: a short heading in a wide
    // column is not over an object resting in the empty half beside it, and text beside a tag (<p>Order <b>now</b>) counts
    const pad = (box.right - box.left) * .12;   // the cut-out's own transparent margin
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n && !words; n = walk.nextNode()) {
      const e = n.parentElement; if (!n.textContent.trim() || !e || e.closest('[aria-hidden="true"], [data-travel], script, style, noscript')) continue;
      const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.color === 'transparent' || s.color === 'rgba(0, 0, 0, 0)') continue;
      let up = e, gone = false; while (up && up !== document.body) { const u = getComputedStyle(up); if (+u.opacity < .1 || u.display === 'none') { gone = true; break; } up = up.parentElement; }
      if (gone) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) {
        if (!q.width || q.bottom < bar) continue;
        if (box.right - pad < q.left || box.left + pad > q.right || box.bottom - pad < q.top || box.top + pad > q.bottom) continue;
        words = n.textContent.trim().slice(0, 40); break;
      }
    }
  }
  return { box, a, bar, ride, words };
};

// CONCEPT.md's "- phones:" line, and whether it quotes Tzvi (his yes to what a phone gets)
function phonesLine(url, concept) {
  let f = concept;
  if (!f) { try { const seg = new URL(url).pathname.split('/').filter(Boolean)[0]; if (seg) f = path.join(ROOT, 'scrollcraft', 'builds', seg, 'CONCEPT.md'); } catch { /* not a web address */ } }
  const s = f && fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  const line = (/^\s*[-*]\s*phones\s*:(.*)$/im.exec(s) || [])[1] || '';
  return { line: line.trim(), yes: /["“][^"”]+["”]/.test(line), found: !!s };
}

// the phone and the tablet: does the object (or the act) ever show on a phone, and is the page ever wider than the screen
async function small(browser, url, concept) {
  const lines = [];
  for (const [w, h, phone] of [[390, 844, true], [768, 1024, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(2500);
    const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let seen = false, wide = null;
    for (let y = 0; y <= H + STEP; y += Math.max(STEP, 160)) {
      await p.evaluate((v) => scrollTo(0, v), Math.min(y, H)); await p.waitForTimeout(400);
      const r = await p.evaluate(([sel, W]) => {
        const shows = (e) => { if (!e) return false; const s = getComputedStyle(e), q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .02 && q.width > 0 && q.height > 0 && q.bottom > 0 && q.top < innerHeight; };
        const t = document.querySelector('[data-travel]'), a = [...document.querySelectorAll(sel)].filter((e) => !e.matches('[data-travel]'));
        let out = null;
        // against the screen's own width: a phone widens its layout to fit what sticks out, so innerWidth grows with it
        if (document.documentElement.scrollWidth > W + 1) {   // the outermost element that sticks out
          let best = null;
          for (const e of document.querySelectorAll('body *')) {
            const q = e.getBoundingClientRect(); if (q.right <= W + 1 || !q.width) continue;
            const s = getComputedStyle(e); if (s.position === 'fixed') continue;
            if (!best || !best.contains(e)) { if (!best || q.right > best.getBoundingClientRect().right || e.contains(best)) best = e; }
          }
          const nm = best ? best.tagName.toLowerCase() + (best.id ? '#' + best.id : '') + (typeof best.className === 'string' && best.className.trim() ? '.' + best.className.trim().split(/\s+/).slice(0, 2).join('.') : '') : 'something';
          // only a page that really moves sideways: a phone widens its whole layout to fit what sticks out and the finger
          // pans across it (innerWidth grows, scrollX stays 0); elsewhere it scrolls sideways; a page that clips its
          // overflow does neither
          const y0 = scrollY; scrollTo(W, y0); const moved = innerWidth > W + 1 || scrollX > 0; scrollTo(0, y0);
          if (moved) out = { width: document.documentElement.scrollWidth, el: nm };
        }
        // an act counts only when it runs: act.js's class on <html>, or its stage pinned over more than a screen and a
        // half (a section merely drawn on a phone, its act off, is not motion)
        const runs = document.documentElement.classList.contains('story-act-on') || a.some((e) => shows(e) && e.getBoundingClientRect().height > innerHeight * 1.5);
        return { seen: shows(t) || runs, wide: out };
      }, [ACT, w]);
      seen = seen || r.seen; if (r.wide && !wide) wide = { ...r.wide, y };
    }
    if (wide) lines.push(`WIDE ${w}x${h} at ${wide.y}: the page is ${wide.width} px wide on a ${w} px screen; ${wide.el} sticks out`);
    if (phone && !seen) {
      const c = phonesLine(url, concept);
      if (!c.yes) lines.push(`PHONE 390x844: the travelling object and the story act never show on a phone; give phones the motion, or put Tzvi's quoted yes on CONCEPT.md's "- phones:" line${c.line ? ` (now: ${c.line.slice(0, 60)})` : ''}${c.found ? '' : ' (no CONCEPT.md found for this address: pass --concept <build>/CONCEPT.md)'}`);
    }
    await ctx.close();
  }
  return lines;
}

async function judge(browser, url, concept) {
  const lines = [];
  const p0 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p0.goto(url, { waitUntil: 'load' });
  const kind = await p0.evaluate((sel) => ({ any: !!document.querySelector(sel), travel: !!document.querySelector('[data-travel]') }), ACT);
  await p0.close();
  if (!kind.any) return { url, lines, none: true };
  lines.push(...await small(browser, url, concept));
  for (const [w, h] of kind.travel ? SIZES : []) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(3500);
    // every mover's stops (window.TRAVELS); the sweep below follows the first one, the page's travelling object
    const all = await p.evaluate(() => (window.TRAVELS || []).map((T) => T.stops().map((t) => ({ x: t.x, y: t.y, w: t.w, s: t.s }))));
    const tag = `${w}x${h}`;
    all.forEach((stops, m) => stops.forEach((t, k) => {
      const who = `${all.length > 1 ? `mover ${m} ` : ''}stop ${k}`;
      for (const f of ['x', 'y', 'w', 's']) if (!Number.isFinite(t[f])) lines.push(`STOP ${tag} ${who}: its ${f} is not a number`);
      if (k && Number.isFinite(t.s) && Number.isFinite(stops[k - 1].s) && t.s <= stops[k - 1].s) lines.push(`STOP ${tag} ${who}: arrives at scroll ${Math.round(t.s)}, not after stop ${k - 1} (${Math.round(stops[k - 1].s)})`);
    }));
    const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let last = '';
    for (let y = 0; y <= H; y += STEP) {
      // travel.js eases after the scroll: look once it has settled (two looks 120 ms apart agree), at most 1.5 s
      await p.evaluate((v) => scrollTo(0, v), y);
      const at = () => p.evaluate(() => { const q = document.querySelector('[data-travel]').getBoundingClientRect(); return Math.round(q.left) + ',' + Math.round(q.top) + ',' + Math.round(q.width); });
      let was = await at();
      for (let k = 0; k < 12; k++) { await p.waitForTimeout(120); const now = await at(); if (now === was) break; was = now; }
      const r = await p.evaluate(LOOK);
      if (r.a <= .02) continue;
      const cut = [];
      if (!r.ride) {
        if (r.box.top < r.bar - 2) cut.push(`top ${Math.round(r.bar - r.box.top)}px under the bar`);
        if (r.box.bottom > h + 2) cut.push(`bottom ${Math.round(r.box.bottom - h)}px below the screen`);
        if (r.box.left < -2) cut.push(`left ${Math.round(-r.box.left)}px off the screen`);
        if (r.box.right > w + 2) cut.push(`right ${Math.round(r.box.right - w)}px off the screen`);
      }
      const line = cut.length ? `CUT ${tag} at ${y}: ${cut.join(', ')}` : r.words ? `WORDS ${tag} at ${y}: "${r.words}" over it` : '';
      const kind = line.split(' at ')[0] + (r.words || '');
      if (line && kind !== last) lines.push(line);   // one line for a run of the same problem
      last = line ? kind : '';
    }
    await p.close();
  }
  return { url, lines };
}

function report(r) {
  if (r.none) { console.log(`${r.url}: checked (no travelling object or story act)`); return true; }
  if (!r.lines.length) { console.log(`${r.url}: checked (the travelling object is whole and clear at ${SIZES.map((s) => s.join('x')).join(', ')}; it moves on a phone and the page is never wider than a phone or a tablet)`); return true; }
  console.log(`${r.url}:\n${r.lines.map((l) => '  ' + l).join('\n')}`); return false;
}

if (process.argv[2] === '--self-test') {
  SIZES = [[1440, 900]]; STEP = 300;   // its pages are small and still
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-'));
  // a fixed bar, three tall sections, an object held at the right; stops as travel.js would give them
  const page = (obj, extra = '', stops = '[{x:1200,y:400,w:120,s:0},{x:1200,y:2000,w:120,s:1600}]') => `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;font:16px sans-serif">
    <header style="position:fixed;top:0;left:0;right:0;height:60px;background:#fff;z-index:5">Shop</header>
    <main><section style="height:1200px;background:#eee;padding:120px 40px"><p style="width:min(400px, 60vw)">Words on the left.</p>${extra}</section>
    <section style="height:1200px;background:#ddd"></section><section style="height:1200px;background:#ccc"></section></main>
    <div data-travel style="position:fixed;${obj};width:120px;height:120px;background:#a60"></div>
    <script>window.TRAVELS=[{stops:function(){return ${stops}}}]</script></body>`;
  const files = {
    good: page('right:40px;top:300px'),
    cut: page('right:40px;top:20px'),   // half under the 60px bar
    words: page('right:40px;top:300px', '<p style="position:fixed;right:20px;top:330px;width:200px;z-index:6">Order for Friday</p>'),
    stop: page('right:40px;top:300px', '', '[{x:1200,y:400,w:120,s:0},{x:NaN,y:900,w:120,s:600},{x:1200,y:2000,w:120,s:500}]'),
    // a short heading in a full-width box beside it: its letters are far away, so it passes
    wide: page('right:40px;top:300px', '<h2 style="position:fixed;left:0;right:0;top:320px;margin:0;padding-left:40px">Breads</h2>'),
    // words beside a tag, under it: the plain text counts too
    mixed: page('right:40px;top:300px', '<p style="position:fixed;right:30px;top:330px;width:160px;margin:0">Order <b>now</b> for Friday</p>'),
    // an invisible bar is not the menu bar
    ghost: page('right:40px;top:20px').replace('background:#fff;z-index:5"', 'background:#fff;z-index:5;opacity:0"'),
    // laptop only: the object is hidden under 1025 wide (PHONE), unless CONCEPT.md quotes Tzvi's yes (laptopok)
    laptop: page('right:40px;top:300px', '<style>@media (max-width:1024px){[data-travel]{display:none}}</style>'),
    laptopok: page('right:40px;top:300px', '<style>@media (max-width:1024px){[data-travel]{display:none}}</style>'),
    // a piece 600 px wide on a 390 px phone: the page can be dragged sideways (WIDE)
    sideways: page('right:40px;top:300px', '<div class="halves" style="width:600px;height:40px;background:#c96"></div>'),
    // the same piece inside a wrapper that clips it (Homespread's fix: overflow-x: clip on the act): not WIDE
    clipped: page('right:40px;top:300px', '<div style="overflow-x:clip"><div class="halves" style="width:600px;height:40px;background:#c96"></div></div>'),
  };
  const conceptOk = path.join(dir, 'CONCEPT.md');
  fs.writeFileSync(conceptOk, '# x\n- phones: laptops only, Tzvi: "yes, phones keep the page as it is" (1 Dec 2026)\n');
  for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(dir, `${k}.html`), v);
  const browser = await chromium.launch();
  const res = {};
  for (const k of Object.keys(files)) res[k] = await judge(browser, pathToFileURL(path.join(dir, `${k}.html`)).href, k === 'laptopok' ? conceptOk : path.join(dir, 'none.md'));
  await browser.close(); fs.rmSync(dir, { recursive: true, force: true });
  const has = (k, kind) => res[k].lines.some((l) => l.startsWith(kind));
  const ok = !res.good.lines.length && has('cut', 'CUT') && has('words', 'WORDS') && !has('words', 'CUT')
    && !res.wide.lines.length && has('mixed', 'WORDS') && !res.ghost.lines.length
    && res.stop.lines.some((l) => /x is not a number/.test(l)) && res.stop.lines.some((l) => /not after stop/.test(l))
    && has('laptop', 'PHONE') && !has('laptopok', 'PHONE') && res.sideways.lines.some((l) => /^WIDE 390x844.*div\.halves/.test(l)) && !has('good', 'WIDE') && !has('clipped', 'WIDE');
  console.log(ok ? 'self-test: passes the clean page, a short heading beside it, an invisible bar, a laptop-only page with Tzvi\'s yes and a wide piece its wrapper clips; fails the one cut by the bar, words over it (plain or beside a tag), bad stops, a laptop-only page without his yes and a page wider than a phone'
    : `self-test FAILED\n${JSON.stringify(res, null, 1)}`);
  process.exit(ok ? 0 : 1);
}

const args = process.argv.slice(2), ci = args.indexOf('--concept'), concept = ci >= 0 ? args.splice(ci, 2)[1] : null;
const urls = args.filter((u) => /(\/|\.html)(\?.*)?$/.test(u));
if (!process.argv[2]) { console.error('usage: node scripts/check-travel.mjs <url> [more urls] | --self-test'); process.exit(2); }
// a page address that is not a page (no .html, no closing /) is a mistake to say, never a silent pass
if (!urls.length) { console.error(`check-travel: no page address among ${process.argv.slice(2).join(' ')} (end it in / or .html)`); process.exit(2); }
const browser = await chromium.launch();
let bad = 0;
for (const u of urls) if (!report(await judge(browser, u, concept))) bad++;
await browser.close();
process.exit(bad ? 1 : 0);
