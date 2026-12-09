#!/usr/bin/env node
/**
 * Every picture the judges get, made fresh in one command (Cakes by Tova, 24 Nov 2026: the strips, the compare sheet,
 * the opening frames, four sections and two scroll sheets were remade by hand three rounds running, and a stale one
 * could reach a judge).
 *
 *   node scripts/judge-pack.mjs <build folder>
 *
 * Reads <build>/judge.json: {"sections": ["menu-more", "footer"], "motion": [["film", "occasion"], ["menu", "chanukah"]],
 * "bursts": [{"name", "at", "click"}], "built": ["what moves already"], "declined": ["what the owner said no to"]} (all optional). With the site served (CHECK_BASE, default http://127.0.0.1:8993, else the folder itself as file://) it empties <build>/judge/ and writes:
 * a screen strip of every page (index also to <build>/screens.jpg), compare.jpg beside the two pictures named in
 * REFERENCES.md "## Compared", the opening at eight moments, each section at 1366x800 and 390x844, and a scroll-frames
 * sheet per motion pair, a film-check sheet per scroll film (judge.json "films", or found), and close-ups of reading text at real size (judge.json "closeups"). Then checks itself (every file made, no photo on any page failing to load) and exits 1, "NOT
 * READY for the judges", on a fault; otherwise writes judge/BRIEF.md (docs/judge-brief.md filled in with judge.json
 * "about") and prints the list. Each judge is given that brief and nothing else.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';

const dir = process.argv[2];
if (!dir || !fs.existsSync(dir)) { console.error('usage: node scripts/judge-pack.mjs <build folder>'); process.exit(2); }
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
// no CHECK_BASE: the default server if it answers, else the folder itself as file:// (a worktree, or previews full; 9 Dec 2026)
const served = process.env.CHECK_BASE || await fetch(`http://127.0.0.1:8993/${path.basename(path.resolve(dir))}/index.html`, { signal: AbortSignal.timeout(1500) })
  .then((r) => (r.ok ? 'http://127.0.0.1:8993' : null), () => null);   // a server that answers but not with this site (another build's) is no server
const base = served ? `${served}/${path.basename(path.resolve(dir))}/` : pathToFileURL(path.resolve(dir)).href + '/';
// the home page itself: a server answers the folder with index.html, a file:// base (CHECK_BASE=file:///<repo>/scrollcraft/builds,
// when the preview servers are taken) shows a blank folder listing, which judges then score as a blank opening (Bawk Bawk, 1 Dec 2026)
const home = base.startsWith('file:') ? base + 'index.html' : base;
const cfg = fs.existsSync(path.join(dir, 'judge.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'judge.json'), 'utf8')) : {};
const out = path.join(dir, 'judge');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const run = (script, ...a) => execFileSync(process.execPath, [path.join(ROOT, 'scripts', script), ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
const made = [];

// every page, screen by screen
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort()) {
  const strip = path.join(out, `${f.replace('.html', '')}-screens.jpg`);
  run('screen-strip.mjs', base + f, strip);
  made.push(strip);
  if (f === 'index.html') fs.copyFileSync(strip, path.join(dir, 'screens.jpg'));
}

// the home page every half screen, laptop and phone, so the judges see each hand-over between sections, which the
// screen strip (cut where each section starts) never shows (rules 3aj.4, 1 Dec 2026)
if (fs.existsSync(path.join(dir, 'index.html'))) for (const [n, size] of [['flow-laptop', '1280x800'], ['flow-phone', '390x844']]) {
  const o = path.join(out, `${n}.jpg`);
  run('screen-strip.mjs', base + 'index.html', o, '--flow', '--size', size);
  made.push(o);
}

// beside the two best of its kind
const ref = fs.readFileSync(path.join(dir, 'REFERENCES.md'), 'utf8');
const names = [...((/^## Compared\b[\s\S]*?(?=^## |(?![\s\S]))/m.exec(ref) || [''])[0]).matchAll(/[\w.-]+\.(?:jpe?g|png|webp)/g)].map((m) => m[0]).filter((n) => n !== 'screens.jpg' && n !== 'compare.jpg');
const find = (name, d = path.join(ROOT, 'docs', 'inspo')) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { const r = find(name, p); if (r) return r; } else if (e.name === name) return p;
  }
};
// a picture named by its path in the build (gen/board/ref/...) or saved in gen/board is found there first (mir-meat, 9 Dec
// 2026: its reference pictures lived in the build and no compare sheet was made)
const named = [...((/^## Compared\b[\s\S]*?(?=^## |(?![\s\S]))/m.exec(ref) || [''])[0]).matchAll(/[\w./-]+\.(?:jpe?g|png|webp)/g)].map((m) => m[0]);
const board = path.join(dir, 'gen', 'board');
const inBuild = (n) => { const full = named.find((x) => x.split('/').pop() === n); return full && fs.existsSync(path.join(dir, full)) ? path.join(dir, full) : fs.existsSync(board) ? find(n, board) : null; };
const pics = [...new Set(names)].map((n) => inBuild(n) || find(n)).filter(Boolean);
// no two Compared pictures: one screen of each model site in "## Built from" (its first row naming that model)
if (pics.length < 2) {
  const bf = (/^## Built from\b[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(ref) || [])[1] || '';
  const rows = bf.split(/\r?\n/).filter((l) => /^- /.test(l));
  for (const m of rows.filter((l) => /^- model:/i.test(l)).map((l) => l.replace(/^- model:\s*/i, '').split(/[,(]/)[0].trim().toLowerCase())) {
    const row = rows.find((l) => !/^- model:/i.test(l) && l.toLowerCase().includes(m) && /[\w./-]+\.(?:jpe?g|png|webp)/i.test(l));
    const pic = row && path.join(dir, /([\w./-]+\.(?:jpe?g|png|webp))/i.exec(row)[1]);
    if (pic && fs.existsSync(pic) && !pics.includes(pic)) pics.push(pic);
  }
}
if (pics.length >= 2) {
  run('compare-sheet.mjs', dir, pics[0], pics[1]);
  fs.copyFileSync(path.join(dir, 'compare.jpg'), path.join(out, 'compare.jpg'));
  made.push(path.join(out, 'compare.jpg'));
} else console.error('no compare sheet: REFERENCES.md "## Compared" names fewer than two pictures found under docs/inspo or gen/board, and "## Built from" gives no two model screens');

