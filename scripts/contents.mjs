// A contents list at the top of each long rule file (Tzvi, 15 Nov 2026).
// Claude may preview only the first ~100 lines of a long file, so each one
// opens with its "## " sections and the line each starts on, for a Read offset.
//
//   node scripts/contents.mjs           rewrite the lists
//   node scripts/contents.mjs --check   fail if a list is out of date (pre-commit)
//
// docs/ad-rules-checklist.md is left out: staging it needs check-ad-designs with
// the local servers up. The skill's full-rules.md gets its list from
// check-rule-copies.mjs --sync, which copies docs/page-generation-rules.md.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FILES = [
  'docs/page-generation-rules.md',
  'docs/rules-checklist.md',
  'docs/static-ad-rules.md',
  '.claude/skills/build-business-page/reference/rules-digest.md',
  '.claude/skills/build-business-page/reference/design-rules.md',
];
export const START = '<!-- contents: made by scripts/contents.mjs, do not edit by hand -->', END = '<!-- /contents -->';

export function withContents(text) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  let lines = text.split(/\r?\n/);
  const s = lines.indexOf(START), e = lines.indexOf(END);
  if (s !== -1 && e > s) lines.splice(s, e - s + 2); // the block and the blank line after it
  let fence = false;
  const heads = lines.map((l, i) => {
    if (/^\s*```/.test(l)) fence = !fence;
    return !fence && /^## /.test(l) ? i : -1;
  }).filter((i) => i >= 0);
  const at = 2; // after the title line and its blank line
  const size = heads.length + 4; // START, intro, the list, END, blank
  const block = [START, `Sections (line each starts on; read with that offset):`,
    ...heads.map((i) => `- ${i + 1 + size}: ${lines[i].slice(3).trim()}`), END, ''];
  lines.splice(at, 0, ...block);
  return lines.join(nl);
}

export const isContents = (l) => /^- \d+: /.test(l);

// Three-way merge of a rules file (all three as LF text), shared by commit-rules and push-onto-main; its self-test is
// scripts/test-rules-merge.mjs, run by the commit check when either changes (8 Dec 2026).
// A clash only inside a contents list takes main's (rebuild it after). With bothAdded, two sides adding at the same
// spot keep a line both added once, a line this copy edited replaces main's, and the rest of this copy's lines follow
// main's. Any other clash is returned in bad, its first line each, with the markers left in text.
export function merge3(mine, base, theirs, { bothAdded = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'merge3-'));
  const p = (n, s) => { const q = path.join(dir, n); fs.writeFileSync(q, s); return q; };
  const r = spawnSync('git', ['merge-file', '--diff3', '-p', p('mine', mine), p('base', base), p('theirs', theirs)], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  const bad = [];
  const text = r.stdout.replace(/<<<<<<< [^\n]*\n([\s\S]*?)\|\|\|\|\|\|\| [^\n]*\n([\s\S]*?)=======\n([\s\S]*?)>>>>>>> [^\n]*\n/g, (m, a, o, b) => {
    const both = (a + b).split('\n').filter(Boolean);
    if (both.length && both.every(isContents)) return b;
    if (bothAdded && !o.trim()) {
      const start = (l) => l.slice(0, 60), bl = b.split('\n');
      const rest = a.split('\n').filter((l) => {
        if (!l.trim() || bl.includes(l)) return false;
        const i = bl.findIndex((x) => x.trim() && start(x) === start(l));
        if (i === -1) return true;
        bl[i] = l; return false;
      });
      const nb = bl.join('\n'), na = rest.length ? rest.join('\n') + '\n' : '';
      return na ? nb + (na.startsWith('#') && !nb.endsWith('\n\n') ? '\n' : '') + na : nb;   // a blank only before a heading
    }
    bad.push(a.split('\n')[0]); return m;
  });
  return { text, bad };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const stale = [];
  for (const f of FILES) {
    const p = path.join(ROOT, f), old = fs.readFileSync(p, 'utf8'), next = withContents(old);
    if (next === old) continue;
    if (check) stale.push(f); else { fs.writeFileSync(p, next); console.log(`contents written: ${f}`); }
  }
  if (stale.length) { console.log(`contents list out of date in ${stale.join(', ')}. Run: node scripts/contents.mjs`); process.exit(1); }
}
