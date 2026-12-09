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

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const fits = arg('--fits');
  if (!fits) {
    const errs = checkKitList();
    for (const e of errs) console.log(`FAIL  ${e}`);
    if (!errs.length) console.log(`ok    ${pieces.length} kit pieces listed, each with its part, demo and needs`);
    process.exit(errs.length ? 1 : 0);
  }
  const has = arg('--has') ? new Set(arg('--has').split(',').map((s) => s.trim())) : null;
  const byRole = {};
  for (const [name, p] of pieces) {
    for (const id of partsOf(p)) {
      const row = parts.get(id);
      if (!row) continue;
      const suits = row.fits.split(',').some((f) => /^any/.test(f.trim()) || f.trim() === fits);
      if (!suits) continue;
      const missing = has ? p.needs.filter((n) => !has.has(n)) : [];
      (byRole[row.kind] ||= []).push(`${missing.length ? '  -' : '  +'} ${name} (${id})${missing.length ? `  needs ${missing.join(', ')}` : ''}`);
    }
  }
  for (const [role, lines] of Object.entries(byRole).sort()) console.log(`${role}\n${lines.sort().join('\n')}`);
}
