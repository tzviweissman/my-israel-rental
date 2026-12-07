#!/usr/bin/env node
/**
 * The build was put beside the best of its kind before review (rules 3ag.6, Tzvi 19 Nov 2026). Passes when the build
 * folder has compare.jpg (scripts/compare-sheet.mjs) and REFERENCES.md has a "## Compared" part with at least three
 * "- " lines, each a difference that made ours look worse and what was changed ("... -> ..." or "changed:").
 *
 * Since 20 Nov 2026 (rules 3ah.5, 3ah.7) also: a "## Why they are a 5" part in REFERENCES.md with at least five "- "
 * lines (what the references do and how this site does it, "... -> ..."), and a "- showpiece:" line in CONCEPT.md
 * naming its reference ("from:").
 *
 * Since 22 Nov 2026 (rules 3al.4) the "- motion:" line has at least three numbers with a unit (s, ms, px or %).
 *
 *   node scripts/check-compared.mjs <build folder>      exit 1 on a fault
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { newerRules, siteMade } from './rule-dates.mjs';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/check-compared.mjs <build folder>'); process.exit(2); }
const why = [];
if (!existsSync(join(dir, 'compare.jpg'))) why.push('NOSHEET: no compare.jpg; run node scripts/compare-sheet.mjs <build> <picture 1> <picture 2>');
const ref = existsSync(join(dir, 'REFERENCES.md')) ? readFileSync(join(dir, 'REFERENCES.md'), 'utf8') : '';
const part = (/^## Compared\b[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(ref) || [])[1];
if (part === undefined) why.push('NOPART: REFERENCES.md has no "## Compared" part');
else {
  const lines = part.split(/\r?\n/).filter((l) => /^- /.test(l));
  if (lines.length < 3) why.push(`SHORT: "## Compared" has ${lines.length} difference line(s); name at least three`);
  const bare = lines.filter((l) => !/->|→|changed:/i.test(l));
  if (bare.length) why.push(`NOFIX: ${bare.length} line(s) name a difference but not what was changed ("... -> ..."): ${bare[0].slice(0, 80)}`);
}
const five = (/^## Why they are a 5\b[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(ref) || [])[1];
const fl = five === undefined ? [] : five.split(/\r?\n/).filter((l) => /^- /.test(l));
if (five === undefined) why.push('NOFIVE: REFERENCES.md has no "## Why they are a 5" part (rules 3ah.7): what the two best sites of the category do, and how this one does it');
else if (fl.length < 5) why.push(`NOFIVE: "## Why they are a 5" has ${fl.length} line(s); name at least five (3ah.7)`);
else if (fl.some((l) => !/->|→/.test(l))) why.push('NOFIVE: each "## Why they are a 5" line says how this site does it ("... -> ...")');
// the two best sites come from docs/inspo/top-sites.md: scored 4 or more from their moving sheets, or called special by
// Tzvi (7 Dec 2026: "We shouldn't use any site under a 4 as inspo"); a site already published is spared
if (five !== undefined) {
  let made = null;
  try { made = siteMade(ROOT, dir); } catch { /* no git: hold the build to it */ }
  const tops = existsSync(join(ROOT, 'docs/inspo/top-sites.md')) ? readFileSync(join(ROOT, 'docs/inspo/top-sites.md'), 'utf8') : '';
  const host = (u) => u.replace(/^https?:\/\/(www\.)?/i, '').split(/[/?#]/)[0].toLowerCase();
  const ok = new Set((tops.match(/https?:\/\/[^\s)|]+/g) || []).map(host));
  const named = (five.match(/https?:\/\/[^\s)|]+/g) || []).map(host);
  if (!made && named.filter((h) => ok.has(h)).length < 2)
    why.push(`TOPSITE: "## Why they are a 5" names ${named.filter((h) => ok.has(h)).length} site(s) from docs/inspo/top-sites.md; name two (sites scored 4+ from their moving sheets, any field)`);
}
const concept = existsSync(join(dir, 'CONCEPT.md')) ? readFileSync(join(dir, 'CONCEPT.md'), 'utf8') : '';
const sp = /^- showpiece:\s*(.+)$/m.exec(concept);
if (!sp) why.push('SHOWPIECE: CONCEPT.md has no "- showpiece: <what the visitor does> (from: <reference>)" line (3ah.5)');
else if (!/from:/i.test(sp[1])) why.push('SHOWPIECE: the showpiece line names no reference ("from: <the top site it adapts>")');
// at least one live, shipped site of the category among the references (rules 3ag.6, 20 Nov 2026: both Pinterest
// references were concept mockups and scored 4 and 3.5 when judged beside real award winners)
if (!/https?:\/\/(?!(www\.)?(pinterest|pin\.it|dribbble|behance))[^\s)]+/i.test((part || '') + (five || '')))
  why.push('LIVE: "## Compared" or "## Why they are a 5" names no live site of the category (its address); a Pinterest or Dribbble design alone is a concept, not a site');
