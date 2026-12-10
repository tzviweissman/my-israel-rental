#!/usr/bin/env node
/**
 * Publish a hand-built business page (scrollcraft/builds/<folder>) so the
 * live site shows it AT THE BUSINESS'S OWN ADDRESS, /business/<slug>, in
 * place of the standard listing page (Tzvi, 7 Oct 2026, for Blazin' Boards).
 *
 *   node scripts/publish-page.mjs <build-folder> <business-slug> [--check]
 *   e.g. node scripts/publish-page.mjs blazin-boards blazin-boards
 *
 * What it does:
 *   1. Copies the page's own files (*.html, *.css, *.js, assets/) into
 *      frontend/public/pages/<slug>/. Working files stay behind: lab/, src/,
 *      gen/, screenshots/, BRIEF.md, options and test pages.
 *   2. Rewrites relative links in the HTML ("assets/x.jpg", "order.html",
 *      url(assets/...)) to /pages/<slug>/..., because the page is SERVED at
 *      /business/<slug>, where a relative path would resolve under
 *      /business/. Anchors (#order), absolute and external links are left.
 *   3. Marks what the owner may edit in the dashboard (text, photos) with
 *      data-mir-key, keyed by a hash of the original content, so a republish
 *      of unchanged content keeps their edits (routes/marketplace/page_edits.py).
 *   4. Adds the slug to frontend/public/pages/pages.json, the one list both the
 *      server (frontend/server.js) and the browser app (BusinessPage.jsx)
 *      read to know which businesses have a hand-built page.
 *
 * CRA copies public/ into the build, so the files ship with the next
 * frontend deploy. Unpublish: delete frontend/public/pages/<slug>/ and remove
 * the slug from pages.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';

const [folder, slug] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!folder || !slug || !/^[a-z0-9-]{2,60}$/.test(slug)) {
  console.error('usage: node scripts/publish-page.mjs <build-folder> <business-slug>');
  process.exit(1);
}
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
// Its packages must be there before anything is deleted: in a fresh worktree it crashed on parse5 or playwright AFTER it
// had removed the live page folder (23 Oct and 6 Dec 2026). Stop first, and say how to fix it.
for (const [dir, pkg] of [['frontend', 'parse5'], ['.', 'playwright']]) {
  try { createRequire(path.join(ROOT, dir, 'package.json')).resolve(pkg); } catch {
    console.error(`publish-page: ${pkg} is missing in ${path.join(ROOT, dir)}. In a worktree run: node scripts/setup-worktree.mjs`);
    process.exit(2);
  }
}
const SRC = path.join(ROOT, 'scrollcraft', 'builds', folder);
// The local servers below answer byte ranges, as a real host does: without them a film cannot seek, so a film the
// page scrubs from the scroll stayed on its first frame in every check and in the business pages clip (Michal
// Balloons, 25 Oct 2026)
function sendFile(req, res, file, type) {
  const size = fs.statSync(file).size, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (!m || (!m[1] && !m[2])) { res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes' }); fs.createReadStream(file).pipe(res); return; }
  const start = m[1] ? +m[1] : Math.max(0, size - +m[2]), end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (start > end || start >= size) { res.writeHead(416, { 'content-range': `bytes */${size}` }); res.end(); return; }
  res.writeHead(206, { 'content-type': type, 'content-length': end - start + 1, 'content-range': `bytes ${start}-${end}/${size}`, 'accept-ranges': 'bytes' });
  fs.createReadStream(file, { start, end }).pipe(res);
}
const OUT = path.join(ROOT, 'frontend', 'public', 'pages', slug);
const BASE = `/pages/${slug}/`;
// Static files are cached for a year by serve.json, so each publish stamps
// its links: a republished page never runs with last month's CSS.
const STAMP = Date.now().toString(36);
const withStamp = (u) => (/\.html(?:[?#]|$)/i.test(u) ? u : `${u}${u.includes('?') ? '&' : '?'}v=${STAMP}`);
const SKIP_HTML = /^(options|buttons|before|test)[\w-]*\.html$/i;

if (!fs.existsSync(path.join(SRC, 'index.html'))) {
  console.error(`no index.html in ${SRC}`);
  process.exit(1);
}

// A build's own copy of the code keeps the checks it was cut with: Boxed Israel's copy passed a page that main's
// newer check-photos failed (30 Nov 2026). Name every check main has changed since this copy branched off.
try {
  const { execSync } = await import('node:child_process');
  const stale = execSync('git diff --name-only HEAD...origin/main -- scripts/check-*.mjs scripts/check-*.py',
    { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  if (stale) console.warn(`\nWARNING: main has newer checks than this copy; merge origin/main before trusting a pass:\n  ${stale.split('\n').join('\n  ')}\n`);
} catch { /* no origin/main here: nothing to compare */ }

// Every rule is checked on EVERY publish, new page or republish, and every problem is listed at once
// (Tzvi, 24 Oct 2026: "the rules get skipped a lot"; that day three first publishes stopped one problem
// at a time, ten minutes apart, on rules added after the sites were built). Republishes used to skip
// all of this, so a rule broken by a later change went live unseen.
// A rule added after the site was first published is the exception (Tzvi, 29 Oct 2026: "new rules
// shouldnt affect already made sites"): its check is not run until the site's RULES.md answers it.
//   --check   run everything, list every problem, publish nothing (use it before asking to publish)
// The concept sheet (Tzvi, 19 Oct 2026: bland pages shipped although the rules said otherwise) and the
// look-alike check (rules 3p: "why do you keep making everything so similar") stay for new pages only:
// a live page was compared when it first went up, and comparing it with itself would fail.
const CHECK_ONLY = process.argv.includes('--check');
{
  const live = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'frontend', 'public', 'pages', 'pages.json'), 'utf8')); } catch { return []; } })();
  const isNew = !live.includes(slug);
  // A new site runs the first queued site test that fits it (rule 3at.3, docs/parts/tests.tsv; Tzvi, 7 Dec 2026).
  // A warning, never a stop: a site may have a reason, and a live site is never given a test without Tzvi's yes.
  if (isNew && !fs.readdirSync(SRC).some((f) => f.endsWith('.html') && /\sdata-ab="/.test(fs.readFileSync(path.join(SRC, f), 'utf8'))))
    console.warn(`\nsite test: none on this new site. Add the first queued test in docs/parts/tests.tsv that fits it: a shop page shop_page(..., test="costs-in-basket"), any site again(...) after each proof section (repeat-action).\n`);
  const { spawnSync, spawn } = await import('node:child_process');
  const problems = [];
  // the commit check asks for the concept on every publish, so publishing does too: a batch once published five sites
  // that the commit then refused (16 Nov 2026)
  { const { checkConcept } = await import('./check-concept.mjs');
    const c = checkConcept(SRC);
    if (c.length) problems.push(`concept not ready${isNew ? ' (new page)' : ''}:\n- ${c.join('\n- ')}`); }
  if (isNew) {
    const fp = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-fingerprints.mjs'), SRC], { encoding: 'utf8' });
    if (fp.status !== 0) problems.push(`too like a live page:\n${fp.stdout}${fp.stderr}`);
    // the parts after the opening are its own (Tzvi, 17 Nov 2026: "no uniqueness other than the hero"; rules 3ad.1, 3ad.2)
    const sig = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-signature-body.mjs'), SRC], { encoding: 'utf8' });
    if (sig.status !== 0) problems.push(`no signature body (3ad.1):\n${sig.stdout}${sig.stderr}`);
    const alike = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-body-alike.mjs'), SRC], { encoding: 'utf8' });
    if (alike.status !== 0) problems.push(`menu bar, steps or closing band copied from another site (3ad.2):\n${alike.stdout.split('\n').filter((l) => /^SAME/.test(l)).join('\n')}${alike.stderr}`);
    // put beside two of the best of its kind before review (Tzvi, 19 Nov 2026: "see why ours doesnt look as good"; rules 3ag.6)
    const cmp = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-compared.mjs'), SRC], { encoding: 'utf8' });
    if (cmp.status !== 0) problems.push(`not compared with the best of its kind (3ag.6):
