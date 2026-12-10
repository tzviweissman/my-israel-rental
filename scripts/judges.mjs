/**
 * Two judges, per area, corrected by Tzvi; and his feedback kept until it is proved fixed (Tzvi, 22 Nov 2026: "All 7",
 * from the Cook loop by the author of taste-skill; rules 3aj.4 and 3aj.6). check-build and publish-page ask here.
 *
 * review.md holds one line per judge, each a fresh Sonnet subagent that did not build the site and is given only the
 * screens beside the two top sites (compare.jpg) and the scale, never the builder's opinion:
 *   Judge 1: layout 4, light 4, colour 3.5, type 4, detail 4, motion 4
 *   Judge 2: layout 4.5, light 4, colour 4, type 4, detail 3.5, motion 4
 * The median of each area is taken; the rating is their weighted average (WEIGHT below: layout with flow, motion and
 * wow 1.5, light and detail 0.5, colour and type 1), stretched onto the true scale (calibration() below). It passes
 * at 4 or more with no area under 3.5 (one weak area cannot hide behind the rest). When two judges differ by more than
 * 1 on an area, a third is asked. review.md's line says both: "Rating: 4.13/5 (judges 3.78)".
 *
 * docs/judge-calibration.json: [{"date", "site", "judged": 4.2, "tzvi": 3, "words": "very basic"}, ...]. Every
 * verdict Tzvi gives on a judged site is added, his words and the number they mean
 * (5 one of the best of its kind anywhere, 4 clearly professional, 3 a decent small-business site). With the juried
 * award sites (docs/judge-juries.json, each a 5) they set the stretch, so the judges are held to his eye.
 *
 * FEEDBACK.md in a build: every correction Tzvi gives about it, his exact words, one per line:
 *   - open: "the iron floats away, it needs to look natural" (22 Nov 2026)
 *   - done: "the iron floats away..." (22 Nov 2026) proof: gen/fire/film-sheet.jpg
 * A build with an open item, or a done item whose proof file is missing, is not shown or published.
 *
 *   node scripts/judges.mjs --brief             prints the brief every judge is given, word for word
 *   node scripts/judges.mjs --brief-flow        the brief for judging a film's flow sheet before any clip is paid for
 *   node scripts/judges.mjs --brief-plan        the brief for judging CONCEPT.md's ## Body before the grey boxes are built
 *   node scripts/judges.mjs --brief-variants    the brief for ranking versions of one screen (scripts/variants-sheet.mjs, 3aj.18)
 *   node scripts/judges.mjs --variants <file.md>  the best of a mockups round (3aj.30), its reach and gaps; exit 1 when it reaches under 4.5
 *   node scripts/judges.mjs --ad-brief          the brief for an ad's judges (ad rule A29.4; ad-blueprint.mjs reads their file)
 *   node scripts/judges.mjs --headline-brief    the brief for the judges who pick an ad's headline (A2.11 with A29.4)
 *   node scripts/judges.mjs --refs <folder> <page url> [--owner "<words>"|<file>] [--out <dir>]
 *                                               one round against the owner's references: records our page (laptop and phone), contact-sheets
 *                                               each reference video, writes brief.md and judge-1.md / judge-2.md to send
 *   node scripts/judges.mjs <build-folder>      prints the rating and the feedback state; exit 1 on a problem.
 *   node scripts/judges.mjs <file.md>           rates one judging file, such as gen/board/judged.md (rules 3aj.10).
 *   node scripts/judges.mjs --self-test         checks the rating rules on made-up judgings (the Feel cap, Idea lines)
 *
 * From 2 Dec 2026 (Tzvi: "Yes, build them", from the Awwwards jury skill): each judge writes "Idea:" before scoring,
 * the phone's measured scroll ("Feel:", scripts/check-feel.mjs) caps motion, and every rating is printed beside what
 * the same judges gave real Sites of the Day (docs/judge-juries.json).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const AREAS = ['layout', 'light', 'colour', 'type', 'detail', 'motion', 'wow'];
// wow joined on 23 Nov 2026; a review judged before it has six areas and is read with six
const OLD = AREAS.slice(0, 6);
// Tzvi, 7 Dec 2026: "give light and detail a little less weight and uniqueness, motion, and flow more weight".
// Flow is judged under layout (how each section hands over to the next). Light and detail weigh half and may sit at 3;
// every other area still needs 3.5.
const WEIGHT = { layout: 1.5, light: 0.5, colour: 1, type: 1, detail: 0.5, motion: 1.5, wow: 1.5 };
const FLOOR = { light: 3, detail: 3 };

// The flow sheet's brief (Tzvi, 9 Dec 2026: Boxed's descent opened in clouds that "feel a bit random"; every still
// scored well alone, and what was missing was the link between scenes, which no other brief asks about).
const FLOW_BRIEF = `You are judging how a website's scroll story flows, before its film is made. Beside it is the scroll
sheet of a site of the same kind that scores 4 or more. Our strip is one still per scene, in scroll order, from the
first screen to the film's last frame.

For every cut between two scenes, one line:
Cut N (scene A -> scene B): carries: <the object, shape, colour or camera path that is on screen on both sides, or NONE> | feels: natural | a jump | random
Then: Weakest cut: N, and in one sentence what would carry across it, using something already on screen.
Then: Versus: how the reference carries its cuts that ours does not, in one sentence.
A cut is NONE when the customer would not know why the next scene follows. Judge as a customer, not a designer.`;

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
When you score a reference site itself (to add it to docs/inspo/top-sites.md), score it from its watch-site.mjs
opening and scroll sheets: an effect that only shows while moving counts in every area it lifts, and a still caught
between two effects is never read as an empty page.
When you are given burst sheets (preview-burst-*.jpg: six frames of one moment, a fraction of a second apart, in
reading order), compare their frames to see what moves and how; motion that shows there counts.
The motion-*.jpg sheets show one scroll scene at five points from its start to its end, as a visitor scrolls
through it: score its motion from them, not from any note about it.
The scale is set by pictures, not words: the anchor-*.jpg files are sites already scored, each named with its score
(anchor-5: one of the most striking sites of its kind; anchor-4: clearly professional and memorable; anchor-3: decent
but forgettable, a verdict our owner gave himself). Score by comparing, not by feel. First put our site beside each
anchor and decide: better, level or worse. Then place each area on that ladder: level with anchor-4 is 4, between
anchor-4 and anchor-5 is 4.25 to 4.75, between anchor-3 and anchor-4 is 3.25 to 3.75, and so on. Quarter points are
allowed and expected: two versions that differ must not get the same number. An anchor from another trade still sets
the level; judge the craft, not the trade.
Score seven areas from 1 to 5:
  layout (composition, rhythm, variety between sections, and flow: how each section hands over to the next), light (depth, photography, light and shadow),
  colour, type, detail (finish, craft, small touches), motion (effects and how things move and react),
  wow (unique, memorable, eye-catching: would someone remember this site tomorrow and show it to a friend?).
When you are given a line that starts "Feel:", it is how the page scrolled on a phone, measured: motion is never
above 3.75 for a page measured ROUGH, never above 3.5 for one measured SLOW, however good the stills look. Copy that
line into your answer, word for word.
Before you score, and before you open the anchors, answer with one line first, exactly:
Idea: <the one idea of this site as you read it from its own pictures, in under fifteen words>, or "Idea: unclear"
then one line exactly, where the first N is the judge number you were given (two judges score each page alone, as
Judge 1 and Judge 2; write Judge 1 when you were given none):
Judge N: layout N, light N, colour N, type N, detail N, motion N, wow N
then one line exactly: Versus: anchor-5 better|level|worse, anchor-4 better|level|worse, anchor-3 better|level|worse
then, when you are given section-*.jpg pictures, one line scoring each section on the same ladder (its look overall),
named as in its file name, e.g. "Sections: menu 3.5, special 3.25, chanukah 4"
then one line "Alike: <the two sections that look most alike, and why>" (a note for the builder; it caps nothing),
then the gap list: for the first screen and for EVERY section you scored under 4.5, one to four lines, each exactly:
Gap: <section> | top: <what the best sites of its kind do there, as seen in compare.jpg or anchor-5> | ours: <what ours does> | change: <the exact change>
A change is exact when a builder can do it without asking what you meant: say what, where, how big (px or share of the
screen), which photo or colour, and what moves, when and how far. "Add depth", "make it pop", "more premium", "more
dynamic" or "a tactile moment" are not changes. Never ask for anything in the "Already built" or "Declined" lists below.
then for each of those sections one line exactly: Reach: <section> N, the score it would get if every Gap for it were done
(be honest: if your gaps would not take it to 4.5, add the gap that would),
then one line exactly:
Forecast: layout N, light N, colour N, type N, detail N, motion N, wow N
the Judge line you would give this whole site once every Gap you listed is done and nothing else changes. It decides
whether the builder builds your gaps or asks again, so be strict: it is held against your next judging of the result.
If it leaves any area under 4, add the gap that would lift it,
then one line "To a 5:" naming the one or two changes that would make it one of the most striking sites of its kind.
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
The carrier (the product that goes down the page) is the show on the best sites: on each section's "from" line the plan
says what it does there ("does:"), its size ("size: S|M|L|XL") and the giant word it meets ("word:"). Picture each one:
would a visitor notice it as a new moment, or as the same object moved along?
Light and photography cannot be judged on paper: do not score them, and do not lower other areas for them.
Answer with one line first, exactly:
Plan: layout N, colour N, motion N, wow N
then one line exactly: Carrier: <section> N, <section> N, ... scoring each section's carrier moment from 1 to 5 on the
same scale, then one line "Weakest carrier: <section> | change: <a stronger action for the carrier there>",
then one line exactly: Forecast: layout N, colour N, motion N, wow N, the scores the FINISHED site will get once it is
built as planned with every change below done. Be strict: it is held against the built site's judging,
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
then one line "Best: <letter>", then one line exactly "Reach: <letter> N": the score the best one would get with the
gaps below done, then one to four lines exactly
Gap: <letter> | top: <what the best sites of its kind do> | ours: <what this version does> | change: <the exact change>
(a change says what, where, how big and which photo or colour; "add depth" or "make it pop" are not changes), and what
the others do better that the best should take, as Gap lines too.`;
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
// The scored sites that set the scale, with their full paths, printed under the brief (rules 3aj.4, Tzvi, 30 Nov 2026:
// "All four"). Boxed Israel v16 was judged from the brief alone with no anchors beside it, and scored below v15 though
// it fixed what both judges asked: a judging with no fixed pictures measures the judge, not the site.
export function anchorList() {
  const dir = path.join(ROOT, 'docs', 'judge-anchors');
  const rows = JSON.parse(fs.readFileSync(path.join(dir, 'anchors.json'), 'utf8'));
  return '\n\nThe anchors (open every one before scoring; they are the same pictures in every judging of every site):\n'
    + rows.map((a) => `- ${path.join(dir, a.file)}: ${a.score}, ${a.what}`).join('\n');
}
// judgings dated from this day must keep each judge's Versus: line, the proof the anchors were open (3aj.4)
const SINCE_VERSUS = Date.UTC(2026, 11, 1), SINCE_FEEL = Date.UTC(2026, 11, 3), SINCE_GAPS = Date.UTC(2026, 11, 4);
const median = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// The judges squeeze the scale (Tzvi, 8 Dec 2026: "our judges are skewed and need to be changed a bit"): Awwwards Sites
// of the Day, the brief's own "one of the best of its kind anywhere", came back 4.16 to 4.39, and sites Tzvi called a
// 3 came back 3.0 to 3.42. So the judges' number is stretched along the straight line that best fits every site whose
// true score we know: Tzvi's verdicts (docs/judge-calibration.json, his number) and the juried award sites
// (docs/judge-juries.json, each a 5). Each new verdict or jury row moves the line. Needs a known 3-ish and a known 5,
// else the judges' number stands. The log (judge-notes.jsonl) and forecast misses stay on the judges' own scale.
export function calibration() {
  try {
    const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', f), 'utf8')); } catch { return []; } };
    const pts = [...read('judge-calibration.json').filter((r) => r.judged && r.tzvi).map((r) => [r.judged, r.tzvi]),
      ...read('judge-juries.json').filter((r) => r.judged).map((r) => [r.judged, 5])];
    if (!pts.some((p) => p[1] <= 3.5) || !pts.some((p) => p[1] >= 4.5)) return null;
    const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    const b = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
    return b > 0 ? { a: my - b * mx, b, n } : null;
  } catch { return null; }
}
// the judges' number on the true scale, 1 to 5
export function onScale(x, c = calibration()) {
  return c ? Math.round(Math.min(5, Math.max(1, c.a + c.b * x)) * 100) / 100 : Math.round(x * 100) / 100;
}
const scaleNote = (c) => c ? `stretched from ${c.n} sites of known score` : 'no stretch';

// Our judges held against real juries (2 Dec 2026; the Awwwards jury skill scored recent Sites of the Day with its own
// critic and kept the gap). docs/judge-juries.json: [{"date","site","url","jury": 7.38, "judged": 4.4, "feel"}], each
// an Awwwards Site of the Day scored by two of our fresh judges with the same brief and anchors, not told what it is.
// Printed beside every rating; it changes no rating and no judge is shown it.
export function juries() {
  try {
    const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'judge-juries.json'), 'utf8')).filter((r) => r.judged && r.jury);
    if (!rows.length) return null;
    const avg = (k) => Math.round(rows.reduce((s, r) => s + r[k], 0) / rows.length * 100) / 100;
    return { n: rows.length, judged: avg('judged'), jury: avg('jury') };
  } catch { return null; }
}

// "Gap: <section> | top: .. | ours: .. | change: .." and "Reach: <section> N" lines (3aj.4, 3 Dec 2026)
export function parseGaps(text) {
  const gaps = [...text.matchAll(/^[-*\s]*Gap\s*\d*\s*:\s*(.+)$/gim)].map((m) => {
    const [section, ...rest] = m[1].split('|').map((s) => s.trim());
    const part = (k) => (rest.find((r) => r.toLowerCase().startsWith(`${k}:`)) || '').slice(k.length + 1).trim();
    const change = part('change');
    return { section: section.toLowerCase(), top: part('top'), ours: part('ours'), change,
      vague: !change || change.split(/\s+/).length < 6 || /\b(?:add depth|more depth|make it pop|pop more|more premium|more dynamic|tactile|more (?:life|energy|polish))\b/i.test(change) };
  });
  const rch = {};
  for (const m of text.matchAll(/^[-*\s]*Reach\s*\d*\s*:\s*(.+)$/gim)) for (const s of m[1].matchAll(/([\w-]+)\s+(\d(?:\.\d+)?)/g)) (rch[s[1].toLowerCase()] ||= []).push(Number(s[2]));
  return { gaps, reach: Object.fromEntries(Object.entries(rch).map(([k, v]) => [k, median(v)])) };
}

export function judgeReview(text, opts = {}) {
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
  if (when >= SINCE_VERSUS && versus < judges.length) return { why: `the newest judging has ${versus} "Versus: anchor-5 .., anchor-4 .., anchor-3 .." line(s) for ${judges.length} judges: give each judge the anchors (judges.mjs --brief lists them) and keep each judge's Versus: line (3aj.4)` };
  const med = Object.fromEntries(areas.map((a) => [a, median(judges.map((j) => j[a]))]));
  const now_ = text.slice(Math.max(0, last));
  // the phone's measured scroll caps motion (2 Dec 2026: Homespread scored 4.0 from stills while its phone drew 8 to
  // 12 pictures a second). The line is check-feel.mjs's own, kept in the judging; a built site judged from this day
  // must have one (opts.built: review.md, never a board or a plan)
  // every judge copies the line; the worst one said counts, so one judge's slip cannot lift the cap
  const feels = [...now_.matchAll(/^[-*\s]*Feel\s*\d*\s*:\s*(SMOOTH|ROUGH|SLOW|UNMEASURED)\b.*$/gim)];
  const feel = ['SLOW', 'ROUGH', 'SMOOTH', 'UNMEASURED'].map((v) => feels.find((m) => m[1].toUpperCase() === v)).find(Boolean) || [];
  if (opts.built && when >= SINCE_FEEL && !feel[1]) return { why: `the newest judging has no "Feel:" line: run node scripts/check-feel.mjs <the home page> (judge-pack does, and puts it in BRIEF.md) and keep its line in review.md (3aj.4)` };
  // ponytail: neither cap goes under the 3.5 floor, so a reading taken on a busy computer lowers a rating and never
  // blocks a site by itself; make SLOW 3 once the readings have matched phones in hand a few times
  const cap = { ROUGH: 3.75, SLOW: 3.5 }[(feel[1] || '').toUpperCase()];
  const capped = cap < med.motion ? `motion ${med.motion} held at ${cap}: the phone measured ${feel[1]}` : '';
  if (capped) med.motion = cap;
  const cal = calibration(), off = 0;
  const raw = Math.round(areas.reduce((s, a) => s + med[a] * WEIGHT[a], 0) / areas.reduce((s, a) => s + WEIGHT[a], 0) * 100) / 100;
  const rating = onScale(raw, cal);
  const low = areas.filter((a) => onScale(med[a], cal) < (FLOOR[a] || 3.5) && !(a === 'motion' && capped));   // a held motion score lowers the rating; it is not also the weak area
  const said = Number((/^Rating:\s*(\d(?:\.\d+)?)\s*\/\s*5/m.exec(text) || [])[1]);
  // a Rating: line written before the stretch says the judges' own number; it still matches (sites already made stay as they are)
  const why = rating < 4 ? `rated ${rating} of 5 (judges ${raw}, ${scaleNote(cal)}; areas ${areas.map((a) => `${a} ${med[a]}`).join(', ')}): do every gap in the fix list below in one round, then judge again until 4 (3aj.4)`
    : low.length ? `${low.join(', ')} under 3.5 on the true scale: one weak area cannot hide behind the rest (3aj.4)`
    : !(Math.abs(said - rating) < 0.06 || Math.abs(said - raw) < 0.06) ? `review.md's "Rating:" line must say "Rating: ${rating}/5 (judges ${raw})"` : '';
  // what a visitor would retell about the first screen (Tzvi, 28 Nov 2026, from Cakes by Tova: ten rounds of polish
  // left a forgettable opening at 3.4). Judgings from before this line was asked have none and are not held to it.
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
  // the idea as each judge read it, written before scoring and before any plan is seen (2 Dec 2026, from the Awwwards
  // jury skill's blind critic): the builder sets it beside CONCEPT.md's "## Chosen"; most judges unclear is a fail
  const ideas = (now_.match(/^[-*\s]*Idea\s*\d*\s*:.*$/gim) || []).map((l) => l.replace(/^[-*\s]*Idea\s*\d*\s*:\s*/i, '').trim());
  const vague = ideas.filter((t) => /^(?:unclear|nothing|none|-|).?$/i.test(t)).length;
  const noIdea = ideas.length >= 2 && vague * 2 > ideas.length
    ? `${vague} of ${ideas.length} judges could not say what the site's idea is from its pictures: the plan's idea does not reach the screen (3aj.4)` : '';
  // the gap list (Tzvi, 3 Dec 2026: "we need a way to get the exact instructions needed to reach above a 4"; five
  // loose bullets a round moved Bawk Bawk 0.14 a round): each judge's "Gap: <section> | top: .. | ours: .. | change: .."
  // lines, and "Reach: <section> N", what the section scores once its gaps are done. A change in words nobody can build
  // is marked vague, to be asked again, never guessed at.
  const { gaps, reach } = parseGaps(now_);
  // the judges' own forecast of the whole site once their gaps are done (Tzvi, 8 Dec 2026: "if we can have the judges
  // themselves be able to know what our exact score will be with their suggestions we won't need to keep remaking the
  // sites"): a round is built only when the forecast reaches 4, and each forecast is held against the next judging
  const forecast = forecastOf(now_, off);
  const prevAt = text.lastIndexOf('\n## ', last - 1), prev = last > 0 ? forecastOf(text.slice(Math.max(0, prevAt), last), off) : null;
  const noGaps = when >= SINCE_GAPS && rating < 4 && !gaps.length
    ? 'the judges gave no "Gap:" lines: send judges.mjs --brief as it is now, so each section under 4.5 comes back as exact changes (3aj.4)' : '';
  const short = rating < 4 && forecast?.rating !== undefined && forecast.rating < 4
    ? `the judges forecast ${forecast.rating} once their gaps are done: ask them again for the gaps that reach 4 before building any (3aj.4)` : '';
  return { why: noGaps || short || why || forget || noIdea, rating, raw, cal, med, off, tell, sections, alike, ideas, capped, feel: feel[0], gaps, reach, forecast, prev };
}