// three decorations at most beyond the photos, grounds and type (rules 3ai)
const tr = /^- treatments:\s*(.+)$/m.exec(concept);
if (!tr) why.push('TREATMENTS: CONCEPT.md has no "- treatments: <one>; <two>; <three>" line (3ai: three decorations at most)');
else if (tr[1].split(';').filter((x) => x.trim()).length > 3 && !/Tzvi OK/i.test(tr[1])) why.push(`TREATMENTS: ${tr[1].split(';').length} decorations; three at most, or "(Tzvi OK, <date>)" on the line (3ai)`);
// motion planned where it helps (rules 3e.16c, 21 Nov 2026)
const mo = /^- motion:\s*(\S.*)$/m.exec(concept);
if (!mo) why.push('MOTION: CONCEPT.md has no "- motion:" line naming the five moments (opening in order, cards in turn, chooser swap, sheet grow, Add pop; 3e.16c)');
// written with numbers, so the same motion comes back every time (rules 3al.4, 22 Nov 2026); a site made before is spared
else if ((mo[1].match(/\d+(?:\.\d+)?\s?(?:ms|s|px|%)(?![a-z])/gi) || []).length < 3) {
  let newer = new Set();
  try { newer = newerRules(ROOT, dir); } catch { /* no git: hold the build to it */ }
  if (!newer.has('R3al.4')) why.push('MOTION: the "- motion:" line has fewer than three numbers with a unit ("over 1.2 s", "120 ms apart", "rise 24 px", "scale from 96%"); give each moment its duration, distance or scale and stagger (3al.4)');
}
// judged beside the references it set out to reach (rules 3aq.2, Tzvi 29 Nov 2026): CONCEPT.md's "- move:" names the
// opening move and the MotionSites sheet it takes it from (judge-pack puts our opening above it), and one picture in
// "## Compared" has the look family BRAND.md's "- look:" chose, so the site is judged against its own kind of look
{
  let newer = new Set();
  try { newer = newerRules(ROOT, dir); } catch { /* no git: hold the build to it */ }
  if (!newer.has('R3aq.2')) {
    const mv = /^- move:\s*(\S.*)$/m.exec(concept);
    if (!mv || !/[\w.-]+\.(webp|jpe?g|png)/.test(mv[1])) why.push('MOVE: CONCEPT.md has no "- move: <move> (from: <sheet>.webp)" line naming the opening move and its MotionSites sheet (node scripts/unused-moves.mjs <category>; 3aq.2)');
    const brandTxt = existsSync(join(dir, 'BRAND.md')) ? readFileSync(join(dir, 'BRAND.md'), 'utf8') : '';
    const look = /^- look:\s*([a-z-]+)/m.exec(brandTxt)?.[1];
    const tsv = existsSync(join(ROOT, 'docs/inspo/by-look.tsv')) ? readFileSync(join(ROOT, 'docs/inspo/by-look.tsv'), 'utf8') : '';
    const fam = Object.fromEntries(tsv.split(/\r?\n/).map((l) => l.split('\t')).filter((f) => f[2]).map((f) => [f[0].split('/').pop(), f[2]]));
    const pics = [...(part || '').matchAll(/[\w.-]+\.(?:jpe?g|png|webp)/g)].map((m) => m[0]);
    if (!look) why.push('LOOK: BRAND.md has no "- look: <family>" line (node scripts/unused-looks.mjs <category>; 3aq.2)');
    else if (!pics.some((p) => fam[p] === look)) why.push(`LOOK: no picture in "## Compared" is a ${look} site (by-look.tsv); compare with one of the look this site chose (3aq.2)`);
  }
}
if (why.length) { console.log(`COMPARED  ${dir}\n  ${why.join('\n  ')}`); process.exit(1); }
console.log(`${dir}: compared`);
