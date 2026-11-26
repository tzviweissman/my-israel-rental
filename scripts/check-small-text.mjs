#!/usr/bin/env node
/**
 * The small words people still read are 16 px at a laptop: a product card's short line, the three facts under the main
 * button, and the footer's links and contact lines (Tzvi, 25 Nov 2026, "do 3 improvements"; rules 3ah.9). Four judges
 * in a row marked Cakes by Tova's detail 3 for "tiny captions, footer links and contact details", which check-five's
 * TEXT (paragraphs, names, prices: 3ah.4) never looked at. The copyright line and labels of one or two words are left.
 *
 *   node scripts/check-small-text.mjs <urls of the site's pages>      exit 1 on a fault
 */
import { chromium } from 'playwright';

const urls = process.argv.slice(2);
if (!urls.length) { console.error('usage: node scripts/check-small-text.mjs <urls of the site\'s pages>'); process.exit(2); }
const browser = await chromium.launch();
let bad = 0;
for (const url of urls) {
  const p = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  try { await p.goto(url, { waitUntil: 'load', timeout: 45000 }); } catch (e) { console.log(`SMALL ${url}\n  LOAD: ${e.message.split('\n')[0]}`); bad++; await p.close(); continue; }
  await p.waitForTimeout(2500);
  const small = await p.evaluate(() => {
    const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    const seen = (el) => { const q = el.getBoundingClientRect(); if (!q.width || !q.height) return false;
      for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return false; } return true; };
    const where = (el) => (el.closest('footer') ? (el.closest('.fbase, small') ? '' : 'footer')
      : el.closest('.facts, .btn-facts') ? 'facts'
      : el.closest('[data-id], .pc, .card, .fb, .ck, figcaption') && !el.closest('button') ? 'card' : '');
    const out = [];
    for (const el of document.querySelectorAll('p, li, span, a, small, address, dd')) {
      const t = own(el), w = where(el);
      if (!w || !t || t.split(/\s+/).length < (w === 'footer' ? 1 : 3) || !seen(el)) continue;
      if (w === 'footer' && el.tagName !== 'A' && t.split(/\s+/).length < 3) continue;   // a footer label, not a line people read
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 15.5) out.push(`${w}: "${t.slice(0, 40)}" ${Math.round(fs)}px`);
    }
    return [...new Set(out)];
  });
  if (small.length) { bad++; console.log(`SMALL ${url}\n  ${small.slice(0, 12).join('\n  ')}${small.length > 12 ? `\n  ... and ${small.length - 12} more` : ''}\n  card lines, the three facts and footer links are 16 px or more at a laptop (3ah.9)`); }
  console.log(`${url}: checked`);
  await p.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
