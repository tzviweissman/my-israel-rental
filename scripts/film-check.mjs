#!/usr/bin/env node
/**
 * Screenshots a scroll film at set points of its pinned section, on a laptop and a phone, into one sheet each
 * (3 Dec 2026, Rendrly's fibre film: the browser pane runs a page in the background, so its eased scroll never caught
 * up and the end of the film could not be checked there; a headless browser scrolled to set points did it in one run).
 *
 *   node scripts/film-check.mjs <url> <out dir> [--at 0.02,0.3,0.5,0.7,0.97] [--section #story] [--wait 2600]
 *
 * Writes <out>/laptop-<n>.png and phone-<n>.png at each point (n = percent of the section), laptop-sheet.jpg and
 * phone-sheet.jpg. At the last point it also moves the mouse to the top left and then the bottom right (laptop), or
 * waits two glances (phone), saving <size>-end-a.png and -end-b.png, so a piece that follows the mouse or looks around
 * by itself can be seen moving. Prints each page's console errors. The phone posts ' mir-check' in its user agent, so
 * a live site does not count it as a visit.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const at = opt('--at', '0.02,0.3,0.5,0.7,0.97').split(',').map(Number);
const section = opt('--section', '#story'), wait = Number(opt('--wait', 2600));
const [url, out] = args;
if (!url || !out) { console.error('usage: node scripts/film-check.mjs <url> <out dir> [--at 0.02,0.5,0.97] [--section #story]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

const sizes = [['laptop', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]];
const b = await chromium.launch();
for (const [name, viewport, mobile] of sizes) {
  const p = await b.newPage({ viewport, isMobile: mobile, hasTouch: mobile,
    userAgent: mobile ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 mir-check' : undefined });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  const shots = [];
  for (const a of at) {
    const ok = await p.evaluate(([sel, a]) => {
      const s = document.querySelector(sel); if (!s) return false;
      scrollTo(0, s.offsetTop + (s.offsetHeight - innerHeight) * a); return true;
    }, [section, a]);
    if (!ok) { console.error(`no ${section} on the page`); process.exit(1); }
    await p.waitForTimeout(wait);
    const f = path.join(out, `${name}-${Math.round(a * 100)}.png`);
    await p.screenshot({ path: f }); shots.push(f);
  }
  for (const [tag, x, y] of [['a', 0.1, 0.15], ['b', 0.95, 0.9]]) {
    if (!mobile) await p.mouse.move(viewport.width * x, viewport.height * y, { steps: 8 });
    await p.waitForTimeout(mobile ? 1800 : 900);
    const f = path.join(out, `${name}-end-${tag}.png`);
    await p.screenshot({ path: f }); shots.push(f);
  }
  const sheet = path.join(out, `${name}-sheet.jpg`);
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...shots.flatMap((f) => ['-i', f]),
    '-filter_complex', `hstack=${shots.length},scale=${Math.min(2400, shots.length * 480)}:-1`, sheet]);
  console.log(`${name}: ${shots.length} shots, sheet ${r.status === 0 ? sheet : 'not made (ffmpeg missing?)'}`);
  console.log(errors.length ? `${name} console errors:\n  ${errors.join('\n  ')}` : `${name}: no console errors`);
  await p.close();
}
await b.close();
