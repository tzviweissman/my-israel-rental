#!/usr/bin/env node
// The rule changes made on main since a build started, so a build that runs for days picks up rules written in
// another chat (Wholesale Meat, 9 Dec 2026: three CONCEPT.md lines and two photo checks landed mid-build and were
// only seen because Tzvi said so). Free, reads git only.
//   node scripts/rules-since.mjs <build folder name>     e.g. mir-meat
// The start is the build folder's first commit, or, when nothing of it is committed yet, its oldest file.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const name = process.argv[2];
if (!name) { console.error('usage: node scripts/rules-since.mjs <build folder name>'); process.exit(2); }
const dir = path.join('scrollcraft', 'builds', name);
const git = (a) => execSync(`git ${a}`, { encoding: 'utf8' }).trim();
try { git('fetch -q origin main'); } catch { /* offline: use what we have */ }

let since = git(`log --diff-filter=A --format=%cI -- ${dir}`).split('\n').filter(Boolean).pop();
if (!since) {
  if (!fs.existsSync(dir)) { console.error(`no build at ${dir}`); process.exit(2); }
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [fs.statSync(path.join(d, e.name)).mtimeMs]);
  since = new Date(Math.min(...walk(dir))).toISOString();
}
const files = 'docs/page-generation-rules.md docs/rules-checklist.md docs/category-mistakes.md .claude/skills/build-business-page scripts/check-*.mjs';
const log = git(`log origin/main --since="${since}" --format="%h %cs %s" -- ${files}`);
console.log(`rule changes on main since ${name} started (${since.slice(0, 10)}):`);
console.log(log ? log.split('\n').map((l) => '  ' + l.slice(0, 260)).join('\n') : '  none');
