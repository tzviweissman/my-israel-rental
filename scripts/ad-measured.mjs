// Which ad drawing code passed check-ad-designs in full. One list for the clone and all its worktrees (10 Dec 2026: a
// pass in the main checkout was not seen by a worktree with the same files, and the 30-minute check had to be copied
// over by hand). It holds content hashes, so a pass counts only for the exact files measured. Line endings do not count.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const FILES = ['frontend/src/components/dashboard/AdMaker.jsx', 'frontend/src/components/admin/AdStudio.jsx', 'frontend/src/utils/sharpCanvas.js'];
const git = (root, args) => spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout;
const stamp = (root) => path.resolve(root, git(root, ['rev-parse', '--git-common-dir']).trim(), 'ad-measured.txt');
const passed = (root) => { try { return fs.readFileSync(stamp(root), 'utf8').split(/\r?\n/).filter(Boolean); } catch { return []; } };
const hash = (texts) => crypto.createHash('sha256').update(texts.map((t) => t.replace(/\r\n/g, '\n')).join('\0')).digest('hex');

export function writeMeasured(root) {
  const h = hash(FILES.map((f) => fs.readFileSync(path.join(root, f), 'utf8')));
  fs.writeFileSync(stamp(root), [...passed(root).filter((x) => x !== h), h].slice(-20).join('\n') + '\n');
}
export function stagedIsMeasured(root) {
  return passed(root).includes(hash(FILES.map((x) => git(root, ['show', `:${x}`]))));
}