// the opening as it plays, laptop and phone, at its true moments (Cakes by Tova, 28 Nov 2026: a screenshot takes
// 100 to 300 ms, so a frame labelled 1.4 s was really nearer 2 s and the judges saw moments out of order). The page
// runs at a quarter speed, its CSS animations (Animation.setPlaybackRate) and its own clock (timers, rAF,
// performance.now, Date) alike, and each frame is labelled with the page's clock when it was taken, the frame nearest
// each moment kept. Photos and fonts still arrive at network speed, so they can look a little early, never late.
const RATE = 0.25, MOMENTS = [400, 700, 1000, 1400, 1800, 2200, 2700, 3400];
const browser = await chromium.launch();
for (const [w, h] of [[1366, 800], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: RATE });
  await p.addInitScript((r) => {
    const now = performance.now.bind(performance), dn = Date.now, d0 = dn();
    performance.now = () => now() * r;
    Date.now = () => d0 + (dn() - d0) * r;
    for (const k of ['setTimeout', 'setInterval']) { const f = window[k]; window[k] = (fn, d, ...a) => f(fn, (d || 0) / r, ...a); }
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = (cb) => raf((t) => cb(t * r));
  }, RATE);
  const shots = [];
  await p.goto(home, { waitUntil: 'commit' });
  await cdp.send('Animation.setPlaybackRate', { playbackRate: RATE });
  // from 0.4 s: at 0.1 s every entrance is mid-way, a moment no visitor sees, and both judges marked it a glitch
  // (Cakes by Tova, 25 Nov 2026)
  for (let i = 0; ; i++) {
    const t = await p.evaluate(() => performance.now()).catch(() => 0);
    if (t > MOMENTS.at(-1) + 150) break;
    const f = path.join(out, `_open-${w}-${i}.png`);
    await p.screenshot({ path: f });
    shots.push({ f, t: (t + (await p.evaluate(() => performance.now()))) / 2 });
  }
  await ctx.close();
  const keep = MOMENTS.map((m) => shots.reduce((a, s) => (Math.abs(s.t - m) < Math.abs(a.t - m) ? s : a)));
  const labels = keep.map((s) => (s.t / 1000).toFixed(2));
  // each frame labelled with its time (25 Nov 2026: both judges read eight phone frames side by side as one "repeated
  // wordmark marquee")
  const sheet = path.join(out, `opening-${w}x${h}.jpg`), tw = w > 800 ? 480 : 195, th = Math.round((tw * h) / w), cols = w > 800 ? 4 : 8;
  const sp = await browser.newPage({ viewport: { width: cols * (tw + 8) + 8, height: Math.ceil(8 / cols) * (th + 8) + 8 } });
  await sp.setContent(`<body style="margin:0;padding:4px;background:#111;display:flex;flex-wrap:wrap">${keep.map((s, i) =>
    `<div style="position:relative;margin:4px"><img src="data:image/png;base64,${fs.readFileSync(s.f).toString('base64')}" style="width:${tw}px;height:${th}px;display:block"><b style="position:absolute;left:4px;bottom:4px;font:bold 12px sans-serif;color:#fff;background:#c00;padding:1px 5px">${labels[i]} s</b></div>`).join('')}</body>`);
  await sp.screenshot({ path: sheet, type: 'jpeg', quality: 82, fullPage: true });
  await sp.close();
  shots.forEach((s) => fs.rmSync(s.f));
  console.log(`opening ${w}x${h}: ${shots.length} frames, kept at ${labels.join(', ')} s`);
  made.push(sheet);
}
// the opening beside the move it took (rules 3aq.2, Tzvi 29 Nov 2026: "judge the finished site beside its
// references"): CONCEPT.md's "- move: <move> (from: <sheet>.webp)" names a MotionSites sheet (a frame every half
// second); our laptop opening frames sit above it, so a judge sees whether ours reached the reference's motion
{
  const concept = fs.existsSync(path.join(dir, 'CONCEPT.md')) ? fs.readFileSync(path.join(dir, 'CONCEPT.md'), 'utf8') : '';
  const want = /^- move:.*?([\w.-]+\.(?:webp|jpe?g|png))/m.exec(concept)?.[1];
  const refPic = want && find(want);
  const ours = path.join(out, 'opening-1366x800.jpg');
  if (want && !refPic) console.error(`no opening-vs-reference sheet: ${want} (CONCEPT.md - move:) is not under docs/inspo`);
  if (refPic && fs.existsSync(ours)) {
    const img = (f) => `data:image/${f.endsWith('.webp') ? 'webp' : 'jpeg'};base64,${fs.readFileSync(f).toString('base64')}`;
    const sp = await browser.newPage({ viewport: { width: 1960, height: 400 } });
    await sp.setContent(`<body style="margin:0;padding:8px;background:#111;color:#fff;font:bold 16px sans-serif">
      <div style="margin:4px 0">OURS: the opening, 0.4 to 3.4 s</div><img src="${img(ours)}" style="width:1940px;display:block">
      <div style="margin:12px 0 4px">REFERENCE: ${want}, a frame every 0.5 s</div><img src="${img(refPic)}" style="width:1940px;display:block"></body>`);
    const f = path.join(out, 'opening-vs-reference.jpg');
    await sp.screenshot({ path: f, type: 'jpeg', quality: 80, fullPage: true });
    await sp.close();
    made.push(f);
  }
}
await browser.close();

