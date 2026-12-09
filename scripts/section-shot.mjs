#!/usr/bin/env node
/**
 * One section of a page, at the screen sizes asked for, after every picture in it is shown (Cakes by Tova, 23 Nov
 * 2026: the same Playwright snippet was written ten times for judges and checks, and a shot taken before its photos
 * drew read as "empty tiles" to both judges).
 *
 *   node scripts/section-shot.mjs <page url> <section id or css selector> [out.jpg] [--size 1366x800 --size 390x844]
 *
 * Writes <out>-<w>x<h>.jpg per size (default out: screenshots/<id>.jpg, default sizes 1366x800 and 390x844).
 * Opens the page, scrolls the section into view so lazy pictures load, waits up to 8 s for them, then shoots the
 * section's box (the whole section, taller than the screen if it is).
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), sizes = [];
for (let i = args.indexOf('--size'); i >= 0; i = args.indexOf('--size')) sizes.push(args.splice(i, 2)[1]);
const [url, which, outArg] = args;
if (!url || !which) { console.error('usage: node scripts/section-shot.mjs <url> <id|selector> [out.jpg] [--size WxH]'); process.exit(2); }
const sel = /^[\w-]+$/.test(which) ? `#${which}, ${which}` : which; // "footer" finds #footer or the <footer>
const out = outArg || path.join('screenshots', `${which.replace(/[^\w-]/g, '_')}.jpg`);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });

const browser = await chromium.launch();
try {
  for (const size of sizes.length ? sizes : ['1366x800', '390x844']) {
    const [width, height] = size.split('x').map(Number);
    const p = await browser.newPage({ viewport: { width, height } });
    await p.goto(url, { waitUntil: 'load', timeout: 60000 });
    const el = p.locator(sel).first();
    // a page that scrolls smoothly is still moving when the shot is measured: the box lands lower than the section
    // (24 Nov 2026: Chanukah came out with its last 60 px replaced by the next section's cream)
    await p.addStyleTag({ content: 'html, body { scroll-behavior: auto !important; }' });
    // through the whole section first, so words that fade in on arrival have arrived (a phone section is taller than the screen)
    await el.evaluate(async (s) => { const top = s.getBoundingClientRect().top + scrollY; for (let y = top - innerHeight; y < top + s.offsetHeight; y += 200) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } scrollTo(0, top - 80); });
    await p.waitForTimeout(700);
    await el.evaluate((s) => Promise.race([new Promise((r) => setTimeout(r, 8000)), Promise.all([...s.querySelectorAll('img')]
      .map((i) => { i.loading = 'eager'; return (i.complete ? i.decode() : new Promise((r) => { i.onload = i.onerror = r; }).then(() => i.decode())).catch(() => {}); }))]));
    // a sticky menu bar or order bar outside the section would be drawn over it in a tall shot
    await el.evaluate((s) => { for (const e of document.body.querySelectorAll('*')) if (!s.contains(e) && !e.contains(s) && /fixed|sticky/.test(getComputedStyle(e).position)) e.style.visibility = 'hidden'; });
    const file = out.replace(/(\.\w+)?$/, `-${size}.jpg`);
    // the whole page, clipped to the section: a shot of the element alone drew the part below the screen as the next
    // section's ground (24 Nov 2026, Chanukah at 1024x768)
    // when it fits on the screen, it is shot as the screen shows it, its top at the top (a whole-page capture drew a
    // button on a photo faded, 24 Nov 2026)
    const box = await el.evaluate((s) => { const r = s.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; });
    if (box.height <= height) {
      await p.evaluate((y) => scrollTo(0, y), box.y); await p.waitForTimeout(400);
      // decoded is not yet drawn after a jump (26 Nov 2026: three Chanukah cookie photos came out as blank white cards
      // and a judge marked detail down for "lazy or broken" images): wait for two frames to paint
      await el.evaluate((s) => Promise.all([...s.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))));
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.waitForTimeout(500);
      const y = await el.evaluate((s) => s.getBoundingClientRect().top);
      await p.screenshot({ path: file, type: 'jpeg', quality: 80, clip: { x: box.x, y, width: box.width, height: box.height } });
    } else {
      // a section taller than the screen is shot whole, so the part below the screen would keep its scroll-led animations
      // at their start (mir-meat, 9 Dec 2026: the lower cut cards came out faded): end them as a visitor would see them
      await p.addStyleTag({ content: '*, *::before, *::after { animation-timeline: auto !important; animation-range: normal !important; animation-duration: 0s !important; }' });
      await p.waitForTimeout(200);
      await p.screenshot({ path: file, type: 'jpeg', quality: 80, fullPage: true, clip: box });
    }
    console.log('wrote', file);
    await p.close();
  }
} finally { await browser.close(); }
