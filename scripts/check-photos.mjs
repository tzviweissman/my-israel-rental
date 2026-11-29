#!/usr/bin/env node
// Photo checks on a built page, free (Tzvi, 29 Nov 2026, Boxed Israel: "I found it a bit repetitive", "it's cutting
// off some items", "why didn't the check catch these issues?"). The other checks measure elements' boxes, so a photo
// cropped inside its own box, or the same photo in every section, passed them all.
//   1. no photo is used more than twice on the page (logos and icons aside)
//   2. no product photo is cropped by more than 15% of its width or height (object-fit: cover on a box of
//      another shape), at 390 and 1440 px wide
//
//   node scripts/check-photos.mjs <page url>
import { chromium } from 'playwright';

const url = process.argv[2];
if (!url) { console.error('usage: node scripts/check-photos.mjs <page url>'); process.exit(2); }
const b = await chromium.launch();
const bad = new Set();
for (const width of [390, 1440]) {
  const p = await b.newPage({ viewport: { width, height: 900 } });
  await p.goto(url, { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => {
    const name = (s) => decodeURIComponent(s.split('/').pop().split('?')[0]);
    const skip = (n) => /logo|icon|seal|\.svg$/i.test(n);
    const uses = {};
    const add = (n) => { if (!skip(n)) uses[n] = (uses[n] || 0) + 1; };
    const crops = [];
    for (const img of document.images) {
      if (!img.currentSrc) continue;
      const n = name(img.currentSrc); add(n);
      const cs = getComputedStyle(img), w = img.clientWidth, h = img.clientHeight;
      if (skip(n) || cs.objectFit !== 'cover' || !w || !h || !img.naturalWidth) continue;
      const box = w / h, nat = img.naturalWidth / img.naturalHeight;
      const lost = 1 - Math.min(box, nat) / Math.max(box, nat);
      if (lost > 0.15) crops.push(`${n} loses ${Math.round(lost * 100)}% of its ${box > nat ? 'height' : 'width'} (${img.alt || 'no alt'})`);
    }
    for (const el of document.querySelectorAll('*')) {
      const bg = getComputedStyle(el).backgroundImage;
      for (const m of bg.matchAll(/url\("?([^")]+)"?\)/g)) add(name(m[1]));
    }
    return { uses, crops };
  });
  for (const [n, c] of Object.entries(r.uses)) if (c > 2) bad.add(`${n} is used ${c} times (at most 2; each section gets its own shot)`);
  for (const c of r.crops) bad.add(`at ${width} px: ${c}`);
  await p.close();
}
await b.close();
if (bad.size) { console.error(`check-photos: ${bad.size} problem(s)\n  ${[...bad].join('\n  ')}`); process.exit(1); }
console.log('check-photos: ok');
