#!/usr/bin/env node
/**
 * The web basics every site has (page rules 3x.8, checklist R3x.8; Tzvi, 4 Nov 2026: "yes do all five", from the
 * web rulebook in Jack Roberts' power-design, principles/web-principles.md). Our other checks already cover taps,
 * fit, layout shift and reduced motion; these are the ones nothing tested:
 *
 *   SKIP     the first thing Tab reaches is a "Skip to content" link to the main part of the page
 *   HEADS    exactly one h1, and no heading level skipped (h2 straight to h4)
 *   FOCUS    every link, button and field reached by Tab shows a ring (outline or shadow of 2 px or more)
 *   LABEL    every field has a label a screen reader reads (a placeholder is not one); phone, email and name
 *            fields have the right type and autocomplete, so a phone fills them in
 *   LIVE     a basket count, and a form's errors, are in a live region, so a screen reader hears them change
 *   IMAGES   the opening picture loads first (not lazy); pictures far down load lazily; at most two font families
 *            (plus one label font the page names in <meta name="label-font" content="<family>">, written down in its
 *            BRAND.md, used only on labels of four words or fewer: Bawk Bawk's marker tape on its trays, 29 Nov 2026)
 *   SCALE    the words use one type scale: at most 10 text sizes on the page (power-design-web, 4 Nov 2026: our
 *            sites used 12 to 22, each heading and label sized on its own); aria-hidden display names do not count
 *   TRACK    (a note, never a failure) headings of 48 px or more at 0 or wider letter spacing: big type tightens as it
 *            grows (-2% at 48 px, -4% at 96 px; BONT, docs/inspo/videos-2026-12-06-pro-sites: 9 of our 22 big
 *            headlines, 6 Dec 2026). Leave it when the site's BRAND.md chooses wide spacing on purpose
 *   WEIGHT   (a note, never a failure) headings of 64 px or more at 700 or heavier: the weight drops as type grows
 *            (500 to 600 for the biggest; pro-sites 6.2). Not on trainer and food-shop sites (3t asks heavy type
 *            there); elsewhere leave it when BRAND.md chooses a heavy display face
 *   SPACE    (a note) an h2 at least as far from its own text as from what is above it (spacing follows meaning:
 *            the heading belongs to its text; pro-sites guide §1, 4 of 6 videos)
 *   GIFT     one of the site's pages has the gift card section ([data-mir-gift], rules 3x.14); hidden is fine
 *   SHARE    a title of 60 characters or less, a description of 155 or less, a share picture (og:image) of 1200x630,
 *            og:title; the home page describes the business for Google (JSON-LD, LocalBusiness or a kind of it)
 *
 *   node scripts/check-web-basics.mjs <urls of the site's pages>      exit 1 when a page fails
 */
import { chromium } from 'playwright';

