#!/usr/bin/env node
/**
 * A kit piece is checked on its test page before it joins the kit (page rules 3u.12; Tzvi, 30 Nov 2026: "Do all 3").
 * Written after the four 3as pieces: cut-out cakes covered the labels of the row above on a phone and the sound button
 * was 34 px, both found by eye.
 *
 *   node scripts/check-kit.mjs [section ids, e.g. cutouts-demo reels-demo]   [--out <folder>]
 *
 * Serves the repo itself (no port to clash with another session's server), opens
 * scrollcraft/starter/kit/test.html at 1440x900 and on a phone (390x844, touch), scrolls through each named section
 * (all sections with an id when none are named) and fails (exit 1) on:
 *   ERROR    a script error or console error on the page
 *   SIDEWAYS the page scrolls sideways
 *   COVERED  a picture, video or canvas sits on top of words that are not part of it (the cut-out cake on the label)
 *   TAP      on the phone, a button or link inside the section smaller than 44x44
 *   TAPZOOM  on the phone, tapping a button zooms the page
 * Added 6 Dec 2026 (Tzvi: "how do we make sure it's perfect before it's part of the kit"):
 *   JUMP     the page scrolled itself on load (a piece calling scrollIntoView at start lands the visitor mid-page)
 *   STUTTER  on a phone with the processor slowed 4 times, scrolling through the section drops frames: over 25% of
 *            frames take more than 50 ms, or one takes more than 250 ms, in two passes running (one spike is noise)
 *   MOTION   with the visitor's "less motion" setting on, something in the section still moves (a transform, a clip or
 *            an opacity changes between two scroll positions, or a CSS animation runs)
 *   PHONE    the section's data-kit-expect is not met: {"phone":{"show":"sel","hide":"sel"},"laptop":{...}} names what
 *            each must show and must not (a phone keeps its own version, not the laptop's shrunk)
 *   IPHONE   in WebKit as an iPhone (Safari's engine), a script error or a page that scrolls sideways
 *            (a section using CSS 3D also gets a LOOK line, not a failure: WebKit here draws 3D flat)
 * Added 8 Dec 2026 (Tzvi: "Add all 3 improvements"; a faint ripple and a striped lens passed every check above):
 *   POINTER  on a laptop, a piece made to answer the mouse (POINTER_PIECES below, or any element with data-kit-pointer)
 *            shows almost no change when the mouse crosses it: under 0.5% of its pixels change visibly
 * Saves <out>/<id>-<laptop|phone>-<n>.jpg, three screens through each section, to look at before saying it works.
 * Then runs check-overlap.mjs and check-reviews-open.mjs on the page, as a site would get.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checkKitList } from './kit-list.mjs';
const { chromium } = createRequire(process.cwd() + '/')('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const out = oi >= 0 ? args.splice(oi, 2)[1] : path.join(os.tmpdir(), 'check-kit');
const pi = args.indexOf('--page');   // another page in the kit folder (a piece tried on its own before it joins test.html)
const page = pi >= 0 ? args.splice(pi, 2)[1] : 'test.html';
const only = args;
fs.mkdirSync(out, { recursive: true });

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  const size = fs.statSync(file).size, type = types[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');  // videos ask for ranges
  if (range) {
    const a = +range[1] || 0, b = range[2] ? +range[2] : size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
    fs.createReadStream(file, { start: a, end: b }).pipe(res);
  } else { res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' }); fs.createReadStream(file).pipe(res); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/scrollcraft/starter/kit/${page}`;

const browser = await chromium.launch();
const fails = [];
const said = new Set();  // the same fault on three screens of a section is said once
const fail = (kind, where, msg) => { const l = `${kind.padEnd(8)} ${where}  ${msg}`; if (said.has(l)) return; said.add(l); fails.push(kind); console.log(l); };

for (const [name, opts] of [['laptop', { viewport: { width: 1440, height: 900 } }],
  ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  const page = await (await browser.newContext(opts)).newPage();
  page.on('pageerror', (e) => fail('ERROR', name, e.message.slice(0, 120)));
  page.on('console', (m) => { if (m.type() === 'error') fail('ERROR', name, (m.text() + ' ' + (m.location().url || '')).slice(0, 200)); });
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1000);
  // JUMP: a piece that scrolls the page by itself on load (scrollIntoView on a tab row did, 7 Dec 2026) lands the visitor mid-page
  { const y = await page.evaluate(() => scrollY); if (y > 2) fail('JUMP', name, `the page scrolled itself to ${Math.round(y)} px on load`); }
  const ids = only.length ? only : await page.$$eval('section[id]', (s) => s.map((e) => e.id));
  for (const id of ids) {
    const box = await page.evaluate((id) => { const e = document.getElementById(id); if (!e) return null;
      const r = e.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; }, id);
    if (!box) { fail('MISSING', name, `no section #${id} on the test page`); continue; }
    const vh = opts.viewport.height, last = Math.max(box.top, box.top + box.h - vh);
    for (let n = 0; n < 3; n++) {
      await page.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); }, box.top + (last - box.top) * n / 2);
      await page.waitForTimeout(700);
      const found = await page.evaluate(({ id, phone }) => {
        const sec = document.getElementById(id), res = { covered: [], tap: [] };
        res.sideways = document.documentElement.scrollWidth > innerWidth + 1;
        const tw = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
        for (let t = tw.nextNode(); t; t = tw.nextNode()) {
          const el = t.parentElement; if (!t.textContent.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          if (el.closest('[aria-hidden="true"]')) continue;  // decoration, as the name behind the product (6 Dec 2026), is meant to sit under it
          const range = document.createRange(); range.selectNodeContents(t);
          for (const r of range.getClientRects()) {
            if (r.width < 4 || r.bottom < 0 || r.top > innerHeight) continue;
            const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            if (top && /^(IMG|VIDEO|CANVAS|PICTURE)$/.test(top.tagName) && !top.contains(el) && !el.contains(top))
              res.covered.push(t.textContent.trim().slice(0, 40));
          }
        }
        if (phone) for (const b of sec.querySelectorAll('button, a, [role=button]')) {
          const r = b.getBoundingClientRect();
          if (r.width && r.bottom > 0 && r.top < innerHeight && (r.width < 44 || r.height < 44) && !b.closest('p, li'))  // links inside a sentence are words, not targets
            res.tap.push(`${(b.textContent.trim() || b.getAttribute('aria-label') || b.tagName).slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        return res;
      }, { id, phone: name === 'phone' });
      if (found.sideways) fail('SIDEWAYS', `${id} ${name}`, 'the page scrolls sideways');
      for (const c of new Set(found.covered)) fail('COVERED', `${id} ${name}`, `"${c}" is under a picture`);
      for (const c of new Set(found.tap)) fail('TAP', `${id} ${name}`, c);
      await page.screenshot({ path: path.join(out, `${id}-${name}-${n + 1}.jpg`), quality: 70 });
    }
    if (name === 'phone') {  // a tap on a button must not zoom the page
      const btn = await page.$(`#${id} button`);
      if (btn && await btn.isVisible()) {
        await btn.scrollIntoViewIfNeeded(); await btn.tap(); await page.waitForTimeout(400);
        const z = await page.evaluate(() => visualViewport.scale);
        if (z > 1.01) fail('TAPZOOM', `${id} phone`, `tapping a button zoomed to ${z}`);
        await btn.tap();  // put it back as it was
      }
    }
  }
}

// ---- the checks added 6 Dec 2026 ----
const sections = only.length ? only : await (async () => { const p = await (await browser.newContext()).newPage(); await p.goto(url); const ids = await p.$$eval('section[id]', (s) => s.map((e) => e.id)); await p.close(); return ids; })();
const where = (p, id) => p.evaluate((id) => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; }, id);

// STUTTER: a slowed phone, scrolled through each section in small steps, frame times read by requestAnimationFrame
{ const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const id of sections) {
    const b = await where(p, id); if (!b) continue;
    const run = () => p.evaluate(async ({ top, h }) => {
      document.documentElement.style.scrollBehavior = 'auto';
      const from = Math.max(0, top - innerHeight / 2), to = top + Math.max(h, innerHeight) - innerHeight / 2, gaps = [];
      scrollTo(0, from); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      let last = performance.now(), y = from;
      while (y < to) { y += 12; scrollTo(0, y); await new Promise((r) => requestAnimationFrame(r)); const now = performance.now(); gaps.push(now - last); last = now; }
      return { n: gaps.length, slow: gaps.filter((g) => g > 50).length, worst: Math.round(Math.max(0, ...gaps)) };
    }, b);
    const bad = (r) => r.n && (r.slow / r.n > 0.25 || r.worst > 250);
    // a one-off spike lands on a different piece each run (7 Dec 2026: huge-word, then name-behind, neither changed),
    // so a section fails only when a second pass through it is slow too
    let r = await run(); if (bad(r)) r = await run();
    if (bad(r)) fail('STUTTER', `${id} phone`, `${Math.round(r.slow / r.n * 100)}% of frames over 50 ms, worst ${r.worst} ms (4x slower processor)`);
  }
  await ctx.close(); }

// MOTION: reduced motion on, every element in the section compared at two scroll positions
for (const [name, opts] of [['laptop', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  const p = await (await browser.newContext({ ...opts, reducedMotion: 'reduce' })).newPage();
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(800);
  for (const id of sections) {
    const b = await where(p, id); if (!b) continue;
    const snap = () => p.evaluate((id) => { const s = document.getElementById(id); const all = [s, ...s.querySelectorAll('*')];
      return all.map((e) => { const c = getComputedStyle(e); return `${c.transform}|${c.clipPath}|${c.opacity}`; }).concat(String(document.getAnimations().filter((a) => s.contains(a.effect?.target) && a.playState === 'running' && !(a instanceof CSSTransition)).length)); }, id);
    await p.evaluate((y) => scrollTo(0, y), Math.max(0, b.top - opts.viewport.height * 0.3)); await p.waitForTimeout(500); const a = await snap();
    await p.evaluate((y) => scrollTo(0, y), b.top + Math.max(0, b.h - opts.viewport.height) * 0.7); await p.waitForTimeout(500); const z = await snap();
    const moved = a.filter((v, i) => v !== z[i]).length;
    if (moved || Number(z.at(-1)) > 0) fail('MOTION', `${id} ${name}`, `with "less motion" on, ${moved || z.at(-1)} thing(s) still move or animate`);
  }
  await p.context().close();
}

// POINTER: the mouse crosses each piece that should answer it; its picture before and after are compared pixel by pixel
const POINTER_PIECES = '[data-kit-pointer], .fan, .glow-cards, .name-behind, .light-switch, .pluck, .gl-pic[data-gl=ripple], .gl-pic[data-gl=lens], [data-pull], [data-pull-scene]';
{ const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(800);
  // share of pixels that changed visibly (any channel by more than 16) between two PNG screenshots
  const changed = (a, b) => p.evaluate(async ([a, b]) => {
    const px = async (x) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + x)).blob());
      const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; };
    const [x, y] = await Promise.all([px(a), px(b)]); let n = 0;
    for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) > 16 || Math.abs(x[i + 1] - y[i + 1]) > 16 || Math.abs(x[i + 2] - y[i + 2]) > 16) n++;
    return n / (x.length / 4); }, [a.toString('base64'), b.toString('base64')]);
  for (const id of sections) {
    const n = await p.evaluate(([id, q]) => { const s = document.getElementById(id); if (!s) return 0;
      const els = [...(s.matches(q) ? [s] : []), ...s.querySelectorAll(q)].filter((e) => e.getBoundingClientRect().width > 0).slice(0, 4);
      els.forEach((e, i) => e.setAttribute('data-kit-ptr', i)); return els.length; }, [id, POINTER_PIECES]);
    for (let i = 0; i < n; i++) {
      const el = p.locator(`#${id} [data-kit-ptr="${i}"], #${id}[data-kit-ptr="${i}"]`).first();
      await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.mouse.move(2, 2); await p.waitForTimeout(700);
      const r = await el.evaluate((e) => { const b = e.getBoundingClientRect(); const x = Math.max(0, b.left), y = Math.max(0, b.top);
        return { x, y, width: Math.min(innerWidth, b.right) - x, height: Math.min(innerHeight, b.bottom) - y }; });
      if (r.width < 10 || r.height < 10) continue;
      const rest = await p.screenshot({ clip: r }); let most = 0;
      for (const [fx, fy] of [[0.3, 0.5], [0.5, 0.45], [0.7, 0.55]]) {
        await p.mouse.move(r.x + r.width * fx, r.y + r.height * fy, { steps: 12 }); await p.waitForTimeout(350);
        most = Math.max(most, await changed(rest, await p.screenshot({ clip: r })));
      }
      const what = await el.evaluate((e) => e.className ? '.' + String(e.className).split(' ')[0] : e.tagName.toLowerCase());
      if (most < 0.005) fail('POINTER', `${id} laptop`, `${what}: the mouse crossed it and only ${(most * 100).toFixed(2)}% of its pixels changed`);
    }
  }
  await p.context().close(); }

// PHONE: what each screen must show and hide (data-kit-expect on the section)
for (const [name, opts] of [['laptop', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  const p = await (await browser.newContext(opts)).newPage(); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(800);
  for (const id of sections) {
    const bad = await p.evaluate(({ id, name }) => { const s = document.getElementById(id); let x; try { x = JSON.parse(s?.dataset.kitExpect || 'null')?.[name]; } catch { return ['data-kit-expect is not JSON']; } if (!x) return [];
      const vis = (sel) => [...s.querySelectorAll(sel)].some((e) => e.checkVisibility() && e.getBoundingClientRect().width > 0);
      return [...(x.show ? [x.show].flat().filter((q) => !vis(q)).map((q) => `${q} should show`) : []), ...(x.hide ? [x.hide].flat().filter(vis).map((q) => `${q} should not show`) : [])]; }, { id, name });
    for (const m of bad) fail('PHONE', `${id} ${name}`, m);
  }
  await p.context().close();
}

// IPHONE: Safari's engine as an iPhone
{ const { webkit, devices } = createRequire(process.cwd() + '/')('playwright');
  let wb; try { wb = await webkit.launch(); } catch { console.log('IPHONE  skipped: WebKit is not installed (npx playwright install webkit)'); }
  if (wb) { const p = await (await wb.newContext({ ...devices['iPhone 13'] })).newPage();
    p.on('pageerror', (e) => fail('IPHONE', 'iphone', e.message.slice(0, 120)));
    await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(1000);
    for (const id of sections) { const b = await where(p, id); if (!b) continue;
      await p.evaluate((y) => scrollTo(0, y), b.top); await p.waitForTimeout(1000); // fades (ground: 0.6 s) finish first
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail('IPHONE', `${id} iphone`, 'the page scrolls sideways');
      // WebKit on Windows draws CSS 3D flat (8 Dec 2026: turn3d's board lost its edge and depth here), so this picture
      // cannot judge a 3D piece: say so instead of passing it silently
      if (await p.evaluate((id) => [document.getElementById(id), ...document.getElementById(id).querySelectorAll('*')].some((e) => getComputedStyle(e).transformStyle === 'preserve-3d'), id))
        console.log(`LOOK     ${id} iphone  uses CSS 3D, which the iPhone test here draws flat: look at it on a real iPhone before a site uses it`);
      await p.screenshot({ path: path.join(out, `${id}-iphone.jpg`), quality: 70 }); }
    await wb.close(); } }

await browser.close();

for (const s of ['check-overlap.mjs', 'check-reviews-open.mjs']) {
  // async, so this script's server keeps answering the other check's browser
  const r = await new Promise((done) => {
    const c = spawn(process.execPath, [path.join(root, 'scripts', s), url], { cwd: process.cwd() });
    let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d));
    c.on('close', (status) => done({ status, o }));
  });
  const said = r.o.trim();
  if (said) console.log(said.split('\n').map((l) => `${s}: ${l}`).join('\n'));
  if (r.status) fails.push(s);
}
server.close();
for (const e of checkKitList()) fail('LIST', 'pieces.json', e); // every piece listed with its part, demo, needs
console.log(fails.length ? `\n${fails.length} problem(s). Pictures: ${out}` : `\nkit ok. Look at the pictures before saying it works: ${out}`);
process.exit(fails.length ? 1 : 0);
