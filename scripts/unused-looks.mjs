#!/usr/bin/env node
/**
 * Which looks our sites of a category have not used yet, each with real sites of that category in it from the
 * library (Tzvi, 29 Nov 2026: 543 category sites were collected so each new site starts from a different real
 * reference; the 17 Nov sameness study found every site alike after the opening). Build phase 2.
 *
 *   node scripts/unused-looks.mjs <category> [how many looks, default 3]
 *
 * Our sites' looks: BRAND.md's `- look: <family>` line, else docs/inspo/our-looks.tsv (sites built before that line,
 * tagged from their screens on 29 Nov 2026). Library: docs/inspo/by-look.tsv lines under categories-2026-11-29/.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const [cat, nArg] = process.argv.slice(2);
if (!cat) { console.error('usage: node scripts/unused-looks.mjs <category> [how many]'); process.exit(2); }
const read = (p) => { try { return fs.readFileSync(path.join(ROOT, p), 'utf8'); } catch { return ''; } };
const FAMILIES = ['warm-editorial', 'dark-studio', 'quiet-minimal', 'bold-colour', 'playful-hand-drawn', 'giant-type',
  'full-bleed-film', 'tech-data', 'soft-gradient', 'app-interface'];

const lib = {};
for (const l of read('docs/inspo/by-look.tsv').split(/\r?\n/)) {
  const [p, site, fam, words] = l.split('\t');
  if (p?.startsWith(`docs/inspo/categories-2026-11-29/${cat}/`)) (lib[fam] ??= []).push({ p, site, words });
}
if (!Object.keys(lib).length) { console.error(`no library sites for "${cat}"; categories: ${fs.readdirSync(path.join(ROOT, 'docs/inspo/categories-2026-11-29')).filter((d) => !d.includes('.')).join(', ')}`); process.exit(2); }

const tagged = Object.fromEntries(read('docs/inspo/our-looks.tsv').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t')));
const used = {};
for (const b of fs.readdirSync(path.join(ROOT, 'scrollcraft/builds'))) {
  if (read(`scrollcraft/builds/${b}/CONCEPT.md`).match(/^Category:\s*([\w-]+)/m)?.[1] !== cat) continue;
  const fam = read(`scrollcraft/builds/${b}/BRAND.md`).match(/^- look:\s*([a-z-]+)/m)?.[1] || tagged[b];
  if (fam) (used[fam] ??= []).push(b);
}

const order = FAMILIES.filter((f) => lib[f]).sort((a, b) => (used[a]?.length ?? 0) - (used[b]?.length ?? 0) || lib[b].length - lib[a].length);
console.log(`${cat}: our sites use ${Object.entries(used).map(([f, bs]) => `${f} (${bs.join(', ')})`).join('; ') || 'no look yet'}\n`);
for (const f of order.slice(0, Number(nArg) || 3)) {
  console.log(`${f}: used by ${used[f]?.length ?? 0} of ours, ${lib[f].length} in the library`);
  for (const s of lib[f].slice(0, 3)) console.log(`  ${s.p}  ${s.words}`);
}
console.log('\nOpen each picture; keep two or three in REFERENCES.md with Take:/Skip:, and pick BRAND.md\'s - look: from them.');
