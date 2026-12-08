#!/usr/bin/env node
/**
 * One look on every page of a site (Tzvi, 29 Nov 2026: "our sites should have one look throughout keeping a
 * consistent brand look, not all ours do that i feel like"; rules 3aq.1). check-look judges the home page alone; this
 * puts every page of one site side by side, at a laptop (1366x800), and fails when a page leaves the site's look:
 *   FONTS    the visible words (headings, text, buttons, labels; the logo and icons left out) use at most two font
 *            families across the whole site (3x.8), and no page uses a family the home page does not
 *   GROUNDS  the sections of all pages together use at most four grounds (colours closer than 14 RGB count as one; a
 *            photo ground is not counted; the menu bar and footer are left out), and every ground a page uses is
 *            one the home page uses or within 14 of a BRAND.md colour, so no page brings a colour scheme of its own
 *   BUTTONS  the action buttons (filled, words 2 to 40 characters; skip links, tabs, options and toggles left out)
 *            come in at most three fills and two corner shapes across the site; each page's main button (its most
 *            used fill) is the home page's, and one label never comes in two fills (each compared on its own kind of ground, light, dark, photo or the opening's own photo or film: a button may turn light on a dark band, a photo or the opening; a row of three or more alike buttons is a set of choices)
 * A section that changes colour on purpose (product worlds, kit 3aq.4) is marked data-worlds or data-own-ground and
 * its ground is not counted.
 * The first url is the home page; the rest are the site's other pages. Pass a build folder to check all its pages.
 *
 *   node scripts/check-one-look.mjs <home url> <page url>...       (exit 1 on a fault)
 *   node scripts/check-one-look.mjs scrollcraft/builds/<site>       (served by serve-builds, CHECK_BASE, default :8990)
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

let args = process.argv.slice(2);
let brandFile = null;
if (args.length === 1 && fs.existsSync(args[0]) && fs.statSync(args[0]).isDirectory()) {
  const dir = args[0], name = path.basename(path.resolve(dir)), base = (process.env.CHECK_BASE || 'http://127.0.0.1:8990').replace(/\/$/, '');
  const pages = fs.readdirSync(dir).filter((f) => f.endsWith('.html') && !/^(options|buttons|before|test)[\w-]*\.html$/i.test(f));
  args = ['index.html', ...pages.filter((f) => f !== 'index.html')].map((f) => `${base}/${name}/${f}`);
  brandFile = path.join(dir, 'BRAND.md');
} else if (args[0]) {
  // a url under /<build>/ served from scrollcraft/builds finds that build's BRAND.md
  const m = args[0].match(/\/([\w-]+)\/[\w-]*\.html/); const f = m && path.join('scrollcraft/builds', m[1], 'BRAND.md');
  if (f && fs.existsSync(f)) brandFile = f;
}
if (!args.length) { console.error('usage: node scripts/check-one-look.mjs <home url> <page url>... | <build folder>'); process.exit(2); }
const hex = (h) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const brand = brandFile && fs.existsSync(brandFile) ? [...fs.readFileSync(brandFile, 'utf8').matchAll(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi)].map((m) => hex(m[0])) : [];
const near = (a, b, d = 14) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < d;
const kinds = (list, eq) => { const out = []; for (const x of list) if (!out.some((k) => eq(k, x))) out.push(x); return out; };

const browser = await chromium.launch();
const pages = [];
for (const url of args) {
  const p = await browser.newPage({ viewport: { width: 1366, height: 800 }, reducedMotion: 'reduce' });
  await p.goto(url, { waitUntil: 'load', timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(800);
  // lazy sections and scroll reveals: walk the page once so everything has been drawn
  await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
  pages.push({ url, ...(await p.evaluate(() => {
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const seen = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0; };
    const fam = (e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
    // fonts: weighted by the characters each family shows, the logo, icons and screen-reader text left out
    const fonts = {};
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const e = n.parentElement, t = n.textContent.trim();
      if (!t || !e || !seen(e) || e.closest('svg, script, style, noscript, [aria-hidden=true], .sr-only, .visually-hidden, [class*=logo], [class*=brand-mark], [class*=wordmark]')) continue;
      if (/^[\W\d_]+$/.test(t)) continue; // ₪, arrows, numbers alone
      const f = fam(e); fonts[f] = (fonts[f] || 0) + t.length;
    }
    // grounds: each top-level section of <main> (or the body), the menu bar and footer left out
    const root = document.querySelector('main') || document.body;
    const secs = [...root.children].filter((e) => !/^(SCRIPT|STYLE|HEADER|FOOTER|NAV|NOSCRIPT|TEMPLATE|DIALOG)$/.test(e.tagName) && !e.hidden
      && !/\bfoot/.test(e.className) && getComputedStyle(e).position !== 'fixed' && e.offsetHeight > 120);
    const ground = (e) => {
      if (e.matches('[data-worlds], [data-own-ground]')) return null;
      const bi = getComputedStyle(e).backgroundImage;
      if ((bi !== 'none' && !/gradient/.test(bi)) || [...e.children].some((c) => /^(VIDEO|CANVAS)$/.test(c.tagName) || (c.tagName === 'IMG' && c.offsetWidth > innerWidth * 0.8))) return null;
      for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c.length && (c[3] ?? 1) > 0.5) return c.slice(0, 3); }
      return [255, 255, 255];
    };
    // the ground behind a button: dark or light, so a button that turns light on a dark band is compared with its own kind
    const onDark = (b) => {
      // a photo, film or drawing anywhere in its section that lies under the button's middle
      const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, sec = b.closest('section, header, main > *') || document.body;
      // the opening (the first section) stands on its photo or film however it is drawn (a canvas film, a sticky video)
      const first = [...(document.querySelector('main') || document.body).children].find((e) => e.offsetHeight > 120 && !/^(SCRIPT|STYLE|HEADER|NAV)$/.test(e.tagName));
      if (first && first.contains(b) && [...first.querySelectorAll('img, video, canvas, picture')].some((m) => m.getBoundingClientRect().width > innerWidth * 0.5)) return 'opening';
      if ([...sec.querySelectorAll('img, video, canvas, picture')].some((m) => { const q = m.getBoundingClientRect(); return !b.contains(m) && q.width > 200 && q.left <= cx && q.right >= cx && q.top <= cy && q.bottom >= cy; })) return 'photo';
      for (let x = b.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x), c = rgb(s.backgroundColor);
      if (s.backgroundImage !== 'none' && !/gradient/.test(s.backgroundImage) || x.querySelector(':scope > video, :scope > img, :scope > picture, :scope > canvas')) return 'photo';
      if (c.length && (c[3] ?? 1) > 0.5) return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 110 ? 'dark' : 'light'; } return 'light'; };
    // buttons: filled, short, visible
    const buttons = [...document.querySelectorAll('button, a, [role=button], input[type=submit]')].filter((b) => {
      // actions only: a skip link, a tab, an option or a toggle is a choice, styled as one on purpose
      if (!seen(b) || b.closest('header, nav, footer, [role=dialog], [role=tablist], [role=radiogroup], .chips') || b.getBoundingClientRect().left < 0) return false;
      if (b.matches('[aria-pressed], [aria-selected], [aria-checked], [aria-expanded], [role=tab], [role=radio], [role=option], .skip, [class*=skip]') || /^#(main|content)/.test(b.getAttribute('href') || '')) return false;
      // a row of three or more alike buttons is a set of choices (filters, sizes), not actions
      if (b.parentElement && [...b.parentElement.children].filter((x) => x.tagName === b.tagName).length >= 3) return false;
      const t = (b.innerText || b.value || '').trim(), c = rgb(getComputedStyle(b).backgroundColor), r = b.getBoundingClientRect();
      return t.length > 1 && t.length <= 40 && c.length && (c[3] ?? 1) > 0.9 && (b.offsetHeight || r.height) >= 32 && (b.offsetWidth || r.width) >= 80;
    }).map((b) => ({ fill: rgb(getComputedStyle(b).backgroundColor).slice(0, 3), radius: Math.min(parseFloat(getComputedStyle(b).borderTopLeftRadius) || 0, (b.offsetHeight || b.getBoundingClientRect().height) / 2), text: (b.innerText || b.value).trim().slice(0, 30), on: onDark(b) }));
    return { fonts, grounds: secs.map(ground).filter(Boolean), buttons };
  })) });
  await p.close();
}
await browser.close();

if (process.env.ONE_LOOK_DEBUG) for (const pg of pages) console.log(pg.url, JSON.stringify(pg.buttons));
const why = [];
const short = (u) => u.split('/').pop() || u;
const css = (c) => `rgb(${c.join(',')})`;
// FONTS: families that carry at least 3% of a page's words count
const famsOf = (pg) => { const tot = Object.values(pg.fonts).reduce((a, b) => a + b, 0) || 1; return Object.entries(pg.fonts).filter(([, n]) => n / tot >= 0.03).map(([f]) => f); };
const home = pages[0];
const siteFams = [...new Set(pages.flatMap(famsOf))];
if (siteFams.length > 2) why.push(`FONTS: the site's words use ${siteFams.length} font families (${siteFams.join(', ')}); two at most, one for headings and one for text (3x.8)`);
for (const pg of pages.slice(1)) { const extra = famsOf(pg).filter((f) => !famsOf(home).includes(f)); if (extra.length) why.push(`FONTS: ${short(pg.url)} uses ${extra.join(', ')}, which the home page does not`); }
// GROUNDS
const all = kinds(pages.flatMap((pg) => pg.grounds), (a, b) => near(a, b));
if (all.length > 4) why.push(`GROUNDS: the site's sections use ${all.length} grounds (${all.map(css).join(', ')}); four at most across every page, taking turns between the brand's own`);
for (const pg of pages.slice(1)) {
  const odd = kinds(pg.grounds.filter((g) => !home.grounds.some((h) => near(g, h)) && !brand.some((b) => near(g, b))), (a, b) => near(a, b));
  if (odd.length) why.push(`GROUNDS: ${short(pg.url)} has ${odd.map(css).join(', ')}, a ground the home page and BRAND.md do not have`);
}
// BUTTONS
const btns = pages.flatMap((pg) => pg.buttons.map((b) => ({ ...b, page: short(pg.url) })));
const fills = kinds(btns, (a, b) => near(a.fill, b.fill));
if (fills.length > 3) why.push(`BUTTONS: action buttons come in ${fills.length} fills (${fills.map((b) => `${css(b.fill)} "${b.text}" on ${b.page}`).join('; ')}); a main and a second style, three at most`);
// the main button: each page's most used fill is the home page's
const main = (pg, on) => { const bs = pg.buttons.filter((b) => b.on === on), k = kinds(bs, (a, b) => near(a.fill, b.fill)).map((b) => ({ b, n: bs.filter((x) => near(x.fill, b.fill)).length })); return k.sort((a, b) => b.n - a.n)[0]?.b; };
for (const on of ['light', 'dark', 'photo', 'opening']) { const hm = main(home, on); if (!hm) continue;
  for (const pg of pages.slice(1)) { const m = main(pg, on); if (m && !near(m.fill, hm.fill) && !pg.buttons.some((b) => b.on === on && near(b.fill, hm.fill))) why.push(`BUTTONS: on a ${on} ground ${short(pg.url)}'s main button is ${css(m.fill)} ("${m.text}"), the home page's is ${css(hm.fill)} ("${hm.text}")`); } }
// one label, one look: the same words on two fills
for (const a of btns) { const b = btns.find((x) => x.on === a.on && x.text.toLowerCase() === a.text.toLowerCase() && !near(x.fill, a.fill)); if (b && a.page <= b.page) { why.push(`BUTTONS: "${a.text}" is ${css(a.fill)} on ${a.page} and ${css(b.fill)} on ${b.page}`); break; } }
const radii = kinds(btns, (a, b) => Math.abs(a.radius - b.radius) <= 3);
if (radii.length > 2) why.push(`BUTTONS: action buttons come in ${radii.length} corner shapes (${radii.map((b) => `${Math.round(b.radius)}px "${b.text}" on ${b.page}`).join('; ')}); two at most`);

console.log(`${pages.length} pages: ${pages.map((pg) => short(pg.url)).join(', ')}`);
if (why.length) { console.log(`ONE LOOK  ${short(home.url)} and its pages\n  ${why.join('\n  ')}`); process.exit(1); }
console.log('one look on every page: fonts, grounds and buttons match');
