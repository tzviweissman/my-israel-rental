#!/usr/bin/env node
/**
 * Search our own saved inspo for one business category (Tzvi, 29 Nov 2026: "why didnt you look up more in the food
 * industry?", then "Any site should have it's inspo for building from similar business categories not just food
 * sites"). The Inspo tool's industry filter came back empty twice and it holds few sites of our kinds, while
 * docs/inspo/by-look.tsv tags 1,155 saved pictures with the categories they suit, and some folders hold a whole
 * category's study notes. This reads only that category's pictures and notes and returns the best matches.
 *
 *   node scripts/inspo-local.mjs <category> <words...>   e.g. inspo-local.mjs food-shop menu many options grid
 *   node scripts/inspo-local.mjs --list                   the categories, their saved sites and note folders
 *
 * The category is a site's own <meta name="site-category"> (food-shop, beauty, events, fashion-shop, service,
 * trainer, rental, place); food, fashion and cleaning work too.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const INSPO = path.join(ROOT, 'docs', 'inspo');
const ALIAS = { food: 'food-shop', restaurant: 'food-shop', bakery: 'food-shop', cafe: 'food-shop', catering: 'food-shop',
  fashion: 'fashion-shop', shop: 'fashion-shop', cleaning: 'service', clean: 'service', nails: 'beauty', salon: 'beauty' };
// note folders whose name says the category (awwwards-anatomy-2026-10-22/food, pinterest-coffee-...)
const FOLDER = {
  'food-shop': /food|restaurant|pasta|coffee|burnt|cake|bake|bakery|pizza|chicken|cafe/i,
  beauty: /beauty|salon|nail|hair|spa/i,
  service: /services|clean/i,
  'fashion-shop': /shops|fashion|modest|apparel/i,
  events: /events/i,
  rental: /stays|homes|rental/i,
};
export const category = (c) => ALIAS[String(c || '').toLowerCase()] || String(c || '').toLowerCase();

function rows() {
  const f = path.join(INSPO, 'by-look.tsv');
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split(/\r?\n/).map((l) => l.split('\t')).filter((r) => r.length >= 5)
    .map(([file, site, look, words, cats]) => ({ file, site, look, words, cats: cats.split(',').map((c) => c.trim()) }));
}

// the saved sites of a category, by name (from the look index)
export function savedSites(c) {
  c = category(c);
  return [...new Set(rows().filter((r) => r.cats.includes(c)).map((r) => r.site))];
}

export function folders(c) {
  const name = category(c), own = FOLDER[name];
  // a folder named after the category (categories-2026-11-29/service), or one whose name says it
  const re = { test: (n) => n.toLowerCase() === name || (own ? own.test(n) : false) };
  const out = [];
  for (const d of fs.readdirSync(INSPO, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const full = path.join(INSPO, d.name);
    if (re.test(d.name)) { out.push(full); continue; }
    for (const s of fs.readdirSync(full, { withFileTypes: true })) if (s.isDirectory() && re.test(s.name)) out.push(path.join(full, s.name));
  }
  return out;
}

function mdFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? mdFiles(p) : e.name.endsWith('.md') ? [p] : [];
  });
}

// one entry per heading, bold-led paragraph, table row or bullet, with the lines under it until the next one
function entries(file) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/), out = [];
  let cur = null;
  lines.forEach((l, i) => {
    if (/^\s*(#{2,}|\*\*|\||[-*]\s|\d+\.\s)/.test(l) && !/^\|\s*-/.test(l)) { if (cur) out.push(cur); cur = { where: `${path.relative(ROOT, file).replace(/\\/g, '/')}:${i + 1}`, text: l }; }
    else if (cur && l.trim()) cur.text += ' ' + l.trim();
  });
  if (cur) out.push(cur);
  return out;
}

function cli() {
  const args = process.argv.slice(2);
  const cats = [...new Set(rows().flatMap((r) => r.cats))].sort();
  if (args[0] === '--list') {
    for (const c of cats) console.log(`${c}: ${savedSites(c).length} saved sites; notes in ${folders(c).map((f) => path.relative(INSPO, f).replace(/\\/g, '/')).join(', ') || '(none)'}`);
    return;
  }
  const [raw, ...words] = args;
  if (!raw || !words.length) { console.error('usage: node scripts/inspo-local.mjs <category> <words...>   (--list for the categories)'); process.exit(2); }
  const c = category(raw);
  if (!cats.includes(c)) { console.error(`no saved inspo for "${raw}"; categories: ${cats.join(', ')}`); process.exit(1); }
  // a word matches its first five letters, so "platters" finds "platter"
  const stems = words.map((w) => w.toLowerCase().slice(0, 5));
  const pics = rows().filter((r) => r.cats.includes(c)).map((r) => ({ where: r.file, text: `${r.site} (${r.look}): ${r.words}` }));
  const notes = folders(c).flatMap(mdFiles).flatMap(entries);
  const hits = [...pics, ...notes]
    .map((e) => ({ ...e, score: stems.filter((s) => e.text.toLowerCase().includes(s)).length }))
    .filter((e) => e.score)
    .sort((a, b) => b.score - a.score || a.text.length - b.text.length)
    .slice(0, 15);
  console.log(`${c}: ${savedSites(c).length} saved sites, ${folders(c).length} note folders; best matches for "${words.join(' ')}"\n`);
  for (const h of hits) console.log(`${h.where}  (${h.score}/${stems.length})\n  ${h.text.replace(/\s+/g, ' ').slice(0, 260)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) cli();
