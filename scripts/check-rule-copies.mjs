#!/usr/bin/env node
/**
 * One set of rules, the same everywhere (Tzvi, 1 Nov 2026: "how do we make sure nothing gets skipped because it
 * keeps happening", then "lets bring everything onto main so its all in one place"). The page-builder skill exists
 * twice: in the repo (.claude/skills/build-business-page) and in ~/.claude/skills/build-business-page, the copy
 * every session actually loads. On 1 Nov they had drifted both ways: the repo lacked the 29 Oct ideas rule, the
 * loaded copy lacked the phone-photo rule and step 2b, so each session built without one or the other. The two gate
 * hooks were only in ~/.claude/hooks. This compares every pair and fails on any difference.
 *
 *   node scripts/check-rule-copies.mjs          exit 1 and name the files that differ
 *   node scripts/check-rule-copies.mjs --sync   copy the repo's versions over the loaded ones (the repo is the one home)
 *
 * Run by the commit check whenever a commit touches one of them, so a rule cannot be changed in one copy only.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const HOME = path.join(os.homedir(), '.claude');
const PAIRS = [[path.join(ROOT, '.claude', 'skills', 'build-business-page'), path.join(HOME, 'skills', 'build-business-page')],
  [path.join(ROOT, 'scripts', 'hooks'), path.join(HOME, 'hooks')]];
const sync = process.argv.includes('--sync');
const text = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const walk = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name))]);

// a file this checkout only holds older than main (unchanged since its last commit, while main has moved on) is never
// copied to ~/.claude: a stale worktree's --sync put an old SKILL.md and record.mjs there (Bawk Bawk, 27 Nov 2026)
const show = (rev, f) => { const r = spawnSync('git', ['show', `${rev}:${path.relative(ROOT, f).replace(/\\/g, '/')}`], { cwd: ROOT, encoding: 'utf8' }); return r.status === 0 ? r.stdout.replace(/\r\n/g, '\n') : null; };
const behind = (f) => { const head = show('HEAD', f), main = show('origin/main', f); return head !== null && main !== null && text(f) === head && head !== main; };
const skipped = [];
if (!fs.existsSync(HOME)) { console.log('no ~/.claude on this machine: nothing to compare'); process.exit(0); }
const differ = [];
// the full rulebook has one home, docs/page-generation-rules.md; the skill's full-rules.md is only its copy
// (10 Nov 2026: the hand-kept copy had fallen 300 lines and four sections behind)
// --sync also refreshes the contents lists first, so a new section is listed in both copies (15 Nov 2026)
if (sync) spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'contents.mjs')], { cwd: ROOT, stdio: 'inherit' });
const FULL = path.join(ROOT, 'docs', 'page-generation-rules.md'), FULL_COPY = path.join(PAIRS[0][0], 'reference', 'full-rules.md');
if (fs.existsSync(FULL) && (!fs.existsSync(FULL_COPY) || text(FULL) !== text(FULL_COPY))) {
  // the same stale guard for the full rulebook: a worktree's old page-generation-rules.md overwrote the skill's
  // full-rules.md and then ~/.claude's copy twice (Bawk Bawk, 28 Nov 2026)
  if (sync && behind(FULL)) skipped.push(path.relative(ROOT, FULL));
  else if (sync) { fs.copyFileSync(FULL, FULL_COPY); console.log(`synced ${FULL_COPY}`); }
  else differ.push(`${path.relative(ROOT, FULL_COPY)} differs from docs/page-generation-rules.md (its one home)`);
}
for (const [repo, home] of PAIRS) {
  if (!fs.existsSync(repo)) continue;
  for (const rel of walk(repo).filter((f) => /\.(md|mjs|js|py|html|css)$/.test(f) && f !== 'README.md')) {
    const a = path.join(repo, rel), b = path.join(home, rel);
    if (fs.existsSync(b) && text(a) === text(b)) continue;
    if (sync && behind(a)) { skipped.push(path.relative(ROOT, a)); continue; }
    if (sync) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); console.log(`synced ${b}`); continue; }
    differ.push(`${path.relative(ROOT, a)} ${fs.existsSync(b) ? 'differs from' : 'is missing from'} ${b}`);
  }
}
if (differ.length) {
  console.log(`The rules are not the same in both places:\n  ${differ.join('\n  ')}\nChange the repo copy, then run: node scripts/check-rule-copies.mjs --sync`);
  process.exit(1);
}
if (skipped.length) console.log(`not synced, older here than main (take main's copy first):\n  ${skipped.join('\n  ')}`);
if (!sync) console.log('rule copies: the repo and ~/.claude agree');
