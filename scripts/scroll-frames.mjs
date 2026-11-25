#!/usr/bin/env node
/**
 * What moves with the scroll, as one sheet of frames for the judges (Cakes by Tova, 24 Nov 2026: four judges given
 * only still screens called her rolling doughnut "stray" and scored motion 3 for "nothing moves after the opening";
 * the doughnut rolls from the menu into the Chanukah box, which no still can show).
 *
 *   node scripts/scroll-frames.mjs <page url> <from section> <to section> <out.jpg> [--size 1440x900] [--frames 6]
 *
 * Scrolls in even steps from the top of <from> to the top of <to> (an id or a css selector), waiting for the pictures
 * on screen at each step, and lays the frames out in rows of three, each labelled with how far down the page it is.
 */
import { chromium } from 'playwright';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const [width, height] = opt('--size', '1440x900').split('x').map(Number), N = +opt('--frames', 6);
const [url, from, to, out] = args;
if (!out) { console.error('usage: node scripts/scroll-frames.mjs <url> <from> <to> <out.jpg> [--size WxH] [--frames N]'); process.exit(2); }
const sel = (w) => (/^[\w-]+$/.test(w) ? `#${w}, ${w}` : w);

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width, height } });
await p.goto(url, { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3500);   // past any opening
// walk the page once first, so every lazy photo is fetched (Cakes by Tova, 25 Nov 2026: both judges read menu photos not
// yet fetched, shown as their alt text, as "lazy loading visibly failing"; a check found none failing)
for (let y = 0, end = await p.evaluate(() => document.documentElement.scrollHeight); y < end; y += 400) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(120); }
await p.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 10000)), Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))))]));
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(600);
const [a, b] = await p.evaluate(([f, t]) => [f, t].map((s) => document.querySelector(s).getBoundingClientRect().top + scrollY - 80), [sel(from), sel(to)]);
const shots = [];
let at = await p.evaluate(() => scrollY);
for (let i = 0; i < N; i++) {
  const y = Math.round(a + ((b - a) * i) / (N - 1));
  // small steps, as a wheel scrolls, so scroll-tied effects follow rather than jump
  for (let k = 1; k <= 10; k++) { await p.evaluate((v) => window.scrollTo(0, v), Math.round(at + ((y - at) * k) / 10)); await p.waitForTimeout(40); }
  at = y;
  await p.waitForTimeout(700);
  await p.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 6000)), Promise.all([...document.images].filter((im) => {
    const r = im.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0;
  }).map((im) => (im.complete ? im.decode() : new Promise((r) => { im.onload = im.onerror = r; }).then(() => im.decode())).catch(() => {})))]));
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.waitForTimeout(300);
  shots.push({ b: (await p.screenshot({ type: 'jpeg', quality: 72 })).toString('base64'), y });
}
const tw = 640, th = Math.round((tw * height) / width);
const sheet = await browser.newPage({ viewport: { width: 3 * (tw + 8) + 8, height: Math.ceil(N / 3) * (th + 8) + 8 } });
await sheet.setContent(`<body style="margin:0;padding:4px;background:#111;display:flex;flex-wrap:wrap">${shots.map((s, i) =>
  `<div style="position:relative;margin:4px"><img src="data:image/jpeg;base64,${s.b}" style="width:${tw}px;height:${th}px;display:block"><b style="position:absolute;left:6px;top:4px;font:12px sans-serif;color:#fff;background:#000a;padding:1px 5px">${i + 1} · ${s.y}px down</b></div>`).join('')}</body>`);
await sheet.screenshot({ path: out, type: 'jpeg', quality: 80, fullPage: true });
await browser.close();
console.log(`${out}: ${N} frames from ${from} to ${to}`);
