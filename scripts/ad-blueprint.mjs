#!/usr/bin/env node
/**
 * Make ads from the rules, not check them afterwards (Tzvi, 5 Nov 2026: "make all rules the blueprint for making
 * ads so rules dont get skipped"). The same idea as scripts/blueprint.mjs for sites. The steps are in
 * docs/ad-rules-checklist.md; its header says how each mode is used.
 *
 * A line looks like:
 *   - [ ] A0.1 One job: ...
 *     plan: <what this ad does for this rule>, or "n/a: <why it has no such thing>"
 * Tick [x] once it is made. `auto` lines are filled in here and measured by check-ad-designs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { adJudged, adPicked } from './judges.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DIR = path.join(ROOT, 'docs', 'ads', 'blueprints');
// Made before the blueprint (5 Nov 2026): the auto lines still measure them, a blueprint is not asked for.
export const OLD_DESIGNS = new Set(['behind', 'phonepop', 'calling', 'notify', 'search', 'toggle', 'checklist', 'situation', 'mirror',
  'chat', 'post', 'versus', 'reasons', 'honest', 'moment', 'custom', 'phone', 'torn', 'clean', 'colour', 'bigwords', 'night', 'grid',
  'gallery', 'items', 'note', 'review', 'question', 'native', 'bgphoto', 'showcase', 'photo', 'call', 'beforeafter']);

function stages() {
  const out = [];
  for (const line of fs.readFileSync(path.join(ROOT, 'docs', 'ad-rules-checklist.md'), 'utf8').split(/\r?\n/)) {
    const h = /^##\s+([0-9]+)\.\s+(.*)$/.exec(line);
    if (h) { out.push({ n: Number(h[1]), name: h[2], items: [] }); continue; }
    const m = /^(A[0-9][0-9a-z]*\.[0-9]+)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(decide|auto:[a-z-]+)(?:\s+since:(\d{4}-\d{2}-\d{2}))?\s*$/.exec(line);
    if (m && out.length) out[out.length - 1].items.push({ id: m[1], rule: m[2], how: m[4], since: m[5] || null });
  }
  return out;
}

// [{ id, ticked, plan }] from a blueprint file
function read(file) {
  const out = new Map();
  let cur = null;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^- \[( |x)\] (A[0-9][0-9a-z]*\.[0-9]+)\b/.exec(line);
    if (m) { cur = { id: m[2], ticked: m[1] === 'x', plan: '' }; out.set(m[2], cur); continue; }
    const p = /^\s+plan:\s*(.*)$/.exec(line);
    if (p && cur) cur.plan = p[1].trim();
  }
  return out;
}
// Rules answered by a sheet that must exist (A9.6: every added copy of the product beside the real photo, 9 Nov 2026).
const SHEET_RULES = new Set(['A9.6']);
const FIT_RULES = new Set(['A3.9']);
const LOGO_RULES = new Set(['A4.6']);
const BRAND_RULES = new Set(['A27.1']);   // the site's BRAND.md, read before any picture (page rules 3ak.3, 22 Nov 2026)
const STRANGER_RULES = new Set(['A2.10']);
const HEADLINE_RULES = new Set(['A2.11']);
const SCORE_RULES = new Set(['A9.7', 'A10.7', 'A10.8']);
const LAYOUT_RULES = new Set(['A3.11']);
const KEEP_RULES = new Set(['A9.8']);
const INSPO_RULES = new Set(['A9g.11']);   // references opened, and a Pinterest search saved for this ad (Tzvi, 24 Nov 2026)
const KIND_RULES = new Set(['A9.9']);      // beside top posters of its own subject, seven numbered yes/no (Tzvi, 25 Nov 2026)
const PLATE_RULES = new Set(['A3.13']);    // the picture made around our own typed word: the plate picture exists (Tzvi, 25 Nov 2026)
const CHAT_RULES = new Set(['A8.10']);     // whole in a WhatsApp chat: the chat-view sheet exists (Tzvi, 25 Nov 2026)
const BAR_RULES = new Set(['A3.16']);      // the layout beside same-subject posters before paying: that sheet exists (Tzvi, 26 Nov 2026)
const LIB = path.join(ROOT, 'docs', 'inspo', 'pinterest-ads-2026-11-02');
let libCodes = null;
function libraryCodes() {
  if (libCodes) return libCodes;
  libCodes = new Set();
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) walk(path.join(d, e.name)); else { const m = /^([0-9a-f]{6})[0-9a-f]*\.(?:jpg|jpeg|png|webp)$/i.exec(e.name); if (m) libCodes.add(m[1].toLowerCase()); } } };
  try { walk(LIB); } catch { /* no library */ }
  return libCodes;
}
const SENT_ANYWAY = /sent as it is:\s*tzvi,\s*\d/i;
const blank = (plan) => !plan || /^(\.\.\.|todo|tbd)$/i.test(plan);

