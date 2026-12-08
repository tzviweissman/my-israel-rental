#!/usr/bin/env node
/**
 * What the judges keep asking for, learned from every site we build (Tzvi, 29 Nov 2026: "let's be self improving and
 * learn what makes websites great so each time we require less and less remakes", rules 3aj.32 to 3aj.34). Every site
 * sat at 3.5 for three to eight rounds on the same few notes (cards in rows, dim photos, a small signature); a plan
 * that answers them before it is built skips those rounds.
 *
 *   node scripts/judge-lessons.mjs --add <build-folder>   log every judging in its gen/board/judged.md and review.md
 *                                                         to docs/judge-notes.jsonl (again replaces), then rewrite the
 *                                                         playbook; run at the end of every build (phase 9)
 *   node scripts/judge-lessons.mjs                        rewrite docs/judge-lessons.md from the log
 *   node scripts/judge-lessons.mjs --brief-plan           the judge brief for a page plan (3aj.32): the usual brief plus
 *                                                         the playbook's top lessons
 *   node scripts/judge-lessons.mjs --top                  the top lessons, for the ideas writer and CONCEPT.md
 *
 * docs/judge-themes.json is the hand-kept list of themes: an id, the instruction that answers it, and the words that
 * recognise it in a judge's notes. A note that matches none is listed under "Not yet a theme" in the playbook: file
 * it under a theme or add one, so the list keeps growing with what the judges say.
 */
import fs from 'node:fs';
import path from 'node:path';
import { JUDGE_BRIEF, forecastOf, forecastPairs, parseGaps } from './judges.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const LOG = path.join(ROOT, 'docs', 'judge-notes.jsonl'), OUT = path.join(ROOT, 'docs', 'judge-lessons.md');
export const TOP = 8;
export const themes = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'judge-themes.json'), 'utf8'));
const readLog = () => fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const hits = (t, text) => t.words.some((w) => new RegExp(w, 'i').test(text));

