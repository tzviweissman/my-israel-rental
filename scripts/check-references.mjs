#!/usr/bin/env node
/**
 * The references gate (Tzvi, 28 Oct 2026, after Bake away's first three opening
 * ideas were made and paid for from one saved folder only: "did you look through
 * all our inspo sources before you came up with these ideas", then "how can we
 * make sure you never skip them before future builds"). check-concept already
 * asked for Mobbin and 21st, but only at publish, long after the ideas were
 * chosen. This runs BEFORE any idea is shown or any credit is spent.
 *
 * A build folder must hold REFERENCES.md with one line per source:
 *
 *   - awwwards-food-2026-10-18: what was taken from it (picture paths), or why nothing fits
 *   ... one line for EVERY source in docs/inspo/README.md's table and every
 *       folder in docs/inspo (a new source added there is required at once)
 *   - inspo: the Inspo searches run and the screens kept (slugs)
 *   - mobbin: the searches and the kept sections (mobbin.com links)
 *   - 21st: the searches and the kept components (21st.dev links)
 *   - fingerprints: which looks and effects are taken by other sites
 *   - category: three sites from our saved folders of the site's industry, by name (rule 3ao.5; food sites now)
 *   - lapa / refero / fonts: Lapa Ninja pages, Refero Styles systems and Fontshare fonts by their links
 *       (rule 3ao.3; sites not published before 29 Nov 2026)
 *
 * Each line says something real (at least 25 characters after the name).
 *
 *   node scripts/check-references.mjs <build-folder>     exit 1 with what is missing
 *
 * check-concept.mjs runs it too, so publish-page refuses a new page without it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { siteMade } from './rule-dates.mjs';
import { folders } from './inspo-local.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const INSPO = path.join(ROOT, 'docs', 'inspo');

export function sources() {
  const names = new Set();
  const index = fs.readFileSync(path.join(INSPO, 'README.md'), 'utf8');
  for (const row of index.split('\n').filter((l) => /^\|\s*\d/.test(l))) {
    const links = [...row.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1].replace(/\/README\.md$/, '').replace(/\/$/, ''));
    if (links.length) links.forEach((l) => names.add(/ui-videos\/notes$/.test(l) ? 'ui-videos-notes' : path.basename(l).replace(/\.md$/, '')));
    else if (/effects-library/.test(row)) names.add('effects-library');
  }
  for (const d of fs.readdirSync(INSPO, { withFileTypes: true })) if (d.isDirectory()) names.add(d.name);
  return [...names];
}

export function checkReferences(dir) {
  const file = path.join(dir, 'REFERENCES.md');
  if (!fs.existsSync(file)) return ['no REFERENCES.md in the build folder (see scripts/check-references.mjs)'];
  const s = fs.readFileSync(file, 'utf8');
  const line = (name) => {
    const m = new RegExp(`^\\s*[-*]\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*(.*)$`, 'im').exec(s);
    return m ? m[1].trim() : null;
  };
  const problems = [];
  // a source saved after the site first went live never blocks it (new rules spare made sites, Tzvi 29 Oct 2026)
  const made = siteMade(ROOT, dir);
  const added = (name) => Number(spawnSync('git', ['log', '--diff-filter=A', '--format=%ct', '--', `docs/inspo/${name}*`], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split(/\s+/).pop() || 0) * 1000 || Date.now();
  for (const name of [...sources().filter((n) => made == null || added(n) <= made), 'inspo', 'mobbin', '21st', 'fingerprints']) {
    const v = line(name);
    if (v === null) problems.push(`${name}: no line (every source is read before any idea, rule 3c.1)`);
    else if (v.length < 25) problems.push(`${name}: say what was taken from it or why nothing fits`);
  }
  if (line('mobbin') && !/mobbin\.com\//i.test(line('mobbin'))) problems.push('mobbin: name the kept sections with their mobbin.com links');
  if (line('21st') && !/21st\.dev\//i.test(line('21st'))) problems.push('21st: name the kept components with their 21st.dev links');
  // rule 3ao.3 (Tzvi, 29 Nov 2026): Lapa Ninja, Refero Styles and Fontshare, for sites not published before it
  if (made == null || made >= Date.parse('2026-11-29')) {
    for (const [name, site, what] of [['lapa', /lapa\.ninja\//i, 'the kept pages with their lapa.ninja links'],
      ['refero', /styles\.refero\.design\//i, 'the design systems looked at with their styles.refero.design links'],
      ['fonts', /fontshare\.com\//i, 'the fonts chosen or tried with their fontshare.com links, or why the fonts stay']]) {
      const v = line(name);
      if (v === null) problems.push(`${name}: no line (rule 3ao.3)`);
      else if (v.length < 25) problems.push(`${name}: say what was taken from it or why nothing fits`);
      else if (!site.test(v) && !(name === 'fonts' && /\bkeep|stay/i.test(v))) problems.push(`${name}: name ${what}`);
    }
  }
  // rule 3ao.5 (Tzvi, 29 Nov 2026: "why didnt you look up more in the food industry?"): a site of an industry we have
  // saved names three of that industry's own saved sites, and says which industry its Inspo search filtered on
  const kind = industry(dir);
  if (kind && (made == null || made >= Date.parse('2026-11-29'))) {
    const v = line('category');
    const have = savedSites(kind).filter((n) => v && norm(v).includes(n));
    if (v === null) problems.push(`category: no line naming three ${kind} sites from our saved folders (rule 3ao.5; node scripts/inspo-local.mjs ${kind} <words>)`);
    else if (have.length < 3) problems.push(`category: names ${have.length} of our saved ${kind} sites, three at least (rule 3ao.5; node scripts/inspo-local.mjs ${kind} <words>)`);
    if (line('inspo') && !/industry/i.test(line('inspo'))) problems.push('inspo: say which industry the Inspo search filtered on (rule 3ao.5)');
  }
  return problems;
}

const norm = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
// the industry of a build, from its page's site-category, when we have saved folders for it
function industry(dir) {
  const html = path.join(dir, 'index.html');
  const cat = fs.existsSync(html) ? (/<meta name="site-category" content="([^"]+)"/.exec(fs.readFileSync(html, 'utf8')) || [])[1] || '' : '';
  return /food|restaurant|cafe|bakery|catering/i.test(cat) ? 'food' : null;
}
// the sites studied in an industry's saved folders, by their picture names (pizza-amici-1-... is pizza-amici; a plain delice.webp is delice)
export function savedSites(kind) {
  const names = new Set();
  for (const d of folders(kind)) for (const f of fs.readdirSync(d)) {
    const m = /^([a-z0-9-]+?)-\d+-/i.exec(f) || (/^[a-z0-9]+\.(webp|jpg|png)$/i.test(f) ? [null, f.replace(/\.[a-z]+$/i, '')] : null);
    if (m && norm(m[1]).length >= 4) names.add(norm(m[1]));
  }
  return [...names];
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const arg = process.argv[2];
  if (!arg) { console.error('usage: node scripts/check-references.mjs <build-folder>'); process.exit(2); }
  const dir = fs.existsSync(arg) ? arg : path.join(ROOT, 'scrollcraft', 'builds', arg);
  const p = checkReferences(dir);
  if (p.length) { console.error(`REFERENCES not done for ${path.basename(dir)}:\n- ${p.join('\n- ')}`); process.exit(1); }
  console.log(`references done for ${path.basename(dir)}: all ${sources().length} saved sources, Inspo, Mobbin and 21st`);
}
