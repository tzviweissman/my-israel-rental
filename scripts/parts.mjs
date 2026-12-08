#!/usr/bin/env node
/**
 * The parts library: every reusable part, which sites use it, how the judges scored it and what real visitors did
 * (Tzvi, 5 Dec 2026: "a way of learning from mistakes and tracking what has worked and saving it so each build gets
 * faster and better than the last"). Builds and, later, the self-serve builder pick parts from it by their record.
 *
 *   node scripts/parts.mjs                 writes docs/parts/README.md (the ranked library) from the sources below
 *   node scripts/parts.mjs --part <id>     one part: what it is, where it came from, every site and its numbers
 *   node scripts/parts.mjs --check <build> every <main> section has data-part="<id>" with an id in parts.tsv
 *                                          (exit 1 on an unknown id; a missing one is listed, not failed)
 *
 * Sources: docs/parts/parts.tsv (the parts, one row each: id, name, kind, fits, source, status kit|site|idea, what);
 * docs/parts/sites.tsv maps a working name to its live slug; which parts a site uses: data-part on its sections (frontend/public/pages/<slug>, scrollcraft/builds/<name>),
 * docs/parts/site-sections.tsv (the live sites' sections, mapped without touching the pages) and its signature move in
 * docs/inspo/our-moves.tsv; judge scores: the last rating per site and the last section scores in docs/judge-notes.jsonl
 * (judge-lessons.mjs --add; a section's score goes to the part that section is); live numbers: docs/parts/live.json (scripts/parts-live.py, read from the live database).
 * A new part is a new row in parts.tsv (status site once a site has it, kit once it is in kit/pieces/).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (...a) => path.join(ROOT, ...a);
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const tsv = (f) => { const [h, ...rows] = read(f).trim().split(/\r?\n/); const k = h.split('\t'); return rows.filter(Boolean).map((r) => Object.fromEntries(r.split('\t').map((v, i) => [k[i], v]))); };

const parts = tsv(P('docs/parts/parts.tsv'));
const byId = new Map(parts.map((p) => [p.id, p]));
const ALIAS = { still: 'still-photo-words' };   // our-moves.tsv names written before the library
const partsIn = (html) => [...html.matchAll(/<section\b[^>]*>/g)].map((m) => ({ id: /\sid="([^"]+)"/.exec(m[0])?.[1], part: /\sdata-part="([^"]+)"/.exec(m[0])?.[1] }));

const args = process.argv.slice(2);
if (args[0] === '--check') {
  const dir = path.resolve(args[1] || '.');
  const html = ['index.html', ...fs.readdirSync(dir).filter((f) => f.endsWith('.html') && f !== 'index.html')].map((f) => read(path.join(dir, f))).join('\n');
  const main = html.split(/<main\b/).slice(1).map((m) => m.split('</main>')[0]).join('\n');
  const secs = partsIn(main);
  const unknown = secs.filter((s) => s.part && s.part.split(/\s+/).some((x) => !byId.has(x)));
  const missing = secs.filter((s) => !s.part);
  for (const s of unknown) console.log(`UNKNOWN #${s.id || '?'} data-part="${s.part}": add a row to docs/parts/parts.tsv or use an id from it`);
  if (missing.length) console.log(`no data-part on ${missing.length} of ${secs.length} sections: ${missing.map((s) => '#' + (s.id || '?')).join(' ')}`);
  if (!unknown.length && !missing.length) console.log(`all ${secs.length} sections name a part`);
  process.exit(unknown.length ? 1 : 0);
}

// which sites use which part
const sites = new Map();   // site -> { parts: Set, sections: Map(sectionId -> part) }
// a build's or move's working name -> its live page slug (docs/parts/sites.tsv; add a row when a site publishes under another name)
const SLUG = new Map(tsv(P('docs/parts/sites.tsv')).map((r) => [r.name, r.slug]));
const site = (s) => { s = SLUG.get(s) || s; if (!sites.has(s)) sites.set(s, { parts: new Set(), sections: new Map() }); return sites.get(s); };
for (const line of read(P('docs/inspo/our-moves.tsv')).trim().split(/\r?\n/)) {
  const [s, move] = line.split('\t'); if (!s || !move) continue;
  site(s).parts.add(ALIAS[move] || move);
}
for (const base of [P('frontend/public/pages'), P('scrollcraft/builds')]) {
  for (const s of fs.existsSync(base) ? fs.readdirSync(base) : []) {
    const html = read(path.join(base, s, 'index.html')); if (!html) continue;
    for (const x of partsIn(html)) if (x.part) for (const id of x.part.split(/\s+/)) { site(s).parts.add(id); if (x.id) site(s).sections.set(x.id, id); }
  }
}
// live sites' sections mapped by hand, without touching the approved pages (docs/parts/site-sections.tsv:
// site, section = its id or 1-based place in <main>, part, note)
for (const r of tsv(P('docs/parts/site-sections.tsv'))) if (r.site && r.part) for (const id of r.part.split(/\s+/)) { site(r.site).parts.add(id); site(r.site).sections.set(r.section, id); }
// judges: last site rating, and each section's score from the last judging that scored sections
// (judge-lessons.mjs --add logs them from a build's "Sections:" lines)
const rating = new Map(), lastSecs = new Map();
for (const l of read(P('docs/judge-notes.jsonl')).trim().split(/\r?\n/)) {
  try { const j = JSON.parse(l), s = SLUG.get(j.site) || j.site; if (j.rating) rating.set(s, j.rating); if (j.sections) lastSecs.set(s, j.sections); } catch { /* skip */ }
}
const sectionScore = new Map();   // part -> [{site, section, score}]
for (const [s, secs] of lastSecs) for (const [sec, score] of Object.entries(secs)) {
  const part = sites.get(s)?.sections.get(sec); if (!part) continue;
  (sectionScore.get(part) || sectionScore.set(part, []).get(part)).push({ site: s, section: sec, score });
}
let live = {}; try { live = JSON.parse(read(P('docs/parts/live.json'))); } catch { /* not read yet */ }
const L = live.sites || {};

