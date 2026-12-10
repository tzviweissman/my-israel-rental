#!/usr/bin/env node
/**
 * A pinned scroll story is short, and something is always there to read (Tzvi, 10 Dec 2026, Boxed Israel: "i feel
 * like this is a lot to scroll"). Measured that day at 1440x900: Apple's AirPods Pro film parts are 2.5 to 2.9
 * screens each, Pragen Hatlen's watch 3.9, Polpharma's scroll video 8 with words the whole way; Boxed's one pinned
 * story was 13 with one line in its 4-screen film.
 *
 * Laptop and phone:
 *   LONG   one pinned stretch (a sticky element's scroll room, or a GSAP pin-spacer) is over 7 screens
 *   QUIET  inside it, 1.5 screens or more pass with no words of 24 px or larger on screen (menus and bars left out)
 *
 *   node scripts/check-story-length.mjs <url> [more urls]     exit 1 when a page fails
 * New sites only: a site live before 10 Dec 2026 is not held to it (new rules spare made sites).
 */
import { chromium } from 'playwright';

const urls = process.argv.slice(2);
if (!urls.length) { console.error('usage: node scripts/check-story-length.mjs <url> [more urls]'); process.exit(2); }
const MAX = 7, GAP = 1.5, STEP = 0.2;
const browser = await chromium.launch();
let bad = 0;
for (const url of urls) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(3000);
    const pin = await p.evaluate(() => {
      let best = null;
      for (const el of document.querySelectorAll('body *')) {
        const spacer = el.classList.contains('pin-spacer');
        if (getComputedStyle(el).position !== 'sticky' && !spacer) continue;
        if (!spacer && el.getBoundingClientRect().height < innerHeight * .8) continue;  // a sticky menu or side list, not a pinned stage
        const host = spacer ? el : el.parentElement, r = host.getBoundingClientRect();
        if (r.height >= document.documentElement.scrollHeight * .9) continue;  // a sticky header's host is the page
        if (!best || r.height > best.h) best = { top: r.top + scrollY, h: r.height };
      }
      return best && { top: best.top, screens: best.h / innerHeight };
    });
    if (!pin || pin.screens < 1.4) { console.log(`  ${w}x${h}: no pinned stretch found`); await p.close(); continue; }
    const why = [];
    if (pin.screens > MAX) why.push(`LONG   one pinned stretch is ${pin.screens.toFixed(1)} screens (keep it under ${MAX}: Apple's parts are 2.5 to 2.9)`);
    let quietFrom = null;
    for (let s = 0; s <= pin.screens - 1 + 1e-6; s += STEP) {
      await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), pin.top + s * h);
      await p.waitForTimeout(250);
      const words = await p.evaluate(() => {
        for (const el of document.querySelectorAll('h1,h2,h3,h4,p,li,span,em,strong,div')) {
          if ([...el.children].some((c) => (c.innerText || '').trim())) continue;
          if (!(el.innerText || '').trim() || el.closest('header,nav,footer,[class*=bar],[class*=nav]')) continue;
          if (parseFloat(getComputedStyle(el).fontSize) < 24) continue;
          const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.width < 4) continue;
          let o = 1; for (let e = el; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); o *= +c.opacity; if (c.visibility === 'hidden') o = 0; }
          if (o > .5) return true;
        }
        return false;
      });
      if (words) quietFrom = null;
      else if (quietFrom === null) quietFrom = s;
      else if (s - quietFrom >= GAP && !why.some((x) => x.startsWith('QUIET'))) why.push(`QUIET  ${(s - quietFrom).toFixed(1)} screens with nothing to read, from screen ${quietFrom.toFixed(1)} of the pinned stretch (one short line per scene, in one place)`);
    }
    if (why.length) { bad++; console.log(`STORY  ${url} ${w}x${h}\n  ${why.join('\n  ')}`); }
    await p.close();
  }
  console.log(`${url}: checked`);
}
await browser.close();
process.exit(bad ? 1 : 0);