// "Forecast: layout N, light N, ..." lines: the median per area, weighted as the rating is
// a plan's forecast has no light or detail (PLAN_BRIEF): the areas every judge gave are weighed, layout, motion and wow
// at least. kind says what it is held against later; the correction is what such forecasts have missed by so far
export function forecastOf(part, off = 0, kind = 'built') {
  const rows = [...part.matchAll(/^[-*\s]*Forecast\s*\d*\s*:(.*)$/gim)].map((m) => Object.fromEntries(AREAS.map((a) => [a, Number((new RegExp(`${a}\\s*(\\d(?:\\.\\d+)?)`, 'i').exec(m[1]) || [])[1])])));
  const areas = AREAS.filter((a) => rows.filter((r) => r[a] >= 1 && r[a] <= 5).length >= 2 && rows.every((r) => !(r[a] >= 1) || r[a] <= 5));
  if (rows.length < 2 || !['layout', 'motion', 'wow'].every((a) => areas.includes(a))) return null;
  const med = Object.fromEntries(areas.map((a) => [a, median(rows.map((r) => r[a]).filter((v) => v >= 1 && v <= 5))]));
  const raw = Math.round((areas.reduce((s, a) => s + med[a] * WEIGHT[a], 0) / areas.reduce((s, a) => s + WEIGHT[a], 0) + off) * 100) / 100;
  const m = forecastMiss(kind);
  // raw and the miss stay on the judges' scale (the log's); the corrected forecast is put on the true scale like a rating
  return { med, raw, miss: m, rating: onScale(raw + (m.n >= 3 ? m.miss : 0)) };
}