function problems(name, upTo, finished) {
  const file = path.join(DIR, `${name}.md`);
  if (!fs.existsSync(file)) return [`no blueprint: run node scripts/ad-blueprint.mjs ${name}`];
  const got = read(file);
  const out = [];
  for (const s of stages()) {
    if (s.n > upTo) continue;
    for (const it of s.items) {
      const g = got.get(it.id);
      // A rule with a start date spares blueprints written before it: they have no such line (new-rules-spare-made-sites).
      if (!g && it.since) continue;
      if (!g) { out.push(`${it.id}: missing (rule added since? re-run node scripts/ad-blueprint.mjs ${name})`); continue; }
      if (blank(g.plan)) { out.push(`stage ${s.n}, ${it.id}: no answer. ${it.rule}`); continue; }
      // A sheet rule's answer is a picture someone looked at, not a sentence: the file it names must exist.
      // A fit rule's answer says the picture was laid with the tool that refuses to shrink it (A3.9, 10 Nov 2026).
      // The headline test is written as what a stranger takes from it, not as "clear" (A2.10, 10 Nov 2026).
      // Five numbered headlines and the chosen one, never a single line graded by its writer (A2.11, 10 Nov 2026).
      // Only a 5 is shown, judged beside the library's 5s of its kind (A9.7, 10 Nov 2026).
      if (SCORE_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const sheet = [...g.plan.matchAll(/([\w./-]+\.(?:jpg|jpeg|png))/gi)].map((x) => x[1]).some((f) => fs.existsSync(path.resolve(ROOT, f)));
        const sc = /score:\s*(\d(?:\.\d)?)/i.exec(g.plan);
        if (!sheet) out.push(`stage ${s.n}, ${it.id}: name the sheet from scripts/ad-vs-library.py`);
        if (!sc) out.push(`stage ${s.n}, ${it.id}: write "Score: N" on the library's 1 to 5 scale`);
        // Tzvi can send a lower score himself; the answer then says so, and --note puts it in the commit (16 Nov 2026).
        else if (Number(sc[1]) < 5 && !SENT_ANYWAY.test(g.plan)) out.push(`stage ${s.n}, ${it.id}: scored ${sc[1]}; under 5 goes back to stage 1, not to anyone's phone`);
        // A29.4 (28 Nov 2026): a blueprint that has the A29.4 line takes its score from judges who did not make the ad.
        if (sc && got.has('A29.4') && !/^n\/a:/i.test(got.get('A29.4').plan || '')) {
          const jf = path.join(ROOT, 'docs', 'ads', 'gen', name, 'judges.md');
          const j = fs.existsSync(jf) ? adJudged(fs.readFileSync(jf, 'utf8'), it.id) : { why: `no docs/ads/gen/${name}/judges.md (two fresh judges, node scripts/judges.mjs --ad-brief)` };
          if (j.why) out.push(`stage ${s.n}, ${it.id}: ${j.why}`);
          else if (Number(sc[1]) > j.median) out.push(`stage ${s.n}, ${it.id}: "Score: ${sc[1]}" is above the judges' median ${j.median}; write their score`);
        }
      }
      if (HEADLINE_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const n = new Set([...g.plan.matchAll(/(?:^|\s)([1-9])\)/g)].map((x) => x[1])).size;
        if (n < 5 || !/chosen:\s*\d/i.test(g.plan)) out.push(`stage ${s.n}, ${it.id}: write five numbered headlines 1) to 5), strike each failing one with its reason, and "Chosen: N" (found ${n} numbered)`);
        // A29.4 (28 Nov 2026): fresh judges pick from the survivors, unless Tzvi picked it himself ("Tzvi: N").
        const ch = /chosen:\s*(\d+)/i.exec(g.plan);
        // His own pick counts only when it names the same headline as "Chosen" ("Tzvi: 3", "Tzvi picked headline 3").
        const tz = /tzvi(?:\s+(?:picked|chose))?\s*:?\s*(?:headline\s*)?(\d+)/i.exec(g.plan);
        if (ch && tz && tz[1] !== ch[1]) out.push(`stage ${s.n}, ${it.id}: "Tzvi: ${tz[1]}" and "Chosen: ${ch[1]}" name different headlines`);
        if (ch && got.has('A29.4') && !/^n\/a:/i.test(got.get('A29.4').plan || '') && !(tz && tz[1] === ch[1])) {
          const jf = path.join(ROOT, 'docs', 'ads', 'gen', name, 'judges.md');
          const j = fs.existsSync(jf) ? adPicked(fs.readFileSync(jf, 'utf8')) : { why: `no docs/ads/gen/${name}/judges.md (two fresh judges pick the headline, node scripts/judges.mjs --headline-brief)` };
          if (j.why) out.push(`stage ${s.n}, ${it.id}: ${j.why}`);
          else if (!j.best.includes(Number(ch[1]))) out.push(`stage ${s.n}, ${it.id}: "Chosen: ${ch[1]}" but the judges picked ${j.picks.join(', ')}; build their pick (or Tzvi's)`);
        }
      }
      if (STRANGER_RULES.has(it.id) && !/^n\/a:/i.test(g.plan) && !/a stranger reads:/i.test(g.plan)) out.push(`stage ${s.n}, ${it.id}: write "A stranger reads:" and what someone who never heard of the business takes from the headline alone`);
      // The layout picture exists before the picture is paid for, and the gen script uses it (A3.11, 10 Nov 2026).
      if (LAYOUT_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const pics = [...g.plan.matchAll(/([\w./-]*layout[\w.-]*\.png)/gi)].map((x) => x[1]);
        if (!pics.some((f) => fs.existsSync(path.resolve(ROOT, f)))) out.push(`stage ${s.n}, ${it.id}: draw the layout with scripts/ad-layout-sketch.py and name the picture (docs/ads/gen/${name}/layout.png)`);
        const gen = path.join(ROOT, 'docs', 'ads', 'gen', name, 'gen.py');
        if (finished && fs.existsSync(gen) && !/layout/.test(fs.readFileSync(gen, 'utf8'))) out.push(`stage ${s.n}, ${it.id}: docs/ads/gen/${name}/gen.py does not give the model the layout picture`);
      }
      // The page or script that draws a hand-made ad is kept beside it (A9.8, 16 Nov 2026).
      if (KEEP_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const kept = [...g.plan.matchAll(/(docs\/ads\/gen\/[\w./-]+\.(?:html|py|mjs|js))/gi)].map((x) => x[1]);
        if (!kept.some((p) => fs.existsSync(path.resolve(ROOT, p)))) out.push(`stage ${s.n}, ${it.id}: name the page or script that draws it, kept in docs/ads/gen/${name}/`);
      }
      // A9g.11: a saved search folder under docs/inspo/ with its README, and five library ads named by their codes.
      if (INSPO_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const dirs = [...g.plan.matchAll(/(docs\/inspo\/[\w.-]+)/g)].map((x) => x[1]).filter((d) => !d.endsWith('pinterest-ads-2026-11-02'));
        if (!dirs.some((d) => fs.existsSync(path.join(ROOT, d, 'README.md')))) out.push(`stage ${s.n}, ${it.id}: name the Pinterest search saved for this ad, a docs/inspo/<folder> with a README.md`);
        const codes = new Set([...g.plan.matchAll(/\b([0-9a-f]{6})\b/gi)].map((x) => x[1].toLowerCase()).filter((c) => libraryCodes().has(c)));
        if (codes.size < 5) out.push(`stage ${s.n}, ${it.id}: name five library ads opened at full size by their codes (found ${codes.size} in docs/inspo/pinterest-ads-2026-11-02)`);
      }
      // A29.5 (29 Nov 2026): two real product videos named by their productvideoexamples.com links.
      if (it.id === 'A29.5' && !/^(?:n\/a|none fits):/i.test(g.plan)) {
        const links = new Set([...g.plan.matchAll(/productvideoexamples\.com\/[^\s),;]+/gi)].map((x) => x[0].toLowerCase().replace(/\/$/, '')));
        if (links.size < 2) out.push(`stage ${s.n}, ${it.id}: name two product videos by their productvideoexamples.com links (found ${links.size}), "none fits: <why>", or n/a: a still or a maker design`);
      }
      // A9.9: a sheet beside same-subject posters that exists, five numbered answers, and any "no" says it was remade.
      if (KIND_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const sheet = [...g.plan.matchAll(/([\w./-]+\.(?:jpg|jpeg|png))/gi)].map((x) => x[1]).some((f) => fs.existsSync(path.resolve(ROOT, f)));
        if (!sheet) out.push(`stage ${s.n}, ${it.id}: name the sheet from python scripts/ad_vs_pros.py <sheet.jpg> <ad.jpg> --refs <pin>,<pin>,<pin>`);
        const n = new Set([...g.plan.matchAll(/(?:^|\s)([1-7])\)/g)].map((x) => x[1])).size;
        if (n < 7) out.push(`stage ${s.n}, ${it.id}: answer the seven questions as 1) to 7) (found ${n})`);
        if (/(?:^|\s)[1-7]\)\s*no\b/i.test(g.plan) && !/remade/i.test(g.plan) && !SENT_ANYWAY.test(g.plan)) out.push(`stage ${s.n}, ${it.id}: a "no" goes back to be remade; say what changed ("remade: ...")`);
      }
      // A3.16: the layout was set beside same-subject posters before paying, so that sheet exists. Stage 3 must pass
      // before the ad gate lets a paid picture through, so this always comes first.
      if (BAR_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const sheets = [...g.plan.matchAll(/([\w./-]+\.(?:jpg|jpeg|png))/gi)].map((x) => x[1]).filter((f) => !/layout[\w.-]*\.png$/i.test(f));
        if (!sheets.some((f) => fs.existsSync(path.resolve(ROOT, f)))) out.push(`stage ${s.n}, ${it.id}: name the sheet from python scripts/ad_vs_pros.py <sheet.jpg> <layout.png> --refs <pin>,<pin>,<pin> (the layout beside the posters), or n/a: nothing generated`);
      }
      // A8.10: the story was looked at as a WhatsApp chat shows it, so the sheet from ad-chat-view.py exists.
      if (CHAT_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const sheets = [...g.plan.matchAll(/([\w./-]+\.(?:jpg|jpeg|png))/gi)].map((x) => x[1]);
        if (!sheets.some((f) => fs.existsSync(path.resolve(ROOT, f)))) out.push(`stage ${s.n}, ${it.id}: name the sheet from python scripts/ad-chat-view.py <ad.jpg> <sheet.jpg>, or n/a: not a story`);
      }
      // A3.13: the picture was made around our own typed word, so the plate picture given to the model exists.
      if (PLATE_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const pics = [...g.plan.matchAll(/([\w./-]+\.png)/gi)].map((x) => x[1]);
        if (!pics.some((f) => fs.existsSync(path.resolve(ROOT, f)))) out.push(`stage ${s.n}, ${it.id}: name the plate picture given to the model (ad.html?plate=1, saved as docs/ads/gen/${name}/plate.png), or n/a: nothing crosses the words`);
      }
      if (FIT_RULES.has(it.id) && !/^n\/a:/i.test(g.plan) && !/ad-fit-picture/.test(g.plan)) out.push(`stage ${s.n}, ${it.id}: name scripts/ad-fit-picture.py, the way the picture was laid on the ad, or n/a`);
      // A design's blueprint says how the maker places every business's logo ("built by ..."), not one file.
      if (LOGO_RULES.has(it.id) && !/^(n\/a: no logo|built by )/i.test(g.plan)) {
        const files = [...g.plan.matchAll(/([\w./-]+\.(?:jpg|jpeg|png|webp|svg))/gi)].map((x) => x[1]);
        if (!files.some((f) => fs.existsSync(path.resolve(ROOT, f)))) out.push(`stage ${s.n}, ${it.id}: name the business's logo file on the ad (none of ${files.length ? files.join(', ') : 'no file'} exists), or "n/a: no logo"`);
      }
      // the site's brand carried into its ads: the answer names the site's BRAND.md, and that file exists
      if (BRAND_RULES.has(it.id) && !/^(n\/a: no custom site|built by )/i.test(g.plan)) {
        const files = [...g.plan.matchAll(/([\w./-]*BRAND\.md)/g)].map((x) => x[1]);
        if (!files.some((f) => fs.existsSync(path.resolve(ROOT, f)))) out.push(`stage ${s.n}, ${it.id}: name the site's BRAND.md (scrollcraft/builds/<folder>/BRAND.md) and what this ad takes from it, or "n/a: no custom site"`);
      }
      if (SHEET_RULES.has(it.id) && !/^n\/a:/i.test(g.plan)) {
        const files = [...g.plan.matchAll(/([\w./-]+\.(?:jpg|jpeg|png|webp))/gi)].map((x) => x[1]);
        if (!files.some((f) => fs.existsSync(path.resolve(ROOT, f)))) out.push(`stage ${s.n}, ${it.id}: name the sheet file it was checked on (none of ${files.length ? files.join(', ') : 'no file'} exists)`);
      }
      else if (finished && !g.ticked && !/^n\/a:/i.test(g.plan)) out.push(`stage ${s.n}, ${it.id}: not ticked`);
    }
  }
  return out;
}

