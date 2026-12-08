#!/usr/bin/env node
/**
 * A planned moment as its start, midpoint and end pictures, for the page plan's judges (rules 3aj.35, Tzvi, 29 Nov
 * 2026: "do all 3"). Draws a sketch page (or the built site) at chosen times by holding every CSS animation and
 * transition still at that time, so the three pictures are exact and repeatable.
 *
 *   node scripts/moment-frames.mjs <url> <out-prefix> [--at 0,650,1300] [--scroll <selector>] [--size 1440x900]
 *
 * Writes <out-prefix>-1.png, -2.png, -3.png (one per time, in ms from the moment's start) and <out-prefix>.jpg, the
 * three side by side, which is what the judges are given. --scroll brings a section into view first, so a moment
 * started by scrolling (an observer adding a class) starts. Motion drawn by script (requestAnimationFrame) cannot be
 * held: it is caught by waiting the real time, so make sketch motion in CSS.
 *
 *   --through <#scene>: a moment led by the scroll, not the clock (a pinned scene). --at then gives points through the
 *   scene, 0 its start and 1 its end (default 0,0.5,1); the page is scrolled there in small steps and left to settle,
 *   so scroll-led motion lands where a visitor would see it. Boxed Israel, 8 Dec 2026: the story's twelve moments
 *   judged this way before any code caught a name that ran off the screen and a box with no shadow on the stone.
 *   With --size 390x844 it is the phone's picture.
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [url, out] = args;
if (!url || !out || url.startsWith('--')) { console.error('usage: node scripts/moment-frames.mjs <url> <out-prefix> [--at 0,650,1300] [--scroll <selector>] [--size 1440x900]'); process.exit(2); }
const through = opt('--through');
const at = opt('--at', through ? '0,0.5,1' : '0,650,1300').split(',').map(Number), [w, h] = opt('--size', '1440x900').split('x').map(Number);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: h }, userAgent: 'Mozilla/5.0 mir-check' });
await page.goto(url, { waitUntil: 'load' });
const sel = opt('--scroll');
if (sel) await page.locator(sel).first().scrollIntoViewIfNeeded();
await page.evaluate(() => document.fonts.ready);
const t0 = Date.now(), files = [];
for (const [i, t] of at.entries()) {
  if (through) {
    const y = await page.evaluate(([s, a]) => { const e = document.querySelector(s); return e.getBoundingClientRect().top + scrollY + Math.max(0, e.offsetHeight - innerHeight) * a; }, [through, t]);
    for (let k = 1; k <= 8; k++) { await page.evaluate((v) => scrollTo(0, v), y - 400 + k * 50); await page.waitForTimeout(60); }
    await page.waitForTimeout(1400);
    const f = `${out}-${i + 1}.png`;
    await page.screenshot({ path: f }); files.push(f);
    console.log(`${f}: ${Math.round(t * 100)}% through ${through}`);
    continue;
  }
  // let script-driven motion run to this time, then hold every CSS animation at exactly t
  const wait = t - (Date.now() - t0);
  if (wait > 0) await page.waitForTimeout(wait);
  const held = await page.evaluate((t) => { const a = document.getAnimations(); a.forEach((x) => { x.pause(); x.currentTime = t; }); return a.length; }, t);
  const f = `${out}-${i + 1}.png`;
  await page.screenshot({ path: f });
  files.push(f);
  console.log(`${f}: ${t} ms, ${held} CSS animations held`);
  await page.evaluate(() => document.getAnimations().forEach((x) => x.play()));
}
await browser.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.length > 1 ? `hstack=inputs=${files.length},` : ''}scale=${Math.min(3600, w * files.length)}:-2`, '-q:v', '3', `${out}.jpg`]);
console.log(`${out}.jpg: the ${files.length} frames side by side, for the judges`);
