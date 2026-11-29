#!/usr/bin/env node
/**
 * No card sits on another card in a narrow window (Tzvi, 29 Nov 2026, Clean Plus: "the whatsapp looks weird maybe its
 * just on the side browser"). A phone that overlaps the option cards is a wide-screen design; in a 1000 px side pane
 * it covered half a card, and check-overlap passed because the words had simply reflowed around it. At 1000 and 1180
 * wide and on a phone, two boxes with their own background (cards, phones, panels) must not overlap, unless one holds
 * the other.
 *
 *   node scripts/check-cards-apart.mjs <url> [more urls]     exit 1 on any CARDS line
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.cwd() + '/')('playwright');

const urls = process.argv.slice(2);
if (!urls.length) { console.error('usage: node scripts/check-cards-apart.mjs <url> [more urls]'); process.exit(2); }
const browser = await chromium.launch();
let bad = 0;
for (const url of urls) {
  for (const [w, h] of [[1000, 700], [1180, 760], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, userAgent: 'Mozilla/5.0 mir-check' });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 4000))]));
    const found = await page.evaluate(() => {
      const name = (e) => (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : e.tagName.toLowerCase());
      const cards = [...document.querySelectorAll('body *')].filter((e) => {
        const c = getComputedStyle(e), r = e.getBoundingClientRect();
        if (c.position === 'fixed' || c.position === 'sticky' || c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.3) return false;
        if (r.width < 120 || r.height < 80 || r.width * r.height < 20000) return false;
        const solid = c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.backgroundColor !== 'transparent';
        return (solid || c.backgroundImage !== 'none') && (c.boxShadow !== 'none' || parseFloat(c.borderTopLeftRadius) >= 8) && e.tagName !== 'SECTION' && e.tagName !== 'BODY';
      });
      const out = [];
      for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
        const a = cards[i], b = cards[j];
        if (a.contains(b) || b.contains(a)) continue;
        const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
        const iw = Math.min(x.right, y.right) - Math.max(x.left, y.left), ih = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
        if (iw > 12 && ih > 12 && iw * ih > 0.03 * Math.min(x.width * x.height, y.width * y.height)) out.push(`${name(a)} and ${name(b)} overlap by ${Math.round(iw)}x${Math.round(ih)}px`);
      }
      return out.slice(0, 6);
    });
    for (const f of found) { bad++; console.log(`CARDS ${w}x${h} ${url}: ${f}`); }
    await page.close();
  }
}
await browser.close();
if (bad) { console.error(`\n${bad} card overlap(s) in a narrow window. Put them in a column below 1280 wide; an overlap is for wide screens only.`); process.exit(1); }
console.log('cards-apart: no card sits on another in a narrow window');