const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const f2 = (n) => n == null ? '' : (Math.round(n * 100) / 100).toString();
const record = (p) => {
  const used = [...sites].filter(([, v]) => v.parts.has(p.id)).map(([s]) => s);
  const lv = used.map((s) => L[s]).filter(Boolean);
  const vis = lv.reduce((a, v) => a + v.visitors, 0), act = lv.reduce((a, v) => a + v.contact_taps + v.order_taps, 0);
  // taps inside this part's sections: data-part on the page, else the section mapped in site-sections.tsv
  const partTaps = used.reduce((a, s) => { const v = L[s]; if (!v) return a;
    const secs = sites.get(s).sections, bySec = Object.entries(v.taps_by_section || {}).filter(([k]) => secs.get(k) === p.id).reduce((x, [, n]) => x + n, 0);
    return a + (v.taps_by_part?.[p.id] || 0) + bySec; }, 0);
  // reach: page views that got this part onto the screen (mir-taps.js, from 7 Dec 2026), over the sites' page views
  // ponytail: a part on two sections of one page counts once per section; fine while a part is one section
  let seen = 0, views = 0;
  for (const s of used) { const R = L[s]?.reach; if (!R?.views) continue; views += R.views;
    const secs = sites.get(s).sections;
    seen += Math.min(R.views, (R.parts[p.id] || 0) + Object.entries(R.sections).filter(([k]) => secs.get(k) === p.id).reduce((x, [, n]) => x + n, 0)); }
  return { used, rating: mean(used.map((s) => rating.get(s)).filter(Boolean)), section: mean((sectionScore.get(p.id) || []).map((x) => x.score)),
    visitors: vis, actPer100: vis >= 20 ? 100 * act / vis : null, orders: lv.reduce((a, v) => a + v.orders, 0), partTaps,
    reach: views >= 20 ? Math.round(100 * seen / views) : null };
};

if (args[0] === '--part') {
  const p = byId.get(args[1]); if (!p) { console.error(`no part ${args[1]} in docs/parts/parts.tsv`); process.exit(1); }
  const r = record(p);
  console.log(`${p.id}: ${p.name} (${p.kind}, ${p.status}, fits ${p.fits})\n  ${p.what}\n  from: ${p.source}`);
  console.log(`  sites: ${r.used.join(', ') || 'none yet'}`);
  for (const s of r.used) console.log(`    ${s}: judge ${rating.get(s) ?? '-'}; ${L[s] ? `${L[s].visitors} visitors, ${L[s].contact_taps} contact taps, ${L[s].order_taps} order taps, ${L[s].orders} orders (${live.days} days)` : 'not live'}`);
  for (const x of sectionScore.get(p.id) || []) console.log(`    section ${x.site} #${x.section}: ${x.score}`);
  process.exit(0);
}

