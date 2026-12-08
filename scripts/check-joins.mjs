#!/usr/bin/env node
/**
 * Every join between two scenes, checked on video, not only on the plan (rules 3ae.3; Tzvi, 3 Dec 2026). A join
 * that reads well in CONCEPT.md can still scroll through an empty screen: the carrier gone, the next scene not yet in.
 *
 * At 1366x768 and 390x844 it finds the scenes (elements marked data-scene, else the top-level sections of <main> or
 * <body>, as check-seams does), and for each join between two neighbours scrolls slowly through it, from the line at
 * the bottom of the screen to the line at the top, taking 8 frames. Each join gets one frame sheet (jpg, 8 in a row).
 *   EMPTY  a frame where under 3% of the screen (between fixed bars at its top and bottom) differs from its one main colour: nothing of
 *          the business's own is there to carry the visitor across (the "how much ink" of record-owner-video's phone check)
 *   SIZE   at 1366x768, the carrier ([data-travel]) in a scene is two sizes or more under CONCEPT.md's "size:" for it
 *          (S under 15% of the screen, M to 35, L to 60, XL over): a planned huge moment shipped small (3ae.3)
 * That the carrier stays the same thing and the next scene comes from where it is heading is a LOOK: look at the sheets.
 *
 *   node scripts/check-joins.mjs <url> [more urls] [--out <dir>]      exit 1 when any join has an empty frame
 * Run by publish-page for sites made on or after 3 Dec 2026 (R3ae.4; rule-dates.mjs spares older ones).
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(path.join(root, 'package.json'))('playwright');
const argv = process.argv.slice(2);
const oi = argv.indexOf('--out');
const OUT = path.resolve(oi >= 0 ? argv[oi + 1] : path.join(os.tmpdir(), 'check-joins'));
const urls = argv.filter((a, i) => /^(https?|file):/.test(a) && (oi < 0 || i !== oi + 1));
if (!urls.length) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 16).join('\n')); process.exit(1); }
const FRAMES = 8, MIN_INK = 0.03;
// the plan's carrier sizes, from the CONCEPT.md beside a file:// page or given with --concept: "- #far: from ... size: XL"
const ci = argv.indexOf('--concept');
const conceptFile = ci >= 0 ? argv[ci + 1] : urls[0] && urls[0].startsWith('file:') ? path.join(path.dirname(fileURLToPath(urls[0].replace(/[?#].*$/, ''))), 'CONCEPT.md') : '';
const plan = {};
if (conceptFile && fs.existsSync(conceptFile)) for (const m of fs.readFileSync(conceptFile, 'utf8').matchAll(/^\s*[-*]\s*([^:\n]{1,40}):\s*from\s+[^\n]*?\bsize:\s*(XL|S|M|L)\b/gim)) plan[m[1].trim()] = m[2].toUpperCase();
const SIZE_RANK = ['S', 'M', 'L', 'XL'], SIZE_OF = (s) => s > 0.6 ? 'XL' : s > 0.35 ? 'L' : s >= 0.15 ? 'M' : 'S';
const SIZES = [{ kind: 'laptop', viewport: { width: 1366, height: 768 } },
  { kind: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }];

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ua = (await browser.newPage().then(async (p) => { const u = await p.evaluate(() => navigator.userAgent); await p.close(); return u; })) + ' mir-check';
const scratch = await browser.newPage();   // decodes screenshots, away from the page's own rules (a CSP may refuse data: pictures)
// share of the screen between `top` and `bottom` that differs from its most common colour (cells of 6 px, colours to 16 levels)
const inkOf = (png, top, bottom) => scratch.evaluate(([src, top, bottom]) => new Promise((done) => { const im = new Image(); im.onload = () => {
  const S = 6, w = Math.floor(im.width / S), y0 = Math.floor(top / S), h = Math.floor(bottom / S) - y0, c = document.createElement('canvas');
  c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, y0 * S, w * S, h * S, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, count = new Map();
  for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; count.set(k, (count.get(k) || 0) + 1); }
  const top1 = [...count].sort((a, b) => b[1] - a[1])[0][0], bg = [(top1 >> 8) * 16 + 8, ((top1 >> 4) & 15) * 16 + 8, (top1 & 15) * 16 + 8];
  let ink = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 60) ink++;
  done(ink / (w * h)); }; im.src = src; }), ['data:image/png;base64,' + png.toString('base64'), top, bottom]);

let failed = 0, sizeFailed = 0;
for (const url of urls) {
  const tag = (url.replace(/[?#].*$/, '').replace(/\/(index\.html)?$/, '').split(/[\\/]/).slice(-2).join('-') || 'page').replace(/[^\w-]+/g, '_');
  for (const { kind, ...size } of SIZES) {
    const ctx = await browser.newContext({ ...size, userAgent: ua }), p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(1500);
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 600) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(60); }   // lazy pictures in place
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600);
    const scenes = await p.evaluate(() => {
      const name = (e) => e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '');
      let list = [...document.querySelectorAll('[data-scene]')];
      if (list.length < 2) {
        let r = document.querySelector('main') || document.body;
        const kids = (r) => [...r.children].filter((e) => e.offsetHeight > 60 && !/^(SCRIPT|STYLE|HEADER|NAV|FOOTER)$/.test(e.tagName));
        while (kids(r).length < 3 && kids(r).length && kids(r).sort((a, b) => b.offsetHeight - a.offsetHeight)[0].offsetHeight > 0.6 * r.offsetHeight)
          r = kids(r).sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
        list = [...r.children].filter((e) => !/^(SCRIPT|STYLE|HEADER|NAV|NOSCRIPT|TEMPLATE)$/.test(e.tagName) && getComputedStyle(e).position !== 'fixed' && e.offsetHeight > 60);
      }
      return list.map((e) => ({ top: e.getBoundingClientRect().top + scrollY, name: name(e) }));
    });
    // a fixed bar at the top or bottom (menu, a phone's order bar) is the same on every frame: it is not counted
    const bars = () => p.evaluate(() => { const bars = [...document.querySelectorAll('body *')].filter((e) => {
      const s = getComputedStyle(e), r = e.getBoundingClientRect();
      return /fixed|sticky/.test(s.position) && s.visibility !== 'hidden' && +s.opacity > .1 && r.height > 0 && r.height < innerHeight * .2 && r.width > innerWidth * .5 && (r.top <= 4 || r.bottom >= innerHeight - 4);
    }).map((e) => e.getBoundingClientRect());
    return [Math.max(0, ...bars.filter((r) => r.top <= 4).map((r) => r.bottom)), Math.min(innerHeight, ...bars.filter((r) => r.top > 4).map((r) => r.top))]; });
    const vh = size.viewport.height;
    // the carrier's real size in each scene, laptop only, beside the plan's size: lines (3ae.3, Tzvi, 8 Dec 2026: "Do all
    // 3"): the largest visible [data-travel] box, with the scene's middle at the middle of the screen
    if (kind === 'laptop') for (const sc of scenes) {
      await p.evaluate((y) => scrollTo(0, y), Math.max(0, sc.top + vh * 0.25)); await p.waitForTimeout(700);
      const share = await p.evaluate(() => Math.max(0, ...[...document.querySelectorAll('[data-travel]')].map((e) => {
        const r = e.getBoundingClientRect(), s = getComputedStyle(e);
        if (s.visibility === 'hidden' || +s.opacity < 0.1) return 0;
        const w = Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left)), h = Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top));
        return w * h / (innerWidth * innerHeight);
      })));
      const got = SIZE_OF(share), want = plan[sc.name];
      const short = want && SIZE_RANK.indexOf(got) < SIZE_RANK.indexOf(want) - 1;
      if (short) sizeFailed++;
      if (want || share) console.log(`${short ? 'SIZE ' : 'size '} ${sc.name}: carrier ${(share * 100).toFixed(0)}% of the screen (${got})${want ? `, planned ${want}` : ''}`);
    }
    for (let j = 1; j < scenes.length; j++) {
      const line = scenes[j].top, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'joins-')), inks = [];
      for (let f = 0; f < FRAMES; f++) {
        const to = Math.max(0, line - vh + vh * f / (FRAMES - 1));
        await p.evaluate((to) => new Promise((done) => {   // a slow, even scroll to the next frame, so eased objects keep up
          const from = scrollY, t0 = performance.now();
          (function s() { const u = Math.min(1, (performance.now() - t0) / 350); scrollTo(0, from + (to - from) * u); u < 1 ? requestAnimationFrame(s) : done(); })();
        }), to);
        await p.waitForTimeout(450);
        const png = await p.screenshot();
        fs.writeFileSync(path.join(dir, `${f}.png`), png);
        inks.push(await inkOf(png, ...(await bars())));
      }
      fs.mkdirSync(OUT, { recursive: true });
      const sheet = path.join(OUT, `${tag}-${kind}-join${j}.jpg`);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, '%d.png'), '-vf', `scale=${kind === 'phone' ? 160 : 300}:-2,tile=${FRAMES}x1`, '-frames:v', '1', '-q:v', '3', sheet]);
      fs.rmSync(dir, { recursive: true, force: true });
      const worst = inks.indexOf(Math.min(...inks)), ok = inks[worst] >= MIN_INK;
      if (!ok) failed++;
      console.log(`${ok ? 'PASS ' : 'EMPTY'} ${kind} join ${j} ${scenes[j - 1].name} -> ${scenes[j].name}: least on screen ${(inks[worst] * 100).toFixed(1)}% (frame ${worst + 1} of ${FRAMES})  ${sheet}`);
    }
    if (scenes.length < 2) console.log(`${kind}: fewer than two scenes on ${url}, nothing to join`);
    await ctx.close();
  }
}
await browser.close();
console.log(failed ? `${failed} join(s) go empty: put something of the business's own across each (rules 3ae.3)` : 'every join keeps something on screen; look at the sheets for the carrier and where the next scene comes from');
if (sizeFailed) console.log(`${sizeFailed} scene(s) show the carrier two sizes or more under the plan: make the planned moment as big as CONCEPT.md says (rules 3ae.3)`);
process.exit(failed || sizeFailed ? 1 : 0);
