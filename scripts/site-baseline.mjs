#!/usr/bin/env node
// What a designed site was published beside: each live product of the business and its dashboard photo, written to
// frontend/site-baselines/<slug>.json, beside server.js and never served (Tzvi, 29 Nov 2026: "give all the sites similar features so they can ...
// add or remove or edit items"). public/pages/mir-listings.js changes a site only where the owner changed something
// AFTER this: a product photo set or changed since, a product removed or its listing switched off since. So an
// approved site looks exactly as approved until its owner edits (CLAUDE.md: never alter approved sites).
// publish-page.mjs writes it for the site it publishes; --all writes it for every site that has none (reads the live
// API only).
//   node scripts/site-baseline.mjs <slug> [--api https://myisraelrental.com]
//   node scripts/site-baseline.mjs --all [--force]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const api = (args.includes('--api') ? args[args.indexOf('--api') + 1] : 'https://myisraelrental.com').replace(/\/$/, '');
const PAGES = path.join(process.cwd(), 'frontend', 'public', 'pages');
const OUT = path.join(process.cwd(), 'frontend', 'site-baselines');
fs.mkdirSync(OUT, { recursive: true });
const slugs = args.includes('--all')
  ? fs.readdirSync(PAGES).filter((d) => fs.existsSync(path.join(PAGES, d, 'index.html')))
  : args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--api');
if (!slugs.length) { console.error('usage: node scripts/site-baseline.mjs <slug> | --all [--force]'); process.exit(2); }

let bad = 0;
for (const slug of slugs) {
  const out = path.join(OUT, slug + '.json');
  if (args.includes('--all') && !args.includes('--force') && fs.existsSync(out)) { console.log(`${slug}: kept`); continue; }
  try {
    const r = await fetch(`${api}/api/marketplace/business/${encodeURIComponent(slug)}/page-edits`, { headers: { 'user-agent': 'mir-check site-baseline' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    const products = Object.fromEntries((d.products || []).filter((p) => p.id).map((p) => [p.id, p.image || '']));
    fs.writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), products }, null, 1) + '\n');
    console.log(`${slug}: ${Object.keys(products).length} products`);
  } catch (e) { bad++; console.error(`${slug}: not written (${e.message})`); }
}
process.exit(bad ? 1 : 0);
