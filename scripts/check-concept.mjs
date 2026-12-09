#!/usr/bin/env node
/**
 * The concept gate (Tzvi, 19 Oct 2026: "we need originality like this in our
 * pages, you need to use our inspo sources better, why are you making bland
 * websites and not following our rules"). Rules alone did not stop bland
 * pages: the builder read them and graded its own work as passing. This makes
 * the steps that produce originality a file the publish step checks.
 *
 * A build folder must hold CONCEPT.md with:
 *
 *   ## Ideas
 *   - three or more opening ideas, each citing an effect from our inspo
 *     library by its picture, e.g. (docs/inspo/awwwards-food-2026-10-18/crav-burgers-2-burger-inside-title.webp);
 *     every cited picture must exist
 *   - one idea from the business's OWN words or world, marked "Own:"
 *     (The Whipped Cup: "your cup, your cloud" became a walk on the clouds)
 *   ## Chosen
 *   which idea and why, in a few lines
 *   ## Wow gate
 *   the five answers of page rules 3n, numbered 1 to 5
 *   ## Effects
 *   - button: B7, from 21st search "button hover" for bakeries
 *   one line per kind (button, link, tile, reveal, steps, price, heading),
 *   the id from fingerprints.json _effects and where it came from; "none" allowed;
 *   plus "- touch:", one small detail only this business would have (never none)
 *   ## Not alike
 *   the line printed by scripts/check-fingerprints.mjs for this build
 * Since 22 Nov 2026 a build with IDEAS.md needs no "## Ideas" part here, the Mobbin and 21st sources may be named in
 * REFERENCES.md, and a new build has "- board:" and "- page plan:" lines (rules 3aj.8).
 *
 *   node scripts/check-concept.mjs <build-folder>     exit 1 with what is missing
 *
 * scripts/publish-page.mjs runs this for a page that is not live yet.
 */
import fs from 'node:fs';
import path from 'node:path';
import { checkReferences } from './check-references.mjs';
import { brandClashes } from './brand-pairs.mjs';
import { checkIdeas } from './check-ideas.mjs';
import { newerRules, judgedFrom, headingDays, SINCE_3AR } from './rule-dates.mjs';
import { judgeReview, forecastOf } from './judges.mjs';
import { top } from './judge-lessons.mjs';
import { library } from './section-library.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

// The carrier's part in each section after the opening (3ae.3, 8 Dec 2026): "- #id: from <section>: ... does: <what it
// does> ... size: S|M|L|XL ... word: <word>". New action and new size each section, one XL, a word on two or more.
export function carrierProblems(body) {
  const rows = body.split('\n').filter((l) => /^\s*[-*]\s*[^:\n]{1,40}:\s*from\s+[^:\n]{2,60}:/i.test(l));
  if (!rows.length) return [];
  const out = [], names = rows.map((l) => (/^\s*[-*]\s*([^:\n]+):/.exec(l) || [])[1].trim());
  const does = rows.map((l) => ((/\bdoes:\s*([^|;\n]+)/i.exec(l) || [])[1] || '').trim().toLowerCase());
  const size = rows.map((l) => ((/\bsize:\s*(XL|S|M|L)\b/i.exec(l) || [])[1] || '').toUpperCase());
  const missing = names.filter((_, i) => !does[i] || !size[i]);
  if (missing.length) out.push(`Carrier: ${missing.join(', ')} say${missing.length === 1 ? 's' : ''} no "does: <what the carrier does here>" and "size: S|M|L|XL" on the from line: on the best sites the carrier does something new on every screen (3ae.3)`);
  const verb = (d) => d.split(/\s+/).find((w) => !/^(the|a|an|it|box|she|he|they|then)$/.test(w)) || '';
  const same = names.filter((_, i) => i && does[i] && verb(does[i]) === verb(does[i - 1]));
  if (same.length) out.push(`Carrier: ${same.join(', ')} repeat${same.length === 1 ? 's' : ''} what the carrier did in the section before ("${verb(does[names.indexOf(same[0])])}"): give it a new action (3ae.3)`);
  const twin = names.filter((_, i) => i && size[i] && size[i] === size[i - 1]);
  if (twin.length) out.push(`Carrier: ${twin.join(', ')} keep${twin.length === 1 ? 's' : ''} the size of the section before: change the size from screen to screen (3ae.3)`);
  if (!size.includes('XL') && !missing.length) out.push('Carrier: no section shows the carrier XL (over 60% of the screen); the best sites give it one huge moment (3ae.3)');
  const words = rows.filter((l) => /\bword:\s*\S/i.test(l)).length;
  if (words < 2) out.push(`Carrier: ${words} section${words === 1 ? '' : 's'} put the carrier against a giant word ("word: <the word>"); two or more do (3ae.3)`);
  return out;
}