// "Judge 1: ..." and Boxed Israel's "- A Judge 1: ..." (one line per screen and judge)
const JUDGE = /^[-*\s]*(?:[A-Z]\s+)?Judge\s*\d*\s*:(.*)$/gim, JUDGE_LINE = /^[-*\s]*(?:[A-Z]\s+)?Judge\s*\d*\s*:/i;
// one record per judging: a "## " part holding Judge lines
export function parseJudgings(text, site, file) {
  const out = [];
  for (const part of text.replace(/\r\n/g, '\n').split(/^## /m).slice(1)) {
    const heading = part.split('\n')[0].trim();
    const judges = [...part.matchAll(JUDGE)].map((m) => [...m[1].matchAll(/(\d(?:\.\d+)?)/g)].map((x) => Number(x[1])).filter((n) => n >= 1 && n <= 5));
    if (!judges.some((j) => j.length >= 5) || /calibration/i.test(heading)) continue;   // calibration scores the references
    // the judges' own number: "Rating: 4.13/5 (judges 3.78)" since the stretch (8 Dec 2026), "Rating: 3.78/5" before it
    const all = judges.flat(), r = /^Rating:.*?\(judges\s+(\d(?:\.\d+)?)\)/im.exec(part) || /^Rating:\s*(\d(?:\.\d+)?)\s*\/\s*5/im.exec(part);
    const kind = /grey|page plan|plan on paper/i.test(heading) ? 'plan' : /paper/i.test(heading) ? 'paper'
      : file === 'review.md' || /site|built/i.test(heading) ? 'built' : 'first';
    const notes = part.split('\n').slice(1).filter((l) => !JUDGE_LINE.test(l) && !/^Rating\s*:/i.test(l)).join('\n').trim().slice(0, 2000);
    // each section's score ("Sections: menu 3.5, special 3.25/3.5"), the mean of its judges, for the parts library
    // (scripts/parts.mjs gives it to the part that section is; Tzvi, 5 Dec 2026)
    const secs = {};
    for (const m of part.matchAll(/^Sections\s*\d*\s*:(.*)$/gim)) for (const x of m[1].matchAll(/([a-z][\w-]*)\s+(\d(?:\.\d+)?)(?:\/(\d(?:\.\d+)?))?/gi)) (secs[x[1]] ||= []).push(...[x[2], x[3]].filter(Boolean).map(Number));
    const sections = Object.fromEntries(Object.entries(secs).map(([k, v]) => [k, Math.round(v.reduce((p, q) => p + q, 0) / v.length * 100) / 100]));
    // the judges' own forecast of the built site, uncorrected, and the changes it was promised for (Tzvi, 8 Dec 2026)
    const fc = forecastOf(part, 0, 'none'), gaps = parseGaps(part).gaps.map((g) => g.change).filter(Boolean);
    out.push({ site, file, heading, kind, rating: r ? Number(r[1]) : Math.round(all.reduce((a, b) => a + b, 0) / all.length * 100) / 100, notes, ...(Object.keys(sections).length ? { sections } : {}),
      ...(fc ? { forecast: fc.raw, gaps } : {}) });
  }
  return out;
}

export function add(dir) {
  const site = path.basename(path.resolve(dir));
  const files = ['gen/board/judged.md', 'review.md'].filter((f) => fs.existsSync(path.join(dir, f)));
  const found = files.flatMap((f) => parseJudgings(fs.readFileSync(path.join(dir, f), 'utf8'), site, path.basename(f)));
  // only the files this copy has are re-read: a copy without the site's judged.md (another worktree has it) keeps its
  // rows (8 Dec 2026: a run on Clean Plus from a copy with only review.md dropped its four first-screen judgings)
  const here = new Set(files.map((f) => path.basename(f)));
  const keep = readLog().filter((r) => r.site !== site || !here.has(r.file));
  fs.writeFileSync(LOG, [...keep, ...found].map((r) => JSON.stringify(r)).join('\n') + '\n');
  return found.length;
}

// the themes, most raised first; reads only (check-concept asks here during a commit)
export function rank() {
  const log = readLog(), sites = [...new Set(log.map((r) => r.site))];
  return themes().map((t) => {
    const on = log.filter((r) => hits(t, r.notes));
    // when a theme stops being raised on a site, how the rating moved between those two judgings of the same kind
    const moved = [];
    for (const s of sites) {
      const rs = log.filter((r) => r.site === s);
      for (let i = 0; i + 1 < rs.length; i++) if (hits(t, rs[i].notes) && !hits(t, rs[i + 1].notes) && rs[i].kind === rs[i + 1].kind) moved.push(rs[i + 1].rating - rs[i].rating);
    }
    return { t, n: on.length, sites: [...new Set(on.map((r) => r.site))], moved };
  }).sort((a, b) => b.n - a.n || b.sites.length - a.sites.length);
}

export function write() {
  const log = readLog(), th = themes(), sites = [...new Set(log.map((r) => r.site))], rows = rank();
  const avg = (v) => v.length ? `${v.reduce((a, b) => a + b, 0) / v.length >= 0 ? '+' : ''}${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)} over ${v.length}` : 'not yet answered';
  const site = sites.map((s) => {
    const rs = log.filter((r) => r.site === s), of = (k) => rs.filter((r) => r.kind === k).map((r) => r.rating);
    const f = (v) => v.length ? (v.length > 1 ? `${v[0]} to ${v[v.length - 1]}` : `${v[0]}`) : '-';
    return `| ${s} | ${rs.length} | ${f(of('paper'))} | ${f(of('first'))} | ${f(of('plan'))} | ${f(of('built'))} |`;
  });
  const loose = log.filter((r) => r.notes.length > 60 && !th.some((t) => hits(t, r.notes))).map((r) => `- ${r.site}, ${r.heading}: ${r.notes.replace(/\s+/g, ' ').slice(0, 220)}`);
  fs.writeFileSync(OUT, `# What the judges keep asking for

Written by \`node scripts/judge-lessons.mjs\` from docs/judge-notes.jsonl (every judging of every site, added with
\`--add <build>\` at the end of each build) and docs/judge-themes.json (the themes and the words that find them). Do not
edit by hand: change the themes file and run the script. Rules 3aj.32 to 3aj.34.

## The playbook, most asked first

The top ${TOP} go to the ideas writer, the page-plan judges (\`--brief-plan\`) and CONCEPT.md's \`- lesson <id>:\` lines.
"When answered" is how the rating moved at the next judging once the judges stopped raising it.

A lesson marked **weak** was answered three or more times and lifted the rating by under 0.1 on average: another
check or gate for it will not help either. Answer it with a planned scene (3at.1) or a section from the library
(3at.2), and propose a new rule only for a lesson that is not weak (3at.3).

${rows.map((r, i) => `${i + 1}. **${r.t.id}**${weak(r) ? ' (weak)' : ''}: ${r.t.rule}\n   Raised in ${r.n} judgings on ${r.sites.length} sites (${r.sites.join(', ') || 'none yet'}); when answered: ${avg(r.moved)}.`).join('\n')}

## Each site: ratings by stage

Paper is ideas on paper, first is the first screens, plan is the page plan, built is the built site. A falling gap
between paper and built means the early judging is learning to predict the finished site.

| Site | Judgings | Paper | First screens | Plan | Built |
|---|---|---|---|---|---|
${site.join('\n')}

## How close the forecasts came

Each judging's \`Forecast:\` line (the score the judges promise once their gaps are done, or for a plan, once it is
built as drawn) against the next built judging of the same site. judges.mjs adds the mean miss of the newest eight of
a kind to every new forecast of that kind once three are known. A miss below zero means the judges promised too much;
the changes of the worst misses are the kind of change that looks better in words than on the screen.

${forecastTable(log)}

## Not yet a theme

Notes that match no theme. File each under a theme (add its words) or add a theme to docs/judge-themes.json.

${loose.length ? loose.join('\n') : 'None.'}
`);
  return rows;
}

export function forecastTable(log) {
  const pairs = forecastPairs(log);
  if (!pairs.length) return 'None yet: the first forecasts were asked on 8 Dec 2026.';
  const kinds = [...new Set(pairs.map((p) => p.kind))].map((k) => { const v = pairs.filter((p) => p.kind === k).map((p) => p.judged - p.forecast);
    return `| ${k} | ${v.length} | ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)} | ${Math.max(...v.map(Math.abs)).toFixed(2)} |`; });
  const worst = [...pairs].sort((a, b) => (a.judged - a.forecast) - (b.judged - b.forecast)).slice(0, 3)
    .map((p) => `- ${p.site}, ${p.heading.slice(0, 80)}: forecast ${p.forecast}, judged ${p.judged}${p.gaps.length ? `; promised for: ${p.gaps.slice(0, 3).map((g) => g.slice(0, 90)).join(' / ')}` : ''}`);
  // which kinds of change keep their promise (Tzvi, 8 Dec 2026, "Do all 4"): each theme's mean miss over the forecasts
  // whose gaps asked for it. Read it once ten forecasts are known; then the plan writer leads with the themes that lift
  // as promised, and a theme that keeps falling short is answered another way (3at.1, 3at.2)
  const byTheme = themes().map((t) => { const v = pairs.filter((p) => p.gaps.some((g) => hits(t, g))).map((p) => p.judged - p.forecast);
    return v.length ? [t.id, v.length, v.reduce((a, b) => a + b, 0) / v.length] : null; }).filter(Boolean).sort((a, b) => b[2] - a[2]);
  const promise = `\n\nWhich kinds of change keep their promise (${pairs.length < 10 ? `${pairs.length} of 10 forecasts known: not yet to be trusted` : 'best first'}):\n\n`
    + (byTheme.length ? `| Change asked for | Forecasts | Mean miss |\n|---|---|---|\n${byTheme.map(([id, n, m]) => `| ${id} | ${n} | ${m >= 0 ? '+' : ''}${m.toFixed(2)} |`).join('\n')}` : 'No forecast gap matches a theme yet.');
  return `| Forecast of | Known | Mean miss | Largest miss |
|---|---|---|---|
${kinds.join('\n')}

The furthest off:
${worst.join('\n')}${promise}`;
}

export const top = () => rank().slice(0, TOP).map((r) => r.t);
// answered three or more times and the rating barely moved: rules for it are not working (3at.3)
export const weak = (r) => r.moved.length >= 3 && r.moved.reduce((a, b) => a + b, 0) / r.moved.length < 0.1;

const self = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (self) {
  const a = process.argv.slice(2);
  if (a[0] === '--add') {
    if (!a[1] || !fs.existsSync(a[1])) { console.error('usage: node scripts/judge-lessons.mjs --add <build-folder>'); process.exit(2); }
    const site = path.basename(path.resolve(a[1]));
    console.log(`${site}: ${add(a[1])} judgings logged`);
    // each of this site's note lines no theme recognises, so it is sorted the same day (Tzvi, 29 Nov 2026: Clean
    // Plus's "widget" and "empty room" matched nothing until added by hand)
    const th = themes(), lines = [...new Set(readLog().filter((r) => r.site === site)
      .flatMap((r) => r.notes.replace(/\n(?![-*]\s|[A-Z])/g, ' ').split(/\n|(?<=[.!?])\s+(?=[A-Z])/))
      .map((l) => l.replace(/^[-*\s]+/, '').trim())
      // the builder's own lines (what changed, what the judges were given) are not judges' notes
      .filter((l) => l.length > 40 && !/^(Remember|Rated|Decision|Two fresh|One fresh|Changed|Fixed|After|Judge \d+ saw|The first|A new|The opening)\b/i.test(l)
        && !/credits?\)|\bfixed\b|pushed|not counted/i.test(l) && !th.some((t) => hits(t, l))))];
    if (lines.length) console.log(`\n${lines.length} note lines match no theme: add their words to a theme in docs/judge-themes.json, or a new theme, then run again:\n`
      + lines.slice(0, 25).map((l) => `- ${l.slice(0, 200)}`).join('\n') + (lines.length > 25 ? `\n(and ${lines.length - 25} more)` : ''));
  }
  if (a[0] === '--brief-plan') {
    console.log(`${JUDGE_BRIEF}

This is a PLAN, judged before the site is built: each section is a rough layout with the owner's real photos where they
will be used (grey only for pictures still to be made). Score it as if it were built as drawn. A moment that moves is
given as three pictures side by side, its start, its midpoint and its end (scripts/moment-frames.mjs): judge the motion from
those, and say so if a moment has no such picture, because then it cannot be judged. Our past judges asked for
these most often. Your Forecast line here is the score the FINISHED site will get once it is built as drawn with your
gaps done; it is held against the built site's judging, so a plan is built only once it forecasts 4 or more.
The carrier (the product that goes down the page) is the show on the best sites: each section's "from" line says what it
does there ("does:"), its size ("size: S|M|L|XL") and the giant word it meets ("word:"). Add one line exactly
"Carrier: <section> N, <section> N, ..." scoring each section's carrier moment on the same 1 to 5 scale (would a visitor
notice a new moment, or the same object moved along?), and one line "Weakest carrier: <section> | change: <a stronger
action for the carrier there>".
After your bullets, add one line per section: "<section>: misses <lesson ids>" or "<section>: ok".
${top().map((t) => `- ${t.id}: ${t.rule}`).join('\n')}`);
  } else if (a[0] === '--top') {
    for (const t of top()) console.log(`- lesson ${t.id}: ${t.rule}`);
  } else {
    const rows = write();
    console.log(`wrote ${path.relative(ROOT, OUT)}: ${rows.length} themes from ${readLog().length} judgings`);
  }
}
