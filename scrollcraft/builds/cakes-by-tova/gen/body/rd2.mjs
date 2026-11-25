import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await p.goto('http://127.0.0.1:8993/cakes-by-tova/contact.html', { waitUntil: 'load' });
const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await p.evaluate((y) => scrollTo(0, y), Math.round(max * 17 / 18)); await p.waitForTimeout(1500);
console.log(await p.evaluate(() => { const el = document.querySelector('.fbrand p'); const r = el.getBoundingClientRect(); const bar = document.getElementById('bar'); return { r: [r.top, r.bottom], bar: bar.className, barTop: bar.getBoundingClientRect().top, vis: getComputedStyle(bar).visibility }; }));
await p.screenshot({ path: 'gen/body/rd2.png' });
await b.close();
