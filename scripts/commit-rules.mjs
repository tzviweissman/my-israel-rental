#!/usr/bin/env node
/**
 * Save a rule change in one step, in the right order (16 Nov 2026: rule 3ac went in with a stale contents list because
 * the files were staged first and the lists rebuilt on disk afterwards):
 *   1. check-rule-copies --sync: copies the skill's rules to ~/.claude and rebuilds every contents list (contents.mjs)
 *   2. git add every rules file that changed, plus any extra paths given
 *   3. git commit (the commit check runs as usual)
 *
 *   node scripts/commit-rules.mjs "<message>" [more paths to commit with it]
 *   node scripts/commit-rules.mjs --onto-main [--push] [--base <commit>] "<message>" [more paths]
 *   add --only to either: commit just the paths named (plus the skill's copy of the page rules when they are named),
 *   when another session has rules files changed on disk that are not ready
 *
 * --onto-main (Tzvi, 19 Nov 2026, Burnt: "do all 3 improvemnets"): for a checkout whose main is behind origin and
 * carries other sessions' work. Another session had changed the same rule files on main; a plain three-way merge
 * flagged every line (Windows line endings on disk, none in git), and one new paragraph was dropped in the hand merge.
 * So, in order:
 *   1. git fetch; each rules file (and extra path) changed here is merged with origin/main's copy, three ways with HEAD
 *      as the base, all three read with the same line endings; a clash inside a contents list takes main's (the lists
 *      are rebuilt next), any other clash stops with its file named, nothing written
 *   2. check-rule-copies --sync, then check-rule-homes
 *   3. every line this change added (against HEAD) must still be there after the merge, contents lines aside; a
 *      missing one stops with the line shown
 *      and every line main added since HEAD must still be there too (26 Nov 2026: a script saved from a checkout
 *      behind main dropped another session's newer lines); extra paths merge against HEAD, never the last push
 *   4. one commit of only these files, made on origin/main with a separate index (the checkout's own index and branch
 *      are not touched), printed; --push sends it to main and checks main is that commit afterwards
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILES as CONTENTS_FILES } from './contents.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const onto = argv.includes('--onto-main'), push = argv.includes('--push');
const baseRev = argv.includes('--base') ? argv[argv.indexOf('--base') + 1] : null;
const [msg, ...extra] = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--base');
if (!msg) { console.error('usage: node scripts/commit-rules.mjs [--onto-main [--push]] [--only] "<message>" [more paths]'); process.exit(2); }
const FULL_COPY = '.claude/skills/build-business-page/reference/full-rules.md';
// --only: commit just the paths named (and the skill's copy of the page rules when they are named), never another
// rules file that changed on disk. 25 Nov 2026: another session's unfinished ad rule A28.2 sat in
// docs/ad-rules-checklist.md and would have been pushed with rules 3am.
const only = argv.includes('--only');
const RULE_FILES = only ? [...extra, ...(extra.includes('docs/page-generation-rules.md') ? [FULL_COPY] : [])]
  : [...CONTENTS_FILES, 'docs/rules-as-blueprint/rules.json', 'docs/rules-as-blueprint/ad-rules.json',
    'docs/ad-rules-checklist.md', '.claude/skills/build-business-page/SKILL.md', FULL_COPY];
if (only && !extra.length) { console.error('--only needs the paths to commit'); process.exit(2); }
const run = (cmd, args, opt = {}) => { const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', ...opt }); if (r.status !== 0) process.exit(r.status || 1); };
const git = (args, opt = {}) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', ...opt });
const lf = (s) => s.replace(/\r\n/g, '\n');
const show = (rev, f) => { const r = git(['show', `${rev}:${f}`]); return r.status === 0 ? r.stdout : null; };
const isContents = (line) => /^- \d+: /.test(line);

// A rule number main already gave to another rule is refused before anything is saved (29 Nov 2026: two sessions
// both wrote rule 3aj.29 within the hour, and the second had to renumber every rules file by hand).
{
  git(['fetch', '-q', 'origin']);   // offline: main's copy is the last one fetched
  const ids = (t) => new Map((t || '').split(/\r?\n/).map((l) => /^(R?[A-Za-z0-9]+(?:\.[0-9]+)+) \|/.exec(l)).filter(Boolean).map((m) => [m[1], m.input]));
  const clash = [];
  for (const f of ['docs/rules-checklist.md', 'docs/ad-rules-checklist.md']) {
    if (!fs.existsSync(path.join(ROOT, f))) continue;
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const here = ids(text), head = ids(show('HEAD', f)), main = ids(show('origin/main', f));
    // the same number twice in this copy (8 Dec 2026: new rules written as R3j.7-11 while R3j.7-11 already existed)
    const seen = new Set();
    for (const m of text.matchAll(/^(R?[A-Za-z0-9]+(?:\.[0-9]+)+) \|/gm)) {
      if (!seen.has(m[1])) { seen.add(m[1]); continue; }
      const pre = m[1].replace(/\d+$/, '');
      const n = Math.max(...[...seen, ...main.keys()].filter((k) => k.startsWith(pre) && /^\d+$/.test(k.slice(pre.length))).map((k) => Number(k.slice(pre.length))));
      clash.push(`  ${m[1]} (${f}) is used twice in this file; the next free number is ${pre}${n + 1}`);
    }
    for (const [id, line] of here) {
      if (head.has(id) || !main.has(id) || lf(main.get(id)) === lf(line)) continue;
      const pre = id.replace(/\d+$/, '');
      const n = Math.max(...[...main.keys(), ...here.keys()].filter((k) => k.startsWith(pre) && /^\d+$/.test(k.slice(pre.length))).map((k) => Number(k.slice(pre.length))));
      clash.push(`  ${id} (${f}): main already has "${main.get(id).slice(0, 90)}"; the next free number is ${pre}${n + 1}`);
    }
  }
  if (clash.length) { console.error('Rule numbers already taken; renumber these everywhere, then again:\n' + clash.join('\n')); process.exit(1); }
}

if (!onto) {
  run(process.execPath, [path.join(ROOT, 'scripts', 'check-rule-copies.mjs'), '--sync']);
  const changed = git(['diff', 'HEAD', '--name-only', '--', ...RULE_FILES]).stdout.split('\n').filter(Boolean);
  if (!changed.length && !extra.length) { console.error('no rules file has changes to commit'); process.exit(1); }
  run('git', ['add', '--', ...changed, ...extra]);
  run('git', ['commit', '-m', msg]);
  process.exit(0);
}

// --onto-main
run('git', ['fetch', '-q', 'origin']);
// this script, run from a checkout behind main, lacks main's newer guards (27 Nov 2026: a stale worktree copy without
// the lost-lines check of a6a47a05e pushed rules that dropped about 100 of main's lines); it runs only as main has it
for (const s of ['scripts/commit-rules.mjs', 'scripts/check-rule-copies.mjs']) {
  const m = show('origin/main', s);
  if (m !== null && lf(m) !== lf(fs.readFileSync(path.join(ROOT, s), 'utf8')) && !extra.includes(s)) {
    console.error(`${s} here is not main's: run git show origin/main:${s} > ${s}, then again`); process.exit(1);
  }
}
const untracked = git(['ls-files', '--others', '--exclude-standard', '--', ...RULE_FILES, ...extra]).stdout.split('\n').filter(Boolean);
const files = [...new Set([...git(['diff', 'HEAD', '--name-only', '--', ...RULE_FILES, ...extra]).stdout.split('\n').filter(Boolean), ...untracked, ...extra])]
  .filter((f) => fs.existsSync(path.join(ROOT, f)));
if (!files.length) { console.error('no rules file has changes to commit'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-merge-'));
// the base of the merge: --base <commit>, or the last commit this script pushed from here (kept in .git), when main
// still holds it; else HEAD. A checkout behind main that pushed its own rule change is merged against what it pushed,
// so its own earlier change is never read as a clash with main (19 Nov 2026)
// in a worktree .git is a file, so ask git where its folder is (25 Nov 2026: the write after a push crashed there)
const RECORD = path.resolve(ROOT, git(['rev-parse', '--git-dir']).stdout.trim(), 'rules-last-push');
let since = baseRev || (fs.existsSync(RECORD) ? fs.readFileSync(RECORD, 'utf8').trim() : null);
if (since && git(['merge-base', '--is-ancestor', since, 'origin/main']).status !== 0) since = null;
if (since) console.log(`merging against ${since.slice(0, 8)}, the rules last pushed from here`);
const added = {};                                                          // the lines this change added, per file
// A clash against the recorded base is tried again against HEAD before stopping: the record can be older than what
// this checkout holds, so main's later lines read as clashes (25 Nov 2026: ad rule A9g.11, main 30 commits ahead).
function mergeOne(f, rev) {
  const disk = fs.readFileSync(path.join(ROOT, f), 'utf8'), eol = disk.includes('\r\n') ? '\r\n' : '\n';
  const mine = lf(disk), base = show(rev, f), theirs = show('origin/main', f);
  const baseLines = new Set(lf(base ?? '').split('\n'));
  const add = mine.split('\n').filter((l) => l.trim() && !baseLines.has(l) && !isContents(l));
  if (theirs === null || base === null || lf(theirs) === lf(base)) return { add };   // main has not changed it
  if (lf(theirs) === mine) return { add };                                           // already the same as main
  // this checkout is often behind main yet already holds main's change (an earlier push made from here): then main's
  // copy is the base, so that change is not mistaken for a clash (19 Nov 2026: the digest line pushed an hour before)
  const mineLines = new Set(mine.split('\n'));
  const theirsAdded = lf(theirs).split('\n').filter((l) => l.trim() && !baseLines.has(l) && !isContents(l));
  // a line edited twice here (pushed once, changed again) is held if this copy has a line that starts the same way;
  // each such line is printed, so a change main made to its end is seen, never dropped silently
  const head = (l) => l.slice(0, Math.min(120, l.length));
  const near = [];
  const held = theirsAdded.every((l) => mineLines.has(l) || (mine.split('\n').some((m) => m !== l && m.startsWith(head(l))) && near.push(l)));
  if (held && near.length) console.log(`${f}: taken as already here, edited again in this change:\n  ${near.map((l) => l.slice(0, 100) + '...').join('\n  ')}`);
  const from = held ? lf(theirs) : lf(base);
  const p = (n, s) => { const q = path.join(tmp, n); fs.writeFileSync(q, s); return q; };
  const r = git(['merge-file', '--diff3', '-p', p('mine', mine), p('base', from), p('theirs', lf(theirs))]);
  let out = r.stdout, bad = [];
  out = out.replace(/<<<<<<< [^\n]*\n([\s\S]*?)\|\|\|\|\|\|\| [^\n]*\n([\s\S]*?)=======\n([\s\S]*?)>>>>>>> [^\n]*\n/g, (m, a, o, b) => {
    const both = (a + b).split('\n').filter(Boolean);
    if (both.length && both.every(isContents)) return b;                   // a contents list: main's, rebuilt next
    // both sides only added, at the same spot (two new sections, 29 Nov 2026): keep both, main's first
    // a line both added is kept once, and a line this copy edited replaces main's (8 Dec 2026: merged against an old
    // base, R3ab.5-7 were "added" by both sides and every one came out twice)
    if (!o.trim()) {
      const start = (l) => l.slice(0, 60);
      let bl = b.split('\n');
      const rest = a.split('\n').filter((l) => {
        if (!l.trim() || bl.includes(l)) return false;
        const i = bl.findIndex((x) => x.trim() && start(x) === start(l));
        if (i === -1) return true;
        bl[i] = l; return false;
      });
      b = bl.join('\n'); a = rest.length ? rest.join('\n') + '\n' : '';
      return a ? b + (a.startsWith('#') && !b.endsWith('\n\n') ? '\n' : '') + a : b;   // a blank only before a heading
    }
    bad.push(a.split('\n')[0]); return m;
  });
  return { add, bad, out: out.replace(/\n/g, eol) };
}
// A new section whose number main already gave another new section takes the next free one, in every rules file
// (29 Nov 2026: my "3ao. A reason to come back" met main's "3ao. From two design videos"; renamed 3ap by hand)
{
  const PG = 'docs/page-generation-rules.md';
  const heads = (s) => [...(s ?? '').matchAll(/^## 3([a-z]+)\. (.*)$/gm)].map((m) => [m[1], m[2].trim()]);
  const mineH = heads(lf(fs.readFileSync(path.join(ROOT, PG), 'utf8'))), theirsH = new Map(heads(show('origin/main', PG)));
  const baseH = new Set(heads(show('HEAD', PG)).map(([k]) => k));
  const num = (k) => [...k].reduce((n, c) => n * 26 + c.charCodeAt(0) - 96, 0);
  const str = (n) => { let s = ''; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(97 + r) + s; n = (n - r - 1) / 26; } return s; };
  let top = Math.max(0, ...[...theirsH.keys(), ...mineH.map(([k]) => k)].map(num));
  for (const [k, title] of mineH) {
    if (baseH.has(k) || !theirsH.has(k) || theirsH.get(k) === title) continue;
    const to = str(++top), re = new RegExp(`(?<![\\w.])(R?)3${k}\\.(?=[\\d ])`, 'g');
    for (const f of [...new Set([...files, ...RULE_FILES])]) {
      const q = path.join(ROOT, f); if (!fs.existsSync(q)) continue;
      const s = fs.readFileSync(q, 'utf8'), t = s.replace(re, `$13${to}.`);
      if (t !== s) fs.writeFileSync(q, t);
    }
    console.log(`section 3${k} is taken on main ("${theirsH.get(k)}"): yours is now 3${to}`);
    if (!files.includes(PG)) files.push(PG);
  }
}
// main's own new lines in each file, since this checkout's HEAD: none may go missing in the merge
const mainAdded = {};
for (const f of files) {
  const h = show('HEAD', f); const o = show('origin/main', f);
  if (h === null || o === null) { mainAdded[f] = []; continue; }
  const hl = new Set(lf(h).split('\n'));
  mainAdded[f] = lf(o).split('\n').filter((l) => l.trim() && !hl.has(l) && !isContents(l));
}
for (const f of files) {
  // A script or other extra path merges against HEAD, the copy this checkout's file came from. Merged against the
  // last push instead, a checkout behind main read main's newer lines as deleted here and dropped them (26 Nov 2026:
  // check-ad-designs.mjs lost another session's holiday-props check). Rule files keep the recorded base.
  const first = RULE_FILES.includes(f) && since && show(since, f) !== null ? since : 'HEAD';
  let m = mergeOne(f, first);
  if (m.bad?.length && first !== 'HEAD' && show('HEAD', f) !== null) {
    const again = mergeOne(f, 'HEAD');
    if (!again.bad?.length) { console.log(`${f}: clashed against ${first.slice(0, 8)}, merged against HEAD instead`); m = again; }
  }
  added[f] = m.add;
  if (m.bad?.length) { console.error(`${f}: a clash to settle by hand, nothing written:\n  ${m.bad.join('\n  ')}`); process.exit(1); }
  if (m.out !== undefined) { fs.writeFileSync(path.join(ROOT, f), m.out); console.log(`merged ${f} with main`); }
}
run(process.execPath, [path.join(ROOT, 'scripts', 'check-rule-copies.mjs'), '--sync']);
run(process.execPath, [path.join(ROOT, 'scripts', 'check-rule-homes.mjs')]);
const lost = [];
for (const f of files) {
  const now = new Set(lf(fs.readFileSync(path.join(ROOT, f), 'utf8')).split('\n'));
  for (const l of added[f]) if (!now.has(l)) lost.push(`${f}: ${l.slice(0, 110)}`);
}
if (lost.length) { console.error(`lines this change added are gone after the merge:\n  ${lost.join('\n  ')}`); process.exit(1); }
// and main's: a line main added since this checkout's HEAD must still be there, unless this change edited that
// very line (it then starts the same way, as in mergeOne)
const dropped = [];
for (const f of files) {
  const nowText = lf(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const now = new Set(nowText.split('\n'));
  for (const l of mainAdded[f]) {
    if (now.has(l)) continue;
    const head = l.slice(0, Math.min(60, l.length));
    if (!nowText.split('\n').some((x) => x.startsWith(head))) dropped.push(`${f}: ${l.slice(0, 110)}`);
  }
}
// and no rule number twice after the merge (8 Dec 2026: a merge doubled R3ab.5-7 after the check at the top passed)
for (const f of files.filter((x) => /rules-checklist\.md$/.test(x))) {
  const seen = new Set(), twice = [];
  for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/^(R?[A-Za-z0-9]+(?:\.[0-9]+)+) \|/gm)) {
    if (seen.has(m[1])) twice.push(m[1]); else seen.add(m[1]);
  }
  if (twice.length) { console.error(`${f}: after the merge these numbers appear twice, nothing committed: ${twice.join(', ')}`); process.exit(1); }
}
if (dropped.length) { console.error(`lines main added since this checkout's last commit would be lost, nothing committed:\n  ${dropped.slice(0, 20).join('\n  ')}`); process.exit(1); }
// these files, and the copies the sync rewrote from them (full-rules.md); only what differs from HEAD, so a file this
// checkout merely has older than main is never sent back over main's
const commitFiles = [...new Set([...files, ...git(['diff', 'HEAD', '--name-only', '--', ...RULE_FILES]).stdout.split('\n').filter(Boolean)])];
console.log(`committing: ${commitFiles.join(', ')}`);
const env = { ...process.env, GIT_INDEX_FILE: path.join(tmp, 'index') };
run('git', ['read-tree', 'origin/main'], { env });
for (const f of commitFiles) {
  const sha = git(['hash-object', '-w', f]).stdout.trim();
  run('git', ['update-index', '--add', '--cacheinfo', `100644,${sha},${f}`], { env });
}
const tree = git(['write-tree'], { env }).stdout.trim();
const commit = git(['commit-tree', tree, '-p', 'origin/main', '-m', msg]).stdout.trim();
console.log(`commit ${commit} on origin/main:`);
run('git', ['diff', '--stat', 'origin/main', commit]);
if (!push) { console.log(`not pushed: git push origin ${commit}:refs/heads/main`); process.exit(0); }
run('git', ['push', 'origin', `${commit}:refs/heads/main`]);
run('git', ['fetch', '-q', 'origin']);
const head = git(['rev-parse', 'origin/main']).stdout.trim();
if (head !== commit) { console.error(`main is ${head}, not ${commit}`); process.exit(1); }
fs.writeFileSync(RECORD, commit);
console.log(`main is ${commit}`);
// a fresh copy (detached, nothing else changed) is moved onto what it pushed, so the next session does not find the
// pushed edits still showing as changes and wonder whether they reached main (Boxed Israel, 7 Dec 2026)
// only this copy's own edits count (files changed since its HEAD); main's other new files are simply taken
const detached = git(['symbolic-ref', '-q', 'HEAD']).status !== 0;
const mineNow = [...new Set(['diff', 'diff --cached'].flatMap((d) => git([...d.split(' '), '--name-only', 'HEAD']).stdout.split('\n').filter(Boolean)))];
const left = mineNow.filter((f) => git(['diff', '--quiet', commit, '--', f]).status !== 0);
if (detached && !left.length) {
  if (mineNow.length) git(['checkout', '-q', 'HEAD', '--', ...mineNow]);  // each is already in the pushed commit
  // a new file this push added is still untracked here and would block the checkout: drop it when main has it as is
  for (const f of git(['ls-files', '--others', '--exclude-standard']).stdout.split('\n').filter(Boolean)) {
    const there = git(['rev-parse', '-q', '--verify', `${commit}:${f}`]).stdout.trim();
    if (there && there === git(['hash-object', f]).stdout.trim()) fs.unlinkSync(path.join(ROOT, f));
  }
  if (git(['checkout', '-q', '--detach', commit]).status === 0) console.log('this copy is now at main');
} else if (left.length) console.log(`this copy keeps edits that are not on main: ${left.join(', ')}`);