// the library page
const rows = parts.map((p) => ({ p, r: record(p) }));
// what visitors did first (acts per 100, from 20 visitors), then the judges, then reach
const tried = rows.filter((x) => x.r.used.length).sort((a, b) => (b.r.actPer100 ?? -1) - (a.r.actPer100 ?? -1) || (b.r.section ?? b.r.rating ?? 0) - (a.r.section ?? a.r.rating ?? 0) || b.r.visitors - a.r.visitors);
const ready = rows.filter((x) => !x.r.used.length && x.p.status === 'kit');
const ideas = rows.filter((x) => !x.r.used.length && x.p.status !== 'kit');
const out = [
  '# Parts library', '',
  'Written by `node scripts/parts.mjs` from docs/parts/parts.tsv, the sites\' `data-part` attributes, docs/inspo/our-moves.tsv,',
  'docs/parts/site-sections.tsv, the judges (docs/judge-notes.jsonl) and docs/parts/live.json (`scripts/parts-live.py`). Do not edit',
  'by hand: add or change a part in parts.tsv and run the script.', '',
  'How a build uses it (Tzvi, 5 Dec 2026, "each build gets faster and better than the last"): pick each section from the parts',
  'below, best record for this kind of business first, and give it `data-part="<id>"`; a new idea becomes a new row. After',
  'judging, `node scripts/judge-lessons.mjs --add <build>` and this script put its scores on its parts; a fault found once',
  'is fixed in the part (kit/pieces/ or the site it lives in), never only in one site.', '',
  `Live numbers: ${live.at ? `last ${live.days} days, read ${live.at}` : 'not read yet (scripts/parts-live.py)'}. "Acts per 100" is WhatsApp, phone, email and order taps per 100 visitors, shown from 20 visitors; "taps in it" is every tap made inside that part's own sections (sent since 6 Dec 2026); "reached" is the share of page views that scrolled to the part (from 20 page views, sent since 7 Dec 2026): a part few reach is a part to move up or a section above it to fix.`, '',
  `## Tried on our sites (${tried.length}), best first (acts per 100, then judges)`, '',
  '| part | kind | status | sites | section score | site rating | visitors | acts per 100 | taps in it | reached | orders |', '|---|---|---|---|---|---|---|---|---|---|---|',
  ...tried.map(({ p, r }) => `| **${p.id}** ${p.name} | ${p.kind} | ${p.status} | ${r.used.join(', ')} | ${f2(r.section)} | ${f2(r.rating)} | ${r.visitors || ''} | ${r.actPer100 == null ? '' : f2(r.actPer100)} | ${r.partTaps || ''} | ${r.reach == null ? '' : r.reach + '%'} | ${r.orders || ''} |`), '',
  `## In the kit, not on a site yet (${ready.length})`, '',
  ...ready.map(({ p }) => `- **${p.id}** (${p.kind}, ${p.fits}): ${p.what}`), '',
  `## Ideas, not built yet (${ideas.length}), most sources first`, '',
  ...ideas.sort((a, b) => b.p.source.split(';').length - a.p.source.split(';').length).map(({ p }) => `- **${p.id}** (${p.kind}, ${p.fits}; ${p.source.split(';').length} source${p.source.split(';').length > 1 ? 's' : ''}): ${p.what}`), '',
  '## Live sites', '',
  '| site | parts | visitors | contact taps | order taps | orders |', '|---|---|---|---|---|---|',
  ...Object.entries(L).sort((a, b) => b[1].visitors - a[1].visitors).map(([s, v]) => `| ${s} | ${[...(sites.get(s)?.parts || [])].join(', ')} | ${v.visitors} | ${v.contact_taps} | ${v.order_taps} | ${v.orders} |`), '',
];
fs.writeFileSync(P('docs/parts/README.md'), out.join('\n'));
// What the Super Admin "Site results" tab needs and the server cannot see (Railway has no git and no frontend folder):
// each live site's parts, its sections' parts, its judge rating and the days it was published (Tzvi, 6 Dec 2026).
  // No date of writing in it: it changes only when a site does, so the weekly refresh deploys the backend only then
{
  const { execFileSync } = await import('node:child_process');
  const live = {};
  // A shallow clone (every cloud session) has only recent commits, and its oldest one looks like it wrote every file,
  // so each site's publish history was cut to those days, with a false publish on the boundary day, and Site results
  // judged the wrong change. There: skip the boundary commits and keep the dates already written (audit, 6 Dec 2026)
  let cut = new Set(), before = {};
  try { cut = new Set(fs.readFileSync(path.resolve(ROOT, execFileSync('git', ['rev-parse', '--git-path', 'shallow'], { cwd: ROOT, encoding: 'utf8' }).trim()), 'utf8').split(/\s+/).filter(Boolean)); } catch { /* not shallow, or no git */ }
  if (cut.size) try { before = JSON.parse(fs.readFileSync(P('backend/data/site_parts.json'), 'utf8')).sites || {}; } catch { /* first run */ }
  for (const slug of fs.readdirSync(P('frontend/public/pages')).filter((s) => fs.existsSync(P('frontend/public/pages', s, 'index.html'))).sort()) {
    let dates = [];
    try { dates = execFileSync('git', ['log', '--format=%H %cs', '--', `frontend/public/pages/${slug}/index.html`], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').filter(Boolean).map((l) => l.split(' ')).filter(([h]) => !cut.has(h)).map(([, d]) => d); } catch { /* no git */ }
    const s = sites.get(slug);
    live[slug] = { parts: [...(s?.parts || [])], sections: Object.fromEntries(s?.sections || []), rating: rating.get(slug) ?? null,
      published: [...new Set([...(before[slug]?.published || []), ...dates])].sort() };
  }
  const names = Object.fromEntries(parts.map((p) => [p.id, p.name]));
  fs.writeFileSync(P('backend/data/site_parts.json'), JSON.stringify({ names, sites: live }, null, 1) + '\n');
}
console.log(`docs/parts/README.md: ${tried.length} parts tried on our sites, ${ready.length} in the kit unused, ${ideas.length} ideas`);