// Ad rules a shared part already builds (docs/rules-as-blueprint/ad-rules.json, status "built"; Tzvi 12 Nov 2026: the
// ad builder works like the page builder, built from the rules instead of made, checked and redone). A design in the
// app (design-<key>) gets every rule AdMaker, AdStudio or sharpCanvas builds; a hand-made ad gets those of the scripts
// its docs/ads/gen/<name>/ folder runs. They are ticked with the part as the plan; the sheet checks below still apply.
function builtByParts(name) {
  const out = new Map();
  let reg = [];
  try { reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'rules-as-blueprint', 'ad-rules.json'), 'utf8')).rules || []; } catch { return out; }
  let gen = '';
  try { const g = path.join(ROOT, 'docs', 'ads', 'gen', name); for (const f of fs.readdirSync(g)) if (/\.(py|mjs|js|sh)$/.test(f)) gen += fs.readFileSync(path.join(g, f), 'utf8'); } catch { /* no gen folder */ }
  const inApp = name.startsWith('design-');
  for (const r of reg) {
    if (r.status !== 'built' || !r.built_by) continue;
    const by = r.built_by.split(/;\s*to build:/)[0];
    const scripts = [...by.matchAll(/(ad-[a-z-]+\.py|ad-[a-z-]+\.mjs)/g)].map((m) => m[1]);
    const app = /\b(AdMaker|AdStudio|sharpCanvas)\b/.test(by);
    const ok = (app && inApp) || (scripts.length && scripts.every((s) => gen.includes(s)));
    if (ok) out.set(r.id, `built by ${by.trim()}; confirm: ${r.confirmed_by || 'look once'}`);
  }
  return out;
}

