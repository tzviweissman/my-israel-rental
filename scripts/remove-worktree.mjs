/**
 * Delete worktrees (extra copies of the code made with `git worktree add`) safely (16 Nov 2026).
 *
 *   node scripts/remove-worktree.mjs <path-to-worktree>     remove that one
 *   node scripts/remove-worktree.mjs --stale                list the copies whose work is already on main (deletes nothing)
 *   node scripts/remove-worktree.mjs --stale --yes          remove all of those
 *   node scripts/remove-worktree.mjs --stale --yes --idle 3 the same, sparing copies used in the last 3 days (daily task)
 *   node scripts/remove-worktree.mjs --report               every copy, biggest first: size, last commit, unsaved changes (27 Nov 2026)
 *   node scripts/remove-worktree.mjs <path> --slim          delete only its lab scratch (recorded frames, review shots), keep the copy
 *   node scripts/remove-worktree.mjs <path> --discard      remove a copy even with unsaved changes (backed up first to ../worktree-backups/<name>; its commits stay on its branch)
 *
 * setup-worktree.mjs links node_modules, frontend/node_modules and backend/.venv to the main checkout's own folders,
 * and older copies were linked by hand. Deleting a worktree the ordinary way can follow such a link and empty the
 * main checkout's packages. So every link in the copy (outside real node_modules and .git) is taken away first
 * (only the link, never what it points to), then git removes the worktree.
 *
 * Never removed: the main checkout, a copy with changes that are not committed, a copy whose commits are not all on
 * origin/main, a copy git has locked, and a copy something is still open inside (it says so).
 * "Stale" means: no uncommitted changes and its last commit already on origin/main.
 */
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const git = (c, cwd) => execSync(`git ${c}`, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const here = process.cwd();
const main = resolve(dirname(resolve(git('rev-parse --show-toplevel', here), git('rev-parse --git-common-dir', here))));

// Every link inside the copy, not following links and not walking real package folders.
function links(dir, depth = 0, out = []) {
  if (depth > 4) return out;
  let names;
  try { names = readdirSync(dir); } catch { return out; }
  for (const n of names) {
    const p = join(dir, n);
    let st;
    try { st = lstatSync(p); } catch { continue; }
    if (st.isSymbolicLink()) out.push(p);
    else if (st.isDirectory() && n !== '.git' && n !== 'node_modules' && n !== '.venv') links(p, depth + 1, out);
  }
  // A node_modules or .venv that is itself a link was caught above; one that is a real folder belongs to the copy.
  return out;
}

function why_not(top, info) {
  if (resolve(top) === main) return 'the main checkout';
  if (info.locked) return 'locked by git';
  if (!existsSync(top)) return 'folder already gone (run git worktree prune)';
  if (git('status --porcelain', top)) return 'has changes that are not committed';
  try { git('merge-base --is-ancestor HEAD origin/main', top); } catch { return 'has commits that are not on main'; }
  return '';
}

function remove(top) {
  for (const l of links(top)) {
    unlinkSync(l); // removes the link only
    console.log(`  link removed: ${l.slice(top.length + 1)}`);
  }
  process.chdir(main); // Windows will not delete a folder a program is standing in
  try {
    git(`worktree remove --force "${top}"`, main);
    console.log(`OK      removed ${top}`);
    return true;
  } catch (e) {
    console.log(`FAILED  ${top}: ${String(e.stderr || e.message).trim()}\n        (usually a terminal, editor or dev server is still open inside it)`);
    return false;
  }
}

function worktrees() {
  const out = [];
  let cur = null;
  for (const line of git('worktree list --porcelain', main).split('\n')) {
    if (line.startsWith('worktree ')) out.push(cur = { path: resolve(line.slice(9)) });
    else if (cur && line.startsWith('branch ')) cur.branch = line.slice(7).replace('refs/heads/', '');
    else if (cur && line.startsWith('locked')) cur.locked = true;
  }
  return out;
}

const args = process.argv.slice(2);
try { git('fetch -q origin main', main); } catch { /* offline: compare with the last fetched main */ }

if (args.includes('--stale')) {
  const yes = args.includes('--yes');
  const all = worktrees().filter((w) => w.path !== main);
  const stale = [];
  // --idle N: also keep copies git was used in within the last N days (2 Dec 2026, for the daily disk-check task).
  // A copy just made from main counts as stale before its session edits anything; this keeps it.
  const idle = args.includes('--idle') ? Number(args[args.indexOf('--idle') + 1]) : 0;
  const recent = (p) => {
    try { return (Date.now() - statSync(resolve(p, git('rev-parse --git-dir', p), 'index')).mtimeMs) / 864e5 < idle; } catch { return false; }
  };
  for (const w of all) {
    const no = why_not(w.path, w) || (idle && recent(w.path) ? `used in the last ${idle} days` : '');
    console.log(`${no ? 'KEEP   ' : 'STALE  '} ${w.path}${w.branch ? ` [${w.branch}]` : ''}${no ? `: ${no}` : ''}`);
    if (!no) stale.push(w.path);
  }
  console.log(`\n${stale.length} of ${all.length} copies are stale.`);
  if (!yes) {
    if (stale.length) console.log('Nothing was deleted. Run again with --yes to remove the stale ones.');
    process.exit(0);
  }
  let failed = 0;
  for (const p of stale) if (!remove(p)) failed += 1;
  process.exit(failed ? 1 : 0);
}

// Bytes on disk, not following links (a linked node_modules belongs to the main checkout).
function size(dir) {
  let total = 0;
  const stack = [dir];
  while (stack.length) {
    const d = stack.pop();
    let names;
    try { names = readdirSync(d); } catch { continue; }
    for (const n of names) {
      const p = join(d, n);
      let st;
      try { st = lstatSync(p); } catch { continue; }
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) stack.push(p);
      else total += st.size;
    }
  }
  return total;
}

