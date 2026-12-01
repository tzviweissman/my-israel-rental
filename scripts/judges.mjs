/**
 * Two judges, per area, corrected by Tzvi; and his feedback kept until it is proved fixed (Tzvi, 22 Nov 2026: "All 7",
 * from the Cook loop by the author of taste-skill; rules 3aj.4 and 3aj.6). check-build and publish-page ask here.
 *
 * review.md holds one line per judge, each a fresh Sonnet subagent that did not build the site and is given only the
 * screens beside the two top sites (compare.jpg) and the scale, never the builder's opinion:
 *   Judge 1: layout 4, light 4, colour 3.5, type 4, detail 4, motion 4
 *   Judge 2: layout 4.5, light 4, colour 4, type 4, detail 3.5, motion 4
 * The median of each area is taken; the rating is their average plus the calibration (docs/judge-calibration.json,
 * never above 0). It passes at 4 or more with no area under 3.5 (one weak area cannot hide behind the rest). When two
 * judges differ by more than 1 on an area, a third is asked. review.md's "Rating: N/5" line must say the result.
 *
 * docs/judge-calibration.json: [{"date", "site", "judged": 4.2, "tzvi": 3, "words": "very basic"}, ...]. Every
 * verdict Tzvi gives on a judged site is added, his words and the number they mean on the judge's scale
 * (5 one of the best of its kind anywhere, 4 clearly professional, 3 a decent small-business site). The offset is the
 * average of tzvi minus judged over the last five, so the judges are held to his eye.
 *
 * FEEDBACK.md in a build: every correction Tzvi gives about it, his exact words, one per line:
 *   - open: "the iron floats away, it needs to look natural" (22 Nov 2026)
 *   - done: "the iron floats away..." (22 Nov 2026) proof: gen/fire/film-sheet.jpg
 * A build with an open item, or a done item whose proof file is missing, is not shown or published.
 *
 *   node scripts/judges.mjs --brief             prints the brief every judge is given, word for word
 *   node scripts/judges.mjs --brief-plan        the brief for judging CONCEPT.md's ## Body before the grey boxes are built
 *   node scripts/judges.mjs --brief-variants    the brief for ranking versions of one screen (scripts/variants-sheet.mjs, 3aj.18)
 *   node scripts/judges.mjs --ad-brief          the brief for an ad's judges (ad rule A29.4; ad-blueprint.mjs reads their file)
 *   node scripts/judges.mjs --headline-brief    the brief for the judges who pick an ad's headline (A2.11 with A29.4)
 *   node scripts/judges.mjs --refs <folder> <page url> [--owner "<words>"|<file>] [--out <dir>]
 *                                               one round against the owner's references: records our page (laptop and phone), contact-sheets
 *                                               each reference video, writes brief.md and judge-1.md / judge-2.md to send
 *   node scripts/judges.mjs <build-folder>      prints the rating and the feedback state; exit 1 on a problem.
 *   node scripts/judges.mjs <file.md>           rates one judging file, such as gen/board/judged.md (rules 3aj.10).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const AREAS = ['layout', 'light', 'colour', 'type', 'detail', 'motion', 'wow'];
// wow joined on 23 Nov 2026; a review judged before it has six areas and is read with six
const OLD = AREAS.slice(0, 6);

// The brief every judge is given, word for word (Tzvi, 23 Nov 2026: "I want the judgement to be mainly based off of how
// the actual site actually looks more than if there's reviews. I'll want my sites to look unique, memorable and
// beautiful with amazing eye catching effects like our inspo and websites sources and Pinterest"). Two judges were
// marking Clean Plus down first for having no reviews, which only the owner can give and no design change can fix.
export const JUDGE_BRIEF = `You are a design judge. You did not build this site and have no stake in it.
You are shown our site beside the best sites of its kind and the inspiration it was built from (our studied sites,
website sources and Pinterest picks). Judge only how our site LOOKS and MOVES: is it unique, memorable and beautiful,
with eye-catching effects a visitor would remember, as good as those references?
Do NOT mark it down for missing reviews, ratings, testimonials, press logos, team photos, FAQs or for how much content
it has: those come from the owner later. Judge the design of what is there.
Our owner's standing rules: never suggest anything that breaks them. A price never counts up or animates (only a number
the business wants to impress with, like ratings or clients served, may count). No long dashes in any text. Prices show only
in the business's own currency. A customer never signs in to order or review. When you are given a second strip made at
1000 wide (screens-narrow.jpg, a side pane), judge it too: at that width nothing may sit on top of anything else.
When you are given a sheet of the page every half screen (flow-*.jpg), judge from it how each section hands over to the
next: a screen of empty ground, a hard edge where nothing carries across, or a section that starts as a new block counts
against layout and motion; something of the section before still on screen as the next arrives counts for them.
Judge size and scale only from the full-size screens (one picture per screen, at the real phone or laptop width),
never from a contact sheet, where every screen is shrunk and everything reads as too small.
The pictures are stills taken after each screen has finished arriving; a still cannot show motion, so judge motion
from the contact sheet of the recorded preview and the motion notes you are given, never from a still alone.
When you are given burst sheets (preview-burst-*.jpg: six frames of one moment, a fraction of a second apart, in
reading order), compare their frames to see what moves and how; motion that shows there counts.
The scale is set by pictures, not words: the anchor-*.jpg files are sites already scored, each named with its score
(anchor-5: one of the most striking sites of its kind; anchor-4: clearly professional and memorable; anchor-3: decent
but forgettable, a verdict our owner gave himself). Score by comparing, not by feel. First put our site beside each
anchor and decide: better, level or worse. Then place each area on that ladder: level with anchor-4 is 4, between
anchor-4 and anchor-5 is 4.25 to 4.75, between anchor-3 and anchor-4 is 3.25 to 3.75, and so on. Quarter points are
allowed and expected: two versions that differ must not get the same number. An anchor from another trade still sets
the level; judge the craft, not the trade.
Score seven areas from 1 to 5:
  layout (composition, rhythm, variety between sections), light (depth, photography, light and shadow),
  colour, type, detail (finish, craft, small touches), motion (effects and how things move and react),
  wow (unique, memorable, eye-catching: would someone remember this site tomorrow and show it to a friend?).
Answer with one line first, exactly:
Judge: layout N, light N, colour N, type N, detail N, motion N, wow N
then one line exactly: Versus: anchor-5 better|level|worse, anchor-4 better|level|worse, anchor-3 better|level|worse
then, when you are given section-*.jpg pictures, one line scoring each section on the same ladder (its look overall),
named as in its file name, e.g. "Sections: menu 3.5, special 3.25, chanukah 4"
then one line "Alike: <the two sections that look most alike, and why>" (a note for the builder; it caps nothing),
then up to 5 short bullets: what would most make the site more striking, naming the screen, and last one line
"To a 5:" naming the one or two changes that would make it one of the most striking sites of its kind.
When you are judging first screens for the owner to pick between (not a finished site), add one line
"Film: yes, <why>" when this screen could reach a 4 only with a generated scroll film (moving clips), or "Film: no, <why>"
when code and the owner's own photos can get it there.
Last, one line exactly: Remember: <what a visitor would tell a friend about the FIRST screen, in under ten words>,
or "Remember: nothing" if nothing on it would be retold.`;
// The plan judged before anything is built (Tzvi, 29 Nov 2026: "make it a 5 before we even build anything rather than
// build judge and remake"): Boxed Israel's grey boxes went 3, 3.5, 3.5 on notes a reading of the plan would have found
export const PLAN_BRIEF = `You are a design judge. You did not write this plan and have no stake in it.
You are given a written plan for a site's home page (each section, its ground colour, the showpiece, the thread that
runs through it, the motion with numbers) and the best sites of its kind. Nothing is built yet. Picture the page.
Check: does every section have a different ground or shape from the one before; is the showpiece full-screen with no
empty area; does the thread show in every section; is there a second big moment after the opening; is any card,
label or picked item at risk of being cut off on a 390 px phone?
Light and photography cannot be judged on paper: do not score them, and do not lower other areas for them.
Answer with one line first, exactly:
Plan: layout N, colour N, motion N, wow N
then a list headed "To a 5:" of every change the plan needs to be one of the most striking sites of its kind,
each naming its section and saying exactly what to build.`;
// Versions of one screen side by side (rules 3aj.18, 27 Nov 2026): the judges rank them before one is chosen, so a
// fix is chosen with everything that sits on it, never judged alone after the build
export const VARIANTS_BRIEF = `You are a design judge. You did not build this site and have no stake in it.
You are shown versions A, B and maybe C of ONE screen of a site, side by side (scripts/variants-sheet.mjs), and the
best sites of its kind. Judge only how each LOOKS: light (depth, photography, light and shadow), layout, colour, type
and wow (would someone remember it tomorrow). Do not judge missing reviews or content.
Score on the same scale as a whole site (rules 3aj.30): 5 one of the most striking sites of its kind anywhere; 4 clearly
professional and memorable, level with the references; 3 decent but forgettable. Rank against the references, not
only against each other: a version is not a 4 because the others are weaker. Be strict.
Answer with one line per version first, exactly:
A: layout N, light N, colour N, type N, wow N
B: layout N, light N, colour N, type N, wow N
then one line "Best: <letter>" and up to 3 short bullets: what the best one still needs, and what the others do
better that it should take.`;
// Ads are judged by someone who did not make them too (Tzvi, 28 Nov 2026: "Yes for ads"; ad rule A29.4). The maker
// used to write its own "Score: N" for A9.7, A10.7 and A10.8, and the maker is the judge most easily convinced.
export const AD_JUDGE_BRIEF = `You are an ad judge. You did not make this ad and have no stake in it.
You are shown one sheet: our ad (or the sketch of its planned last frame) beside ads that scored 5 of 5 in our library
of the best real ads (or, for a moving ad, six of its frames above three 5/5 moving ads). Judge only what is on the sheet; you are not told why it was made.
Score it on the library's scale, 1 to 5, half points allowed: 5 stops the scroll as well as those references, one idea
you get in a second, the product the hero; 4 professional but you would scroll past; 3 a good photo with a headline;
2 or 1 cluttered, unclear or bland. A moving ad: a 5 acts one idea out (it builds, falls in, gets eaten, splits);
words appearing over a still photo is a 3. Be strict; compare directly with the references.
Answer with one line first, exactly:
Judge: N
then up to 3 short bullets: what would most lift it to a 5.`;
// The headline picked by someone who did not write it (A2.11 with A29.4, 28 Nov 2026). The judge gets the business's
// facts and the numbered headlines that survived A2.11's cut, never the writer's reasons or favourite.
export const AD_HEADLINE_BRIEF = `You are a headline judge. You did not write these headlines and have no stake in them.
You are given what the business is and sells (facts only) and a few numbered headlines for its ad.
Pick the one that works best on a phone feed: a stranger who never heard of the business knows from it alone what is
offered and why they would want it; short (2 to 6 words is best); intriguing, so it stops the scroll; in plain words
a person would say. A pun only counts if the offer is still clear without knowing the business.
Answer with one line first, exactly:
Judge: pick N
then up to 3 short bullets: why it beats the others, and what would make it stronger.`;
// The scored sites that set the scale, with their full paths, printed under the brief (rules 3at.3, Tzvi, 30 Nov 2026:
// "All four"). Boxed Israel v16 was judged from the brief alone with no anchors beside it, and scored below v15 though
// it fixed what both judges asked: a judging with no fixed pictures measures the judge, not the site.
export function anchorList() {
  const dir = path.join(ROOT, 'docs', 'judge-anchors');
  const rows = JSON.parse(fs.readFileSync(path.join(dir, 'anchors.json'), 'utf8'));
  return '\n\nThe anchors (open every one before scoring; they are the same pictures in every judging of every site):\n'
    + rows.map((a) => `- ${path.join(dir, a.file)}: ${a.score}, ${a.what}`).join('\n');
}
// judgings dated from this day must keep each judge's Versus: line, the proof the anchors were open (3at.3)
const SINCE_VERSUS = Date.UTC(2026, 11, 1);
const median = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function calibration() {
  try {
    const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'judge-calibration.json'), 'utf8')).slice(-5);
    // one verdict is one site's story, not a trend (30 Nov 2026: Tzvi's single "3" on Cakes by Tova took 0.42 off every
    // site); his verdicts also set the anchors (docs/judge-anchors), which carry them into every judging anyway
    if (rows.length < 3) return 0;
    return Math.min(0, rows.reduce((s, r) => s + (r.tzvi - r.judged), 0) / rows.length);
  } catch { return 0; }
}

export function judgeReview(text) {
  const lines = [...text.matchAll(/^Judge\s*\d+\s*:(.*)$/gim)];
  // the newest judging only: the lines after the last heading that holds a Judge line
  const last = text.lastIndexOf('\n## ', lines.length ? lines[lines.length - 1].index : 0);
  const now = lines.filter((m) => m.index > last);
  const areas = now.every((m) => /\bwow\s*\d/i.test(m[1])) ? AREAS : OLD;
  const judges = now.map((m) => Object.fromEntries(areas.map((a) => [a, Number((new RegExp(`${a}\\s*(\\d(?:\\.\\d+)?)`, 'i').exec(m[1]) || [])[1])])));
  if (judges.length < 2) return { why: `review.md has ${judges.length} "Judge N: layout .., light .., colour .., type .., detail .., motion .." lines; two judges that did not build the site (3aj.4)` };
  const missing = judges.flatMap((j, i) => areas.filter((a) => !(j[a] >= 1 && j[a] <= 5)).map((a) => `judge ${i + 1} ${a}`));
  if (missing.length) return { why: `review.md judges miss a score from 1 to 5 for: ${missing.join(', ')} (3aj.4)` };
  const apart = areas.filter((a) => Math.max(...judges.map((j) => j[a])) - Math.min(...judges.map((j) => j[a])) > 1);
  if (apart.length && judges.length < 3) return { why: `the judges differ by more than 1 on ${apart.join(', ')}: ask a third judge (3aj.4)` };
  const headDay = (/^##[^\n]*?\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* (20\d\d)\b/m.exec(text.slice(Math.max(0, last))) || []);
  const when = headDay[1] ? Date.UTC(+headDay[3], 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(headDay[2]) / 3, +headDay[1]) : 0;
  const versus = (text.slice(Math.max(0, last)).match(/^[-*\s]*Versus\s*\d*\s*:.*anchor-5/gim) || []).length;
  if (when >= SINCE_VERSUS && versus < judges.length) return { why: `the newest judging has ${versus} "Versus: anchor-5 .., anchor-4 .., anchor-3 .." line(s) for ${judges.length} judges: give each judge the anchors (judges.mjs --brief lists them) and keep each judge's Versus: line (3at.3)` };
  const med = Object.fromEntries(areas.map((a) => [a, median(judges.map((j) => j[a]))]));
  const off = calibration();
  const rating = Math.round((areas.reduce((s, a) => s + med[a], 0) / areas.length + off) * 100) / 100;
  const low = areas.filter((a) => med[a] + off < 3.5);
  const said = Number((/^Rating:\s*(\d(?:\.\d+)?)\s*\/\s*5/m.exec(text) || [])[1]);
  const why = rating < 4 ? `rated ${rating} of 5 after calibration ${off.toFixed(2)} (areas ${areas.map((a) => `${a} ${med[a]}`).join(', ')}): fix the lowest and judge again until 4 (3aj.4)`
    : low.length ? `${low.join(', ')} under 3.5 after calibration: one weak area cannot hide behind the rest (3aj.4)`
    : !(Math.abs(said - rating) < 0.06) ? `review.md's "Rating:" line must say ${rating}/5 (median per area, calibration ${off.toFixed(2)})` : '';
  // what a visitor would retell about the first screen (Tzvi, 28 Nov 2026, from Cakes by Tova: ten rounds of polish
  // left a forgettable opening at 3.4). Judgings from before this line was asked have none and are not held to it.
  const now_ = text.slice(Math.max(0, last));
  const tell = (now_.match(/^Remember\s*:.*$/gim) || []).map((l) => l.replace(/^Remember\s*:\s*/i, '').trim());
  // each section on the same ladder (30 Nov 2026): the median per section, weakest first, so a round fixes the section
  // that drags the site down instead of guessing from one blended number
  const secs = {};
  for (const m of now_.matchAll(/^Sections\s*\d*\s*:(.*)$/gim)) for (const s of m[1].matchAll(/([\w-]+)\s+(\d(?:\.\d+)?)/g)) (secs[s[1]] ||= []).push(Number(s[2]));
  const sections = Object.entries(secs).map(([k, v]) => [k, median(v)]).sort((a, b) => a[1] - b[1]);
  const alike = (now_.match(/^Alike\s*\d*\s*:.*$/gim) || []).map((l) => l.replace(/^Alike\s*\d*\s*:\s*/i, '').trim());
  const blank = tell.filter((t) => /^(?:nothing|none|-|).?$/i.test(t)).length;
  const forget = tell.length >= 2 && blank * 2 > tell.length
    ? `${blank} of ${tell.length} judges would remember nothing of the first screen: give the opening one idea of the business's own before polishing the rest (3aj.4)` : '';
  return { why: why || forget, rating, med, off, tell, sections, alike };
}