const urls = process.argv.slice(2);
if (!urls.length) { console.error('usage: node scripts/check-web-basics.mjs <urls>'); process.exit(2); }
const home = urls.find((u) => /\/index\.html$|\/$/.test(new URL(u).pathname)) || urls[0];
const browser = await chromium.launch();
let bad = 0;
for (const url of urls) {
  const p = await (await browser.newContext({ viewport: { width: 1366, height: 800 }, reducedMotion: 'reduce' })).newPage();
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(1200);
  const why = [];
  const r = await p.evaluate(async (isHome) => {
    const seen = (e) => !!(e.offsetParent || e.getClientRects().length) && getComputedStyle(e).visibility !== 'hidden';
    const out = {};
    // HEADS
    const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(seen).map((h) => +h.tagName[1]);
    out.h1 = hs.filter((n) => n === 1).length;
    out.skipped = hs.some((n, i) => i > 0 && n > hs[i - 1] + 1) ? hs.join(' ') : '';
    // LABEL
    out.unlabelled = []; out.fill = [];
    for (const f of document.querySelectorAll('input, select, textarea')) {
      if (!seen(f) || /^(hidden|submit|button|reset|image)$/.test(f.type)) continue;
      const lab = (f.labels && [...f.labels].map((l) => l.innerText).join(' ').trim()) || f.getAttribute('aria-label') ||
        (f.getAttribute('aria-labelledby') || '').split(/\s+/).map((id) => document.getElementById(id)?.innerText || '').join(' ').trim();
      const name = f.name || f.id || '?';
      if (!lab) { out.unlabelled.push(name); continue; }
      const t = `${lab} ${f.name} ${f.id}`.toLowerCase(), ac = (f.getAttribute('autocomplete') || '').toLowerCase();
      if (ac === 'off') continue;   // deliberately someone else's details, such as who a gift card is for
      if (/phone|\btel\b|mobile|whatsapp|טלפון|נייד/.test(t) && !/time|day|date/.test(t) && (f.type !== 'tel' || !/tel/.test(ac))) out.fill.push(`${name}: type="tel" autocomplete="tel"`);
      else if (/e-?mail|דוא"?ל|מייל/.test(t) && (f.type !== 'email' || !/email/.test(ac))) out.fill.push(`${name}: type="email" autocomplete="email"`);
      else if (/(^|\s)(your |full )?name\b|^שם/.test(t) && !/business|company|board|product/.test(t) && !/name/.test(ac)) out.fill.push(`${name}: autocomplete="name"`);
    }
    // LIVE
    const live = (e) => !!e.closest('[aria-live], [role="status"], [role="alert"], output');
    const counts = [...document.querySelectorAll('#count, .count, [data-count], [data-basket-count]')];
    out.deadCount = counts.length > 0 && !counts.some(live);
    out.form = !!document.querySelector('form, input:not([type=hidden]), textarea');
    out.liveRegion = !!document.querySelector('[aria-live], [role="status"], [role="alert"], output');
    // IMAGES: the biggest picture on the first screen, and those two screens or more down
    const imgs = [...document.images].filter((i) => i.getClientRects().length);
    const first = imgs.filter((i) => i.getBoundingClientRect().top < innerHeight).sort((a, b) => b.width * b.height - a.width * a.height)[0];
    out.lcpLazy = first && first.loading === 'lazy' ? first.currentSrc.split('/').pop() : '';
    out.lcpPriority = first ? (first.getAttribute('fetchpriority') || '') : 'none';
    out.eager = imgs.filter((i) => i.getBoundingClientRect().top + scrollY > innerHeight * 2.5 && i.loading !== 'lazy').map((i) => (i.currentSrc || i.src).split('/').pop()).slice(0, 4);
    await document.fonts.ready;
    out.families = [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')))];
    // one named label font is allowed, but only on short labels
    out.labelFont = (document.querySelector('meta[name="label-font"]')?.content || '').trim();
    out.labelLong = !out.labelFont ? [] : [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim() === out.labelFont
      && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.textContent.trim().split(/\s+/).length > 4).map((e) => e.textContent.trim().slice(0, 40)).slice(0, 4);
    // SCALE: distinct text sizes of the words a visitor reads
    const sizes = new Map(), tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { const e = n.parentElement; if (!n.textContent.trim() || !e || !e.getClientRects().length || e.closest('[aria-hidden="true"], script, style, noscript')) continue; const z = Math.round(parseFloat(getComputedStyle(e).fontSize)); sizes.set(z, (sizes.get(z) || 0) + 1); }
    out.sizes = [...sizes.keys()].sort((a, b) => a - b);
    // TRACK: big headings at 0 or wider letter spacing
    out.loose = [...document.querySelectorAll('h1,h2,h3')].filter((h) => h.getClientRects().length && !h.closest('[aria-hidden="true"]')).map((h) => {
      const cs = getComputedStyle(h), fs = parseFloat(cs.fontSize);
      return { fs, w: +cs.fontWeight, ls: cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) / fs, t: h.textContent.trim().slice(0, 30) };
    });
    // SPACING: a heading sits closer to its own text than to what comes before it (pro-sites guide §1)
    const leaves = [...document.querySelectorAll('main p, main li, main img, main h1, main h2, main h3, main a.btn, main button, main figure, main video, main canvas')]
      .filter((e) => e.getClientRects().length && !e.closest('[aria-hidden="true"], nav, header, dialog')).map((e) => { const b = e.getBoundingClientRect(); return { e, top: b.top + scrollY, bottom: b.bottom + scrollY, left: b.left, right: b.right, h: b.height }; }).filter((x) => x.h > 0);
    out.spacing = [...document.querySelectorAll('main h2')].filter((h) => h.getClientRects().length && getComputedStyle(h).position === 'static').map((h) => {
      const b = h.getBoundingClientRect(), top = b.top + scrollY, bottom = b.bottom + scrollY;
      const next = h.nextElementSibling; if (!next || !next.getClientRects().length) return null;
      const own = next.getBoundingClientRect().top + scrollY - bottom;
      // a label just above the heading in its own group (a kicker) belongs with it, so it is not "what is above"
      const above = leaves.filter((x) => x.bottom <= top + 1 && !x.e.contains(h) && !h.contains(x.e) && x.e.parentElement !== h.parentElement && x.right > b.left && x.left < b.right)   // straight above, not the next column
        .reduce((m, x) => Math.max(m, x.bottom), -1);
      if (above < 0) return null;
      const before = top - above;
      return own > 8 && before < 400 && own >= before ? `"${h.textContent.trim().slice(0, 30)}" ${Math.round(own)} px to its text, ${Math.round(before)} px from what is above` : null;
    }).filter(Boolean).slice(0, 3);
    // trainer (heavy capitals) and food-shop (one loud heavy family) choose heavy type by rule 3t
    const heavyOk = /^(trainer|food-shop)$/.test(document.querySelector('meta[name="site-category"]')?.content || '');
    out.heavy = heavyOk ? [] : out.loose.filter((h) => h.fs >= 64 && h.w >= 700).map((h) => `"${h.t}" ${Math.round(h.fs)} px at ${h.w}`).slice(0, 3);
    out.loose = out.loose.filter((h) => h.fs >= 48 && h.ls >= 0).map((h) => `"${h.t}" ${Math.round(h.fs)} px`).slice(0, 3);
    // SHARE
    const meta = (k) => document.querySelector(`meta[name="${k}"], meta[property="${k}"]`)?.content || '';
    out.title = document.title; out.desc = meta('description'); out.ogTitle = meta('og:title'); out.og = meta('og:image');
    if (out.og) out.ogSize = await new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res(null); i.src = new URL(out.og, location.href).href.replace(/^https:\/\/myisraelrental\.com\/pages\/[^/]+\//, new URL('.', location.href).href); });
    if (isHome) {
      out.ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent); } catch { return null; } }).filter(Boolean)
        .flatMap((j) => (j['@graph'] || [j])).map((j) => [].concat(j['@type'] || []).join(',')).join(' ');
    }
    return out;
  }, url === home);

  // SKIP and FOCUS by the keyboard, as a keyboard user meets the page
  await p.evaluate(() => { scrollTo(0, 0); document.activeElement?.blur(); });
  const stops = [];
  for (let i = 0; i < 14; i++) {
    await p.keyboard.press('Tab');
    const s = await p.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const cs = getComputedStyle(e), ow = parseFloat(cs.outlineWidth) || 0;
      const ring = (cs.outlineStyle !== 'none' && ow >= 2) || (cs.boxShadow !== 'none' && /\d+px/.test(cs.boxShadow));
      return { tag: e.tagName.toLowerCase(), text: (e.innerText || e.getAttribute('aria-label') || e.name || '').trim().slice(0, 30), href: e.getAttribute('href') || '', ring };
    });
    if (s) stops.push(s);
  }
  if (!stops.length || !/^#/.test(stops[0].href) || !/skip|content|main|דלג/i.test(stops[0].text)) why.push(`SKIP   the first Tab stop is ${stops[0] ? `"${stops[0].text}"` : 'nothing'}, not a "Skip to content" link to the main part`);
  const noRing = stops.filter((s) => !s.ring).map((s) => `${s.tag} "${s.text}"`);
  if (noRing.length) why.push(`FOCUS  no visible focus ring (2 px or more) on: ${[...new Set(noRing)].slice(0, 5).join(', ')}`);

  if (r.h1 !== 1) why.push(`HEADS  ${r.h1} h1 headings, exactly one`);
  if (r.skipped) why.push(`HEADS  a heading level is skipped (levels in order: ${r.skipped})`);
  if (r.unlabelled.length) why.push(`LABEL  fields with no label a screen reader reads: ${r.unlabelled.join(', ')}`);
  if (r.fill.length) why.push(`LABEL  fields a phone cannot fill in: ${r.fill.join('; ')}`);
  if (r.deadCount) why.push('LIVE   the basket count is not in a live region (aria-live="polite")');
  if (r.form && !r.liveRegion) why.push('LIVE   a form with no live region for its errors and its sent message (role="status" or aria-live)');
  if (r.lcpLazy) why.push(`IMAGES the opening picture ${r.lcpLazy} is lazy-loaded; it loads first (fetchpriority="high")`);
  if (r.eager.length) why.push(`IMAGES pictures far down the page load at once: ${r.eager.join(', ')} (loading="lazy")`);
  if (r.labelLong.length) why.push(`IMAGES the label font ${r.labelFont} is on more than four words: ${r.labelLong.map((t) => `"${t}"`).join(', ')}`);
  if (r.labelFont && !r.labelLong.length) r.families = r.families.filter((f) => f !== r.labelFont);
  if (r.families.length > 2) why.push(`IMAGES ${r.families.length} font families (${r.families.join(', ')}), two at most`);
  if (r.sizes.length > 10) why.push(`SCALE  ${r.sizes.length} text sizes (${r.sizes.join(', ')} px), 10 at most from one type scale (--t-1 to --t5 in starter/site.css)`);
  if (!r.title || r.title.length > 60) why.push(`SHARE  the title is ${r.title.length} characters ("${r.title}"), 1 to 60`);
  if (!r.desc || r.desc.length > 155) why.push(`SHARE  the description is ${r.desc.length} characters, 1 to 155`);
  if (!r.ogTitle) why.push('SHARE  no og:title');
  if (!r.og) why.push('SHARE  no og:image share picture');
  else if (!r.ogSize) why.push(`SHARE  the share picture ${r.og} does not load`);
  else if (r.ogSize[0] !== 1200 || r.ogSize[1] !== 630) why.push(`SHARE  the share picture is ${r.ogSize.join('x')}, 1200x630`);
  if (url === home && !/LocalBusiness|Store|Bakery|FoodEstablishment|Restaurant|Service|Organization|HealthAndBeautyBusiness|HomeAndConstructionBusiness|LodgingBusiness/.test(r.ld || '')) why.push('SHARE  the home page does not describe the business for Google (JSON-LD LocalBusiness or a kind of it)');

  if (r.loose.length) console.log(`NOTE    ${url}\n  TRACK  big headings at 0 or wider letter spacing: ${r.loose.join(', ')}; tighten them (-2% at 48 px, -4% at 96 px) unless BRAND.md chooses wide spacing`);
  if (r.spacing.length) console.log(`NOTE    ${url}\n  SPACE  headings as far from their own text as from what is above them: ${r.spacing.join('; ')}; the heading belongs to its text, so the gap above it is the bigger one`);
  if (r.heavy.length) console.log(`NOTE    ${url}\n  WEIGHT big headings at 700 or heavier: ${r.heavy.join(', ')}; 500 to 600 for the biggest type unless BRAND.md chooses a heavy display face`);
  if (why.length) { bad++; console.log(`BASICS  ${url}\n  ${why.join('\n  ')}`); }
  console.log(`${url}: checked`);
  await p.close();
}
// GIFT: on one page of the site; it stays hidden until the owner switches gift cards on, so it is looked for in the HTML
// (also on the pages the home page links to: publishing passes only the pages that changed, 15 Nov 2026)
const get = (u) => fetch(u).then((r) => r.text()).catch(() => '');
const htmls = await Promise.all(urls.map(get));
const linked = [...new Set([...(htmls[urls.indexOf(home)] || htmls[0] || '').matchAll(/href="([\w-]+\.html)[?#"]/g)].map((m) => new URL(m[1], home).href))].filter((u) => !urls.includes(u));
htmls.push(...await Promise.all(linked.map(get)));
if (!htmls.some((h) => /data-mir-gift/.test(h))) { bad++; console.log(`BASICS  ${home}\n  GIFT   no page has the gift card section (SITE.gift_section(), gift.js, rules 3x.14)`); }
await browser.close();
process.exitCode = bad ? 1 : 0;   // not process.exit: on Windows it aborts while fetch's connections are still closing (libuv assertion, exit 127)
