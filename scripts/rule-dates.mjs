/**
 * A new rule does not hold up a site that was already made (Tzvi, 29 Oct 2026: "new rules shouldnt affect
 * already made sites"). A site is held to a checklist rule when the rule was in docs/rules-checklist.md on the
 * day the site was first published, or when its RULES.md answers it (it took the rule on). A site never
 * published is held to every rule, unless Tzvi spared it: scrollcraft/rules-as-of.json then names the time its
 * rules were frozen. check-rules and publish-page both ask here.
 *
 *   ruleAdded(root)       Map id -> ms when the id's checklist line last changed (git history): a rule whose wording
 *                         asks for more after a site was made spares that site like a new rule (6 Dec 2026, Finest
 *                         Cut held up by R3t.5, reworded on 3 Dec)
 *   siteMade(root, dir)   ms of the first publish of the build in dir (scrollcraft/published.json + git), or null
 *   newerRules(root, dir) Set of ids added after the site was made and not answered in its RULES.md (the rules it
 *                         is not held to; empty for a site never published)
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const git = (root, args) => spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout || '';

export function ruleAdded(root) {
  const added = new Map();
  let when = 0;
  for (const l of git(root, ['log', '--reverse', '--format=@%ct', '-p', '--', 'docs/rules-checklist.md']).split(/\r?\n/)) {
    if (/^@\d/.test(l)) { when = Number(l.slice(1)) * 1000; continue; }
    const m = /^\+(R[0-9][0-9a-z]*\.[0-9]+)\s*\|/.exec(l);
    if (m) added.set(m[1], when);   // oldest first, so the last change wins
  }
  // only the rules in the checklist now; a line not committed yet is being added now
  const now = new Map();
  for (const l of fs.readFileSync(path.join(root, 'docs', 'rules-checklist.md'), 'utf8').split(/\r?\n/)) {
    const m = /^(R[0-9][0-9a-z]*\.[0-9]+)\s*\|/.exec(l);
    if (m) now.set(m[1], added.get(m[1]) ?? Date.now());
  }
  return now;
}

export function siteMade(root, dir) {
  let published = {};
  try { published = JSON.parse(fs.readFileSync(path.join(root, 'scrollcraft', 'published.json'), 'utf8')); } catch { /* none yet */ }
  const folder = path.basename(dir);
  let made = null;
  for (const [slug, rec] of Object.entries(published)) {
    if (rec.folder !== folder) continue;
    const first = git(root, ['log', '--diff-filter=A', '--format=%ct', '--', `frontend/public/pages/${slug}/index.html`]).trim().split('\n').pop();
    if (first) made = Math.min(made ?? Infinity, Number(first) * 1000);
  }
  // a build Tzvi spared from later rules before it was published (scrollcraft/rules-as-of.json: "<folder>": { "as_of":
  // "<time>", "why": "Tzvi, <date>: ..." }) is held to the rules as they were at that time, then and after it is published
  // (22 Nov 2026: Krysp and Aaron Kaluszyner keep the rules of before that day)
  try {
    const asOf = Date.parse(JSON.parse(fs.readFileSync(path.join(root, 'scrollcraft', 'rules-as-of.json'), 'utf8'))[folder]?.as_of);
    if (asOf) made = Math.min(made ?? Infinity, asOf);
  } catch { /* no such file, or no entry: held to every rule */ }
  return made;
}

export function newerRules(root, dir) {
  const made = siteMade(root, dir);
  if (made == null) return new Set();
  let rules = '';
  try { rules = fs.readFileSync(path.join(dir, 'RULES.md'), 'utf8'); } catch { /* none yet */ }
  const answered = new Set([...rules.matchAll(/^[-*\s]*(R[0-9][0-9a-z]*\.[0-9]+)\b[\s:|-]*(pass|n\/a|fix)\b/gim)].map((m) => m[1]));
  return new Set([...ruleAdded(root)].filter(([id, t]) => t > made && !answered.has(id)).map(([id]) => id));
}

// A rule that changes how a build is planned or judged holds only the builds first judged on or after its day: those whose
// gen/board/judged.md names no earlier date (Homespread, 30 Nov 2026: rules 3ar.1 to 3ar.3 ask for steps a build already
// past them cannot take back). A build with no judged.md is an older build and is not held. Only the dates on its "## "
// headings count (a quoted "Tzvi, 26 Nov 2026" in a note does not), and a judged.md with no dated heading is held.
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export const headingDays = (t) => [...t.matchAll(/^##[^\n]*?\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* (20\d\d)\b/gm)].map((m) => Date.UTC(+m[3], MONTHS.indexOf(m[2]), +m[1]));
export function judgedFrom(dir, since) {
  let t = '';
  try { t = fs.readFileSync(path.join(dir, 'gen', 'board', 'judged.md'), 'utf8'); } catch { return false; }
  const d = headingDays(t);
  return !d.length || Math.min(...d) >= since;
}
export const SINCE_3AR = Date.UTC(2026, 10, 30);