function write(name) {
  const file = path.join(DIR, `${name}.md`);
  const old = fs.existsSync(file) ? read(file) : new Map();
  for (const [id, plan] of builtByParts(name)) { const g = old.get(id); if (!g || blank(g.plan)) old.set(id, { id, ticked: true, plan }); }
  const lines = [`# Ad blueprint: ${name}`, '', 'Every ad rule, in making order (docs/ad-rules-checklist.md). Answer a stage before making it; tick [x] once made.', ''];
  for (const s of stages()) {
    lines.push(`## ${s.n}. ${s.name}`, '');
    for (const it of s.items) {
      const g = old.get(it.id);
      const auto = it.how.startsWith('auto:');
      lines.push(`- [${g?.ticked ? 'x' : ' '}] ${it.id} ${it.rule}`);
      lines.push(`  plan: ${g?.plan || (auto ? `measured by check-ad-designs (${it.how.slice(5)})` : '...')}`);
    }
    lines.push('');
  }
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(file, lines.join('\n'));
  console.log(`wrote ${path.relative(ROOT, file)}`);
}

// Every design key in the two ad areas: the gallery rows of AdMaker.jsx and DESIGNS in AdStudio.jsx.
function designKeys() {
  const maker = fs.readFileSync(path.join(ROOT, 'frontend/src/components/dashboard/AdMaker.jsx'), 'utf8');
  const studio = fs.readFileSync(path.join(ROOT, 'frontend/src/components/admin/AdStudio.jsx'), 'utf8');
  // The gallery rows sit four spaces in. Any indent used to count, so the options tabs (['look', t('ads.tabLook', ...)],
  // 23 Nov 2026) read as three new designs; the same 36 designs match either way.
  const keys = new Set([...maker.matchAll(/^ {4}\['([a-z]+)', t\('ads\.[A-Za-z]+', '[^']*'\), /gm)].map((m) => m[1]));
  const d = /export const DESIGNS = \[([^\]]*)\]/.exec(studio);
  for (const m of (d ? d[1] : '').matchAll(/'([a-z]+)'/g)) keys.add(m[1]);
  return [...keys];
}

const args = process.argv.slice(2);
const rest = args.filter((a) => !a.startsWith('--'));
if (args.includes('--designs')) {
  const bad = [];
  for (const k of designKeys()) {
    if (OLD_DESIGNS.has(k)) continue;
    const p = problems(`design-${k}`, Infinity, true);
    if (p.length) bad.push(`design "${k}": ${p.length} step(s) open in docs/ads/blueprints/design-${k}.md, first: ${p[0]}`);
  }
  if (bad.length) { console.error(`A new ad design needs its blueprint finished first:\n${bad.join('\n')}`); process.exit(1); }
  console.log(`ad designs: ${designKeys().length} checked, all new ones have a finished blueprint`);
} else if (args.includes('--check') || args.includes('--done')) {
  const done = args.includes('--done');
  const p = problems(rest[0], done ? Infinity : Number(rest[1]), done);
  if (p.length) { console.error(`${rest[0]}: ${p.length} step(s) open:\n${p.join('\n')}`); process.exit(1); }
  console.log(`${rest[0]}: ${done ? 'every step done' : `stages 1 to ${rest[1]} answered`}`);
} else if (args.includes('--note')) {
  // The line that goes in the ad's commit message (A10.6): its library score, and who sent it under 5.
  const g = fs.existsSync(path.join(DIR, `${rest[0]}.md`)) ? read(path.join(DIR, `${rest[0]}.md`)).get('A9.7') : null;
  const sc = g && /score:\s*(\d(?:\.\d)?)/i.exec(g.plan);
  if (!sc) { console.error(`${rest[0]}: no "Score: N" in A9.7`); process.exit(1); }
  const sent = SENT_ANYWAY.exec(g.plan) && /sent as it is:\s*([^.;]*)/i.exec(g.plan)[1].trim();
  console.log(`Library score ${sc[1]} (A9.7)${Number(sc[1]) < 5 ? `, sent as it is: ${sent || 'NOT approved'}` : ''}`);
} else if (rest[0] && /^[a-z0-9-]+$/.test(rest[0])) {
  write(rest[0]);
} else {
  console.error('usage: node scripts/ad-blueprint.mjs <name> | --check <name> <stage> | --done <name> | --note <name> | --designs');
  process.exit(2);
}
