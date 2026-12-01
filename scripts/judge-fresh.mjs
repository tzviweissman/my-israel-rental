#!/usr/bin/env node
/**
 * Judges only ever see pictures of the page as it is now (rules 3au.1, Tzvi, 1 Dec 2026: "do 1-3"). Boxed Israel's
 * grey-box page was judged from a hand-made frames folder holding pictures of two screens cut two days before ("Seven
 * boxes, one route" and the map's card); both judges scored them, and one called the ghost "the plainest screen".
 * judge-pack.mjs empties its folder every time; any judging made by hand (a grey-box page, a board) runs this first.
 *
 *   node scripts/judge-fresh.mjs <pictures folder> <page.html> [more pages] [--only page-,flow/]
 *
 * --only: check just the pictures whose path in the folder starts with one of these (the ones the judges are given),
 * when the folder also keeps pictures of earlier boards.
 *
 * Fails (exit 1) on any picture in the folder, or in its subfolders, older than the newest page given: it was taken
 * of an older page. Delete it or shoot it again. Prints "fresh: N pictures" when all are newer.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), oi = args.indexOf('--only');
const only = oi >= 0 ? args.splice(oi, 2)[1].split(',').filter(Boolean) : null;
const [dir, ...pages] = args;
if (!dir || !pages.length || !fs.existsSync(dir)) { console.error('usage: node scripts/judge-fresh.mjs <pictures folder> <page.html> [more pages]'); process.exit(2); }
const missing = pages.filter((p) => !fs.existsSync(p));
if (missing.length) { console.error(`no such page: ${missing.join(', ')}`); process.exit(2); }
const newest = Math.max(...pages.map((p) => fs.statSync(p).mtimeMs));
const pics = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(jpe?g|png|webp)$/i.test(e.name) && (!only || only.some((o) => path.relative(dir, p).split(path.sep).join('/').startsWith(o)))) pics.push(p); } };
walk(dir);
const stale = pics.filter((p) => fs.statSync(p).mtimeMs < newest);
if (stale.length) {
  console.error(`STALE: ${stale.length} of ${pics.length} pictures are older than the page, so they show a page that no longer exists:\n  ${stale.map((p) => path.relative(dir, p)).join('\n  ')}\nDelete them or shoot them again before any judge sees the folder (3au.1)`);
  process.exit(1);
}
console.log(`fresh: ${pics.length} pictures, all taken after the page was last written`);