// Pinned scenes counted on paper (Boxed Israel, 8 Dec 2026: the story plan pinned #far, #way and #door after a pinned
// opening, four in all, and check-one-scroll only caught it on the built page). A plan section row ("- #id: from ...")
// is pinned when it says pinned, pins or held for, or when the "- motion:" line says every scene is pinned and names it; the opening
// counts as one unless the plan says it is not pinned. More than three fails, as check-one-scroll does on the page.
// Each scroll-story section row names the inspo effect it reuses (3aq.2, Tzvi, 8 Dec 2026: "use similar effects as in
// the inspo so we have a 4 site much easier"): "effect: <what moves> (from: <file or source>)".
export function inspoProblems(body) {
  const rows = body.split('\n').filter((l) => /^\s*[-*]\s*[^:\n]{1,40}:\s*from\s+[^:\n]{2,60}:/i.test(l));
  const bare = rows.filter((l) => !/\beffect:\s*[^(\n]{3,}\(from:\s*\S/i.test(l)).map((l) => /^\s*[-*]\s*([^:\n]+):/.exec(l)[1].trim());
  return bare.length ? [`Inspo effect: ${bare.join(', ')} name${bare.length === 1 ? 's' : ''} no "effect: <what moves> (from: <inspo file>)": reuse an effect from a saved reference, its idea kept and its look and one behaviour changed (3aq.2)`] : [];
}

// Above 4 the first time (Tzvi, 9 Dec 2026: "I want our sites to be immersive. To be an experience. To be unique"):
// one world with one camera (3at.1), the visitor's own choice used in later scenes (3af.5), and the order of scenes
// copied from an inspo site judged above 4 that no other build of ours copied (3aq.2). others = the other builds'
// CONCEPT.md texts.
export function firstTryProblems(s, others = []) {
  const line = (k) => (new RegExp(`^\\s*[-*]\\s*${k}\\s*:(.*)$`, 'im').exec(s) || [])[1] || '';
  const out = [];
  if (!/\S.*;\s*camera\s*:\s*\S/i.test(line('world'))) out.push('World: no "- world: <one real place>; camera: <how the camera moves through it>" line: every scene is a camera position in that one place, made as one set with one light (3at.1)');
  const v = line('visitor gives');
  if (!/^\s*(n\/a\s*:\s*\S.*|[^;]{3,};\s*used in\s*:\s*(#[\w-]+[\s,]*){2,})$/i.test(v)) out.push('Visitor: no "- visitor gives: <one thing they type or pick>; used in: #a, #b" line naming two later scenes that use it, or "n/a: <why>" (3af.5)');
  const k = /\(from:\s*([^,)]+),\s*judged\s*(\d(?:\.\d+)?)\)/i.exec(line('skeleton'));
  if (!k) out.push('Skeleton: no "- skeleton: <scene order> (from: <inspo site>, judged N)" line: copy the order of scenes of an inspo site our judges scored above 4 (3aq.2)');
  else if (+k[2] <= 4) out.push(`Skeleton: ${k[1].trim()} was judged ${k[2]}; take one judged above 4 (3aq.2)`);
  else if (others.some((o) => new RegExp(`^\\s*[-*]\\s*skeleton\\s*:.*\\(from:\\s*${k[1].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*,`, 'im').test(o)) && !/\bno other\b/i.test(line('skeleton'))) out.push(`Skeleton: another of our builds already copied ${k[1].trim()}'s order; take one not used yet, or write "no other" in the line when none above 4 is left (3aq.2)`);
  return out;
}

export function pinnedProblems(body) {
  const rows = body.split('\n').filter((l) => /^\s*[-*]\s*[^:\n]{1,40}:\s*from\s+[^:\n]{2,60}:/i.test(l));
  const motion = (/^\s*[-*]\s*motion:(.*)$/im.exec(body) || [])[1] || '';
  const all = /\bevery (scroll )?scene\b[^.]*\bpinned\b/i.test(motion);
  const name = (l) => /^\s*[-*]\s*([^:\n]+):/.exec(l)[1].trim();
  const held = rows.filter((l) => /\b(pinned|pins|held for)\b/i.test(l) || (all && motion.includes(name(l)))).map(name);
  const opening = /\bopening\b[^.]{0,60}\bnot pinned\b/i.test(body) ? 0 : 1;
  if (held.length + opening <= 3) return [];
  return [`Pinned scenes: the plan pins ${held.join(', ')}${opening ? ' after a pinned opening' : ''}, ${held.length + opening} in all; at most three, each after the opening at most 1.6 screens (check-one-scroll). Let one play as it scrolls in instead`];
}

// the plan judges' "Carrier: <section> N, ..." lines: the median per section; under 3.5 is a moment to make stronger
export function carrierScores(part) {
  const lines = [...part.matchAll(/^[-*\s]*Carrier\s*\d*\s*:(.*)$/gim)];
  if (lines.length < 2) return ['Carrier: the newest "## Page plan on paper" part has fewer than two "Carrier: <section> N, ..." lines: the plan judges (judge-lessons.mjs --brief-plan) score each section\'s carrier moment (3ae.3)'];
  const per = {};
  for (const m of lines) for (const x of m[1].matchAll(/([#\w-]+)\s+(\d(?:\.\d+)?)/g)) (per[x[1]] ||= []).push(Number(x[2]));
  const med = (v) => { const s = [...v].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  const weak = Object.entries(per).map(([k, v]) => [k, med(v)]).filter(([, v]) => v < 3.5);
  const ask = [...part.matchAll(/^[-*\s]*Weakest carrier\s*\d*\s*:(.*)$/gim)].map((m) => m[1].trim());
  return weak.length ? [`Carrier: the plan judges score the carrier moment in ${weak.map(([k, v]) => `${k} ${v}`).join(', ')} under 3.5: make it a new action before building${ask.length ? ` (they asked: ${ask[0]})` : ''} (3ae.3)`] : [];
}

export function checkConcept(dir) {
  const file = path.join(dir, 'CONCEPT.md');
  if (!fs.existsSync(file)) return ['no CONCEPT.md in the build folder (see scripts/check-concept.mjs for what it holds)'];
  const s = fs.readFileSync(file, 'utf8');
  const part = (h) => { const m = new RegExp(`^##\\s*${h}\\s*$([\\s\\S]*?)(?=^##\\s|$(?![\\s\\S]))`, 'im').exec(s); return m ? m[1].trim() : ''; };
  // every saved source, Inspo, Mobbin and 21st read before the ideas (Tzvi, 28 Oct 2026). Sites already
  // published before this rule have no REFERENCES.md and are not asked for one; every new build is.
  const published = (() => { try { return Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'scrollcraft', 'published.json'), 'utf8'))).map((v) => v.folder); } catch { return []; } })();
  const older = published.includes(path.basename(path.resolve(dir))) && !fs.existsSync(path.join(dir, 'REFERENCES.md'));
  const problems = older ? [] : checkReferences(dir).map((p) => `References: ${p}`);
  // no two sites share a font pair or colours (3ao.4, 29 Nov 2026; builds started from that day only)
  problems.push(...brandClashes(dir).map((p) => `Brand pairs: ${p}`));
  // the ideas themselves, from that reading and unlike other sites' (Tzvi, 29 Oct 2026); every new build,
  // and any published one that already keeps an IDEAS.md
  if (!published.includes(path.basename(path.resolve(dir))) || fs.existsSync(path.join(dir, 'IDEAS.md'))) {
    problems.push(...checkIdeas(dir).filter((p) => !p.startsWith('References: ')).map((p) => `Ideas: ${p}`));
  }
  // IDEAS.md is the one home of the ideas (0b.4); a build that has it needs no "## Ideas" copy here (22 Nov 2026)
  const ideasFile = fs.existsSync(path.join(dir, 'IDEAS.md'));
  const ideas = part('Ideas');
  const refs = [...ideas.matchAll(/docs\/inspo\/[^\s)]+\.(?:webp|png|jpe?g)/gi)].map((m) => m[0]);
  const missing = refs.filter((r) => !fs.existsSync(path.join(ROOT, r)));
  const uniqueRefs = new Set(refs.filter((r) => !missing.includes(r)));
  if (!ideasFile && uniqueRefs.size < 3) problems.push(`Ideas: ${uniqueRefs.size} inspo pictures cited that exist (needs 3 or more, each idea from a real saved effect)`);
  if (!ideasFile && missing.length) problems.push(`Ideas: these cited pictures do not exist: ${missing.join(', ')}`);
  if (!ideasFile && !/^\s*[-*]\s*Own:/im.test(ideas)) problems.push('Ideas: no idea from the business\'s own words or world (a line starting "- Own:")');
  if (part('Chosen').length < 40) problems.push('Chosen: say which idea and why');
  const gate = part('Wow gate');
  const answers = [1, 2, 3, 4, 5].filter((n) => new RegExp(`^\\s*${n}[.)]\\s*\\S{3,}`, 'm').test(gate));
  if (answers.length < 5) problems.push(`Wow gate: ${answers.length} of the 5 answers (page rules 3n)`);
  // each effect says where it came from, so a habit carried over from the last
  // build shows (Tzvi, 20 Oct 2026: "why do you keep making everything so similar")
  const fx = part('Effects').split('\n').filter((l) => /^\s*[-*]\s*\w+:/.test(l));
  const kinds = ['button', 'link', 'tile', 'reveal', 'steps', 'price', 'heading'];
  const lacking = kinds.filter((k) => !fx.some((l) => new RegExp(`^\\s*[-*]\\s*${k}:`, 'i').test(l)));
  if (lacking.length) problems.push(`Effects: no line for ${lacking.join(', ')} (one "- kind: id, from <the search or inspo picture>" each, "none" allowed)`);
  const unsourced = fx.filter((l) => !/:\s*none\b/i.test(l) && !/\bfrom\b/i.test(l));
  if (unsourced.length) problems.push(`Effects: say where each came from ("from" a named 21st, Mobbin or Inspo search, or a docs/inspo picture): ${unsourced.map((l) => l.trim()).join(' | ')}`);
  // and one small touch only this business would have (Tzvi, 20 Oct 2026, on the cloud pointer and
  // the polish-shade sweep: "we need to do more unique things like that")
  // all three sources on every build (Tzvi, 22 Oct 2026: "have you been using mobbin and 21st for your builds"; 12 of 17 sites had no Mobbin search)
  const src = s + (fs.existsSync(path.join(dir, 'REFERENCES.md')) ? fs.readFileSync(path.join(dir, 'REFERENCES.md'), 'utf8') : '');   // REFERENCES.md is the one home of the sources
  if (!/mobbin\.com\//i.test(src)) problems.push('Sources: no Mobbin search named with a mobbin.com link (search Mobbin for this category on every build, rule 3c.1)');
  if (!/21st[^\n]{0,40}("[^"]+"|search)/i.test(src)) problems.push('Sources: no 21st search named (the one study a build includes 21st; name the component, rule 3g.17)');
  // the wow comes from research (Tzvi, 23 Oct 2026: "for the wow use mobbin and our inspo and 21st for inspiration")
  const wow = part('Wow gate');
  if (!/mobbin\.com\//i.test(wow) || !/(docs\/inspo\/|inspo:|inspo\s)/i.test(wow)) problems.push('Wow gate: name where the wow came from, a Mobbin link and an Inspo or docs/inspo reference (and the 21st search when it answers)');
  if (!fx.some((l) => /^\s*[-*]\s*touch:\s*(?!none)\S/i.test(l))) problems.push('Effects: no "- touch:" line, a small detail only this business would have (The Whipped Cup: a cloud for a mouse pointer; Elisheva: the sweep in the chosen shade)');
  // one scroll story carried by an immersive starter piece, made the business's own (rules 3aa.38, 8 Dec 2026)
  let spared = false;
  try { spared = newerRules(ROOT, dir).has('R3aa.41'); } catch { /* no git: hold the build to it */ }
  if (!spared) {
    const story = (/^\s*[-*]\s*scroll story:(.*)$/im.exec(s) || [])[1] || '';
    const by = (/carried by([^;]*)/i.exec(story) || [])[1] || '';
    if (!story.trim()) problems.push('Scroll story: no "- scroll story: <story>; carried by <piece>; made ours by <what changed>" line (rules 3aa.38)');
    else if (!/\b(act|travel|film|slide|card|button)/i.test(by) || !/made ours by\s*\S/i.test(story)) problems.push('Scroll story: say "carried by" one of the starter\'s immersive pieces (act, traveller, film, slide-over, card grow, story to button) and "made ours by <what changed>" (rules 3aa.38)');
    if (story.trim()) problems.push(...pinnedProblems(part('Body')));
  }
  if (!/different from all \d+ other pages/.test(part('Not alike'))) problems.push('Not alike: paste the passing line from scripts/check-fingerprints.mjs');
  // Tzvi, 22 Nov 2026 ("All 7", from two design videos): rules 3aj.2 and 3aj.3, not asked of a site made before them
  let newer = new Set();
  try { newer = newerRules(ROOT, dir); } catch { /* no git: hold the build to them */ }
  if (!newer.has('R3aj.2')) {
    // three first screens, one per reference, the same colours and fonts, Tzvi's pick quoted
    const fs3 = (/^\s*[-*]\s*first screens\s*:(.*)$/im.exec(s) || [])[1] || '';
    const files = [...fs3.matchAll(/[\w./-]+\.(?:html|png|jpe?g|webp)/gi)].map((m) => m[0]);
    const lost = files.filter((f) => !fs.existsSync(path.join(dir, f)));
    if (files.length < 3) problems.push('First screens: no "- first screens: <a> <b> <c>; Tzvi: \\"<his pick>\\"" line naming three first-screen versions in the build, one per reference, only the layout different (3aj.2)');
    else if (lost.length) problems.push(`First screens: these versions are not in the build: ${lost.join(', ')} (3aj.2)`);
    else if (!/["“][^"”]+["”]/.test(fs3)) problems.push('First screens: quote Tzvi\'s pick on the line ("- first screens: ...; Tzvi: \\"B, with the big word\\"") (3aj.2)');
  }
  if (!newer.has('R3aj.3')) {
    // the mistakes every AI-made site of this kind makes, read before the ideas
    const av = (/^\s*[-*]\s*avoids\s*:\s*([^:\n]+):?(.*)$/im.exec(s) || []);
    const kinds = (fs.existsSync(path.join(ROOT, 'docs', 'category-mistakes.md')) ? fs.readFileSync(path.join(ROOT, 'docs', 'category-mistakes.md'), 'utf8') : '')
      .split(/\r?\n/).filter((l) => /^## /.test(l)).map((l) => l.slice(3).trim().toLowerCase());
    if (!av[1]) problems.push('Avoids: no "- avoids: <kind>: how this site avoids each" line naming a part of docs/category-mistakes.md (3aj.3)');
    else if (!kinds.includes(av[1].trim().toLowerCase())) problems.push(`Avoids: "${av[1].trim()}" is not a part of docs/category-mistakes.md (${kinds.join(', ')}); add the kind there first (3aj.3)`);
    else if ((av[2] || '').trim().split(/\s+/).length < 8) problems.push('Avoids: say how this site avoids that kind\'s mistakes, in a few words each (3aj.3)');
  }
  if (!newer.has('R3aj.8')) {
    // one design board a build, and Tzvi's yes to the grey-box page before the real site (rules 3aj.8, 22 Nov 2026)
    const board = (/^\s*[-*]\s*board\s*:\s*(\S+)/im.exec(s) || [])[1] || '';
    const plan = (/^\s*[-*]\s*page plan\s*:(.*)$/im.exec(s) || [])[1] || '';
    if (!fs.existsSync(path.join(dir, 'gen', 'board', 'index.html')) || !/^https?:\/\//.test(board)) problems.push('Board: no gen/board/index.html, or no "- board: <its artifact link>" line in CONCEPT.md (3aj.8: one design board a build, the same link throughout)');
    if (!/["“][^"”]+["”]/.test(plan)) problems.push('Page plan: quote Tzvi\'s yes to the grey-box page ("- page plan: Tzvi: \\"yes, swap the third and fourth\\"") (3aj.8)');
  }
  if (!newer.has('R3aj.10')) {
    // the mock-ups are judged before Tzvi sees them (rules 3aj.10, 23 Nov 2026): the newest judging in
    // gen/board/judged.md rates 4 or more
    const jf = path.join(dir, 'gen', 'board', 'judged.md');
    const jt = fs.existsSync(jf) ? fs.readFileSync(jf, 'utf8') : '';
    let why = jt ? judgeReview(jt).why : 'no gen/board/judged.md';
    // when the judges split, Tzvi decides (rules 3aj.24, 27 Nov 2026): the newest part has a "- split:" line and a
    // "Rating:" line whose every rating is 3.5 or more
    const newest = jt.slice(jt.lastIndexOf('\n## ') + 1);
    if (why && !newer.has('R3aj.24') && /^\s*-\s*split\s*:/im.test(newest)) {
      const r = (/^Rating:(.*)$/im.exec(newest) || [])[1] || '';
      const vals = [...r.matchAll(/(\d(?:\.\d+)?)\s*\/\s*5/g)].map((m) => Number(m[1]));
      why = !vals.length ? 'a "- split:" part needs a "Rating:" line with each screen\'s rating (3aj.24)'
        : vals.some((v) => v < 3.5) ? `a split stops judging only with every screen 3.5 or more; one is ${Math.min(...vals)} (3aj.24)` : '';
    }
    if (why) problems.push(`Judged: ${why}. Two fresh judges (judges.mjs --brief) score each first screen and the grey-box page before Tzvi sees them, one "## <what, date>" heading each in gen/board/judged.md with its Judge lines and "Rating: N/5" (3aj.10)`);
  }
  if (!newer.has('R3aj.11')) {
    // a picture with words on it is planned around where the words sit (rules 3aj.11)
    const w = (/^\s*[-*]\s*words on pictures\s*:(.*)$/im.exec(s) || [])[1] || '';
    if (w.trim().split(/\s+/).length < 6) problems.push('Words on pictures: no "- words on pictures: <picture>: <where the words sit, and on what>" line, or "none" with why; a shade over a picture is the last resort (3aj.11)');
  }
  if (!newer.has('R3aj.14')) {
    // the first screen's photo measured beside the references' before the pick (rules 3aj.14, 26 Nov 2026)
    const l = (/^\s*[-*]\s*light\s*:(.*)$/im.exec(s) || [])[1] || '';
    if ((l.match(/\d+(?:\.\d+)?/g) || []).length < 3) problems.push('Light: no "- light: A 41, B 38, C 52; references 55 and 60 (check-light-pool.py product means)" line: each first screen\'s photo beside the two top sites\' (3aj.14)');
  }
  if (!newer.has('R3aj.17')) {
    // the light on a plain-ground photo has a direction, or flat light was kept on purpose (rules 3aj.17, 27 Nov 2026)
    const l = (/^\s*[-*]\s*light\s*:(.*)$/im.exec(s) || [])[1] || '';
    if (!/spread/i.test(l)) problems.push('Light: the "- light:" line gives no ground spread (check-light-pool.py prints it for a photo on a plain ground; write "spread: none, scene" for a scene) (3aj.17)');
    else if (/\beven\b/i.test(l) && !/re-?lit|kept even\s*:/i.test(l)) problems.push('Light: an EVEN first screen (no direction of light) says neither "re-lit" nor "kept even: <why>" on the "- light:" line (3aj.17)');
  }
  if (!newer.has('R3aj.22')) {
    // the strongest ideas scored on paper before they were built (rules 3aj.22, 27 Nov 2026)
    const jf = path.join(dir, 'gen', 'board', 'judged.md');
    const j = fs.existsSync(jf) ? fs.readFileSync(jf, 'utf8') : '';
    const part = (/^##\s*Ideas on paper\b[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/im.exec(j) || [])[1];
    if (part === undefined) problems.push('Paper: gen/board/judged.md has no "## Ideas on paper, <date>" part: one fresh judge scores each strongest idea from a coded layout sketch and its motion steps before it is built (3aj.22)');
    else if ((part.match(/Judge\s*:/g) || []).length < 3) problems.push('Paper: "## Ideas on paper" has fewer than three "Judge:" lines, one per idea (3aj.22)');
    else {
      // the round's best idea under 4 is scored again on paper before building (27 Nov 2026)
      const parts = [...j.matchAll(/^##\s*Ideas on paper\b[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/gim)].map((m) => m[1]);
      const best = Math.max(...[...parts[0].matchAll(/\bwow\s*(\d(?:\.\d+)?)/gi)].map((m) => Number(m[1])));
      if (best < 4 && parts.length < 2) problems.push(`Paper: the best idea scored wow ${best} on paper; change the ideas and score them on paper again, a second "## Ideas on paper" part, before building (3aj.22)`);
    }
  }
  if (!newer.has('R3aj.26')) {
    // the references scored blind beside our screens (rules 3aj.26, 28 Nov 2026)
    const jf = path.join(dir, 'gen', 'board', 'judged.md');
    if (!/^##\s*Calibration\b/im.test(fs.existsSync(jf) ? fs.readFileSync(jf, 'utf8') : '')) problems.push('Calibration: gen/board/judged.md has no "## Calibration" part: two fresh judges score the two top sites and our three first screens blind before fixing toward 4 (3aj.26)');
  }
  if (!newer.has('R3aj.30')) {
    // a version goes in only if it beats the page's own scores (rules 3aj.30, 29 Nov 2026)
    const jf = path.join(dir, 'gen', 'board', 'judged.md');
    const j = fs.existsSync(jf) ? fs.readFileSync(jf, 'utf8') : '';
    const bad = [...j.matchAll(/^##\s*(Versions\b[^\n]*)\n([\s\S]*?)(?=^##\s|(?![\s\S]))/gim)].filter((m) => !/^\s*Beats page\s*:/im.test(m[2])).map((m) => m[1].trim());
    if (bad.length) problems.push(`Versions: "${bad.join('", "')}" has no "Beats page: light N > N, wow N > N" or "Beats page: no" line under "Best:" (3aj.30)`);
  }
  if (!newer.has('R3aj.28')) {
    // how phones get the film, asked with the first board (rules 3aj.28, 28 Nov 2026): film sites, once a screen is picked
    const bp = path.join(dir, 'BLUEPRINT.md');
    const film = fs.existsSync(bp) && /^-\s*film:\s*yes/im.test(fs.readFileSync(bp, 'utf8'));
    const picked = /^\s*[-*]\s*first screens\s*:.*["“][^"”]+["”]/im.test(s);
    const ph = (/^\s*[-*]\s*phones\s*:(.*)$/im.exec(s) || [])[1] || '', quoted = /["“][^"”]+["”]/.test(ph);
    if (film && picked && !quoted) problems.push('Phones: a film site quotes Tzvi on how phones get the film on a "- phones:" line, asked with the first board (3aj.28)');
    // since 1 Dec 2026 any scroll effect, not only a film (Homespread: the travelling loaf and the story act ran on
    // laptops only, so on Tzvi's phone nothing moved): a travelling object (a "- travels:" line, data-travel), a story
    // act (act.js) or a scroll film says on "- phones:" what a phone gets; "nothing", "as it is" and the like need his
    // quoted yes on that line
    if (!film) {
      const html = ['index.html', path.join('gen', 'index.html')].map((f) => path.join(dir, f)).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
      const travels = /^\s*[-*]\s*travels\s*:\s*(?!n\/a|none\b|no\b)\S/im.test(s) || /\bdata-travel\b/.test(html);
      const act = /\bstory[- ]act\b|\bact\.js\b/i.test((/^\s*[-*]\s*treatments\s*:(.*)$/im.exec(s) || [])[1] || '') || /class="[^"]*\b(?:story-act|hs-act)(?![-\w])/.test(html);
      const scrollFilm = /\bscroll film\b/i.test((/^\s*[-*]\s*treatments\s*:(.*)$/im.exec(s) || [])[1] || '');   // a film site proper is film: yes above
      const what = [travels && 'a travelling object', act && 'a story act', scrollFilm && 'a scroll film'].filter(Boolean).join(' and ');
      if (what && (picked || html)) {
        if (!ph.trim()) problems.push(`Phones: a site with ${what} says what a phone gets on a "- phones:" line (3aj.28)`);
        else if (/\b(nothing|none|as it is|as before|unchanged|no (motion|movement|effect)|keeps? the page|laptops? only|still page)\b/i.test(ph) && !quoted) problems.push(`Phones: "- phones:" gives phones none of ${what}; that needs Tzvi's quoted yes on the line (3aj.28)`);
      }
    }
  }
  if (!newer.has('R3aj.23')) {
    // the product's weakest-looking item named before the ideas (rules 3aj.23, 27 Nov 2026)
    const w = (/^\s*[-*]\s*weakest\s*:(.*)$/im.exec(s) || [])[1] || '';
    if (w.trim().split(/\s+/).length < 6) problems.push('Weakest: no "- weakest: <the dullest-looking item in their photos>: <how the ideas keep it from leading>" line in CONCEPT.md (3aj.23)');
  }
  if (!newer.has('R3ae.3') && part('Body')) {
    // one journey from the opening to the footer (rules 3ae.3, Tzvi, 2 Dec 2026: "you see how smooth these sites
    // feel"): the carrier is named, and the sections say what each takes from the one before
    const j = (/^\s*[-*]\s*journey\s*:(.*)$/im.exec(s) || [])[1] || '';
    if (!/^\s*(travel|world|grow)\s*:.*\bfrom\b.*\bto\b/i.test(j)) problems.push('Journey: no "- journey: <travel|world|grow>: <what>, from <first section> to <last>" line in ## Body: name the one thing that carries the visitor from the opening to the footer (3ae.3)');
    const hand = (part('Body').match(/\bfrom [^:\n]{2,60}:/gi) || []).length;
    if (hand < 2) problems.push(`Journey: ${hand} section${hand === 1 ? '' : 's'} in ## Body say what they take from the one before ("from <section>: <what carries>"); every section after the opening does (3ae.3)`);
    // the carrier does something new on every screen, at a new size, and meets the giant words (3ae.3, Tzvi, 8 Dec 2026:
    // "our rules should automatically use what makes a 5"). Builds first judged before that day are not held to it.
    const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
    const jd = path.join(dir, 'gen', 'board', 'judged.md');
    const first = fs.existsSync(jd) ? Math.min(...[...fs.readFileSync(jd, 'utf8').matchAll(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* (20\d\d)\b/g)].map((m) => Date.UTC(+m[3], MON.indexOf(m[2]), +m[1]))) : Infinity;
    if (first >= Date.UTC(2026, 11, 8)) problems.push(...carrierProblems(part('Body')));
    // every scroll-story scene names the inspo effect it reuses (3aq.2, Tzvi, 8 Dec 2026)
    if (first >= Date.UTC(2026, 11, 8) && /^\s*[-*]\s*scroll story:/im.test(s)) problems.push(...inspoProblems(part('Body')));
    if (first >= Date.UTC(2026, 11, 9) && !newer.has('R3at.1')) {
      const builds = path.dirname(dir);
      const others = fs.readdirSync(builds).filter((d) => d !== path.basename(dir)).map((d) => path.join(builds, d, 'CONCEPT.md')).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8'));
      problems.push(...firstTryProblems(s, others));
    }
  }
  if (!newer.has('R3aj.15')) {
    // the signature returns through the page (rules 3aj.15, 26 Nov 2026)
    const t = (/^\s*[-*]\s*thread\s*:(.*)$/im.exec(s) || [])[1] || '';
    if (t.split(/[,;]/).filter((x) => x.trim()).length < 3) problems.push('Thread: no "- thread: <the idea>; returns as <place 1>, <place 2>" line: the signature comes back at least twice in a small form (3aj.15)');
  }
  // the judges' playbook before building (rules 3aj.32 to 3aj.34, Tzvi, 29 Nov 2026: "run it by them earlier and build
  // based on their input"). They change the steps before building, so a build already judged before that day is not
  // held to them: one whose gen/board/judged.md names an earlier date.
  const jf = path.join(dir, 'gen', 'board', 'judged.md');
  const jt = fs.existsSync(jf) ? fs.readFileSync(jf, 'utf8') : '';
  const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const dates = [...jt.matchAll(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* (20\d\d)\b/g)].map((m) => Date.UTC(Number(m[3]), MONTHS.indexOf(m[2]), Number(m[1])));
  const before = dates.some((d) => d < Date.UTC(2026, 10, 29));
  if (!before && !newer.has('R3aj.32')) {
    // one "- lesson <id>: <how this site answers it>" line for each of the playbook's top lessons
    const missing = top().filter((t) => ((new RegExp(`^\\s*[-*]\\s*lesson\\s+${t.id}\\s*:(.*)$`, 'im').exec(s) || [])[1] || '').trim().split(/\s+/).length < 6);
    if (missing.length) problems.push(`Lessons: no "- lesson <id>: <how this site answers it, or n/a: why>" line for ${missing.map((t) => t.id).join(', ')} (node scripts/judge-lessons.mjs --top lists them; 3aj.32)`);
  }
  if (!before && !newer.has('R3aj.33')) {
    // the whole page plan judged on paper, with the playbook, before it is built
    const plan = [...jt.matchAll(/^##\s*Page plan on paper\b[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/gim)].map((m) => m[1]);
    if (!plan.length) problems.push('Plan: gen/board/judged.md has no "## Page plan on paper, <date>" part: two fresh judges given judge-lessons.mjs --brief-plan score the page plan, the owner\'s real photos in it, before it is built (3aj.33)');
    else if ((plan[plan.length - 1].match(/^\s*[-*]?\s*Judge\s*\d*\s*:/gim) || []).length < 2) problems.push('Plan: the newest "## Page plan on paper" part has fewer than two "Judge N:" lines (3aj.33)');
    // each moment of the - motion: line went to those judges as start, midpoint and end pictures (3aj.35)
    else if (!newer.has('R3aj.35') && /^\s*[-*]\s*motion\s*:/im.test(s)) {
      const m = /^\s*[-*]?\s*Moments\s*:(.*)$/im.exec(plan[plan.length - 1]);
      const files = m ? m[1].split(/[\s,;]+/).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [];
      const gone = files.filter((f) => !fs.existsSync(path.join(dir, f)));
      if (files.length < 3) problems.push('Moments: the newest "## Page plan on paper" part has no "Moments: <start> <midpoint> <end> ..." line: every moment the - motion: line names (the opening\'s arrival, the signature moving) is drawn as three pictures and given to the plan\'s judges (3aj.35)');
      else if (gone.length) problems.push(`Moments: ${gone.join(', ')} not found in the build folder (3aj.35)`);
    }
    // the plan's judges forecast the BUILT site, corrected by how far plan forecasts have missed so far; a plan is built
    // only at 4 or more (Tzvi, 8 Dec 2026: "add the forecast to the judges when they judge a new site plan before we
    // even build anything"). Plans judged before that day had no Forecast line and are not held to it.
    if (plan.length) {
      const heads = [...jt.matchAll(/^##\s*Page plan on paper\b([^\n]*)/gim)].map((m) => m[1]);
      const day = headingDays('## ' + (heads[heads.length - 1] || ''))[0] || 0, fc = forecastOf(plan[plan.length - 1], 0, 'plan');
      if (fc && fc.rating < 4) problems.push(`Plan: its judges forecast ${fc.rating} for the built site${fc.miss.n >= 3 ? ` (they said ${fc.raw}; plan forecasts have missed by ${fc.miss.miss} on average)` : ''}: put their changes into the plan and judge it again until it forecasts 4 or more, before building (3aj.33)`);
      else if (!fc && day >= Date.UTC(2026, 11, 8)) problems.push('Plan: the newest "## Page plan on paper" part has fewer than two "Forecast:" lines: the judges given judge-lessons.mjs --brief-plan forecast the built site (3aj.33)');
      // each section's carrier moment scored on paper (3ae.3, Tzvi, 8 Dec 2026: "Do all 3"); a plan written with does:
      // lines is held to it, and a moment under 3.5 is made stronger before building
      if (day >= Date.UTC(2026, 11, 8) && /\bdoes:/i.test(part('Body') || '')) problems.push(...carrierScores(plan[plan.length - 1]));
    }
  }
  if (!before && !newer.has('R3aj.34') && /^\s*[-*]\s*first screens\s*:.*["“][^"”]+["”]/im.test(s)) {
    // Tzvi picks knowing what the judges would still change in each option
    const wants = [...s.matchAll(/^\s*[-*]\s*judges want\s*:\s*(\S+?)\s*:\s*(.+)$/gim)];
    if (wants.length < 3) problems.push('Wants: no "- judges want: <option>: <their notes, and what they would change in it later>" line for each first screen shown to Tzvi, written before his pick (3aj.34)');
  }
  // Homespread, 30 Nov 2026 (Tzvi: "Do all 4"): builds first judged from that day only (judgedFrom)
  const from3ar = judgedFrom(dir, SINCE_3AR);
  if (from3ar && !newer.has('R3ar.1')) {
    // the grey-box page passed the structure checks on or before the day its plan was last judged
    const sf = path.join(dir, 'gen', 'board', 'plan-structure.txt');
    const st = fs.existsSync(sf) ? fs.readFileSync(sf, 'utf8') : '';
    const day = (t) => { const m = /\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* (20\d\d)\b/.exec(t || ''); return m ? Date.UTC(+m[3], MONTHS.indexOf(m[2]), +m[1]) : null; };
    // against the newest judging of any kind (the grey-box page's own, 3aj.10, comes after its paper plan, 3aj.33)
    const judged = headingDays(jt);
    if (!/^Structure: check-build --plan passed/m.test(st)) problems.push('Structure: no gen/board/plan-structure.txt: CHECK_BASE=<preview> node scripts/check-build.mjs --plan <build> passes on the grey-box page before its judges score it, and writes it (3ar.1)');
    else if (judged.length && day(st) > Math.max(...judged)) problems.push('Structure: the grey-box page passed check-build --plan after its last judging; judge it again as it now is (3ar.1)');
  }
  if (from3ar && !newer.has('R3ar.5')) {
    // each section in - sections: names the starter piece it begins from (3ar.5)
    const ids = [...((/^\s*[-*]\s*sections\s*:(.*)$/im.exec(s) || [])[1] || '').matchAll(/#([\w-]+)/g)].map((m) => m[1]);
    const ready = (/^\s*[-*]\s*ready\s*:(.*)$/im.exec(s) || [])[1] || '';
    const ok = (id) => ready.split(';').some((part) => {
      const m = new RegExp(`#${id}\\b\\s*(.*)`).exec(part);
      const lib = /^library:([\w-]+)/.exec(m ? m[1].trim() : '');
      return m && (/^(big_object|photo_pause|block)\b/.test(m[1].trim()) || (lib && library().some((r) => r.id === lib[1])) || /^own\s*:\s*\S+(\s+\S+){3,}/.test(m[1].trim()));
    });
    const short = ids.filter((id) => !ok(id));
    if (short.length) problems.push(`Ready: no "- ready: #<id> big_object|photo_pause|block|library:<entry>|own: <why>" entry for ${short.map((i) => '#' + i).join(', ')}: each section names the starter piece it begins from, a section that scored 4 elsewhere first (node scripts/section-library.mjs lists them; 3ar.5, 3at.2)`);
  }
  if (from3ar && !newer.has('R3at.1')) {
    // every section a photographed scene, planned before the grey boxes, never a product card on a flat ground (3at.1)
    const ids = [...((/^\s*[-*]\s*sections\s*:(.*)$/im.exec(s) || [])[1] || '').matchAll(/#([\w-]+)/g)].map((m) => m[1]);
    const scene = (id) => (new RegExp(`^\\s*[-*]\\s*scene\\s*:\\s*#${id}\\b\\s*:?\\s*(.*)$`, 'im').exec(s) || [])[1] || '';
    const short = ids.filter((id) => { const t = scene(id).trim(); return /^n\/a\b/i.test(t) ? t.split(/\s+/).length < 5 : t.split(';').filter((x) => x.trim().split(/\s+/).length >= 2).length < 3; });
    if (short.length) problems.push(`Scenes: no "- scene: #<id>: <place>; <light>; <the one big object>" line (or "n/a: <why>") for ${short.map((i) => '#' + i).join(', ')}: every section is planned as a photographed scene before the grey boxes, its pictures made in one batch (3at.1)`);
  }
  if (from3ar && !newer.has('R3ar.3') && /^\s*[-*]\s*first screens\s*:.*["“][^"”]+["”]/im.test(s)) {
    // each first screen shown with its photo share and whether it needs a film to reach a 4
    const wants = [...s.matchAll(/^\s*[-*]\s*judges want\s*:\s*(\S+?)\s*:\s*(.+)$/gim)];
    const short = wants.filter((w) => !/photo\s*:\s*laptop\s*\d+\s*%\s*,\s*phone\s*\d+\s*%/i.test(w[2]) || !/film\s*:\s*(yes|no)\b/i.test(w[2])).map((w) => w[1]);
    if (short.length) problems.push(`Ceiling: the - judges want: line for ${short.join(', ')} has no "photo: laptop N%, phone N%" (check-opening-photo) and "film: yes|no, <why>" (the judges' Film: line): Tzvi picks knowing each screen's ceiling (3ar.3)`);
  }
  // planned in, not checked after (rules 3as, Tzvi, 30 Nov 2026: "rather build like this in the first place"); builds
  // first judged from that day, as 3ar
  if (from3ar && !newer.has('R3as.1')) {
    // what changes on every laptop screen of the home page, written before the grey boxes
    const shots = part('Scroll script').split(/\r?\n/).map((l) => /^\s*[-*]\s*screen\s*\d+\s*:(.*)$/i.exec(l)).filter(Boolean).map((m) => m[1].trim());
    const dead = shots.filter((t, k) => t.split(/\s+/).length < 3 || /^(nothing|none|static|text|same|-)\b/i.test(t) || t === shots[k - 1]);
    if (shots.length < 5) problems.push('Scroll: no "## Scroll script" part with a "- screen <n>: <what arrives, moves, swaps or hands over>" line for each laptop screen of the home page, top to footer, five or more (3as.1)');
    else if (dead.length) problems.push(`Scroll: ${dead.length} screen line(s) change nothing or repeat the one before ("${dead[0]}"): give each screen something that arrives, moves, swaps or hands over, or make the section shorter (3as.1)`);
  }
  if (from3ar && !newer.has('R3as.2')) {
    // one small interaction done the same way in three or more places
    const [what = '', on = ''] = ((/^\s*[-*]\s*detail\s*:(.*)$/im.exec(s) || [])[1] || '').split(/;\s*on\s*:/i);
    if (what.trim().split(/\s+/).length < 3 || on.split(',').filter((x) => x.trim()).length < 3) problems.push('Detail: no "- detail: <one small interaction>; on: <place 1>, <place 2>, <place 3>" line: one hover, handover, number effect or cursor done the same way in three or more places across the site (3as.2)');
  }
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const arg = process.argv[2];
  if (!arg) { console.error('usage: node scripts/check-concept.mjs <build-folder>'); process.exit(2); }
  const dir = fs.existsSync(arg) ? arg : path.join(ROOT, 'scrollcraft', 'builds', arg);
  const p = checkConcept(dir);
  if (p.length) { console.error(`CONCEPT not ready for ${path.basename(dir)}:\n- ${p.join('\n- ')}`); process.exit(1); }
  console.log(`concept ready for ${path.basename(dir)}`);
}