// How far forecasts of one kind (plan, first, paper, built) have missed the built site's real rating so far (Tzvi, 8 Dec
// 2026: "continually improve on the forecasts so it can get more and more accurate"): each forecast logged by
// judge-lessons.mjs --add, against the next built judging of the same site. The mean of the newest eight; it corrects
// every new forecast of that kind once three are known.
export function forecastMiss(kind, log = null) {
  try {
    log ||= fs.readFileSync(path.join(ROOT, 'docs', 'judge-notes.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const v = forecastPairs(log).filter((p) => p.kind === kind).slice(-8).map((p) => p.judged - p.forecast);
    return { n: v.length, miss: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100) / 100 : 0 };
  } catch { return { n: 0, miss: 0 }; }
}
export function forecastPairs(log) {
  const out = [];
  log.forEach((r, i) => {
    if (typeof r.forecast !== 'number') return;
    const next = log.slice(i + 1).find((x) => x.site === r.site && x.kind === 'built');
    if (next) out.push({ site: r.site, kind: r.kind, heading: r.heading, forecast: r.forecast, judged: next.rating, gaps: r.gaps || [] });
  });
  return out;
}

// Mockups of one section judged side by side before any is built (3aj.30, Tzvi 3 Dec 2026: "Do all 4"): each judge's
// "A: layout N, light N, colour N, type N, wow N" lines, "Best:", "Reach: <letter> N" and "Gap: <letter> | ..." lines,
// all in one .md. The winner is the best average across judges; it is built when its reach is 4.5 or more, otherwise
// its gaps go into another set of mockups first.
export function judgeVariants(text) {
  const V = ['layout', 'light', 'colour', 'type', 'wow'], per = {};
  for (const m of text.matchAll(/^[-*\s]*([A-C])\s*:\s*(layout.*)$/gim)) {
    const v = V.map((a) => Number((new RegExp(`${a}\\s*(\\d(?:\\.\\d+)?)`, 'i').exec(m[2]) || [])[1])).filter((n) => n >= 1 && n <= 5);
    if (v.length === V.length) (per[m[1].toUpperCase()] ||= []).push(v.reduce((s, n) => s + n, 0) / v.length);
  }
  const scores = Object.entries(per).map(([k, v]) => [k, Math.round(median(v) * 100) / 100]).sort((a, b) => b[1] - a[1]);
  if (!scores.length || Math.min(...Object.values(per).map((v) => v.length)) < 2) return { why: 'two judges, each with an "A: layout N, light N, colour N, type N, wow N" line per version (judges.mjs --brief-variants)' };
  const best = scores[0][0], { gaps, reach: r } = parseGaps(text);
  const reach = r[best.toLowerCase()] ?? scores[0][1];
  return { why: reach >= 4.5 ? '' : `the best version (${best}) reaches ${reach}: make new versions with its gaps done before building any (3aj.30)`,
    scores, best, reach, gaps: gaps.filter((g) => g.section === best.toLowerCase()), others: gaps.filter((g) => g.section !== best.toLowerCase()) };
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
function showParts(j, dir) {
  if (j.capped) console.log(j.capped);
  if (j.ideas?.length) {
    console.log(`the idea as the judges read it: ${j.ideas.map((t, i) => `(${i + 1}) ${t}`).join(' ')}`);
    const plan = dir && fs.existsSync(path.join(dir, 'CONCEPT.md')) && (/^## Chosen\s*\n+([^\n]+)/m.exec(fs.readFileSync(path.join(dir, 'CONCEPT.md'), 'utf8')) || [])[1];
    if (plan) console.log(`the idea as planned (CONCEPT.md): ${plan.slice(0, 220)}`);
  }
  const jury = juries();
  if (jury && j.rating !== undefined) console.log(`award sites with these judges: ${onScale(jury.judged, j.cal)} (judges ${jury.judged}) (${jury.n} Sites of the Day, real juries ${jury.jury}/10); this site is ${(j.raw - jury.judged >= 0 ? '+' : '') + (j.raw - jury.judged).toFixed(2)} beside them on the judges' own scale`);
  if (j.forecast) console.log(`forecast once the gaps are done: ${j.forecast.rating}/5${j.forecast.miss.n >= 3 ? ` (the judges said ${j.forecast.raw}; their last ${j.forecast.miss.n} forecasts missed by ${j.forecast.miss.miss} on average)` : ` (${j.forecast.miss.n} of 3 past forecasts known, so not yet corrected)`}; ${Object.entries(j.forecast.med).map(([a, v]) => `${a} ${v}`).join(', ')}`);
  if (j.prev && j.rating !== undefined) console.log(`last round's forecast was ${j.prev.rating}; judged ${j.rating} (${(j.rating - j.prev.rating >= 0 ? '+' : '') + (j.rating - j.prev.rating).toFixed(2)})`);
  if (j.sections?.length) console.log(`sections, weakest first: ${j.sections.map(([k, v]) => `${k} ${v}`).join(', ')}`);
  for (const a of j.alike || []) console.log(`alike (fix, not a cap): ${a}`);
  // one fix list for the whole round, weakest section first, every judge's gaps under it: done all together, then judged
  if (j.gaps?.length) {
    const score = Object.fromEntries(j.sections || []);
    const order = [...new Set(j.gaps.map((g) => g.section))].sort((a, b) => (score[a] ?? 0) - (score[b] ?? 0));
    console.log(`\nfix list (${j.gaps.length} gaps; do them all, then judge again):`);
    for (const s of order) {
      console.log(`${s}${score[s] !== undefined ? ` ${score[s]}` : ''}${j.reach?.[s] !== undefined ? ` -> reach ${j.reach[s]}` : ''}`);
      for (const g of j.gaps.filter((x) => x.section === s)) console.log(`  - ${g.vague ? 'VAGUE, ask the judge again: ' : ''}${g.change || '(no change given)'}${g.top ? `  [top sites: ${g.top}]` : ''}`);
    }
  }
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
  if (process.argv[2] === '--self-test') {
    const J = (m, extra = '') => `## Judged 9 Dec 2026\nJudge 1: layout 4.5, light 4.5, colour 4.5, type 4.5, detail 4.5, motion ${m}, wow 4.5\nVersus 1: anchor-5 worse, anchor-4 better, anchor-3 better\nJudge 2: layout 4.5, light 4.5, colour 4.5, type 4.5, detail 4.5, motion ${m}, wow 4.5\nVersus 2: anchor-5 worse, anchor-4 better, anchor-3 better\n${extra}`;
    const ok = (name, cond) => { if (!cond) { console.error(`FAIL ${name}`); process.exitCode = 1; } };
    ok('a built site with no Feel line is refused', /no "Feel:" line/.test(judgeReview(J(4.5), { built: true }).why));
    ok('a board with no Feel line is not held to it', !/Feel/.test(judgeReview(J(4.5)).why));
    ok('SMOOTH caps nothing', judgeReview(J(4.5, 'Feel: SMOOTH, on a phone'), { built: true }).med.motion === 4.5);
    ok('ROUGH holds motion at 3.75', judgeReview(J(4.5, '- Feel 1: ROUGH, on a phone'), { built: true }).med.motion === 3.75);
    ok('SLOW holds motion at 3.5 and lowers the rating', judgeReview(J(4.5, 'Feel: SLOW, on a phone'), { built: true }).raw === 4.3);
    ok('light and detail weigh half, motion and wow one and a half', judgeReview('Judge 1: layout 4, light 3, colour 4, type 4, detail 3, motion 4, wow 4\nJudge 2: layout 4, light 3, colour 4, type 4, detail 3, motion 4, wow 4\nRating: 3.87/5\n').raw === 3.87);
    ok('a cap never raises a score', judgeReview(J(3.5, 'Feel: ROUGH, on a phone') + 'Rating: 4.36/5', { built: true }).med.motion === 3.5);
    ok('UNMEASURED caps nothing', judgeReview(J(4.5, 'Feel: UNMEASURED (no graphics chip)'), { built: true }).med.motion === 4.5);
    ok('most judges unclear on the idea fails', /could not say/.test(judgeReview(J(4.5, 'Rating: 4.5/5\nIdea 1: unclear\nIdea 2: Unclear.\n')).why));
    ok('the worst Feel line said counts', judgeReview(J(4.5, 'Feel 1: SMOOTH, on a phone\nFeel 2: slow, on a phone\n'), { built: true }).med.motion === 3.5);
    ok('ideas are kept', judgeReview(J(4.5, 'Idea 1: a loaf cut open\nIdea 2: unclear\n')).ideas.length === 2);
    const G = 'Gap: trays | top: one tray fills the screen | ours: a grid of eight | change: show one 9x13 at 80% of the screen width, the other seven as a strip of 120px tiles under it\nGap: trays | top: x | ours: y | change: add depth\nReach: trays 4.5\nReach: trays 4\n';
    const g = judgeReview(J(3, G));
    ok('gaps are read, a vague one marked', g.gaps.length === 2 && !g.gaps[0].vague && g.gaps[1].vague && g.gaps[0].section === 'trays');
    ok('reach is the median', g.reach.trays === 4.25);
    ok('a low judging from 4 Dec with no gaps is refused', /no "Gap:" lines/.test(judgeReview(J(3).replace(/4.5/g, "3.5")).why) && !/Gap/.test(judgeReview(J(3, G).replace(/4.5,/g, "3.5,")).why));
    const V = 'A: layout 4, light 4, colour 4, type 4, wow 4\nB: layout 4.5, light 4.5, colour 4.5, type 4.5, wow 4.5\nA: layout 4, light 4, colour 4, type 4, wow 4\nB: layout 4.5, light 4.5, colour 4.5, type 4.5, wow 4\nReach: B 4.75\nReach: B 4.5\nGap: B | top: t | ours: o | change: the tray photo 900 px wide, flush left, its shadow 40 px\n';
    const v = judgeVariants(V);
    ok('variants: best, reach and its gaps', v.best === 'B' && Math.abs(v.reach - 4.625) < 0.01 && v.gaps.length === 1 && !v.why);
    ok('variants: a best under 4.5 asks for new versions', /make new versions/.test(judgeVariants(V.replace(/Reach.*\n/g, '')).why));
    const F = 'Forecast 1: layout 4, light 4, colour 4, type 4, detail 4, motion 4, wow 4.5\nForecast 2: layout 4, light 3.5, colour 4, type 4, detail 4, motion 4, wow 4\n';
    const f = judgeReview(J(3, G + F));
    ok('the forecast is the weighted median', f.forecast && Math.abs(f.forecast.raw - 4.03) < 0.02 && !/forecast/.test(f.why));
    ok('a forecast under 4 asks the judges again', /forecast 3\.\d+/.test(judgeReview(J(3, G + F.replace(/ 4(,|\n)/g, ' 3.5$1')).replace(/4\.5,/g, '3.5,')).why));
    ok('the last round\'s forecast is held against this one', Math.abs(judgeReview(J(3, G + F) + J(4.5)).prev.raw - 4.03) < 0.02);
    const L = [{ site: 'a', kind: 'plan', forecast: 4.3, heading: 'p' }, { site: 'b', kind: 'built', rating: 3.5, forecast: 4.2, heading: 'r1' },
      { site: 'a', kind: 'built', rating: 3.8, heading: 'r1' }, { site: 'b', kind: 'built', rating: 3.9, heading: 'r2' }];
    ok('a forecast is held against the next built judging of its own site', JSON.stringify(forecastPairs(L).map((p) => [p.kind, p.judged])) === '[["plan",3.8],["built",3.9]]');
    ok('the miss is the mean of judged minus forecast', forecastMiss('plan', L).miss === -0.5 && forecastMiss('built', L).n === 1);
    ok('a plan forecast without light or detail is weighed', forecastOf('Forecast 1: layout 4, colour 4, motion 4, wow 4\nForecast 2: layout 4, colour 4, motion 4, wow 4\n', 0, 'none').raw === 4);
    const C = { a: -2.133, b: 1.658, n: 6 };
    ok('the stretch puts the best award site at 5 and a basic site near 3', onScale(4.39, C) === 5 && Math.abs(onScale(3.42, C) - 3.54) < 0.02);
    ok('the stretch stays between 1 and 5', onScale(1, C) === 1 && onScale(4.9, C) === 5 && onScale(3.9, null) === 3.9);
    const cal = calibration();
    ok('the files give a stretch: a known 3 and juried 5s', cal && cal.b > 1 && onScale(3.0, cal) < 3.2 && onScale(4.3, cal) > 4.7);
    const R = 'Judge 1: layout 4, light 4, colour 4, type 4, detail 4, motion 4, wow 4\nJudge 2: layout 4, light 4, colour 4, type 4, detail 4, motion 4, wow 4\n';
    ok('a Rating line with the judges\' own number from before the stretch still matches', !/Rating/.test(judgeReview(R + 'Rating: 4/5\n').why) && !/Rating/.test(judgeReview(R + `Rating: ${onScale(4)}/5 (judges 4)\n`).why));
    console.log(process.exitCode ? 'self-test failed' : 'self-test: 25 of 25 pass'); process.exit();
  }
  if (process.argv[2] === '--variants') {
    const v = judgeVariants(fs.readFileSync(process.argv[3], 'utf8'));
    if (v.scores) {
      console.log(`versions: ${v.scores.map(([k, s]) => `${k} ${s}`).join(', ')}; best ${v.best}, reach ${v.reach}`);
      for (const g of v.gaps) console.log(`  - ${g.vague ? 'VAGUE, ask the judge again: ' : ''}${g.change}${g.top ? `  [top sites: ${g.top}]` : ''}`);
      for (const g of v.others) console.log(`  - from ${g.section.toUpperCase()}: ${g.change}`);
    }
    if (v.why) console.log(`- ${v.why}`);
    process.exit(v.why ? 1 : 0);
  }
  if (process.argv[2] === '--brief') { console.log(JUDGE_BRIEF + anchorList()); process.exit(0); }
  if (process.argv[2] === '--brief-flow') { console.log(FLOW_BRIEF); process.exit(0); }
  if (process.argv[2] === '--brief-plan') { console.log(PLAN_BRIEF); process.exit(0); }
  if (process.argv[2] === '--brief-variants') { console.log(VARIANTS_BRIEF); process.exit(0); }
  if (process.argv[2] === '--ad-brief') { console.log(AD_JUDGE_BRIEF); process.exit(0); }
  if (process.argv[2] === '--headline-brief') { console.log(AD_HEADLINE_BRIEF); process.exit(0); }
  const dir = process.argv[2] && (fs.existsSync(process.argv[2]) ? process.argv[2] : path.join(ROOT, 'scrollcraft', 'builds', process.argv[2]));
  if (!dir) { console.error('usage: node scripts/judges.mjs <build-folder>'); process.exit(2); }
  // a judging file on its own, such as a build's gen/board/judged.md (rules 3aj.10): only the rating, no feedback check
  if (/\.md$/i.test(dir)) {
    const j = judgeReview(fs.readFileSync(dir, 'utf8'));
    console.log(j.rating !== undefined ? `rating ${j.rating}/5 (judges ${j.raw}, ${scaleNote(j.cal)})` : 'no rating yet'); showParts(j);
    if (j.why) console.log(`- ${j.why}`);
    // a build's board (gen/board/judged.md): its plan and first-screen forecasts are logged too
    if (/[\\/]gen[\\/]board[\\/]judged\.md$/i.test(path.resolve(dir))) await logJudgings(path.resolve(dir, '..', '..', '..'));
    process.exit(j.why ? 1 : 0);
  }
  const review = path.join(dir, 'review.md');
  const j = fs.existsSync(review) ? judgeReview(fs.readFileSync(review, 'utf8'), { built: true }) : { why: 'no review.md' };
  const fb = feedbackProblems(dir);
  console.log(j.rating !== undefined ? `rating ${j.rating}/5 (judges ${j.raw}, ${scaleNote(j.cal)})` : 'no rating yet'); showParts(j, dir);
  for (const p of [j.why, ...fb].filter(Boolean)) console.log(`- ${p}`);
  process.exitCode = j.why || fb.length ? 1 : 0;
  await logJudgings(dir);
}

// every judging read here goes into docs/judge-notes.jsonl at once, so no forecast is left out of the record that
// corrects the next ones (Tzvi, 8 Dec 2026, "Do all 4"; until then only judge-lessons.mjs --add at a build's end did)
async function logJudgings(dir) {
  // its own process: judge-lessons imports this file, and importing it back from here while this file still runs hangs
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'judge-lessons.mjs'), '--add', path.resolve(dir)], { encoding: 'utf8' });
  const said = (r.stdout || '').split('\n')[0];
  console.log(r.status === 0 && said ? `(${said} to docs/judge-notes.jsonl)` : `(not logged: ${(r.stderr || said || 'no output').trim().split('\n')[0]})`);
}
