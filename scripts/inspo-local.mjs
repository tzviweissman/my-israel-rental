#!/usr/bin/env node
/**
 * Search our own saved inspo notes for one industry (Tzvi, 29 Nov 2026: "why didnt you look up more in the food
 * industry?"). The Inspo tool's industry filter came back empty twice and it holds few food sites, while
 * docs/inspo has about 60 studied food sites. This reads only the notes of that industry's folders and
 * returns the best-matching entries, each with its file and line.
 *
 *   node scripts/inspo-local.mjs <industry> <words...>      e.g. inspo-local.mjs food menu many options grid
 *   node scripts/inspo-local.mjs --list                      the industries and their folders
 *
 * An industry is a folder name, or a subfolder of that name (awwwards-anatomy-2026-10-22/food).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const INSPO = path.join(ROOT, 'docs', 'inspo');
// words in a folder's name that put it in an industry
const KINDS = {
  food: /food|restaurant|pasta|coffee|burnt|cake|bake|bakery|pizza|chicken|cafe/i,
  beauty: /beauty|salon|nail|hair|spa/i,
  clean: /clean/i,
  fashion: /fashion|modest|apparel/i,
  home: /home|rental|stay|propert/i,
};

export function folders(kind) {
  const re = KINDS[kind] || new RegExp(kind, 'i');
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
    if (/^\s*(#{2,}|\*\*|\||[-*]\s|\d+\.\s)/.test(l) && !/^\|\s*-/.test(l)) { if (cur) out.push(cur); cur = { line: i + 1, text: l }; }
    else if (cur && l.trim()) cur.text += ' ' + l.trim();
  });
  if (cur) out.push(cur);
  return out.map((e) => ({ ...e, file }));
}

const args = process.argv.slice(2);
const main = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (main) cli();
function cli() {
if (args[0] === '--list') {
  for (const k of Object.keys(KINDS)) console.log(`${k}: ${folders(k).map((f) => path.relative(INSPO, f)).join(', ') || '(none)'}`);
  process.exit(0);
}
const [kind, ...words] = args;
if (!kind || !words.length) { console.error('usage: node scripts/inspo-local.mjs <industry> <words...>   (--list for the industries)'); process.exit(2); }
const dirs = folders(kind);
if (!dirs.length) { console.error(`no saved inspo folder for "${kind}" (--list shows them)`); process.exit(1); }
// a word matches its first five letters, so "platters" finds "platter"
const stems = words.map((w) => w.toLowerCase().slice(0, 5));
const hits = dirs.flatMap(mdFiles).flatMap(entries)
  .map((e) => ({ ...e, score: stems.filter((s) => e.text.toLowerCase().includes(s)).length }))
  .filter((e) => e.score)
  .sort((a, b) => b.score - a.score || a.text.length - b.text.length)
  .slice(0, 12);
console.log(`${kind}: ${dirs.length} folders, ${hits.length} best matches for "${words.join(' ')}"\n`);
for (const h of hits) console.log(`${path.relative(ROOT, h.file).replace(/\\/g, '/')}:${h.line}  (${h.score}/${stems.length})\n  ${h.text.replace(/\s+/g, ' ').slice(0, 260)}\n`);
}