${cmp.stdout}${cmp.stderr}`);
    // one animation name, one movement (Bawk Bawk, 1 Dec 2026: a second "turn" stopped the opening platter arriving)
    const kf = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-keyframes.mjs'), SRC], { encoding: 'utf8' });
    if (kf.status !== 0) problems.push(`one animation name used for two movements:\n${kf.stdout}${kf.stderr}`);
    // everything priced in the listings can be ordered (Tzvi, 20 Nov 2026: Tova's decorated cakes were not in her shop; rules 3ah.6)
    const lp = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-listing-prices.mjs'), SRC], { encoding: 'utf8' });
    if (lp.status !== 0) problems.push(`something priced in the listings cannot be ordered (3ah.6):
${lp.stdout}${lp.stderr}`);
  }
  // every line of the rules checklist answered in RULES.md, and answered after the last change. A site built from a
  // blueprint (scripts/blueprint.mjs, Tzvi 1 Nov 2026) has RULES.md written from it here, so it is never stale
  if (fs.existsSync(path.join(SRC, 'BLUEPRINT.md'))) spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'blueprint.mjs'), '--rules', SRC], { encoding: 'utf8' });
  const rules = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-rules.mjs'), SRC], { encoding: 'utf8' });
  // a new site is reviewed by someone who did not build it (rules 3a, 27 Oct 2026; check-build.mjs says how)
  const review = path.join(SRC, 'review.md');
  if (isNew && !(fs.existsSync(review) && /^Verdict:\s*PASS\b/m.test(fs.readFileSync(review, 'utf8'))))
    problems.push('no independent review: review.md with "Verdict: PASS" from a Sonnet subagent that did not build the site (docs/page-review-checklist.md)');
  // judged a 5 beside the best of its kind before anyone sees it (Tzvi, 20 Nov 2026; rules 3ah.7)
  {
    // two judges per area, corrected by Tzvi (rules 3aj.4, 22 Nov 2026); a site made before keeps 3ah.7's one rating
    const { newerRules: nr } = await import('./rule-dates.mjs');
    const { judgeReview, feedbackProblems } = await import('./judges.mjs');
    const older = nr(ROOT, SRC);
    if (isNew && !older.has('R3aj.4')) {
      const j = fs.existsSync(review) ? judgeReview(fs.readFileSync(review, 'utf8'), { built: true }) : { why: 'no review.md' };
      // Tzvi can publish under 4 when the owner is happy (29 Nov 2026, Cakes by Tova at 3.19: "she likes it which is
      // most important so push", then "Ok!" to this line): review.md carries `Tzvi approved: <date>, "<his words>"`,
      // and the rating is printed as a note, not a problem
      const ok = fs.existsSync(review) && /^Tzvi approved:\s*\d{1,2} \w+ \d{4},\s*".{8,}"/m.exec(fs.readFileSync(review, 'utf8'));
      if (j.why && ok) console.log(`rating under 4, published on Tzvi's approval: ${ok[0]} (${j.why})`);
      else if (j.why) problems.push(`not judged 4 or more by two judges (rules 3aj.4): ${j.why}`);
    } else if (isNew && fs.existsSync(path.join(SRC, 'compare.jpg')) && !(fs.existsSync(review) && /^Rating:\s*(4(\.5)?|5)\s*\/\s*5\b/m.test(fs.readFileSync(review, 'utf8'))))
      problems.push('not judged 4 or more: review.md has no "Rating: 4/5" or better from a judge that did not build the site (rules 3ah.7)');
    // Tzvi's corrections each proved fixed (rules 3aj.6)
    if (!older.has('R3aj.6')) problems.push(...feedbackProblems(SRC).map((p) => `${p} (rules 3aj.6)`));
  }
  // every video a phone can play: 8-bit 4:2:0 (yuv420p). Correctness, so every site, however old: American Crust's
  // phone loop was 4:4:4 and sat on its first frame on every iPhone for a day (25 Nov 2026, phone_loop.py's xfade)
  {
    const vids = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(mp4|webm|mov)$/i.test(e.name)) vids.push(p); } };
    if (fs.existsSync(path.join(SRC, 'assets'))) walk(path.join(SRC, 'assets'));
    for (const v of vids) {
      const fmt = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=pix_fmt', '-of', 'csv=p=0', v], { encoding: 'utf8' }).stdout.trim();
      if (!/^yuvj?420p$/.test(fmt)) problems.push(`a video phones cannot play: ${path.relative(SRC, v)} is ${fmt || 'unreadable'}, re-encode with -pix_fmt yuv420p`);
    }
  }
  if (rules.status !== 0) problems.push(`rules not all answered (check-rules):\n${rules.stdout.split('\n').filter((l) => /FAIL|problem/.test(l)).join('\n')}`);
  // and every page of it fits the screen, with no photo blown up past its size (rules 3c.12,
  // 3p.6; Tzvi, 20 Oct 2026: "make sure the rules will prevent this in the future"), has no
  // glitches (3s: check-site) and switches smoothly (3s: check-motion); all three run, all reported
  const http = await import('node:http');
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '').replace(new RegExp('^pages/' + slug + '/'), '') || 'index.html'; // the page's own published address (/pages/<slug>/..., The Gift Boutique's fallback photos) is served from the build
    const file = path.join(SRC, rel);
    if (!file.startsWith(SRC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    sendFile(req, res, file, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const allPages = fs.readdirSync(SRC).filter((f) => f.endsWith('.html') && !SKIP_HTML.test(f));
  // Only what changed is checked again (Tzvi, 15 Nov 2026: "only check what is applicable like whatever was changed or
  // updated"; a total marker on Michal Simkin's booking page failed newer timing checks on her untouched home page).
  // A page of a site already live is checked when its own file, or a file it loads (style, script, picture), differs
  // from the last commit, which is the last publish (the commit check keeps the two the same). A new site, or
  // --all, checks every page. The order check and the rules list still run on every publish.
  const { changedPages } = await import('./changed-pages.mjs');
  const changed = isNew || process.argv.includes('--all') ? allPages : changedPages(ROOT, SRC, allPages);
  for (const f of allPages) if (!changed.includes(f)) console.log(`${f}: unchanged since it went live, its checks are not run again (--all runs them)`);
  const pages = changed.map((f) => base + f);
  const sitePages = allPages.map((f) => base + f);
  // one look across the site is judged on every page with the home page first (rules 3aq.1), whenever any page changed
  const homeFirst = [base + 'index.html', ...sitePages.filter((u) => !u.endsWith('/index.html'))];
  const run = (script) => new Promise((r) => { let out = ''; const c = spawn(process.execPath, [path.join(ROOT, 'scripts', script), ...(script === 'check-video-fallback.mjs' ? [SRC] : script === 'check-order-data.mjs' ? sitePages : script === 'check-one-look.mjs' ? homeFirst : script === 'check-joins.mjs' ? pages.filter((u) => u.endsWith('/index.html')) : pages), ...(script === 'check-photos.mjs' ? ['--record', path.join(SRC, 'src', 'record.json')] : script === 'check-travel.mjs' ? ['--concept', path.join(SRC, 'CONCEPT.md')] : [])], { cwd: ROOT });
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('exit', (code) => r({ code, out })); });
  // one after another (check-motion times frames, so it must not share the machine), never stopping early
  const results = [];
  // A failure that is only a timing measure (SMOOTH frame rate, a FLASH on two quick taps) is run once more before it
  // counts: on a computer running several sessions' browsers these tripped on pages that pass alone (25 Oct 2026).
  // So did a JUMP between two frames and a headline LATE at 2.5 s (Whipped Cup needed four runs, 16 Nov 2026): a real one fails twice.
  const onlyTiming = (out) => { const bad = out.split('\n').filter((l) => /^[A-Z]{4,}\s/.test(l)); return bad.length > 0 && bad.every((l) => /^(SMOOTH|FLASH|HEAVY|BUSY|JUMP|LATE)\s/.test(l)); };
  // A check that belongs to a checklist rule added after this site was first published is not run (Tzvi, 29 Oct
  // 2026: "new rules shouldnt affect already made sites"; scripts/rule-dates.mjs). A new check gets its own script
  // and its rule id here, so it can be told apart from the rules the site was made under.
  const { newerRules } = await import('./rule-dates.mjs');
  const newer = newerRules(ROOT, SRC);
  for (const [script, why, rule] of [['check-fits.mjs', 'does not fit the screen'], ['check-site.mjs', 'has glitches'], ['check-motion.mjs', 'does not switch smoothly'],
    // smooth on a slowed phone, and repeated labels keep one place (Tzvi, 26-27 Oct 2026; rules 3s.27)
    ['check-speed.mjs', 'is not smooth on a phone'], ['check-overlap.mjs', 'has words on words', 'R3s.26'], ['check-opening-scroll.mjs', 'has an opening scroll that is not smooth or too short', 'R3h.20'], ['check-same-place.mjs', 'moves a repeated label', 'R3s.27'], ['check-one-scroll.mjs', 'holds the scroll too much', 'R3h.21'],
    // on a phone the opening photo is seen, not covered by words and shades (Tzvi, 28 Oct 2026; rules 5b.3)
    ['check-photo-clear.mjs', 'covers its opening photo on a phone', 'R5b.3'],
    // from Tzvi's seven videos (29 Oct 2026): no blank screen in the scroll, the order form arrives filled in
    ['check-blank.mjs', 'shows a blank screen', 'R3s.28'], ['check-prefill.mjs', 'has an order form that is not filled in', 'R3k.10'],
    // the rest of the seven videos (29 Oct 2026, rules 3u.5): a home page with no film arrives in order
    ['check-arrival.mjs', 'has a first screen that does not arrive', 'R3u.5'],
    // a film opening arrives in steps too, and the section after the film slides over it (Tzvi, 27 Nov 2026, rules 3an.5, 3an.6)
    ['check-film-arrival.mjs', 'has a film opening that stands still or cuts to the next section', 'R3an.5'],
    // the ten videos and five real sites (Tzvi, 1 Nov 2026, rules 3v): a full footer, a menu of pages, three facts, varied heights
    ['check-footer.mjs', 'has no full footer', 'R3v.1'], ['check-menu.mjs', 'has a menu bar that does not list its pages', 'R3v.2'],
    ['check-facts.mjs', 'has no three facts under the main button', 'R3v.14'], ['check-heights.mjs', 'has sections all of one height', 'R3v.6'],
    // a scroll film plays as real video led by the scroll, not stretched still frames (Tzvi, 3 Nov 2026, rules 3h.22)
    ['check-film-video.mjs', 'has a scroll film that is not played as video', 'R3h.24'],
    // nothing over the film while it plays (Tzvi, 4 Nov 2026: "this is blocking a lot of the action")
    ['check-film-clear.mjs', 'covers its film with words while it plays', 'R3h.25'],
    // the web basics: skip link, headings, focus, labelled fields, live regions, images, share layer (Tzvi, 4 Nov 2026, rules 3x.8)
    ['check-web-basics.mjs', 'misses web basics', 'R3x.8'],
    // the opening says every kind of thing the business offers (Tzvi, 5 Nov 2026, rules 3g.18)
    ['check-says-offer.mjs', 'does not say what it offers on the first screen', 'R3g.18'],
    // a shop's main button is in the product's own colour and stands out from what is behind it (Tzvi, 8 Nov 2026, rules 3g.19)
    ['check-button-colour.mjs', 'has a main button not in the colour of its product', 'R3g.19'],
    // a button's words stay on one line and repeats match (Tzvi, 10 Nov 2026, rules 3s.29)
    ['check-same-button.mjs', 'has a button that breaks onto two lines', 'R3s.29'],
    // and its words fit inside it on small phones (Tzvi, 16 Nov 2026, from Clean Plus, rules 3s.31)
    ['check-text-fits.mjs', 'has words wider than their button on a small phone', 'R3s.31'],
    // headings say the benefit, reviews stay open on a phone (Tzvi, 12 Nov 2026, rules 3ab)
    ['check-headings.mjs', 'has a heading that is only a section label', 'R3ab.1'], ['check-reviews-open.mjs', 'hides its reviews on a phone', 'R3ab.2'],
    ['check-phone-opening.mjs', 'holds the scroll with its phone opening', 'R3ac.1'],
    // the home page has a rhythm: grounds change, one headline jumps in size, one section opens edge to edge (Tzvi, 17 Nov 2026, rules 3ad.3)
    ['check-rhythm.mjs', 'has a home page with no rhythm (one ground, one heading size, no edge-to-edge section)', 'R3ad.3'],
    // beside the best of its kind: two grounds, one headline size, products as big photo cards (Tzvi, 19 Nov 2026, rules 3ag)
    ['check-look.mjs', 'looks worse than the best sites of its kind (too many grounds or headline sizes, products too small)', 'R3ag.2'],
    // one brand on every page: the home page's fonts, grounds and main button (Tzvi, 29 Nov 2026, rules 3aq.1)
    ['check-one-look.mjs', 'has pages that leave the look of its home page (fonts, grounds or main button)', 'R3aq.1'],
    // a 5 the first time: one statement opens it, photo-led cards, a shop that opens on its products, words 16 px+ (Tzvi, 20 Nov 2026, rules 3ah)
    ['check-five.mjs', 'falls short of a 5 beside the best of its kind (opening, cards, shop or small words)', 'R3ah.1'],
    // the small words people still read: card lines, the three facts, the footer (Tzvi, 25 Nov 2026, rules 3ah.9)
    ['check-small-text.mjs', 'has card lines, facts or footer links under 16 px', 'R3ah.9'],
    // controls move like a designer made them, and the worst content breaks nothing (Tzvi, 20 Nov 2026, Emil Kowalski's rules)
    ['check-motion-feel.mjs', 'has controls that are slow, bounce, pop from nothing or give no press', 'R3e.26'],
    ['check-break-ui.mjs', 'breaks with a long name, a big price or a missing photo', 'R3e.27'],
    // a keyboard user sees where they are, toggles are real, prices line up (Tzvi, 22 Nov 2026, Vercel's guidelines; rules 3aj.7)
    ['check-keyboard.mjs', 'hides focused controls under a bar, draws fake toggles or misaligns prices', 'R3aj.7'],
    // one part leads into the next: something crosses a section line, one object travels down with you (Tzvi, 18 Nov 2026, rules 3ae)
    ['check-seams.mjs', 'has a home page where nothing crosses a section line or travels with the visitor', 'R3ae.1'],
    // every join between two scenes keeps something of the business's own on screen, checked on video (Tzvi, 3 Dec 2026, rules 3ae.3)
    ['check-joins.mjs', 'has a join between two scenes where the screen goes empty', 'R3ae.4'],
    // the travelling object always whole and clear: never cut by the menu bar or the screen, no words over it, every
    // stop placed (Tzvi, 30 Nov 2026, Homespread: "half cut off on top of the screen"); pages without one pass
    ['check-travel.mjs', 'has a travelling object cut off by the menu bar or the screen, words over it, a stop with no place, no motion on a phone without a quoted yes from Tzvi, or a page wider than a phone', 'R3ae.2'],
    // what 37 Awwwards Sites of the Day share: an eased wheel, no rows of equal boxes, one moving strip at most (Tzvi, 27 Nov 2026, rules 3an)
    ['check-award-body.mjs', 'has rows of equal boxes, an uneased wheel or more than one moving strip', 'R3an.2'],
    // the page as an iPhone shows it: Safari's engine, where a film led only by seeking stands still (Tzvi, 14 Nov 2026, rules 3aa.30)
    ['check-iphone.mjs', 'breaks or stands still on an iPhone', 'R3aa.30'],
    // Correctness, so no rule date: they run on every site, however old (Tzvi, 12 Nov 2026: "these issues shouldnt
    // happen in the first place"). Fields that zoom or overlap on an iPhone; an order the dashboard would refuse or
    // save other than the customer saw (practice orders on the live server, nothing saved).
    ['check-form-fields.mjs', 'has form fields that overlap or make an iPhone zoom in'],
    // a video that plays on an iPhone moves (American Crust's 4:4:4 loop stood still for a day, 25 Nov 2026)
    // a photo cropped or used in every section, one product featured all down the page, styles left from a removed
    // section (Tzvi, 30 Nov 2026, Boxed Israel: "the pages keep repeating the same item"; rules 3aj.36, 3aj.37)
    ['check-photos.mjs', 'repeats a photo or a product, crops a product photo or keeps styles of a removed section', 'R3aj.36'],
    ['check-film-plays.mjs', 'has a video that stands still or will not play on an iPhone'],
    // a phone that blocks autoplay (Low Power Mode, data saver) still shows a picture, and every video is yuv420p
    // (American Crust, 10 Dec 2026: an empty box on a phone). Run on the build folder, not the served pages.
    ['check-video-fallback.mjs', 'has a video with no picture to show when a phone will not play it, or in a colour format some phones refuse'],
    ['check-order-data.mjs', 'sends orders the dashboard would refuse or save differently from what the customer saw']]) {
    if (rule && newer.has(rule)) { console.log(`${script}: not run, rule ${rule} was added after this site was made`); continue; }
    if (!pages.length && script !== 'check-order-data.mjs') continue;
    if (script === 'check-joins.mjs' && !pages.some((u) => u.endsWith('/index.html'))) continue;   // the home page's joins, when it changed
    let r = await run(script);
    if (r.code !== 0 && onlyTiming(r.out)) { console.log(`${script}: only a timing measure failed, running it once more`); r = await run(script); }
    results.push({ why, ...r });
  }
  // the home page screen by screen, for whoever reviews it next (17 Nov 2026); never blocks a publish.
  // Spawned, not spawnSync: a blocked event loop would stop this process's own server answering it.
  const strip = await new Promise((r) => { let err = ''; const c = spawn(process.execPath, [path.join(ROOT, 'scripts', 'screen-strip.mjs'), base + 'index.html', path.join(SRC, 'screens.jpg')], { cwd: ROOT });
    c.stderr.on('data', (d) => { err += d; }); c.on('exit', (code) => r({ code, err })); });
  console.log(strip.code === 0 ? `screens: ${path.join(SRC, 'screens.jpg')}` : `screens: not made (${strip.err.split('\n')[0]})`);
  server.close();
  for (const r of results) if (r.code !== 0) problems.push(`${r.why}:\n${r.out.split('\n').filter((l) => l.trim() && !/: checked$|^\S+: \d+ choices tapped/.test(l)).join('\n')}`);
  if (problems.length) {
    console.error(`Not published: ${slug} has ${problems.length} kind(s) of problem. Fix them all, then run again.\n\n${problems.join('\n\n')}`);
    process.exit(1);
  }
  if (CHECK_ONLY) { console.log(`${slug}: every check passes (concept${isNew ? ', look-alike, review' : ''}, rules, fits, site, motion, speed, same place); nothing published (--check)`); process.exit(0); }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// %23 is an escaped # (a fragment inside an inline SVG data URL, Bun Intended 9 Oct 2026).
// A value starting with ' or ${ is a script building the attribute (src="' + url + '"), not a path: prefixing it
// pointed every Blazin' Boards card photo at /pages/... (25 Oct 2026).
const relative = (u) => u && !/^(?:[a-z][a-z0-9+.-]*:|\/|#|%23|\?|'|\$\{)/i.test(u);
// The site's own pages (a hand-built page can be a small website, Tzvi
// 12 Oct 2026): a link to "kitchen.html" anywhere, attribute or script
// string, becomes the clean /business/<slug>/kitchen that server.js answers.
const PAGES = fs.readdirSync(SRC).filter((n) => /\.html$/i.test(n) && n !== 'index.html' && !SKIP_HTML.test(n)).map((n) => n.replace(/\.html$/i, ''));
function rewrite(html) {
  for (const name of PAGES) {
    const re = new RegExp(`(["'])(?:\\./)?${name.replace(/-/g, '\\-')}\\.html(?=[?#"'])`, 'g');
    html = html.replace(re, `$1/business/${slug}/${name}`);
  }
  return html
    // A link back to the page itself goes to the business's address.
    .replace(/(\shref=")(?:\.\/)?index\.html(#[^"]*)?"/g, (m, a, h) => `${a}/business/${slug}${h || ''}"`)
    .replace(/(\s(?:src|href|poster)=")([^"]+)"/g, (m, a, u) => (relative(u) ? `${a}${BASE}${withStamp(u)}"` : m))
    // srcset and a preload's imagesrcset hold several addresses ("a.webp 1000w, b.webp 1510w"): each one is
    // rewritten. Left relative, they pointed at /business/assets/ and Blazin' Boards' board vanished (25 Oct 2026).
    .replace(/(\s(?:srcset|imagesrcset)=")([^"]+)"/g, (m, a, list) => `${a}${list.split(',').map((part) => {
      const [u, ...rest] = part.trim().split(/\s+/);
      return [relative(u) ? `${BASE}${withStamp(u)}` : u, ...rest].join(' ');
    }).join(', ')}"`)
    // Only a real file path (it has an extension): a script's own
    // `function url(i)` matched this once and broke The Brown Box's film
    // (17 Oct 2026).
    .replace(/url\((['"]?)([^)'"]+)\1\)/g, (m, q, u) => (relative(u) && /\.\w{2,5}(?:[?#]|$)/.test(u) ? `url(${q}${BASE}${withStamp(u)}${q})` : m))
    // Addresses the page's own script builds, e.g. scrubber(el, 'assets/pot.mp4')
    // (La Cholent, 9 Oct 2026): relative strings broke at /business/<slug>.
    .replace(/(['"])(?:\.\/)?(assets\/[^'"\s]*)\1/g, (m, q, u) => `${q}${BASE}${/\.\w{2,5}$/.test(u) ? withStamp(u) : u}${q}`);
}

function rewriteJsWith(js, base, stamp = (u) => u) {
  return js.replace(/(?<!\+\s*)(['"])(?:\.\/)?(assets\/[^'"\s]*)\1/g, (m, q, u) => `${q}${base}${/\.\w{2,5}$/.test(u) ? stamp(u) : u}${q}`);
}
const rewriteJs = (js) => rewriteJsWith(js, BASE, withStamp);

// What an owner may edit (Tzvi, 9 Oct 2026: edit like Claude Design).
// Text: the outermost element that holds text directly and only inline
// formatting inside it (so its content can be replaced as a whole, and
// frontend/server.js can find its end with one non-greedy match: it never
// contains its own tag). Photos: every <img>. Each gets data-mir-key, a hash
// of what it shows plus its occurrence, inserted into the original source
// without re-serialising the page.
const parse5 = createRequire(path.join(ROOT, 'frontend', 'package.json'))('parse5');
const INLINE = new Set(['span', 'b', 'strong', 'i', 'em', 'u', 'small', 'br', 'sup', 'sub', 'a', 'svg', 'path', 'circle', 'use', 'g']);
const TEXT_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'a', 'button', 'span', 'small', 'strong', 'em', 'b',
  'label', 'figcaption', 'blockquote', 'dt', 'dd', 'td', 'th', 'div', 'summary', 'cite', 'q']);
const SKIP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'video', 'select', 'option', 'textarea', 'head']);
function textOf(n) { return n.nodeName === '#text' ? n.value : (n.childNodes || []).map(textOf).join(''); }
function hasTag(n, tag) { return (n.childNodes || []).some((c) => c.nodeName === tag || hasTag(c, tag)); }
function inlineOnly(n) { return (n.childNodes || []).every((c) => c.nodeName === '#text' || c.nodeName === '#comment' || (INLINE.has(c.nodeName) && inlineOnly(c))); }
function markEditable(html) {
  const doc = parse5.parse(html, { sourceCodeLocationInfo: true });
  const inserts = [];
  const seen = new Map();
  // A key written into the source is kept (Tzvi, 6 Nov 2026: text moved to another page of the site keeps the key
  // it had, so the owner's dashboard edits follow it). Automatic keys step around the ones already taken.
  const pinned = new Set([...html.matchAll(/\sdata-mir-key="([^"]+)"/g)].map((m) => m[1]));
  const key = (p, basis) => {
    const h = crypto.createHash('sha1').update(basis).digest('hex').slice(0, 8);
    let n = seen.get(p + h) || 0;
    while (pinned.has(`${p}-${h}-${n}`)) n++;
    seen.set(p + h, n + 1);
    return `${p}-${h}-${n}`;
  };
  const attr = (n, a) => (n.attrs || []).find((x) => x.name === a);
  // Text the page's own script writes (a running total, a chosen flavour)
  // is not the owner's to edit: the script would overwrite it.
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const scripted = (n) => {
    const id = attr(n, 'id')?.value;
    return Boolean(attr(n, 'aria-live')) || Boolean(id && (scripts.includes(`'#${id}'`) || scripts.includes(`"#${id}"`) || scripts.includes(`('${id}')`) || scripts.includes(`("${id}")`)));
  };
  const walk = (n) => {
    if (SKIP.has(n.nodeName) || attr(n, 'data-mir-skip')) return;
    const loc = n.sourceCodeLocation;
    if (n.nodeName === 'img' && loc?.startTag && !attr(n, 'data-mir-key') && !scripted(n)) {
      inserts.push([loc.startTag.endOffset - (html[loc.startTag.endOffset - 2] === '/' ? 2 : 1), ` data-mir-key="${key('i', (attr(n, 'src')?.value || '') + (attr(n, 'alt')?.value || ''))}"`]);
      return;
    }
    const direct = (n.childNodes || []).some((c) => c.nodeName === '#text' && c.value.trim());
    const text = textOf(n).replace(/\s+/g, ' ').trim();
    if (TEXT_TAGS.has(n.nodeName) && direct && text && !scripted(n) && inlineOnly(n) && !hasTag(n, n.nodeName) && loc?.startTag && loc.endTag) {
      if (attr(n, 'data-mir-key')) return; // already keyed in the source
      inserts.push([loc.startTag.endOffset - 1, ` data-mir-key="${key('t', n.nodeName + '|' + text)}"`]);
      return;
    }
    (n.childNodes || []).forEach(walk);
    if (n.content) (n.content.childNodes || []).forEach(walk);
  };
  walk(doc);
  inserts.sort((x, y) => y[0] - x[0]);
  let out = html;
  for (const [at, s] of inserts) out = out.slice(0, at) + s + out.slice(at);
  return { html: out, count: inserts.length };
}

let files = 0;
for (const name of fs.readdirSync(SRC)) {
  const from = path.join(SRC, name);
  const stat = fs.statSync(from);
  if (stat.isDirectory()) {
    if (name !== 'assets') continue;
    fs.cpSync(from, path.join(OUT, name), { recursive: true });
    files += fs.readdirSync(from).length;
  } else if (/\.html$/i.test(name) && !SKIP_HTML.test(name)) {
    const marked = markEditable(fs.readFileSync(from, 'utf8'));
    fs.writeFileSync(path.join(OUT, name), rewrite(marked.html));
    console.log(`  ${name}: ${marked.count} editable`);
    files += 1;
  } else if (/\.(css|js)$/i.test(name) || name === 'prices.json') {
    // prices.json: which listing each price on the page comes from, so
    // frontend/server.js can show the price set in the dashboard.
    // A script's own picture paths ('assets/p/' + id + '.webp') resolve against the page's address, /business/<slug>,
    // so left relative they pointed at /business/assets/: Cakes by Tova's doughnut box and every product sheet photo on
    // three shops were blank (Tzvi, 30 Nov 2026: "is it missing the picture for the jelly donuts"). The same rewrite the
    // HTML gets for script strings; one already joined to a base of its own (HERE + 'assets/') is left alone.
    if (/\.js$/i.test(name)) fs.writeFileSync(path.join(OUT, name), rewriteJs(fs.readFileSync(from, 'utf8')));
    else fs.copyFileSync(from, path.join(OUT, name));
    files += 1;
  }
}

// The site's pages, for the dashboard editor's page switcher (PageEditor.jsx).
// Home, then the content pages, then an order flow (book*) in its own order.
// An order flow's pages in step order (KasherMyBnb's book*, Blazin' Boards' order*).
const STEP = ['book', 'book-details', 'book-review', 'book-sent', 'order', 'order-when', 'order-details', 'order-done'];
const rank = (n) => (STEP.includes(n) ? 100 + STEP.indexOf(n) : /^(book|order)/.test(n) ? 200 : 0);
const ORDERED = [...PAGES].sort((x, y) => (rank(x) - rank(y)) || x.localeCompare(y));
const site = ['index', ...ORDERED].map((name) => {
  const html = fs.readFileSync(path.join(SRC, `${name}.html`), 'utf8');
  const title = ((/<title>([^<]*)<\/title>/i.exec(html) || [])[1] || name).split(' · ')[0].trim();
  return { page: name, title: name === 'index' ? 'Home' : title };
});
fs.writeFileSync(path.join(OUT, 'site.json'), `${JSON.stringify(site, null, 2)}\n`);

// The finished files, as the live site will serve them: every address of this site must load (25 Oct 2026: two
// rewrite mistakes broke Blazin' Boards' pictures live, because every other check ran before the rewrite).
{
  const { spawnSync } = await import('node:child_process');
  const c = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-published.mjs'), slug], { cwd: ROOT, encoding: 'utf8' });
  process.stdout.write(c.stdout || '');
  if (c.status !== 0) { console.error(c.stderr || ''); console.error(`Not published: ${slug}'s finished files have broken addresses (above). frontend/public/pages/${slug} was written but not recorded, so the commit check refuses it until this is fixed.`); process.exit(1); }
}

const listFile = path.join(ROOT, 'frontend', 'public', 'pages', 'pages.json');
let list = [];
try { list = JSON.parse(fs.readFileSync(listFile, 'utf8')); } catch { /* first page */ }
if (!list.includes(slug)) list.push(slug);
fs.writeFileSync(listFile, `${JSON.stringify(list.sort(), null, 2)}\n`);
// the commit check refuses a live page that differs from what this script wrote (hand edits go to the build)
const { recordPublished } = await import('./live-hash.mjs');
recordPublished(ROOT, slug, folder, OUT);
// the products and photos this site is published beside, so it changes later only where its owner edits
// (scripts/site-baseline.mjs, public/pages/mir-listings.js; 29 Nov 2026)
{
  const { spawnSync } = await import('node:child_process');
  const b = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'site-baseline.mjs'), slug], { cwd: ROOT, encoding: 'utf8' });
  console.log(b.status === 0 ? `baseline: ${b.stdout.trim()}` : `baseline not written (${(b.stderr || '').trim()}): run node scripts/site-baseline.mjs ${slug}`);
}
console.log(`published ${folder} as /business/${slug} (${files} files in frontend/public/pages/${slug}); pages: ${list.join(', ')}`);
// Each home-page section's part, for the parts library and its per-section taps (Tzvi, 6 Dec 2026): a section without
// data-part is looked up in docs/parts/site-sections.tsv by its id, else its place in <main>; a moved, new or removed
// section leaves that list stale, so it is named here (a warning; the site still publishes)
{
  const main = (fs.readFileSync(path.join(OUT, 'index.html'), 'utf8').split(/<main\b/)[1] || '').split('</main>')[0];
  const secs = [...main.matchAll(/<section\b[^>]*>/g)].map((m, i) => ({ key: /\sid="([^"]+)"/.exec(m[0])?.[1] || String(i + 1), tagged: /\sdata-part="/.test(m[0]) }));
  const rows = fs.readFileSync(path.join(ROOT, 'docs', 'parts', 'site-sections.tsv'), 'utf8').split(/\r?\n/).map((l) => l.split('\t')).filter((r) => r[0] === slug);
  const listed = new Set(rows.map((r) => r[1]));
  const missing = secs.filter((s) => !s.tagged && !listed.has(s.key)).map((s) => s.key);
  const gone = rows.map((r) => r[1]).filter((k) => !secs.some((s) => s.key === k));
  // the Super Admin "Site results" tab reads each site's parts and publish dates from backend/data/site_parts.json
  const { spawnSync: run } = await import('node:child_process');
  const pr = run(process.execPath, [path.join(ROOT, 'scripts', 'parts.mjs')], { cwd: ROOT, encoding: 'utf8' });
  console.log(pr.status === 0 ? 'parts library refreshed: commit backend/data/site_parts.json with the site' : `parts library not refreshed: ${(pr.stderr || '').trim().split('\n')[0]}`);
  if (missing.length || gone.length) console.warn(`\nparts: ${missing.length ? `no part for section ${missing.join(', ')}` : ''}${missing.length && gone.length ? '; ' : ''}${gone.length ? `docs/parts/site-sections.tsv names section ${gone.join(', ')}, no longer on the page` : ''}. Give the section data-part="<id>" in the build, or fix its row in docs/parts/site-sections.tsv.`);
}
// The live work stream lists the websites we built (backend/data/work_log.json). A new site is dated by its first
// commit, so it appears once committed and this has run again (16 Nov 2026).
{
  const { spawnSync } = await import('node:child_process');
  const w = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build-work-log.mjs')], { cwd: ROOT, encoding: 'utf8' });
  process.stdout.write(w.stdout || '');
}

// Every script on every published page must still parse after the
// rewriting above: one that does not stops the page and leaves a film-led
// page dark (The Brown Box, 17 Oct 2026). Fails the publish loudly.
{
  const { spawnSync } = await import('node:child_process');
  const check = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-pages-scripts.mjs')], { stdio: 'inherit' });
  if (check.status !== 0) {
    console.error('\nA page script is broken after publishing. Fix it before pushing: the page would show a blank or dark screen.');
    process.exit(1);
  }
}

// A page on the business pages list gets its preview clip re-recorded from
// what was just published, so the tile always shows the page as it is now
// (Tzvi, 18 Oct 2026: "the gift boutiques preview on business pages doesnt
// match their actual page"). Served from the build folder on a local port.
// Skip with --no-preview (check-showcase-previews.mjs then fails until the
// clip is made).
{
  let listed = false;
  try { listed = JSON.parse(fs.readFileSync(path.join(ROOT, 'frontend', 'public', 'showcase', 'showcase.json'), 'utf8')).some((x) => x.slug === slug); } catch { /* no list */ }
  // Every published site appears on /showcase and the home page strip, added here the first time it is published
  // (Tzvi, 24 Oct 2026: "when we publish i want it to automatically add it to the business page section", after
  // American Crust and RS Modest went live but were missing from the gallery). The card's words come from the
  // build: an optional scrollcraft/builds/<folder>/showcase.json ({ name, line, line_he, logo or mark }) wins;
  // otherwise the name is og:site_name or the title before " · ", the line is the meta description's first
  // sentence, and the logo is the build's assets/logo* file (else a letter mark). line_he, when missing, shows
  // the English line until it is added. The clip is then recorded below, as for any listed page.
  if (!listed && !process.argv.includes('--no-preview')) {
    const SHOW = path.join(ROOT, 'frontend', 'public', 'showcase');
    const html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
    const meta = (re) => ((html.match(re) || [])[1] || '').replace(/&#x27;|&#39;|&rsquo;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
    let card = {};
    try { card = JSON.parse(fs.readFileSync(path.join(SRC, 'showcase.json'), 'utf8')); } catch { /* derive it */ }
    const name = card.name || meta(/<meta property="og:site_name" content="([^"]+)"/) || meta(/<title>([^<]+)/).split(/\s[·|–-]\s|,\s|\.\s/)[0].trim();
    let line = card.line || meta(/<meta name="description" content="([^"]+)"/).split(/(?<=[.!?])\s/)[0].replace(/\.$/, '');
    if (line.length > 72) line = `${line.slice(0, 70).replace(/[ ,;:]+\S*$/, '')}`;
    const entry = { slug, name, line };
    if (card.line_he) entry.line_he = card.line_he;
    else {
      // the Hebrew line, written by Claude the same way the listings are translated (backend/scripts/he_line.py;
      // Tzvi, 25 Oct 2026). Needs backend/.env (its key); without it the card shows the English line.
      const { spawnSync } = await import('node:child_process');
      const py = [path.join(ROOT, 'backend', '.venv', 'Scripts', 'python.exe'), path.join(ROOT, 'backend', '.venv', 'bin', 'python')].find((f) => fs.existsSync(f)) || 'python';
      const he = spawnSync(py, [path.join(ROOT, 'backend', 'scripts', 'he_line.py'), line], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
      if (he.status === 0 && he.stdout.trim()) entry.line_he = he.stdout.trim();
    }
    const logo = card.logo ? path.join(SRC, card.logo) : ['logo.webp', 'logo.png', 'logo.jpg', 'logo-192.png', 'logo-crop.png', 'mark.webp', 'mark.png'].map((f) => path.join(SRC, 'assets', f)).find((f) => fs.existsSync(f));
    if (logo && !card.mark) {
      const { spawnSync } = await import('node:child_process');
      const out = path.join(SHOW, `${slug}-logo.webp`);
      const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', logo, '-vf', 'scale=96:96:force_original_aspect_ratio=decrease,pad=96:96:(ow-iw)/2:(oh-ih)/2:color=0x00000000', out]);
      if (r.status === 0) entry.logo = `${slug}-logo.webp`;
    }
    if (!entry.logo) Object.assign(entry, { logo: null, mark: card.mark || name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(), ...(card.markColor ? { markColor: card.markColor, markInk: card.markInk } : {}) });
    // its business id: /businesses matches it to the business's own listing (that listing is then not repeated
    // under the business pages, and a search shows the page only when the listing matches)
    try {
      const r = await fetch(`https://myisraelrental.com/api/marketplace/business/${slug}`);
      const b = r.ok ? await r.json() : null;
      if (b && (b.business || b).id) entry.business_id = (b.business || b).id;
    } catch { /* offline: the card still shows, its listing just also shows below */ }
    entry.v = '0'; entry.page = '';
    const listFile = path.join(SHOW, 'showcase.json');
    let list = []; try { list = JSON.parse(fs.readFileSync(listFile, 'utf8')); } catch { /* new list */ }
    list.push(entry);
    fs.writeFileSync(listFile, `[\n${list.map((x) => `  ${JSON.stringify(x)}`).join(',\n')}\n]\n`);
    console.log(`\nadded ${slug} to /showcase: "${name}", "${line}"${entry.logo ? `, logo ${entry.logo}` : `, mark ${entry.mark}`}${entry.line_he ? `, Hebrew "${entry.line_he}"` : ' (no Hebrew line yet: add line_he to frontend/public/showcase/showcase.json)'}`);
    listed = true;
  }
  if (listed && !process.argv.includes('--no-preview')) {
    const http = await import('node:http');
    const { spawn } = await import('node:child_process');
    const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp',
      '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '').replace(new RegExp('^pages/' + slug + '/'), '') || 'index.html'; // the page's own published address (/pages/<slug>/..., The Gift Boutique's fallback photos) is served from the build
      const file = path.join(SRC, rel);
      if (!file.startsWith(SRC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      sendFile(req, res, file, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${server.address().port}/`;
    console.log(`\n${slug} is on the business pages list: re-recording its preview from ${url}`);
    const code = await new Promise((r) => spawn(process.execPath, [path.join(ROOT, 'scripts', 'showcase-preview.mjs'), slug, url],
      { cwd: path.join(ROOT, 'frontend'), stdio: 'inherit' }).on('exit', r));
    server.close();
    if (code !== 0) { console.error('The preview clip could not be re-recorded; run scripts/showcase-preview.mjs before pushing.'); process.exit(1); }
  }
}

// Published from an extra copy of the code (a worktree)? Its lab frames take gigabytes, so say how to free them
// once this work is on main (30 Nov 2026: 14 finished copies held 35 GB and filled the disk).
{
  const { execSync } = await import('node:child_process');
  const g = (c) => execSync(`git ${c}`, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    if (path.resolve(ROOT, g('rev-parse --git-dir')) !== path.resolve(ROOT, g('rev-parse --git-common-dir'))) {
      console.log(`\nThis copy of the code (${ROOT}) can be deleted once this site is committed and pushed to main:\n  node scripts/remove-worktree.mjs "${ROOT}"`
        + '\n(run from the main checkout; it refuses while anything here is not on main)');
    }
  } catch { /* not a git checkout */ }
}