// Lab scratch a build leaves behind: recorded frames (*.frames/), review screenshots and preview recordings.
// Only files git does not track, so nothing committed is ever touched. New builds keep their scratch in these
// folders (scrollcraft/builds/<site>/gen/...), which is what lets --slim clear them (1 Dec 2026).
const SCRATCH = /(^|\/)(gen\/[^/]*\.frames|[^/]*\.frames|review-shots|gen\/preview)\//;
function scratch(top) {
  const out = execSync('git ls-files --others -- ":(glob)**/*.frames/**" ":(glob)**/review-shots/**" ":(glob)**/gen/preview/**"',
    { cwd: top, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const files = out.split('\n').filter((f) => f && SCRATCH.test(f));
  let bytes = 0;
  for (const f of files) { try { bytes += lstatSync(join(top, f)).size; } catch { /* gone */ } }
  return { files, gb: bytes / 1e9 };
}

if (args.includes('--slim')) {
  // node scripts/remove-worktree.mjs <path> --slim : delete a copy's lab scratch, keep the copy and all its work.
  const top = args[0] && resolve(args[0]);
  if (!top || top === main || !worktrees().some((w) => w.path === top)) { console.log('Give the path of an extra copy (not the main checkout).'); process.exit(1); }
  const { files, gb } = scratch(top);
  for (const f of files) { try { unlinkSync(join(top, f)); } catch { /* in use */ } }
  console.log(`Removed ${files.length} scratch file(s), ${gb.toFixed(1)} GB, from ${top}`);
  process.exit(0);
}

if (args.includes('--report')) {
  // Every copy, biggest first: its size, when it was last touched, and what would be lost by deleting it.
  const rows = [];
  for (const w of worktrees().filter((x) => x.path !== main)) {
    if (!existsSync(w.path)) continue;
    const changed = git('status --porcelain', w.path).split('\n').filter(Boolean);
    let ahead = 0;
    try { ahead = Number(git('rev-list --count origin/main..HEAD', w.path)); } catch { /* no main to compare */ }
    let last = '';
    try { last = git('log -1 --format=%cs', w.path); } catch { /* no commits */ }
    rows.push({ ...w, gb: size(w.path) / 1e9, changed, ahead, last, scratch: scratch(w.path).gb });
  }
  rows.sort((a, b) => b.gb - a.gb);
  for (const r of rows) {
    console.log(`\n${r.gb.toFixed(1).padStart(5)} GB  ${r.path}${r.branch ? ` [${r.branch}]` : ''}  last commit ${r.last || '-'}`);
    if (r.scratch >= 0.1) console.log(`          ${r.scratch.toFixed(1)} GB is lab scratch (frames, review shots): free it and keep the copy with --slim`);
    if (r.ahead) console.log(`          ${r.ahead} commit(s) not on main (kept on the branch if the copy is deleted)`);
    if (r.changed.length) {
      console.log(`          ${r.changed.length} unsaved change(s), lost if deleted:`);
      for (const c of r.changed.slice(0, 5)) console.log(`            ${c}`);
      if (r.changed.length > 5) console.log(`            ... and ${r.changed.length - 5} more`);
    }
  }
  const total = rows.reduce((s, r) => s + r.gb, 0);
  console.log(`\n${rows.length} copies, ${total.toFixed(1)} GB. Delete one, unsaved changes and all: node scripts/remove-worktree.mjs <path> --discard`);
  process.exit(0);
}

const target = args[0] && resolve(args[0]);
if (!target) {
  console.log('Usage: node scripts/remove-worktree.mjs <path> [--discard | --slim] | --stale [--yes] | --report');
  process.exit(2);
}
const info = worktrees().find((w) => w.path === target);
if (!info) { console.log(`Not a worktree of this repo: ${target}`); process.exit(1); }
const no = why_not(target, info);
// A single named copy may have commits not on main (its branch is kept by git); only uncommitted work blocks it,
// unless --discard says to throw that work away (asked for by Tzvi after seeing --report).
const discard = args.includes('--discard') && no === 'has changes that are not committed';
if (discard) {
  console.log(`Discarding ${git('status --porcelain', target).split('\n').filter(Boolean).length} unsaved change(s) in ${target}`);
  backup(target);
}

// Before unsaved work is thrown away, keep it (30 Nov 2026): edits as changes.patch, never-committed text files,
// and never-committed clips. Lab frames and screenshots are left behind (scratch, and gigabytes).
function backup(top) {
  const dest = join(resolve(main, '..'), 'worktree-backups', basename(top));
  mkdirSync(dest, { recursive: true });
  const head = git('rev-parse HEAD', top);
  writeFileSync(join(dest, 'changes.patch'), execSync('git diff HEAD --binary --no-color', { cwd: top, maxBuffer: 1 << 30 }));
  const skip = /\.(jpe?g|png|webp|gif|webm|mov|mp3|wav|zip|glb|pdf|avif|ttf|woff2?|log)$/i;
  let n = 0;
  for (const r of git('ls-files --others --exclude-standard', top).split('\n').filter(Boolean)) {
    if (skip.test(r)) continue;
    const to = join(dest, 'new-files', r);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(top, r), to);
    n += 1;
  }
  writeFileSync(join(dest, 'README.txt'), `Unsaved work from ${top}, kept before it was deleted (${new Date().toISOString().slice(0, 10)}).\n`
    + `Branch ${info.branch || '-'} at ${head} (its commits stay in git).\nRestore: git worktree add <path> ${head}, then git apply changes.patch there.\n`
    + 'new-files/ holds files that were never committed (clips included).\n');
  console.log(`Backed up to ${dest} (patch + ${n} new file(s))`);
}
if (no && !discard && no !== 'has commits that are not on main') { console.log(`Not removed: ${no}.`); process.exit(1); }
process.exit(remove(target) ? 0 : 1);
