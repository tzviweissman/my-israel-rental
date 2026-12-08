/**
 * Make a fresh worktree (a second copy of the code made with `git worktree add`) ready to run, in one step
 * (16 Nov 2026: each new copy needed its packages linked and its settings copied by hand, and publish-page, the
 * dev server and pytest all fail in a bare one).
 *
 *   node scripts/setup-worktree.mjs                 (run from inside the new worktree)
 *   node scripts/setup-worktree.mjs --site a,b      also keep those sites' pictures and videos
 *   node scripts/setup-worktree.mjs --full          keep every file (undo the slimming below)
 *
 * From the main checkout it links, never copies: node_modules (repo root, for Playwright), frontend/node_modules
 * and backend/.venv. It copies frontend/.env and backend/.env only where the worktree has none, and never prints
 * them. It turns on the commit check (.githooks). Safe to run twice.
 */
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const git = (c) => execSync(`git ${c}`, { encoding: 'utf8' }).trim();
const here = git('rev-parse --show-toplevel');
const main = resolve(dirname(resolve(here, git('rev-parse --git-common-dir'))));
if (resolve(here) === main) {
  console.log('This is the main checkout, nothing to set up.');
  process.exit(0);
}

const say = (ok, what) => console.log(`${ok ? 'OK     ' : 'SKIPPED'} ${what}`);
for (const p of ['node_modules', 'frontend/node_modules', 'backend/.venv']) {
  const from = join(main, p);
  const to = join(here, p);
  if (existsSync(to)) { say(true, `${p} already there`); continue; }
  if (!existsSync(from)) { say(false, `${p}: the main checkout has none`); continue; }
  // A junction on Windows needs no admin rights; elsewhere a plain directory link.
  symlinkSync(from, to, process.platform === 'win32' ? 'junction' : 'dir');
  say(true, `${p} linked to the main checkout`);
}
for (const p of ['frontend/.env', 'backend/.env']) {
  const from = join(main, p);
  const to = join(here, p);
  if (existsSync(to)) { say(true, `${p} already there`); continue; }
  if (!existsSync(from)) { say(false, `${p}: the main checkout has none`); continue; }
  copyFileSync(from, to);
  say(true, `${p} copied (not shown)`);
}
git('config core.hooksPath .githooks');
say(true, 'commit check on (.githooks)');

// Leave other sites' pictures and videos out of this copy (1 Dec 2026: every copy was 3.7 GB, over half of it the
// media of all ~40 sites in scrollcraft/builds, and 22 copies filled the disk). Text, code and rules of every site
// stay, so the all-site checks (look-alike, fingerprints, rules) still run; only media of sites not worked on here is
// left out. Git still has them: nothing is deleted from the repo, and commits are unaffected.
// The site worked on is read from the branch name (site/<slug>, site-<slug>), or named: --site a,b. --full keeps all.
const args = process.argv.slice(2);
if (args.includes('--full')) {
  git('sparse-checkout disable');
  say(true, 'every file checked out (--full)');
} else {
  const named = args.includes('--site') ? args[args.indexOf('--site') + 1].split(',') : [];
  const m = git('rev-parse --abbrev-ref HEAD').match(/^site[/-](.+?)(-\d+)?$/);
  // Sites kept by an earlier run stay kept: a second run used to replace them, deleting another site's media from
  // this copy mid-publish (8 Dec 2026, shared by another chat). The kit test page's pictures are always kept, or
  // check-kit fails on 404s in every fresh copy (8 Dec 2026).
  let before = [];
  try { before = [...git('sparse-checkout list').matchAll(/^\/scrollcraft\/builds\/([^/*]+)\/\*\*$/gm)].map((x) => x[1]); } catch {}
  let kit = [];
  try { kit = [...readFileSync(join(here, 'scrollcraft/starter/kit/test.html'), 'utf8').matchAll(/builds\/([a-z0-9-]+)\//g)].map((x) => x[1]); } catch {}
  const sites = [...new Set([...before, ...named, ...(m ? [m[1]] : []), ...kit])].filter((s) => existsSync(join(here, 'scrollcraft/builds', s)) || named.includes(s));
  const media = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4', 'webm', 'mov', 'avif'];
  const patterns = ['/*', ...media.map((e) => `!/scrollcraft/builds/**/*.${e}`), ...sites.map((s) => `/scrollcraft/builds/${s}/**`)];
  // Per-copy setting only: sparse-checkout keeps it in this worktree's own config, never the main checkout's.
  execSync(`git sparse-checkout set --no-cone ${patterns.map((p) => `"${p}"`).join(' ')}`, { stdio: ['ignore', 'pipe', 'pipe'] });
  say(true, `other sites' pictures and videos left out${sites.length ? ` (kept: ${sites.join(', ')})` : ''}. Need another? node scripts/setup-worktree.mjs --site <slug> adds it (sites kept already stay); everything: --full`);
}