// An ad's judging file (docs/ads/gen/<name>/judges.md, A29.4). Per rule, the sheet the judges saw, then each judge's
// own answer kept whole, its first line and the bullets under it, so a number nobody said cannot pass as a judge:
//   A9.7 sheet: docs/ads/gen/<name>/vs-library.jpg
//   A9.7 Judge 1: 4.5
//     - the cup is a third of the width; make it the hero
//   A9.7 Judge 2: 5
//     - ...
// A headline pick (A2.11) is the same with "A2.11 headlines: 1) ... 2) ..." and "A2.11 Judge 1: pick 3".
const LEAD = '^\\s*(?:[-*]\\s*)?';   // a line may be written as a bullet itself
function judgeBlocks(text, id, value, needSheet = true) {
  const esc = id.replace(/\./g, '\\.'), lines = text.split(/\r?\n/), by = new Map();
  const head = new RegExp(`${LEAD}${esc}\\s+Judge\\s*(\\d+)\\s*:\\s*${value}`, 'i');
  const other = /^\s*(?:[-*]\s*)?A\d+[\w.]*\s+(?:Judge\s*\d+|sheet|headlines)\s*:/i;   // the next judge's line or another rule's
  for (let i = 0; i < lines.length; i++) {
    const m = head.exec(lines[i]); if (!m) continue;
    const words = [];
    for (let k = i + 1; k < lines.length; k++) {
      if (other.test(lines[k])) break;
      if (!lines[k].trim()) { if (words.length) break; continue; }   // a blank line before the bullets is allowed
      if (/^\s*[-*]\s+\S/.test(lines[k])) words.push(lines[k].trim()); else break;
    }
    by.set(m[1], { v: Number(m[2]), words });   // one answer per judge number: a pasted line twice is still one judge
  }
  const sheet = (new RegExp(`${LEAD}${esc}\\s+sheet\\s*:\\s*\`?([^\\s\`]+)`, 'im').exec(text) || [])[1];
  const problems = [];
  if (!sheet && needSheet) problems.push(`no "${id} sheet: <file>" line naming the sheet the judges saw`);
  else if (sheet && !/\.(?:jpe?g|png|webp|gif|mp4)$/i.test(sheet)) problems.push(`${id} sheet ${sheet} is not a picture or video`);
  else if (sheet && !fs.existsSync(path.resolve(ROOT, sheet))) problems.push(`${id} sheet ${sheet} does not exist`);
  const mute = [...by].filter(([, j]) => !j.words.length).map(([k]) => k);
  if (mute.length) problems.push(`${id} judge ${mute.join(', ')} has no words of its own under its line (keep each judge's bullets)`);
  return { by, problems };
}
export function adJudged(text, id) {
  const { by, problems } = judgeBlocks(text, id, '(\\d+(?:\\.\\d+)?)');
  if (problems.length) return { why: `${problems.join('; ')} (A29.4)` };
  const bad = [...by].filter(([, j]) => !(j.v >= 1 && j.v <= 5));
  if (bad.length) return { why: `${id} judge ${bad.map(([k, j]) => `${k} gave ${j.v}`).join(', ')}: scores run from 1 to 5 (A29.4)` };
  const v = [...by.values()].map((j) => j.v);
  if (v.length < 2) return { why: `${v.length} "${id} Judge N: score" line(s); two fresh judges that did not make the ad (A29.4)` };
  if (Math.max(...v) - Math.min(...v) > 1 && v.length < 3) return { why: `${id} judges differ by more than 1 (${v.join(', ')}): ask a third (A29.4)` };
  return { median: median(v), why: '' };
}
// The headline picked by fresh judges (A2.11 with A29.4): each answers "pick N" from the numbered headlines that
// survived the cut; the chosen one must be the most picked. Two judges who disagree call a third, as scores do.
export function adPicked(text, id = 'A2.11') {
  const { by, problems } = judgeBlocks(text, id, 'pick\\s*(\\d+)', false);   // headlines are words: no sheet needed
  const shown = new RegExp(`${LEAD}${id.replace(/\./g, '\\.')}\\s+headlines\\s*:(.*)$`, 'im').exec(text);
  if (!shown) problems.push(`no "${id} headlines: 1) ... 2) ..." line with what the judges were shown`);
  if (problems.length) return { why: `${problems.join('; ')} (A29.4)`, picks: [] };
  const offered = new Set([...shown[1].matchAll(/(?:^|\s)(\d+)\)/g)].map((m) => Number(m[1])));
  const picks = [...by.values()].map((j) => j.v);
  const stray = picks.filter((p) => !offered.has(p));
  if (stray.length) return { why: `${id} pick ${stray.join(', ')} is not one of the headlines shown (${[...offered].join(', ')}) (A29.4)`, picks };
  if (picks.length < 2) return { why: `${picks.length} "${id} Judge N: pick K" line(s); two fresh judges pick the headline (A29.4)`, picks };
  const count = {}; for (const p of picks) count[p] = (count[p] || 0) + 1;
  const top = Math.max(...Object.values(count));
  if (top === 1 && picks.length < 3) return { why: `${id} the two judges picked different headlines (${picks.join(', ')}): ask a third (A29.4)`, picks };
  return { why: '', picks, best: Object.keys(count).filter((k) => count[k] === top).map(Number) };
}

