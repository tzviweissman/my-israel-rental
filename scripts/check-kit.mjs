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
const { chromium } = createRequire(process.cwd() + '/')('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const out = oi >= 0 ? args.splice(oi, 2)[1] : path.join(os.tmpdir(), 'check-kit');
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
const url = `http://127.0.0.1:${server.address().port}/scrollcraft/starter/kit/test.html`;

const browser = await chromium.launch();
const fails = [];
const said = new Set();  // the same fault on three screens of a section is said once
const fail = (kind, where, msg) => { const l = `${kind.padEnd(8)} ${where}  ${msg}`; if (said.has(l)) return; said.add(l); fails.push(kind); console.log(l); };

for (const [name, opts] of [['laptop', { viewport: { width: 1440, height: 900 } }],
  ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  const page = await (await browser.newContext(opts)).newPage();
  page.on('pageerror', (e) => fail('ERROR', name, e.message.slice(0, 120)));
  page.on('console', (m) => { if (m.type() === 'error') fail('ERROR', name, m.text().slice(0, 120)); });
  await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1000);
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
console.log(fails.length ? `\n${fails.length} problem(s). Pictures: ${out}` : `\nkit ok. Look at the pictures before saying it works: ${out}`);
process.exit(fails.length ? 1 : 0);
