// Measures h1 size, line-height, tracking and the longest paragraph line on every built site (laptop 1280).
import { createRequire } from 'node:module';
import { readdirSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const repo = 'C:/Users/tzviw/Documents/my-israel-rental';
const { chromium } = createRequire(repo + '/package.json')('playwright');
const root = repo + '/scrollcraft/builds';
const b = await chromium.launch();
const rows = [];
for (const d of readdirSync(root)) {
  const f = `${root}/${d}/index.html`; if (!existsSync(f)) continue;
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await p.goto(pathToFileURL(f).href, { timeout: 15000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800);
    rows.push({ site: d, ...await p.evaluate(() => {
      const h = document.querySelector('h1'); const cs = h && getComputedStyle(h);
      const fs = cs ? parseFloat(cs.fontSize) : 0;
      const lh = cs ? (cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / fs) : 0;
      const ls = cs ? (cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) / fs) : 0;
      let maxCh = 0;
      for (const el of document.querySelectorAll('p')) {
        if (el.innerText.trim().length < 160) continue;
        const s = getComputedStyle(el);
        // ponytail: ~0.5em average character width, good enough to flag lines far over 90 characters
        maxCh = Math.max(maxCh, Math.round(el.getBoundingClientRect().width / (parseFloat(s.fontSize) * 0.5)));
      }
      return { h1: Math.round(fs), lh: +lh.toFixed(2), ls: +(ls * 100).toFixed(1), maxCh };
    }) });
  } catch (e) { rows.push({ site: d, err: e.message.slice(0, 60) }); }
  await p.close();
}
await b.close();
const r = rows.filter(x => !x.err && x.h1), c = f => r.filter(f).length;
console.log(`sites ${r.length} | big h1 (48+) with line-height over 1.15: ${c(x => x.h1 >= 48 && x.lh > 1.15)} | big h1 with tracking 0 or wider: ${c(x => x.h1 >= 48 && x.ls >= 0)} | paragraphs over 90 characters a line: ${c(x => x.maxCh > 90)} | errors ${rows.length - r.length}`);
console.log(r.map(x => `${x.site} ${x.h1}px/${x.lh}/${x.ls}% ${x.maxCh}ch`).join('\n'));