export function feedbackProblems(dir) {
  const f = path.join(dir, 'FEEDBACK.md');
  if (!fs.existsSync(f)) return ['no FEEDBACK.md: Tzvi\'s corrections about this build, his exact words, one "- open:" or "- done: ... proof: <file>" line each, or "- none yet" (3aj.6)'];
  const out = [];
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    if (/^\s*-\s*open\s*:/i.test(l)) out.push(`open feedback: ${l.replace(/^\s*-\s*open\s*:\s*/i, '').slice(0, 140)}`);
    const proof = /^\s*-\s*done\s*:.*\bproof:\s*(\S+)/i.exec(l);
    if (/^\s*-\s*done\s*:/i.test(l) && (!proof || !fs.existsSync(path.join(dir, proof[1])))) out.push(`done feedback without a proof file in the build: ${l.trim().slice(0, 140)}`);
  }
  return out;
}

// the weakest sections first and the judges' "Alike" notes: what the next round fixes
function showParts(j) {
  if (j.sections?.length) console.log(`sections, weakest first: ${j.sections.map(([k, v]) => `${k} ${v}`).join(', ')}`);
  for (const a of j.alike || []) console.log(`alike (fix, not a cap): ${a}`);
}

// One round against references the owner sent (Tzvi, 30 Nov 2026, after six screen recordings of other sites: "compare
// with the videos i sent until we are at a similar standard"; that round was run by hand, this makes it one command):
// our page recorded with watch-site.mjs, each reference video as a contact sheet (2 frames a second, 6 across), a brief
// that adds the references and the owner's words to the judge brief and its anchors, and two judge prompts to hand to
// two fresh Sonnet subagents (each scores alone; then node scripts/judges.mjs <their two Judge: lines in a .md>).
async function refsRound(args) {
  const { spawnSync } = await import('node:child_process');
  const os = await import('node:os');
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
  let owner = opt('--owner'); const out = path.resolve(opt('--out') || path.join(os.tmpdir(), `judge-refs-${Date.now()}`));
  const [refs, url] = args;
  if (!refs || !url || !fs.existsSync(refs) || !fs.statSync(refs).isDirectory()) {
    console.error('usage: node scripts/judges.mjs --refs <folder of reference pictures or videos> <page url> [--owner "<words>"|<file>] [--out <dir>]'); process.exit(2);
  }
  if (owner && fs.existsSync(owner)) owner = fs.readFileSync(owner, 'utf8');
  fs.mkdirSync(path.join(out, 'refs'), { recursive: true });
  // the references: pictures as they are, videos as one sheet each
  const sheets = [];
  for (const f of fs.readdirSync(refs).sort()) {
    const src = path.join(refs, f), ext = path.extname(f).toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) { sheets.push(src); continue; }
    if (!['.mp4', '.webm', '.mov', '.mkv'].includes(ext)) continue;
    const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', src], { encoding: 'utf8' });
    let dur = 10, tall = false;
    try { const j = JSON.parse(probe.stdout); dur = parseFloat(j.format.duration) || 10; tall = j.streams[0].height > j.streams[0].width; } catch { /* keep the guess */ }
    // two frames a second, in sheets of 4 rows (24 frames, 12 s) so the words on them stay readable when a judge opens
    // one; a phone recording is tall, so 6 across at 300 wide, a laptop one 4 across at 480
    const across = tall ? 6 : 4, per = across * 4, n = Math.min(120, Math.max(across, Math.ceil(dur * 2)));
    for (let k = 0, part = 1; k < n; k += per, part++) {
      const ss = (k / 2).toFixed(2), len = (Math.min(per, n - k) / 2).toFixed(2), rows = Math.ceil(Math.min(per, n - k) / across);
      const dst = path.join(out, 'refs', `${path.parse(f).name}-sheet${n > per ? `-${part}` : ''}.jpg`);
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', ss, '-t', len, '-i', src, '-vf', `fps=2,scale=${tall ? 300 : 480}:-2,tile=${across}x${rows}`, '-frames:v', '1', dst]);
      if (r.status === 0) sheets.push(dst); else console.error(`judges --refs: could not make sheet ${part} of ${f}`);
    }
  }
  if (!sheets.length) { console.error(`judges --refs: no pictures or videos in ${refs}`); process.exit(2); }
  // our page, recorded the same way the references were watched: on a laptop and on a phone (1 Dec 2026: Homespread's
  // loaf and story act ran on laptops only, and on Tzvi's phone nothing moved; no judge had seen a phone)
  const record = (dir, extra) => {
    console.log(`recording ${url}${extra.length ? ' as a phone' : ''} (watch-site.mjs, a few minutes)...`);
    const w = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'watch-site.mjs'), path.join(out, dir), url, ...extra], { stdio: 'inherit', cwd: ROOT });
    if (w.status !== 0) { console.error('judges --refs: watch-site.mjs failed; nothing written'); process.exit(1); }
    return fs.readdirSync(path.join(out, dir)).filter((f) => /\.(jpg|png|json)$/.test(f)).map((f) => path.join(out, dir, f));
  };
  const ours = record('ours', []), phone = record('phone', ['--phone']);
  const brief = `${JUDGE_BRIEF}${anchorList()}

This round also has the owner's own references: the sites he sent as the standard to reach (one contact sheet per
recording, two frames a second, in reading order, or a picture). Open every one. Besides the scale above, say for
each reference whether our site is at a similar standard (better, level, worse) and why, in one line each:
"Refs: <name> level, <name> worse (why), ..." after the Versus: line. Then name what the references do that ours does
not (how one scene flows into the next, where the words sit, how the object moves) in your bullets.
${owner ? `\nThe owner's words about this round, his own:\n${owner.trim()}\n` : ''}
The references:
${sheets.map((s) => `- ${s}`).join('\n')}

