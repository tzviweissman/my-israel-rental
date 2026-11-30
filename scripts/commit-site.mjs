#!/usr/bin/env node
/**
 * Commit a site's files (or any work) on top of the newest main, with nothing dropped and nothing else riding along.
 *
 * Why (Cakes by Tova, 29 Nov 2026): main moved three times in one job. Each time the commit was refused ("behind
 * main's rules"), the fix by hand was stash, merge origin/main, pop, and the generated files clashed (by-look.md and
 * .html, the contents lists). Once the pop left the files unstaged, so the commit went out without half of them and
 * two more commits were needed.
 *
 *   node scripts/commit-site.mjs "<message>" <path> [more paths]     a folder means every changed file in it
 *
 * 1. git fetch; when origin/main has commits this checkout lacks, your changes in the named paths are set aside
 *    (stash of those paths only), origin/main is merged, and they are put back. A clash in a generated file is
 *    settled by taking main's copy and building it again (docs/inspo/by-look.*: build-inspo-by-look.mjs; contents
 *    lists: contents.mjs). Any other clash stops here with the files named, your changes still in the stash.
 * 2. Every changed file under the named paths is staged and committed (git commit -- <paths>: other sessions'
 *    staged files stay out). The commit check runs as always; never --no-verify.
 * 3. Afterwards nothing under the named paths may differ from the commit, and the files it changed are listed.
 * Pushing stays a separate step (ask Tzvi first): git push origin HEAD:main.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { FILES as CONTENTS_FILES } from './contents.mjs';

const [msg, ...paths] = process.argv.slice(2);
if (!msg || !paths.length) { console.error('usage: node scripts/commit-site.mjs "<message>" <path> [more paths]'); process.exit(2); }
const git = (args, opts = {}) => spawnSync('git', args, { encoding: 'utf8', ...opts });
const out = (args) => { const r = git(args); if (r.status) { console.error(r.stderr || r.stdout); process.exit(1); } return r.stdout.trim(); };
process.chdir(out(['rev-parse', '--show-toplevel']));
const node = (...a) => execFileSync(process.execPath, a, { stdio: 'inherit' });
const GENERATED = [[/^docs\/inspo\/by-look\.(md|html)$/, () => node('scripts/build-inspo-by-look.mjs')]];
const changed = () => [...new Set([
  ...out(['diff', '--name-only', 'HEAD', '--', ...paths]).split('\n'),
  ...out(['ls-files', '--others', '--exclude-standard', '--', ...paths]).split('\n'),
].filter(Boolean))];

const mine = changed();
if (!mine.length) { console.error('nothing changed under ' + paths.join(', ')); process.exit(1); }

// 1. onto the newest main
out(['fetch', '-q', 'origin']);
if (git(['merge-base', '--is-ancestor', 'origin/main', 'HEAD']).status !== 0) {
  console.log(`main has moved: setting aside ${mine.length} file(s), merging origin/main, putting them back`);
  out(['stash', 'push', '--include-untracked', '-m', 'commit-site', '--', ...paths]);
  const m = git(['merge', '--no-edit', 'origin/main'], { stdio: 'inherit' });
  if (m.status) {
    const clash = out(['diff', '--name-only', '--diff-filter=U']).split('\n').filter(Boolean), left = [];
    for (const f of clash) {
      const g = GENERATED.find(([re]) => re.test(f));
      if (g) { out(['checkout', '--theirs', '--', f]); g[1](); out(['add', '--', f]); } else left.push(f);
    }
    if (left.length) {
      console.error(`the merge clashes in ${left.join(', ')}: settle these by hand, commit the merge, then run this again.\nYour changes are kept in the stash "commit-site" (git stash list).`);
      process.exit(1);
    }
  }
  // both sides' sections make the contents lists stale even when git merges them without a clash
  node('scripts/contents.mjs');
  out(['add', '--', ...CONTENTS_FILES]);
  if (m.status || out(['diff', '--cached', '--name-only', '--', ...CONTENTS_FILES])) {
    const c = git(m.status ? ['commit', '--no-edit'] : ['commit', '-m', 'Contents lists after merging main', '--', ...CONTENTS_FILES], { stdio: 'inherit' });
    if (c.status) { console.error('the merge commit was refused (above). Your changes are in the stash "commit-site".'); process.exit(1); }
  }
  const p = git(['stash', 'pop'], { stdio: 'inherit' });
  if (p.status) { console.error('main changed the same files as you: settle the clash in them, then run this again (the stash is kept)'); process.exit(1); }
}

// 2. stage every changed file under the paths, and commit only those
const now = changed();
out(['add', '--', ...paths]);
const c = git(['commit', '-m', msg, '--', ...paths], { stdio: 'inherit' });
if (c.status) { console.error('commit refused (above): fix what it lists and run this again'); process.exit(1); }

// 3. nothing dropped
const left = changed();
if (left.length) { console.error(`NOT in the commit, still changed: ${left.join(', ')}`); process.exit(1); }
const inCommit = out(['diff', '--name-only', 'HEAD~1', 'HEAD']).split('\n').filter(Boolean);
console.log(out(['log', '--oneline', '-1']));
console.log(`${inCommit.length} file(s) in the commit (${now.length} changed under ${paths.join(', ')}); nothing left out. Push: git push origin HEAD:main`);
