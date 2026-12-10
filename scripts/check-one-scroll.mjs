#!/usr/bin/env node
/**
 * Effects, never too much (Tzvi, 29 Oct 2026: "there shouldnt be two scroll affects on one page
 * especially on mobile where people just want to see the products and order fast", then "we dont need
 * only 1 affect it just cant be too much"). Bake away's flavour spot held the page for eight screens
 * after the drizzle film.
 *
 * A scroll scene is a section that pins something (position: sticky) while the page scrolls past more
 * than half a screen of its own height. The first (the opening) may be any length; every later one is at
 * most 1.6 screens, and a page has at most three. Checked at phone and laptop sizes.
 *
 * A shop (site-category food-shop or fashion-shop) is also held to a buying distance (Tzvi, 10 Dec 2026, the meat
 * preview: "the scroll is taking too long people want to buy quick without scrolling for an hour"; its opening plus
 * group scenes ran 9.4 screens before any price). Within four screens of scrolling there is a price list (three
 * prices on one screen), or every screen until it shows a way to buy (a visible Prices, Order, Add or Shop control).
 *
 *   node scripts/check-one-scroll.mjs <url> [more urls]      exit 1 on any page with too much
 */
import { chromium } from 'playwright';

const urls = process.argv.slice(2);
if (!urls.length) { console.error('usage: node scripts/check-one-scroll.mjs <url> [more urls]'); process.exit(2); }
const browser = await chromium.launch();
let bad = 0;
for (const url of urls) {
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(600);
    const scenes = await p.evaluate(() => {
      const out = [];
      for (const e of document.querySelectorAll('body *')) {
        const s = getComputedStyle(e); if (s.position !== 'sticky' || e.closest('header, nav, [role=banner]') || e.offsetHeight < innerHeight * 0.5) continue;
        const par = e.parentElement; if (!par) continue;
        const extra = par.offsetHeight - e.offsetHeight;   // how far the page scrolls while this stays pinned
        if (extra > innerHeight * 0.5) out.push({ top: par.getBoundingClientRect().top + scrollY, name: (par.id ? '#' + par.id : par.tagName.toLowerCase() + (par.className ? '.' + String(par.className).split(' ')[0] : '')), screens: Math.round(extra / innerHeight * 10) / 10 });
      }
      const seen = {}; return out.filter((o) => !seen[o.name] && (seen[o.name] = 1)).sort((a, b) => a.top - b.top);
    });
    // FAR: a shop's price list more than four screens down with a screen on the way that offers no way to buy
    const far = await p.evaluate(async () => {
      const cat = (document.querySelector('meta[name="site-category"]') || {}).content || '';
      if (!/^(food-shop|fashion-shop)$/.test(cat) || document.documentElement.scrollHeight <= innerHeight * 5) return null;   // a short page is never far
      const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && cs.visibility !== 'hidden' && +cs.opacity > .2; };
      const money = /(₪|\$)\s?\d|\d\s?(₪|\$|ש"ח|NIS)/, buy = /\b(prices?|order|add|buy|shop|basket)\b|מחיר|הזמנ|הוסיפ|הוסף|לסל|קנו|קנה/i;
      const bare = [];
      for (let k = 0; k < 12 && k * innerHeight <= document.documentElement.scrollHeight - innerHeight; k++) {
        scrollTo(0, k * innerHeight); await new Promise((r) => setTimeout(r, 600));   // time for reveal-on-scroll to finish
        // only the innermost element holding a price counts, so one card's price nested in spans is one price
        const prices = [...document.querySelectorAll('body *')].filter((e) => e.textContent.length < 60 && money.test(e.textContent) && ![...e.children].some((c) => money.test(c.textContent)) && vis(e)).length;
        if (prices >= 3) return k > 4 && bare.length ? { at: k, bare } : null;
        if (![...document.querySelectorAll('a, button')].some((e) => buy.test(e.textContent + ' ' + (e.getAttribute('aria-label') || '')) && vis(e))) bare.push(k + 1);
      }
      return bare.length ? { at: null, bare } : null;
    });
    if (far) { bad++; console.log(`FAR  ${url} ${w}x${h}: the price list is ${far.at == null ? 'nowhere on the page (no screen shows three prices)' : far.at + ' screens down'} and screen${far.bare.length > 1 ? 's' : ''} ${far.bare.join(', ')} show${far.bare.length > 1 ? '' : 's'} no way to buy (a shop: prices within four screens, or a Prices or Order button on every screen; rules 3h.20)`); }
    await p.close();
    const long = scenes.slice(1).filter((o) => o.screens > 1.6), list = scenes.map((o) => `${o.name} (${o.screens} screens)`).join(', ');
    if (long.length || scenes.length > 3) { bad++; console.log(`TOO MUCH  ${url} ${w}x${h}: ${list} (after the opening, each scroll scene at most 1.6 screens, at most three in all; make longer turning a tap)`); }
  }
  console.log(`${url}: checked`);
}
await browser.close();
console.log(bad ? `scroll scenes: ${bad} problem(s)` : 'scroll scenes: never too much on any page');
process.exit(bad ? 1 : 0);