Our site (${url}), recorded on a laptop (1280 x 800): the opening, the mouse and the scroll as sheets, and what follows
or moves (summary.json):
${ours.map((s) => `- ${s}`).join('\n')}

The same page on a phone (390 x 844, scrolled a swipe at a time). Score the phone too: add one line after your Judge:
line, exactly "Phone: layout N, motion N, wow N", and say in a bullet what moves on the laptop but not on the phone.
${phone.map((s) => `- ${s}`).join('\n')}
`;
  fs.writeFileSync(path.join(out, 'brief.md'), brief);
  for (const k of [1, 2]) fs.writeFileSync(path.join(out, `judge-${k}.md`), `You are judge ${k} of 2. Work alone: you will not see the other judge.\n`
    + 'Open every file named below with the Read tool before you score, then answer exactly as the brief says.\n\n' + brief);
  console.log(`\nbrief: ${path.join(out, 'brief.md')}\njudge prompts (send each to its own fresh Sonnet subagent):\n  ${path.join(out, 'judge-1.md')}\n  ${path.join(out, 'judge-2.md')}`);
  console.log(`then: put their two answers in one .md and run node scripts/judges.mjs <that file>`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  if (process.argv[2] === '--refs') { await refsRound(process.argv.slice(3)); process.exit(0); }
  if (process.argv[2] === '--brief') { console.log(JUDGE_BRIEF + anchorList()); process.exit(0); }
  if (process.argv[2] === '--brief-plan') { console.log(PLAN_BRIEF); process.exit(0); }
  if (process.argv[2] === '--brief-variants') { console.log(VARIANTS_BRIEF); process.exit(0); }
  if (process.argv[2] === '--ad-brief') { console.log(AD_JUDGE_BRIEF); process.exit(0); }
  if (process.argv[2] === '--headline-brief') { console.log(AD_HEADLINE_BRIEF); process.exit(0); }
  const dir = process.argv[2] && (fs.existsSync(process.argv[2]) ? process.argv[2] : path.join(ROOT, 'scrollcraft', 'builds', process.argv[2]));
  if (!dir) { console.error('usage: node scripts/judges.mjs <build-folder>'); process.exit(2); }
  // a judging file on its own, such as a build's gen/board/judged.md (rules 3aj.10): only the rating, no feedback check
  if (/\.md$/i.test(dir)) {
    const j = judgeReview(fs.readFileSync(dir, 'utf8'));
    console.log(j.rating !== undefined ? `rating ${j.rating}/5 (calibration ${j.off.toFixed(2)})` : 'no rating yet'); showParts(j);
    if (j.why) console.log(`- ${j.why}`);
    process.exit(j.why ? 1 : 0);
  }
  const review = path.join(dir, 'review.md');
  const j = fs.existsSync(review) ? judgeReview(fs.readFileSync(review, 'utf8')) : { why: 'no review.md' };
  const fb = feedbackProblems(dir);
  console.log(j.rating !== undefined ? `rating ${j.rating}/5 (calibration ${j.off.toFixed(2)})` : 'no rating yet'); showParts(j);
  for (const p of [j.why, ...fb].filter(Boolean)) console.log(`- ${p}`);
  process.exitCode = j.why || fb.length ? 1 : 0;
}
