#!/usr/bin/env node
/**
 * The kit list (scrollcraft/starter/kit/pieces.json, 9 Dec 2026): the step before a draft site is put together
 * from kit pieces. Each piece names its part in docs/parts/parts.tsv (role = kind, categories = fits), its demo on
 * test.html and what the business must have for it.
 *
 *   node scripts/kit-list.mjs                         check: every piece in pieces/ is listed, its part is a kit row
 *                                                     in parts.tsv, its demo is on test.html, its needs are known words
 *   node scripts/kit-list.mjs --fits food [--has products,prices,cutout]
 *                                                     the pieces that suit a category, by role; with --has, only those
 *                                                     whose needs the business has (the rest listed with what is missing)
 *   node scripts/kit-list.mjs --business bake-away    the same, with the categories and --has read from the business's
 *                                                     record (scrollcraft/builds/<folder>/src/record.json, or a path to one):
 *                                                     + ready now, ~ pictures the build makes (cut-outs, room pair...),
 *                                                     - something only the owner can give (ask them)
 * Exit 1 on any check failure, so check-kit and a commit can run it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KIT = path.join(ROOT, 'scrollcraft/starter/kit');
const list = JSON.parse(fs.readFileSync(path.join(KIT, 'pieces.json'), 'utf8'));
const NEEDS = list._needs;
const pieces = Object.entries(list).filter(([k]) => !k.startsWith('_'));
const [head, ...rows] = fs.readFileSync(path.join(ROOT, 'docs/parts/parts.tsv'), 'utf8').trim().split(/\r?\n/);
const cols = head.split('\t');
const parts = new Map(rows.filter(Boolean).map((r) => { const o = Object.fromEntries(r.split('\t').map((v, i) => [cols[i], v])); return [o.id, o]; }));
const partsOf = (p) => [].concat(p.part);

export function checkKitList() {
  const errs = [];
  const files = new Set(fs.readdirSync(path.join(KIT, 'pieces')).filter((f) => /\.(css|js)$/.test(f) && f !== 'base.js').map((f) => f.replace(/\.(css|js)$/, '')));
  const test = fs.readFileSync(path.join(KIT, 'test.html'), 'utf8');
  for (const f of files) if (!list[f]) errs.push(`${f}: in pieces/ but not in pieces.json (add its part, demo and needs)`);
  for (const [name, p] of pieces) {
    if (!files.has(name)) errs.push(`${name}: in pieces.json but no pieces/${name}.css or .js`);
    for (const id of partsOf(p)) {
      const row = parts.get(id);
      if (!row) errs.push(`${name}: part "${id}" is not in docs/parts/parts.tsv`);
      else if (row.status !== 'kit') errs.push(`${name}: part "${id}" is "${row.status}" in parts.tsv, should be kit`);
    }
    if (p.demo === null) { if (!p.noDemo) errs.push(`${name}: no demo and no noDemo saying why`); }
    const d = p.demo || '';
    const found = d.startsWith('#') ? test.includes(`id="${d.slice(1)}"`)
      : d.startsWith('.') ? new RegExp(`class="[^"]*\\b${d.slice(1).replace(/[-]/g, '\\-')}\\b`).test(test)
      : d.startsWith('[') ? test.includes(d.slice(1, -1).split('=')[0])
      : test.includes(d.replace(/^a\[href='(.*)'\]$/, 'href="$1"'));
    if (p.demo !== null && !found) errs.push(`${name}: demo "${d}" not found on test.html`);
    for (const n of p.needs || []) if (!NEEDS[n]) errs.push(`${name}: need "${n}" is not one of _needs`);
  }
  return errs;
}

// Pictures a build makes itself (cut from the owner's photos or generated through hf.py), so a piece needing only
// these is still a choice; everything else must come from the owner.
const MADE = new Set(['cutout', 'cutouts', 'room-pair', 'top-photos', 'flat-product', 'motif']);
// The listing categories in the app, in the parts table's words.
const CATS = { 'events-catering': ['food', 'event', 'cake'], 'shops-products': ['shop', 'gift'], 'cleaning-services': ['service', 'cleaning'],
  'personal-care': ['salon', 'beauty', 'service'], 'home-services-repair': ['service', 'repair', 'decor', 'building'],
  'education-tutoring': ['service', 'trainer'], 'fitness': ['trainer', 'service'], 'rentals': ['rental', 'place'] };

export function readBusiness(which) {
  const file = which.endsWith('.json') ? which : path.join(ROOT, 'scrollcraft/builds', which, 'src/record.json');
  const r = JSON.parse(fs.readFileSync(file, 'utf8'));
  const b = r.business || r;
  const L = r.listings || [];
  const items = L.flatMap((l) => [...(l.products || []), ...(l.tiers || [])]);
  const pics = (x) => (x.images || []).length + (x.image ? 1 : 0) + (x.image_url ? 1 : 0);
  const photos = L.reduce((a, l) => a + (l.gallery || []).length, 0) + items.reduce((a, x) => a + pics(x), 0) + (b.cover_url ? 1 : 0);
  const has = new Set(['pages']);
  if (items.some((x) => x.name || x.title)) has.add('products');
  if (items.some((x) => Number(x.price) > 0)) has.add('prices');
  if (items.length >= 2 && items.filter((x) => pics(x)).length >= Math.min(items.length, 3)) has.add('product-photos');
  if (photos >= 1) has.add('photo');
  if (photos >= 3) has.add('photos');
  if (L.flatMap((l) => l.tiers || []).length >= 2) has.add('packages');
  if (L.some((l) => (l.faqs || []).length)) has.add('questions');
  if (['areas', 'kosher_certification', 'founded_year', 'delivery_note', 'lead_time', 'hours'].filter((k) => b[k] && (!Array.isArray(b[k]) || b[k].length)).length >= 3) has.add('facts');
  const fits = [...new Set(L.flatMap((l) => CATS[l.category] || []))];
  return { name: b.name || which, fits: fits.length ? fits : ['any'], has };
}

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const fits = arg('--fits');
  if (!fits && !arg('--business')) {
    const errs = checkKitList();
    for (const e of errs) console.log(`FAIL  ${e}`);
    if (!errs.length) console.log(`ok    ${pieces.length} kit pieces listed, each with its part, demo and needs`);
    process.exit(errs.length ? 1 : 0);
  }
  const biz = arg('--business') ? readBusiness(arg('--business')) : null;
  if (biz) console.log(`${biz.name}: ${biz.fits.join(', ')}\n  has ${[...biz.has].join(', ') || 'nothing yet'}\n`);
  const fitsSet = biz ? biz.fits : fits.split(',').map((s) => s.trim());
  const has = biz ? biz.has : arg('--has') ? new Set(arg('--has').split(',').map((s) => s.trim())) : null;
  const byRole = {};
  for (const [name, p] of pieces) {
    for (const id of partsOf(p)) {
      const row = parts.get(id);
      if (!row) continue;
      const suits = row.fits.split(',').some((f) => /^any/.test(f.trim()) || fitsSet.some((w) => f.trim().startsWith(w)));
      if (!suits) continue;
      const missing = has ? p.needs.filter((n) => !has.has(n)) : [];
      const ask = missing.filter((n) => !MADE.has(n));
      const mark = !missing.length ? '+' : biz && !ask.length ? '~' : '-';
      const why = !missing.length ? '' : biz && !ask.length ? `  build makes ${missing.join(', ')}` : `  needs ${(biz ? ask : missing).join(', ')}`;
      (byRole[row.kind] ||= []).push(`  ${mark} ${name} (${id})${why}`);
    }
  }
  for (const [role, lines] of Object.entries(byRole).sort()) console.log(`${role}\n${lines.sort().join('\n')}`);
}
