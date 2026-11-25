import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1366, height: 800 } });
await p.goto('http://localhost:4534/index.html', { waitUntil: 'load' });
await p.locator('.special').scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
console.log(await p.evaluate(() => { const i = document.querySelector('.special img'); return [i.outerHTML.slice(0, 80), i.naturalWidth]; }));
await p.locator('.special').screenshot({ path: 'gen/body/special.png' });
await b.close();
