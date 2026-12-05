#!/usr/bin/env node
/**
 * One minute, every section, five screens (Tzvi, 5 Dec 2026: "build faster ... certain sizes for phones"). Run it after
 * every change while building, not only at the end: Bawk Bawk round 6 found a 753px laptop missed by rules written for
 * 700px, a turned stamp widening the phone page by 3px and laptop-size labels off a phone, all in one run of this.
 *
 *   node scripts/section-shots.mjs <build folder | page url> [--sizes phone,laptop] [--out <folder>]
 *
 * Opens the page as a file (no server needed) at 390x844, 360x780, 1366x800, 1536x753 and 1440x900, scrolls through
 * once so reveals fire, then for every section in <main> (by id, else its class) reports:
 *   SIDEWAYS  the page is wider than the screen, with the elements that stick out
 *   TALL      at a laptop size, a section after the opening taller than the screen (a band meant to fit one screen does not);
 *             a section marked data-long (a menu, a list) is skipped; phones stack, so their bands may run long
 * and writes one sheet per size, <out>/shots-<size>.jpg (default <build>/gen/shots), every section in order, to look at.
 * Exit 1 on any SIDEWAYS or TALL. Deeper checks (check-site, check-fits) still run at publish.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.cwd() + '/')('playwright');

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const outArg = flag('--out'), sizesArg = flag('--sizes');
const target = args[0];
if (!target) { console.error('usage: node scripts/section-shots.mjs <build folder | page url> [--sizes phone,laptop] [--out <folder>]'); process.exit(2); }
const isUrl = /^(https?|file):/.test(target);
const url = isUrl ? target : pathToFileURL(path.resolve(target, 'index.html')).href;
const out = path.resolve(outArg || (isUrl ? 'shots' : path.join(target, 'gen', 'shots')));
fs.mkdirSync(out, { recursive: true });

const SIZES = [['phone', 390, 844], ['phone360', 360, 780], ['laptop', 1366, 800], ['short', 1536, 753], ['wide', 1440, 900]]
  .filter(([n]) => !sizesArg || sizesArg.split(',').some((s) => n.startsWith(s)));
const b = await chromium.launch();
let bad = 0;
for (const [name, w, h] of SIZES) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(url); await p.waitForTimeout(1500);
  for (let y = 0; y < 40000; y += h * 0.7) { if (!(await p.evaluate((y) => { scrollTo(0, y); return y < document.documentElement.scrollHeight; }, y))) break; await p.waitForTimeout(60); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const W = innerWidth, wide = document.documentElement.scrollWidth - W;
    const out = [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1; })
      .filter((e, i, a) => !a.some((o) => o !== e && o.contains(e))).slice(0, 5)   // the outermost culprits only
      .map((e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${[...e.classList].join('.')} right ${Math.round(e.getBoundingClientRect().right)}`);
    const secs = [...document.querySelectorAll('main > section, main > div > section')].map((s) => ({
      id: s.id || [...s.classList][0] || 'section', h: Math.round(s.getBoundingClientRect().height), long: s.hasAttribute('data-long') }));
    return { wide, out, secs };
  });
  const lines = [];
  if (r.wide > 0) { bad++; lines.push(`  SIDEWAYS page ${r.wide}px wider than the screen: ${r.out.join('; ') || 'culprit outside <main>'}`); }
  // laptop sizes only (a phone stacks, so its bands run long by design); the opening is skipped, it sits under the bar
  if (w >= 761) for (const s of r.secs.slice(1)) if (!s.long && s.h > h + 2) { bad++; lines.push(`  TALL ${s.id} ${s.h}px, the screen is ${h}px`); }
  console.log(`${name} ${w}x${h}: ${r.secs.length} sections${lines.length ? '' : ', all fit, no sideways scroll'}`); lines.forEach((l) => console.log(l));
  // one sheet: each section's own picture, stacked, scaled to 480 wide (laptop) or 300 (phone)
  // the pinned menu and order bars would sit inside every section's picture: hidden for the sheet only, after the checks
  await p.addStyleTag({ content: '[data-shots-hide]{visibility:hidden!important}' });
  await p.evaluate(() => document.querySelectorAll('body *').forEach((e) => { if (!e.closest('main') && /fixed|sticky/.test(getComputedStyle(e).position)) e.setAttribute('data-shots-hide', ''); }));
  const col = w < 761 ? 300 : 480, shots = [];
  for (const [i, s] of r.secs.entries()) {
    const el = p.locator('main > section, main > div > section').nth(i);
    await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
    shots.push({ id: s.id, buf: await el.screenshot({ type: 'jpeg', quality: 55 }) });
  }
  const sheet = await b.newPage({ viewport: { width: col * Math.min(shots.length, w < 761 ? 6 : 4), height: 400 } });
  await sheet.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;align-items:flex-start;font:12px system-ui">${shots.map((s) =>
    `<figure style="margin:0;width:${col}px"><figcaption style="background:#111;color:#fff;padding:2px 6px">${s.id}</figcaption><img style="width:100%;display:block" src="data:image/jpeg;base64,${s.buf.toString('base64')}"></figure>`).join('')}</body>`);
  await sheet.screenshot({ path: path.join(out, `shots-${name}.jpg`), type: 'jpeg', quality: 60, fullPage: true });
  await sheet.close(); await p.close();
}
await b.close();
console.log(`sheets in ${out}; look at them before saying it works`);
process.exit(bad ? 1 : 0);
