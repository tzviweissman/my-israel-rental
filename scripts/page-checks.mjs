#!/usr/bin/env node
/**
 * The quick page checks in one run, telling you what changed since the last run (Tzvi, 29 Nov 2026: "do all 3").
 * On Clean Plus the same checks passed, then failed on things nobody had touched (a photo measured mid-zoom, a faded
 * date, a map taller than the screen), and finding out which change did it took an hour. This keeps each check's
 * last result and prints only what newly fails, what was fixed, and what still fails.
 *
 *   node scripts/page-checks.mjs <url> <build-folder>
 *
 * Runs check-fits, readable, check-overlap (also at 1000 and 1180 wide), check-cards-apart (no card on a card in a narrow window; not in check-build, so made sites are spared), check-photo-clear, check-arrival, check-speed and check-load (how long a slow phone waits, the eight that run in about a minute
 * and break most often); check-build still runs every check. The last result is kept in the temp folder (page-checks/<build>.json), never in the build, so it is never committed.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [url, build] = process.argv.slice(2);
if (!url || !build) { console.error('usage: node scripts/page-checks.mjs <url> <build-folder>'); process.exit(2); }
const root = path.resolve(import.meta.dirname, '..'), file = path.join(os.tmpdir(), 'page-checks', path.basename(path.resolve(build)) + '.json');
const CHECKS = { fits: 'scripts/check-fits.mjs', readable: '.claude/skills/build-business-page/scripts/readable.mjs',
  'overlap': 'scripts/check-overlap.mjs', 'cards-apart': 'scripts/check-cards-apart.mjs', 'photo-clear': 'scripts/check-photo-clear.mjs', arrival: 'scripts/check-arrival.mjs', speed: 'scripts/check-speed.mjs',
  load: 'scripts/check-load.mjs' };   // phone load time (6 Dec 2026: its header said page-checks ran it, but nothing did)
const bad = /^(OPENING|WEIGHT|TOTAL|TAP|TOO TALL|\S.*contrast|.*(?:FAIL|covered by|not in order|janky|\bslow\b))/i;

const now = {};
for (const [name, script] of Object.entries(CHECKS)) {
  const r = spawnSync('node', [path.join(root, script), url], { encoding: 'utf8', input: '', timeout: 600000 });
  const lines = `${r.stdout}\n${r.stderr}`.split('\n').map((l) => l.trim()).filter(Boolean).filter((l) => !/^ok\b/.test(l));
  now[name] = r.status === 0 ? [] : lines.filter((l) => bad.test(l) || lines.length < 4);
  if (r.status !== 0 && !now[name].length) now[name] = [`exit ${r.status}: ${lines.slice(-1)[0] || 'no output'}`];
  console.log(`${r.status === 0 ? 'pass' : 'FAIL'}  ${name}`);
}
const was = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
const all = (o) => Object.entries(o).flatMap(([k, v]) => v.map((l) => `${k}: ${l}`));
const nowL = all(now), wasL = was ? all(was) : [];
if (was) {
  const fresh = nowL.filter((l) => !wasL.includes(l)), fixed = wasL.filter((l) => !nowL.includes(l)), kept = nowL.filter((l) => wasL.includes(l));
  if (fresh.length) console.log(`\nNEWLY FAILING since the last run (what you changed since is the cause):\n${fresh.map((l) => '  ' + l).join('\n')}`);
  if (fixed.length) console.log(`\nfixed since the last run: ${fixed.length}`);
  if (kept.length) console.log(`\nstill failing:\n${kept.map((l) => '  ' + l).join('\n')}`);
} else if (nowL.length) console.log(`\nfailing (first run, nothing to compare):\n${nowL.map((l) => '  ' + l).join('\n')}`);
if (!nowL.length) console.log('\nevery quick check passes');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(now, null, 1) + '\n');
process.exit(nowL.length ? 1 : 0);
