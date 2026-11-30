#!/usr/bin/env node
/**
 * Which opening moves our sites of a category have not used yet, each with moving references from MotionSites (Tzvi,
 * 29 Nov 2026: "get the wow moments and learn from them"; rules 3aq.2). unused-looks.mjs does this for how a site
 * looks; this does it for how its opening moves, so openings stop repeating. Build phase 2, beside unused-looks.
 *
 *   node scripts/unused-moves.mjs <category> [how many moves, default 4]
 *
 * Library: docs/inspo/motionsites-2026-11-29/motion.tsv (each design's move, wow, mouse and sheet; "suits" names our
 * categories). Our sites: CONCEPT.md's "- move: <move> (from: <sheet>)" line, else docs/inspo/our-moves.tsv (sites
 * built before that line, tagged from their files on 29 Nov 2026). The 14 moves are listed in the README there.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const [cat, nArg] = process.argv.slice(2);
if (!cat) { console.error('usage: node scripts/unused-moves.mjs <category> [how many]'); process.exit(2); }
const read = (p) => { try { return fs.readFileSync(path.join(ROOT, p), 'utf8'); } catch { return ''; } };
const DIR = 'docs/inspo/motionsites-2026-11-29';

const [head, ...rows] = read(`${DIR}/motion.tsv`).split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));
const col = Object.fromEntries(head.map((h, i) => [h, i]));
const lib = {};
for (const r of rows) if (r[col.suits].split(',').map((s) => s.trim()).includes(cat)) (lib[r[col.move]] ??= []).push(r);
if (!Object.keys(lib).length) { console.error(`no MotionSites designs suit "${cat}"; categories: food-shop, place, fashion-shop, beauty, events, trainer, service, rental`); process.exit(2); }

const tagged = Object.fromEntries(read('docs/inspo/our-moves.tsv').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t')));
const used = {};
for (const b of fs.readdirSync(path.join(ROOT, 'scrollcraft/builds'))) {
  const concept = read(`scrollcraft/builds/${b}/CONCEPT.md`);
  if (concept.match(/^Category:\s*([\w-]+)/m)?.[1] !== cat) continue;
  const mv = concept.match(/^- move:\s*([a-z-]+)/m)?.[1] || tagged[b];
  if (mv) (used[mv] ??= []).push(b);
}

// a design with a visible mouse reaction first among its move's examples: it shows more of how the move is used
const mouse = (r) => !/^none seen/i.test(r[col.mouse]) && !/no (clear |visible )?(reaction|hover)/i.test(r[col.mouse]);
const order = Object.keys(lib).sort((a, b) => (used[a]?.length ?? 0) - (used[b]?.length ?? 0) || lib[b].length - lib[a].length);
console.log(`${cat}: our sites open with ${Object.entries(used).map(([m, bs]) => `${m} (${bs.join(', ')})`).join('; ') || 'no move tagged yet'}\n`);
for (const m of order.slice(0, Number(nArg) || 4)) {
  console.log(`${m}: used by ${used[m]?.length ?? 0} of ours, ${lib[m].length} MotionSites designs`);
  for (const r of [...lib[m]].sort((a, b) => mouse(b) - mouse(a)).slice(0, 3))
    console.log(`  ${DIR}/${r[col.folder]}/${r[col.name]}.webp  ${r[col.title]}: ${r[col.wow]}${mouse(r) ? `\n    mouse: ${r[col.mouse]}` : ''}`);
}
// how scenes hand over (Tzvi, 30 Nov 2026: "these sites flow from one to the next, ours are sections stacked on top
// of each other"): the designs of this category where an object, material or camera carries one scene into the next
const RANK = { flood: 0, carry: 1, through: 2, morph: 3 };
const flows = rows.filter((r) => r[col.suits].split(',').includes(cat) && r[col.flow] in RANK).sort((a, b) => RANK[a[col.flow]] - RANK[b[col.flow]]);
console.log(`\nScene handovers (${flows.length} designs for ${cat}; flood, carry, through, morph):`);
for (const r of flows.slice(0, 8)) console.log(`  ${r[col.flow]}: ${DIR}/${r[col.folder]}/${r[col.name]}.webp  ${r[col.title]}: ${r[col.handover]}`);
console.log('\nOpen each sheet; write CONCEPT.md "- move: <move> (from: <sheet>.webp)" and plan its touch or scroll version for phones.');
