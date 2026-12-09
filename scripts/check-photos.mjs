#!/usr/bin/env node
// Photo and repeat checks on a built page, free (Tzvi, 29-30 Nov 2026, Boxed Israel: "I found it a bit repetitive",
// "it's cutting off some items", "why didn't the check catch these issues?", "the pages keep repeating the same item").
// The other checks measure elements' boxes, so a photo cropped inside its own box, the same photo in every section,
// or the same product featured in six sections, passed them all.
//   1. no photo is used more than twice on the page (logos and icons aside)                         (rules 3aj.36)
//   2. no product photo is cropped by more than 15% of its width or height (object-fit: cover on a box of
//      another shape), at 390 and 1440 px wide                                                       (rules 3aj.36)
//   3. with --record: no product is featured (named in a section's heading, or in the alt of a photo at least 30%
//      of the screen wide) in more than two sections                                                  (rules 3aj.36)
//   5. materials: no picture 300 px or wider shown over 115% of its real size, and a cut-out (see-through corners,
//      or named cut) has see-through corners and its own shadow (drop-shadow or data-shadow)        (rules 3aj.36)
//   4. no class in the page's own <style> is named nowhere else in the page: the leftover styles of a section
//      that was taken out                                                                             (rules 3aj.37)
//
//   node scripts/check-photos.mjs <page url or file:///...>... [--record <build>/src/record.json]
import fs from 'node:fs';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const ri = args.indexOf('--record');
const record = ri >= 0 ? args.splice(ri, 2)[1] : null;
const urls = args;
if (!urls.length) { console.error('usage: node scripts/check-photos.mjs <page url>... [--record record.json]'); process.exit(2); }
// a product is told apart by its own words: "Classic Box" is "classic" when every box is a Box
let products = [];
if (record && fs.existsSync(record)) {
  const r = JSON.parse(fs.readFileSync(record, 'utf8'));
  const names = (r.listings || []).flatMap((l) => (l.products || []).map((p) => p.name)).filter(Boolean);
  const words = names.map((n) => n.toLowerCase().split(/\s+/));
  const shared = (w) => words.filter((ws) => ws.includes(w)).length > 1;
  products = names.map((n, i) => ({ name: n, key: words[i].filter((w) => !shared(w)).join(' ') || n.toLowerCase() }));
}
const b = await chromium.launch();
const bad = new Set();
for (const url of urls) {
  const at = urls.length > 1 ? `${url.split('/').pop()}: ` : '';
  // a built folder opened as a file works too, no server needed (Wholesale Meat, 9 Dec 2026)
  const html = url.startsWith('file:') ? fs.readFileSync(new URL(url), 'utf8') : await (await fetch(url)).text();
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n').replace(/url\([^)]*\)/g, '');
  const rest = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  const dead = [...new Set([...styles.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]))]
    .filter((c) => !/^\d/.test(c) && !new RegExp(`(^|[^\w-])${c.replace(/[-]/g, '\-')}($|[^\w-])`).test(rest));
  if (dead.length) bad.add(`${at}${dead.length} style class(es) used nowhere on the page, left from a removed section? ${dead.slice(0, 12).join(', ')}`);
  for (const width of [390, 1440]) {
    const p = await b.newPage({ viewport: { width, height: 900 } });
    await p.goto(url, { waitUntil: 'networkidle' });
    const r = await p.evaluate((products) => {
      const name = (s) => decodeURIComponent(s.split('/').pop().split('?')[0]);
      const skip = (n) => /logo|icon|seal|\.svg$/i.test(n);
      const uses = {};
      const add = (n) => { if (!skip(n)) uses[n] = (uses[n] || 0) + 1; };
      const crops = [];
      const soft = [], cuts = [];
      for (const img of document.images) {
        if (!img.currentSrc) continue;
        const n = name(img.currentSrc);
        // the travelling object and its copies in each scene (data-copy) are one object (3ae.2), and a thumbnail under 120 px is not a shot
        if (!img.closest('[data-travel],[data-copy]') && img.clientWidth >= 120) add(n);
        const cs = getComputedStyle(img), w = img.clientWidth, h = img.clientHeight;
        // materials (3aj.36, 9 Dec 2026, Boxed Israel: 1280 px photos stretched over 2560 px screens, square crops sold
        // as cut-outs, pieces with no shadow): never shown over 115% of its real size
        if (!skip(n) && w >= 300 && img.naturalWidth) {
          const sc = cs.objectFit === 'cover' ? Math.max(w / img.naturalWidth, h / img.naturalHeight) : w / img.naturalWidth;
          if (sc > 1.15) soft.push(`${n} is shown at ${Math.round(sc * 100)}% of its real size (${img.naturalWidth} px wide): use a bigger or upscaled file`);
        }
        // a cut-out (a picture with see-through corners, or named cut) has see-through corners and its own shadow
        if (!skip(n) && w >= 80 && img.naturalWidth && cs.objectFit !== 'cover' && /\.(png|webp|avif)$/i.test(n)) {
          try {
            const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
            const x = c.getContext('2d'); x.drawImage(img, 0, 0);
            const a = [[1, 1], [c.width - 2, 1], [1, c.height - 2], [c.width - 2, c.height - 2]].map(([i, j]) => x.getImageData(i, j, 1, 1).data[3]);
            const clear = a.every((v) => v < 20);
            if (!clear && /cut/i.test(n)) cuts.push(`${n} is named a cut-out but its corners are solid: cut it out for real`);
            if (clear && !/drop-shadow/.test(cs.filter) && !img.closest('[data-shadow]')) cuts.push(`${n} is a cut-out with no shadow of its own: add filter: drop-shadow(...) or a shadow element marked data-shadow`);
          } catch { /* another origin: not readable */ }
        }
        if (skip(n) || cs.objectFit !== 'cover' || !w || !h || !img.naturalWidth) continue;
        const box = w / h, nat = img.naturalWidth / img.naturalHeight;
        const lost = 1 - Math.min(box, nat) / Math.max(box, nat);
        if (lost > 0.15) crops.push(`${n} loses ${Math.round(lost * 100)}% of its ${box > nat ? 'height' : 'width'} (${img.alt || 'no alt'})`);
      }
      for (const el of document.querySelectorAll('*')) {
        const bg = getComputedStyle(el).backgroundImage;
        // a full-width ground is the place the scenes share (one world, 3at.1), not a repeated shot
        if (el.getBoundingClientRect().width < innerWidth * 0.9) for (const m of bg.matchAll(/url\("?([^")]+)"?\)/g)) add(name(m[1]));
      }
      const featured = {};
      for (const s of document.querySelectorAll('section, header')) {
        let t = [...s.querySelectorAll('h1,h2,h3')].map((h) => h.textContent).join(' ');
        for (const e of s.querySelectorAll('img,[role=img]')) if (e.getBoundingClientRect().width >= innerWidth * 0.3) t += ' ' + (e.alt || e.getAttribute('aria-label') || '');
        t = t.toLowerCase();
        for (const pr of products) if (t.includes(pr.key)) (featured[pr.name] ||= []).push(s.id || s.className.split(' ')[0] || s.tagName.toLowerCase());
      }
      return { uses, crops, featured, soft, cuts };
    }, products);
    for (const [n, c] of Object.entries(r.uses)) if (c > 2) bad.add(`${at}${n} is used ${c} times (at most 2; each section gets its own shot)`);
    for (const c of r.crops) bad.add(`${at}at ${width} px: ${c}`);
    for (const c of [...r.soft, ...r.cuts]) bad.add(`${at}at ${width} px: ${c}`);
    for (const [n, s] of Object.entries(r.featured)) if (s.length > 2) bad.add(`${at}${n} is featured in ${s.length} sections (${s.join(', ')}); at most 2, show it once and make the page shorter`);
    await p.close();
  }
}
await b.close();
if (bad.size) { console.error(`check-photos: ${bad.size} problem(s)\n  ${[...bad].join('\n  ')}`); process.exit(1); }
console.log('check-photos: ok');
