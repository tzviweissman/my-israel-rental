#!/usr/bin/env node
/**
 * Every site's own fonts and colours, in one list, so no two sites share a pairing (page rules 3ao.4;
 * Tzvi, 29 Nov 2026: "Do all 3"). Read from each build's own CSS, the last plain value of each variable
 * (the starter's scrollcraft.css first, then site.css, then index.html, so the site's own value wins):
 *   head font  --font-head / --display / --sc-font-display      body font  --font-body / --body / --sc-font-text / --font
 *   ground     --ground / --bg / --paper / --sc-bg              ink        --ink / --sc-ink
 * A clash is the same head and body fonts as another site, or a ground and an ink both within 24 (RGB
 * distance) of another site's. Held to it: builds started on or after 29 Nov 2026 (first commit of the folder,
 * or not committed yet); older sites are listed, never refused.
 *
 *   node scripts/brand-pairs.mjs            write docs/inspo/brand-pairs.json and print the list
 *   node scripts/brand-pairs.mjs <build>    the clashes of one build (exit 1 when any)
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILDS = path.join(ROOT, 'scrollcraft', 'builds');
const SINCE = Date.parse('2026-11-29');
const VARS = {
  head: ['font-head', 'display', 'sc-font-display'],
  body: ['font-body', 'body', 'sc-font-text', 'font'],
  ground: ['ground', 'bg', 'paper', 'sc-bg'],
  ink: ['ink', 'sc-ink'],
};

export function brandOf(dir) {
  const text = ['scrollcraft.css', 'site.css', 'index.html'].map((f) => path.join(dir, f)).filter((f) => fs.existsSync(f))
    .map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const out = {};
  for (const [key, names] of Object.entries(VARS)) {
    for (const name of names) {
      const vals = [...text.matchAll(new RegExp(`--${name}\\s*:\\s*([^;}\\n]+)`, 'g'))].map((m) => m[1].trim()).filter((v) => !v.startsWith('var('));
      if (!vals.length) continue;
      const v = vals.at(-1);
      out[key] = key === 'head' || key === 'body' ? v.split(',')[0].replace(/['"]/g, '').trim() : (/#[0-9a-f]{6}\b/i.exec(v) || [v])[0].toUpperCase();
      break;
    }
  }
  if (!out.body && out.head) out.body = out.head;
  if (!out.head && out.body) out.head = out.body;   // one font for both (michal-balloons)
  return out;
}

const rgb = (h) => /^#[0-9A-F]{6}$/.test(h || '') ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : null;
const near = (a, b) => { const x = rgb(a), y = rgb(b); return x && y && Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) <= 24; };

export function allBrands() {
  return fs.readdirSync(BUILDS, { withFileTypes: true }).filter((d) => d.isDirectory())
    .map((d) => ({ site: d.name, ...brandOf(path.join(BUILDS, d.name)) })).filter((b) => b.head || b.ground);
}

export function startedAt(dir) {
  const rel = path.relative(ROOT, path.resolve(dir)).replace(/\\/g, '/');
  const t = spawnSync('git', ['log', '--diff-filter=A', '--format=%ct', '--', rel], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split(/\s+/).pop();
  return t ? Number(t) * 1000 : Date.now();
}

export function brandClashes(dir) {
  if (startedAt(dir) < SINCE) return [];
  const me = brandOf(dir), name = path.basename(path.resolve(dir)), out = [];
  if (!me.head) return [`no --font-head (or --display) in the build's CSS, so its fonts cannot be compared`];
  for (const o of allBrands().filter((b) => b.site !== name)) {
    if (me.head === o.head && me.body === o.body) out.push(`fonts ${me.head} + ${me.body} are ${o.site}'s; pick another pair (Fontshare, Refero, 3ao.3)`);
    if (near(me.ground, o.ground) && near(me.ink, o.ink)) out.push(`ground ${me.ground} and ink ${me.ink} are ${o.site}'s (${o.ground}, ${o.ink}); take the business's own colours further`);
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  if (arg) {
    const dir = fs.existsSync(arg) ? arg : path.join(BUILDS, arg);
    const p = brandClashes(dir);
    if (p.length) { console.error(`brand pairs for ${path.basename(dir)}:\n- ${p.join('\n- ')}`); process.exit(1); }
    console.log(`brand pairs: ${path.basename(dir)} shares no font pair or colours with another site`);
  } else {
    const list = allBrands();
    fs.writeFileSync(path.join(ROOT, 'docs', 'inspo', 'brand-pairs.json'), JSON.stringify(list, null, 1) + '\n');
    for (const b of list) console.log(`${b.site.padEnd(24)} ${(b.head || '?') + ' + ' + (b.body || '?')}`.padEnd(70) + ` ${b.ground || '?'} / ${b.ink || '?'}`);
    console.log(`written docs/inspo/brand-pairs.json (${list.length} sites)`);
  }
}
