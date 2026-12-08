/**
 * piece-usage.mjs: every starter and kit piece we already have, and how many builds use it (Tzvi, 8 Dec 2026: an offer
 * to build "new" immersive pieces that already existed; 0 of 27 sites used the story act, the traveller or the
 * slide-over). Run it before proposing any new piece, and read the unused ones first: they are the cheapest wow.
 *
 *   node scripts/piece-usage.mjs            pieces, most used last; unused ones marked
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const S = path.join(ROOT, 'scrollcraft/starter');
const B = path.join(ROOT, 'scrollcraft/builds');

// a piece is used when a build's pages load its file (name.js / name.css) or carry its marker
const pieces = [
  ...fs.readdirSync(S).filter((f) => f.endsWith('.js')).map((f) => ({ name: f, find: [f] })),
  ...[...new Set(fs.readdirSync(path.join(S, 'kit/pieces')).map((f) => f.replace(/\.(js|css)$/, '')))]
    .map((n) => ({ name: `kit/${n}`, find: [`pieces/${n}.`, `kit/${n}.`, `/${n}.css`, `/${n}.js`] })),
  { name: 'slide-over (3an.3)', find: ['data-over'] },
  { name: 'lift footer (3an.7)', find: ['data-lift'] },
];

const builds = fs.readdirSync(B).filter((d) => fs.statSync(path.join(B, d)).isDirectory());
const text = Object.fromEntries(builds.map((d) => {
  const dir = path.join(B, d);
  const files = fs.readdirSync(dir, { recursive: true }).filter((f) => /\.(html|js|css)$/.test(f) && !/node_modules|frames/.test(f));
  return [d, files.map((f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return ''; } }).join('\n')];
}));

const rows = pieces.map((p) => ({ ...p, by: builds.filter((d) => p.find.some((k) => text[d].includes(k))) }))
  .sort((a, b) => a.by.length - b.by.length);
for (const r of rows) console.log(`${String(r.by.length).padStart(3)}/${builds.length}  ${r.by.length ? '     ' : 'UNUSED'}  ${r.name}${r.by.length && r.by.length <= 3 ? `  (${r.by.join(', ')})` : ''}`);
console.log(`\n${rows.filter((r) => !r.by.length).length} pieces no build uses. Read their notes (kit/README.md, the file's own top comment) before proposing anything new.`);
