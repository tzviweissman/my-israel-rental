#!/usr/bin/env node
// Put your own commits on top of the live main without a checkout, branch switch or stash
// (the shared main checkout carries other sessions' unpushed work; 19 Nov 2026).
//   node scripts/push-onto-main.mjs <commit>... [--push]
// Rebuilds each commit, in order, on origin/main (git merge-tree + commit-tree), parse-checks
// every changed .js/.jsx/.py in the result, and prints the new head. --push sends it to main
// (it restarts the live site: ask Tzvi first), then run scripts/wait-deploy.mjs <head>.
import { execFileSync, spawnSync } from 'node:child_process';
import { withContents, START } from './contents.mjs';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const root = join(import.meta.dirname, '..');
const git = (args, input) => execFileSync('git', args, { cwd: root, encoding: 'utf8', input }).trim();
const push = process.argv.includes('--push');
const commits = process.argv.slice(2).filter((a) => a !== '--push');
if (!commits.length) { console.log('usage: node scripts/push-onto-main.mjs <commit>... [--push]'); process.exit(1); }

// A clash only inside a rules file's contents list (the line numbers at its top) settles itself: main's list is
// kept and the list rebuilt. Any other clash stops, and every line either side added must survive. (8 Dec 2026: a
// contents-list clash was settled by hand with "checkout --theirs", which dropped another session's new rule lines.)
const tmp = mkdtempSync(join(tmpdir(), 'push-onto-main-'));
// untrimmed (git() trims, which would drop a file's last newline)
const show = (rev, f) => { try { return execFileSync('git', ['show', `${rev}:${f}`], { cwd: root, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n'); } catch { return ''; } };
const isContents = (l) => /^- \d+: /.test(l);
function settle(c, base, out) {
  const files = out.split('\n\n')[0].split('\n').slice(1).map((l) => l.split('\t')[1]).filter(Boolean);
  const env = { ...process.env, GIT_INDEX_FILE: join(tmp, 'index') };
  execFileSync('git', ['read-tree', out.split('\n')[0]], { cwd: root, env });
  for (const f of [...new Set(files)]) {
    const p = (n, s) => { const q = join(tmp, n); writeFileSync(q, s); return q; };
    const [mine, old, theirs] = [show(c, f), show(`${c}^`, f), show(base, f)];
    const r = spawnSync('git', ['merge-file', '--diff3', '-p', p('m', mine), p('o', old), p('t', theirs)], { cwd: root, encoding: 'utf8' });
    let bad = false;
    let text = r.stdout.replace(/<<<<<<< [^\n]*\n([\s\S]*?)\|\|\|\|\|\|\| [^\n]*\n([\s\S]*?)=======\n([\s\S]*?)>>>>>>> [^\n]*\n/g, (m, a, o, b) => {
      if ((a + b).split('\n').filter(Boolean).every(isContents)) return b;
      bad = true; return m;
    });
    if (bad) { console.log(`CONFLICT putting ${c} on main, in ${f}: settle it by hand, keeping both sides' new lines\n${out}`); process.exit(1); }
    if (text.includes(START)) text = withContents(text);
    const now = new Set(text.split('\n')), was = new Set(old.split('\n'));
    const lost = [...mine.split('\n'), ...theirs.split('\n')].filter((l) => l.trim() && !was.has(l) && !isContents(l) && !now.has(l));
    if (lost.length) { console.log(`${f}: these new lines would be lost, nothing pushed:\n  ${lost.slice(0, 10).join('\n  ')}`); process.exit(1); }
    const sha = git(['hash-object', '-w', '--stdin'], text);
    execFileSync('git', ['update-index', '--add', '--cacheinfo', `100644,${sha},${f}`], { cwd: root, env });
    console.log(`${f}: contents-list clash settled (main's list, rebuilt)`);
  }
  return execFileSync('git', ['write-tree'], { cwd: root, env, encoding: 'utf8' }).trim();
}
// a rules file this commit changed, merged cleanly with main's newer lines, still needs its list of line numbers redone
function refreshContents(c, tree) {
  const files = git(['diff', '--name-only', `${c}^`, c]).split('\n').filter((f) => f.endsWith('.md'));
  const env = { ...process.env, GIT_INDEX_FILE: join(tmp, 'index2') };
  let changed = false;
  execFileSync('git', ['read-tree', tree.split('\n')[0]], { cwd: root, env });
  for (const f of files) {
    const text = show(tree.split('\n')[0], f);
    if (!text.includes(START)) continue;
    const next = withContents(text);
    if (next === text) continue;
    execFileSync('git', ['update-index', '--add', '--cacheinfo', `100644,${git(['hash-object', '-w', '--stdin'], next)},${f}`], { cwd: root, env });
    changed = true;
  }
  return changed ? execFileSync('git', ['write-tree'], { cwd: root, env, encoding: 'utf8' }).trim() : tree;
}

git(['fetch', '-q', 'origin']);
let base = git(['rev-parse', 'origin/main']);
const start = base;
for (const c of commits) {
  if (git(['rev-list', '--parents', '-n', '1', c]).split(' ').length > 2) { console.log(`${c} is a merge: push its own commits instead.`); process.exit(1); }
  let tree;
  try { tree = git(['merge-tree', '--write-tree', `--merge-base=${c}^`, base, c]); }
  catch (e) { tree = settle(c, base, e.stdout); }
  tree = refreshContents(c, tree);
  // a commit whose change main already has would land empty (twice on 29 Nov 2026, after a refused commit)
  if (tree.split('\n')[0] === git(['rev-parse', `${base}^{tree}`])) { console.log(`${c} changes nothing main does not already have: skipped`); continue; }
  base = git(['commit-tree', tree.split('\n')[0], '-p', base], git(['log', '-1', '--format=%B', c]));
  console.log(`${c} -> ${base.slice(0, 8)}`);
}

if (base === start) { console.log('Nothing new to push: main already has every change. Did the commit go through?'); process.exit(1); }

const dir = mkdtempSync(join(tmpdir(), 'push-onto-main-'));
const changed = git(['diff', '--name-only', '--diff-filter=AM', start, base]).split('\n').filter(Boolean);
const babel = createRequire(join(root, 'frontend', 'package.json'))('@babel/parser');
const py = join(root, 'backend', '.venv', 'Scripts', 'python');
let bad = 0;
for (const f of changed) {
  if (!/\.(jsx?|mjs|py)$/.test(f)) continue; // only code is parsed; a big video read here overflowed the buffer (24 Nov 2026)
  const src = git(['show', `${base}:${f}`]);
  try {
    if (/\.(jsx?|mjs)$/.test(f)) babel.parse(src, { sourceType: 'module', plugins: ['jsx'] });
    else if (f.endsWith('.py')) { const p = join(dir, 'x.py'); writeFileSync(p, src); execFileSync(py, ['-c', 'import ast,sys;ast.parse(open(sys.argv[1],encoding="utf8").read())', p]); }
  } catch (e) { bad++; console.log(`DOES NOT PARSE: ${f}\n  ${String(e.message || e).split('\n')[0]}`); }
}
if (bad) process.exit(1);
console.log(`${changed.length} files changed, code parses. New head: ${base}`);
if (!push) { console.log(`Push it: node scripts/push-onto-main.mjs ${commits.join(' ')} --push`); process.exit(0); }
execFileSync('git', ['push', 'origin', `${base}:refs/heads/main`], { cwd: root, stdio: 'inherit' });
console.log(`Pushed. Wait for the deploys: node scripts/wait-deploy.mjs ${base.slice(0, 8)}`);