// close-ups at real size (Cakes by Tova, 25 Nov 2026: the strips show a 1280 screen at 480 px, so 16 px text reads as
// 6 px and four judges in a row called it "tiny"): each piece of reading text cropped 1:1 from a 1366x800 laptop, so
// type and detail are judged as a visitor sees them. judge.json "closeups": css selectors on the home page.
{
  const sels = cfg.closeups || ['.btn-facts', '.fb', 'footer .fgrid'];
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 800 } });
  await p.goto(home, { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(3500);
  for (const [i, sel] of sels.entries()) {
    const el = p.locator(sel).first();
    if (!(await el.count())) { console.error(`no close-up: nothing matches ${sel}`); continue; }
    await el.scrollIntoViewIfNeeded();
    await p.waitForTimeout(700);
    const o = path.join(out, `closeup-${i + 1}-real-size.jpg`);
    const box = await el.boundingBox();
    // the element and a little around it, never wider than the laptop screen
    await p.screenshot({ path: o, type: 'jpeg', quality: 85, clip: { x: Math.max(0, box.x - 24), y: Math.max(0, box.y - 24), width: Math.min(1366, box.width + 48), height: Math.min(800, box.height + 48) } });
    made.push(o);
  }
  await b.close();
}
for (const s of cfg.sections || []) {
  const o = path.join(out, `section-${s.replace(/[^\w-]/g, '_')}.jpg`);
  run('section-shot.mjs', home, s, o, '--size', '1366x800', '--size', '390x844');
  made.push(o.replace('.jpg', '-1366x800.jpg'), o.replace('.jpg', '-390x844.jpg'));
}
// each home section beside the model screen it was built from (rules 3ah.7, 9 Dec 2026: the meat site's judges asked for
// section-*.jpg beside the references and only had one compare.jpg): REFERENCES.md "## Built from" rows, in page order,
// each naming its reference screen; the Nth row goes with the Nth <section>, as model-<n>.jpg (ours left, model right)
{
  const bf = (/^## Built from\b[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(ref) || [])[1] || '';
  const rows = bf.split(/\r?\n/).filter((l) => /^- /.test(l) && !/^- model:/i.test(l))
    .map((l) => [l, (/([\w./-]+\.(?:jpe?g|png|webp))/i.exec(l) || [])[1]]).filter(([, p]) => p && fs.existsSync(path.join(dir, p)));
  const html = fs.existsSync(path.join(dir, 'index.html')) ? fs.readFileSync(path.join(dir, 'index.html'), 'utf8') : '';
  const secs = [...html.matchAll(/<section\b[^>]*class="([\w-]+)/g)].map((m) => `section.${m[1]}`);
  if (rows.length) {
    const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1800, height: 900 } });
    for (const [i, [line, pic]] of rows.entries()) {
      if (!secs[i]) break;
      const o = path.join(out, `model-${i + 1}.jpg`);
      run('section-shot.mjs', home, secs[i], o, '--size', '1366x800');
      const ours = o.replace('.jpg', '-1366x800.jpg');
      const src = (f) => `data:image/${/png$/i.test(f) ? 'png' : /webp$/i.test(f) ? 'webp' : 'jpeg'};base64,${fs.readFileSync(f).toString('base64')}`;
      await p.setContent(`<body style="margin:0;background:#fff;font:16px sans-serif"><p style="margin:8px 12px">${line.slice(2).replace(/</g, '&lt;')}</p>
        <div style="display:flex;gap:12px;padding:0 12px 12px;align-items:flex-start"><figure style="margin:0;flex:1"><figcaption>ours</figcaption><img src="${src(ours)}" style="width:100%"></figure>
        <figure style="margin:0;flex:1"><figcaption>model</figcaption><img src="${src(path.join(dir, pic))}" style="width:100%"></figure></div></body>`);
      await p.waitForTimeout(300);
      await p.screenshot({ path: o, type: 'jpeg', quality: 80, fullPage: true });
      fs.rmSync(ours, { force: true });
      made.push(o);
    }
    await b.close();
  }
}
// motion a still cannot show, as six frames 150 ms apart (3 Dec 2026: four of ten asks in Bawk Bawk's round 4 were
// for motion the site already had: the builder's wedges dropping in, the sauces drawing out). judge.json "bursts":
// [{"name": "wedge-drop", "at": "#platter", "click": "#chips button:nth-child(4)"}]: the section scrolled in from below
// (so a scroll-in plays), then the click if any, then the frames, as preview-burst-<name>.jpg
if (cfg.bursts?.length) {
  const b = await chromium.launch();
  for (const bu of cfg.bursts) {
    const p = await b.newPage({ viewport: { width: 1366, height: 800 } });
    await p.goto(home, { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(2500);
    const top = await p.evaluate((s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : null; }, bu.at);
    if (top === null) { console.error(`no burst ${bu.name}: nothing matches ${bu.at}`); await p.close(); continue; }
    // two screens above, so nothing of it has started yet (one screen above already set off Bawk Bawk's sauces)
    await p.evaluate((y) => window.scrollTo(0, Math.max(0, y - 2 * innerHeight)), top);
    await p.waitForTimeout(600);
    await p.evaluate((y) => window.scrollTo(0, Math.max(0, y - 72)), top);
    // one click or several in order (deselect, then pick again, so a pick that pops in can be seen)
    for (const c of [].concat(bu.click || [])) { await p.waitForTimeout(c === [].concat(bu.click)[0] ? 1500 : 300); await p.locator(c).first().click(); }
    const frames = [];
    for (let i = 0; i < 6; i++) { frames.push((await p.screenshot({ type: 'jpeg', quality: 70 })).toString('base64')); await p.waitForTimeout(150); }
    await p.close();
    const sp = await b.newPage({ viewport: { width: 3 * 456 + 32, height: 2 * 267 + 24 } });
    await sp.setContent(`<body style="margin:0;padding:4px;background:#111;display:flex;flex-wrap:wrap">${frames.map((f, i) =>
      `<div style="position:relative;margin:4px"><img src="data:image/jpeg;base64,${f}" style="width:448px;height:262px;display:block"><b style="position:absolute;left:4px;bottom:4px;font:bold 12px sans-serif;color:#fff;background:#c00;padding:1px 5px">${i + 1}</b></div>`).join('')}</body>`);
    const o = path.join(out, `preview-burst-${bu.name.replace(/[^\w-]/g, '_')}.jpg`);
    await sp.screenshot({ path: o, type: 'jpeg', quality: 80 });
    await sp.close();
    made.push(o);
  }
  await b.close();
}
// every scroll-story scene through its motion (Tzvi, 9 Dec 2026: judges scored motion from stills and our notes):
// each "- #id: from ..." row of CONCEPT.md's ## Body as five points through the scene, laptop, motion-<id>.jpg
{
  const concept = fs.existsSync(path.join(dir, 'CONCEPT.md')) ? fs.readFileSync(path.join(dir, 'CONCEPT.md'), 'utf8') : '';
  const ids = [...new Set([...concept.matchAll(/^\s*[-*]\s*(#[\w-]+)\s*:\s*from\b/gim)].map((m) => m[1]))];
  for (const id of ids) {
    const o = path.join(out, `motion-${id.slice(1)}`);
    try { run('moment-frames.mjs', home, o, '--through', id, '--at', '0,0.25,0.5,0.75,1', '--size', '1366x800'); } catch { console.error(`no motion sheet for ${id}`); continue; }
    if (fs.existsSync(o + '.jpg')) made.push(o + '.jpg');
    for (let i = 1; i <= 5; i++) fs.rmSync(`${o}-${i}.png`, { force: true });
  }
}
for (const [a, b] of cfg.motion || []) {
  const o = path.join(out, `scroll-${a}-to-${b}.jpg`.replace(/[^\w.-]/g, '_'));
  run('scroll-frames.mjs', home, a, b, o);
  made.push(o);
}
// a scroll film at set points, laptop and phone (Rendrly, 4 Dec 2026: the stills caught the film at one moment, so
// its sheets were copied in by hand). judge.json "films": ["#film-wrap"]; without it, every tall section (2.5 screens
// or more) holding a pinned video or canvas, found by its id
{
  let films = cfg.films;
  if (!films) {
    const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 800 } });
    await p.goto(home, { waitUntil: 'load', timeout: 60000 });
    films = await p.evaluate(() => [...new Set([...document.querySelectorAll('video, canvas')].map((m) => {
      for (let e = m; e; e = e.parentElement) if (getComputedStyle(e).position === 'sticky') {
        const w = e.parentElement;
        return w && w.id && w.offsetHeight >= 2.5 * innerHeight ? `#${w.id}` : null;
      }
      return null;
    }).filter(Boolean))]);
    await b.close();
  }
  for (const s of films) {
    const tmp = path.join(out, '_film'), n = s.replace(/[^\w-]/g, '');
    run('film-check.mjs', home, tmp, '--section', s);
    for (const size of ['laptop', 'phone']) {
      const o = path.join(out, `film-${n}-${size}.jpg`);
      if (fs.existsSync(path.join(tmp, `${size}-sheet.jpg`))) fs.copyFileSync(path.join(tmp, `${size}-sheet.jpg`), o);
      made.push(o);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
// self-check before any judge sees it (25 Nov 2026: two rounds running, judges were misled by the pack, not the site:
// photos shot before they were fetched read as "lazy loading visibly failing", unlabelled phone frames as a "repeated
// wordmark"). Every file is there and not empty, and no photo on any page fails to load once the page is walked.
const faults = made.filter((f) => !fs.existsSync(f) || fs.statSync(f).size < 8000).map((f) => `missing or empty: ${f}`);
{
  const b = await chromium.launch();
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort()) {
    const p = await b.newPage({ viewport: { width: 1366, height: 800 } });
    await p.goto(base + f, { waitUntil: 'load', timeout: 60000 });
    for (let y = 0, end = await p.evaluate(() => document.documentElement.scrollHeight); y < end; y += 400) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(100); }
    await p.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 10000)), Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))))]));
    for (const src of await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.getAttribute('src')))) faults.push(`${f}: photo does not load: ${src}`);
    await p.close();
  }
  await b.close();
}
// the scored sites that set the scale (docs/judge-anchors, 30 Nov 2026): judges place ours against them, not by feel
for (const a of JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'judge-anchors', 'anchors.json'), 'utf8'))) {
  const o = path.join(out, a.file);
  fs.copyFileSync(path.join(ROOT, 'docs', 'judge-anchors', a.file), o);
  made.push(o);
}
if (faults.length) { console.error(`NOT READY for the judges:\n  ${faults.join('\n  ')}`); process.exit(1); }
// one brief for every judge of every site (26 Nov 2026: it was reworded by hand three times in a week, as the pack
// grew): docs/judge-brief.md with {about} from judge.json and {folder}, written beside the pictures
{
  // the scoring words are main's own (judges.mjs --brief: seven areas with wow, and the Remember line, 28 Nov 2026);
  // judge-brief.md only says what each picture in the pack is
  const { JUDGE_BRIEF } = await import(new URL('./judges.mjs', import.meta.url));
  const brief = fs.readFileSync(path.join(ROOT, 'docs', 'judge-brief.md'), 'utf8')
    .replace(/\{brief\}/g, JUDGE_BRIEF).replace(/\{about\}/g, cfg.about || path.basename(path.resolve(dir))).replace(/\{folder\}/g, path.resolve(out));
  // how the home page scrolls on a phone, measured (2 Dec 2026): the judges get the line, copy it into their answer
  // and judges.mjs caps motion from it. A page opened from a file is measured the same way.
  let feel = 'Feel: UNMEASURED (check-feel.mjs did not finish in fifteen minutes)';
  try { feel = execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'check-feel.mjs'), home, '--out', path.join(out, 'feel.json')], { encoding: 'utf8', timeout: 900000 }).trim().split(/\r?\n/).filter((l) => l.startsWith('Feel:')).pop() || feel; } catch { /* keep the unmeasured line */ }
  console.log(feel);
  // what is there already and what the owner said no to (judge.json "built" and "declined", 3 Dec 2026), so no gap
  // asks for either: Bawk Bawk's round 4 spent four of ten asks on them
  const list = (xs) => (xs?.length ? xs.map((x) => `- ${x}`).join('\n') : '- none');
  fs.writeFileSync(path.join(out, 'BRIEF.md'), `${brief.trimEnd()}\n\nAlready built (a still cannot show these, see the burst sheets; never ask for them):\n${list(cfg.built)}\n\n`
    + `Declined by the owner (never ask for these, in a Gap or anywhere else):\n${list(cfg.declined)}\n\nMeasured, not a picture (copy this line into your answer, word for word):\n${feel}\n`);
}
console.log(`judge pack for ${path.basename(path.resolve(dir))} (opening frames at 0.4 to 3.4 s, left to right):`);
for (const f of made) console.log(`  ${path.relative(process.cwd(), f)}`);
console.log(`give each judge (a fresh Sonnet subagent) exactly: ${path.resolve(out, 'BRIEF.md')}`);
