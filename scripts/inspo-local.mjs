#!/usr/bin/env node
/**
 * Search our own saved inspo for one business category (Tzvi, 29 Nov 2026: "why didnt you look up more in the food
 * industry?", then "Any site should have it's inspo for building from similar business categories not just food
 * sites"). The Inspo tool's industry filter came back empty twice and it holds few sites of our kinds, while
 * docs/inspo/by-look.tsv tags 1,155 saved pictures with the categories they suit, and some folders hold a whole
 * category's study notes. This reads only that category's pictures and notes and returns the best matches.
 *
 *   node scripts/inspo-local.mjs <category> <words...>   e.g. inspo-local.mjs food-shop menu many options grid
 *   node scripts/inspo-local.mjs all <words...>          every note, picture tag, ad record and moving reference
 *   node scripts/inspo-local.mjs --list                   the categories, their saved sites and note folders
 *
 * A category's search also holds the MotionSites designs that suit it (motionsites-2026-11-29/motion.tsv: each one's
 * move, wow and mouse). "all" (Tzvi, 29 Nov 2026: "how can we use inspo better") searches every category and adds
 * the records of every JSON list under docs/inspo (the Pinterest ads' idea, category and picture), so ads, film
 * stills and video lessons are found as well as sites.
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

// each moving reference with its move, wow and mouse together (motionsites-2026-11-29/motion.tsv)
function moves() {
  const f = path.join(INSPO, 'motionsites-2026-11-29', 'motion.tsv');
  if (!fs.existsSync(f)) return [];
  const [head, ...rs] = fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));
  const k = Object.fromEntries(head.map((h, i) => [h, i]));
  return rs.map((r) => ({ cats: r[k.suits].split(',').map((x) => x.trim()), where: `docs/inspo/motionsites-2026-11-29/${r[k.folder]}/${r[k.name]}.webp`,
    text: `${r[k.title]} (move ${r[k.move]}, flow ${r[k.flow]}): ${r[k.wow]}; handover: ${r[k.handover]}; mouse: ${r[k.mouse]}; take: ${r[k.take]}` }));
}

// every record of every JSON list under docs/inspo, read as one entry (an ad's idea, category and picture together)
function records(dir = INSPO) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return records(p);
    if (!e.name.endsWith('.json') || fs.statSync(p).size > 3e6) return [];
    const recs = [];
    const find = (x) => { if (Array.isArray(x)) x.forEach((y) => (y && typeof y === 'object' && !Array.isArray(y) ? recs.push(y) : find(y))); else if (x && typeof x === 'object') Object.values(x).forEach(find); };
    try { find(JSON.parse(fs.readFileSync(p, 'utf8'))); } catch { return []; }
    const rel = path.relative(ROOT, p).replace(/\\/g, '/');
    return recs.map((r, i) => ({ where: `${rel} #${i + 1}`, text: Object.entries(r).map(([n, v]) => `${n}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('; ') }));
  });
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
  const c = category(raw), all = c === 'all';
  if (!all && !cats.includes(c)) { console.error(`no saved inspo for "${raw}"; categories: ${cats.join(', ')}, or all`); process.exit(1); }
  // a word matches its first five letters, so "platters" finds "platter"
  const stems = words.map((w) => w.toLowerCase().slice(0, 5));
  const pics = rows().filter((r) => all || r.cats.includes(c)).map((r) => ({ where: r.file, text: `${r.site} (${r.look}): ${r.words}` }));
  const notes = (all ? mdFiles(INSPO).filter((f) => !/by-look\.md$/.test(f)) : folders(c).flatMap(mdFiles)).flatMap(entries);
  const hits = [...pics, ...notes, ...moves().filter((m) => all || m.cats.includes(c)), ...(all ? records() : [])]
    .map((e) => ({ ...e, score: stems.filter((s) => e.text.toLowerCase().includes(s)).length }))
    .filter((e) => e.score)
    .sort((a, b) => b.score - a.score || a.text.length - b.text.length)
    .slice(0, 15);
  console.log(`${all ? 'all our inspo' : `${c}: ${savedSites(c).length} saved sites, ${folders(c).length} note folders`}; best matches for "${words.join(' ')}"\n`);
  for (const h of hits) console.log(`${h.where}  (${h.score}/${stems.length})\n  ${h.text.replace(/\s+/g, ' ').slice(0, 260)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) cli();
