import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await p.goto('http://localhost:4534/index.html', { waitUntil: 'load' });
await p.evaluate(() => { localStorage.clear(); document.querySelectorAll('.rev').forEach((e) => e.classList.add('in')); });
for (const id of ['top', 'menu', 'chanukah', 'abroad', 'how', 'card']) {
  const el = p.locator('#' + id).first();
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
  await el.screenshot({ path: `gen/body/ph-${id}.png` });
}
console.log(await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, over: [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > 376 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 8).map((e) => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right)) })));
await b.close();
