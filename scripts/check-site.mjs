#!/usr/bin/env node
/**
 * The glitches a still screenshot cannot show (Tzvi, 20 Oct 2026: "what else
 * can we add to the checker to prevent glitches and issues", then "yes add
 * them all and build the checker"). Page rules 3s. Run it on every page of a
 * site with the other checks (clipped, readable, check-fits, check-motion).
 *
 *   node scripts/check-site.mjs <url> [more urls]        exit 1 on any FAIL
 *
 *   BROKEN     a script error, a console error, a missing file (404), a link
 *              to another page of the site that does not open
 *   SHIFT      the layout moves after the page has loaded, or tapping a choice
 *              moves the sections after it
 *   GLYPH      a character (₪, Hebrew, →, ·) that the page's fonts do not have,
 *              so it shows in a fallback font (the tiny ₪ of 20 Oct)
 *   STATE      a button or link with no hover or no pressed state
 *   TAP        on a phone, something to tap smaller than 40 px, or two taps
 *              overlapping
 *   ALIGN      text in a section starting 2 to 12 px off the section's edge;
 *              buttons of the same kind with different heights or corners;
 *              a card name less than 1.25 times its line under it
 *   (OVERLAP, words on words, is scripts/check-overlap.mjs and SMOOTH/SLOW, the opening scroll, is
 *              scripts/check-opening-scroll.mjs since 29 Oct 2026: newer rules get their own script)
 *   PHONE      the page scrolls sideways; at the end of the page the bottom
 *              bar covers something to tap
 *   CLASS      one class name used for two different things: a part with rules for its pieces (".who button",
 *              ".who span") also put on an element with none of them, so it takes the part's look (the
 *              wholesale meat site's .who switch styling its order captions, 9 Dec 2026)
 *   MEDIA      a photo over 600 KB, an <img> without width and height, a
 *              video without a poster; with motion switched off, words still
 *              hidden after scrolling
 *   FLOW       the order or booking form sends with nothing filled in, or,
 *   SAVE       an order or booking reaches WhatsApp without first being POSTed to MyIsraelRental (rules 3k)
 *              filled in, sends no WhatsApp message, or a message without the
 *              total the page shows
 * Run from the repo (it uses its Playwright).
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.cwd() + '/')('playwright');

// CLASS: rules for a class's pieces (".who button", ".who span"), read from the site's own CSS on disk or fetched,
// since a page opened as a file cannot read its stylesheets
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
async function classParts(page) {
  const { hrefs, inline } = await page.evaluate(() => ({ hrefs: [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href).filter((h) => h.startsWith('file:') || h.startsWith(location.origin)), inline: [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n') }));
  let css = inline;
  for (const h of hrefs) { try { css += '\n' + (h.startsWith('file:') ? fs.readFileSync(fileURLToPath(h), 'utf8') : await (await fetch(h)).text()); } catch (e) { /* a missing sheet is BROKEN's job */ } }
  const m = {};
  for (const r of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[{},;])\s*([^{}@;]+)\{/g)) for (const sel of r[1].split(',')) {
    const x = sel.trim().match(/^\.([\w-]+)\s*>?\s*([a-z][\w-]*|\.[\w-]+)(?:[:[][^\s]*)?$/); if (x) (m[x[1]] ||= new Set()).add(x[2]);
  }
  return Object.fromEntries(Object.entries(m).filter(([, v]) => v.size >= 2).map(([k, v]) => [k, [...v]]));
}
const classClash = (P) => {
  const out = [], btn = /^(A|BUTTON)$/;
  for (const [c, sels] of Object.entries(P)) {
    const els = [...document.getElementsByClassName(c)];
    const hits = els.map((e) => sels.filter((s) => { try { return e.querySelector(':scope ' + s); } catch (x) { return false; } }).length);
    const full = els.find((e, i) => hits[i] >= 2);
    const bare = full && els.filter((e, i) => hits[i] === 0 && (e.childElementCount || e.textContent.trim()) && e.tagName !== full.tagName && !(btn.test(e.tagName) && btn.test(full.tagName)));
    if (bare && bare.length) out.push(`.${c} is a ${full.tagName.toLowerCase()} with ${sels.join(', ')} inside, and also ${bare.length} ${bare[0].tagName.toLowerCase()} with none of them ("${(bare[0].textContent || '').trim().slice(0, 40)}"): give one of them another name`);
  }
  return out;
};

const urls = process.argv.slice(2);
if (!urls.length) { console.error('usage: node scripts/check-site.mjs <url> [more urls]'); process.exit(2); }
let warnedApi = false;
const fails = [];
const fail = (url, kind, msg) => { fails.push(1); console.log(`${kind.padEnd(6)} ${msg}  (${url.replace(/\?.*$/, '')})`); };
const browser = await chromium.launch();
// A page served from this computer reads its listing from localhost:8001, which is usually not running here; its
// reads are answered from the live site so the products are there (bake-away's basket opened empty and the flow
// test hit the delivery minimum, 14 Nov 2026). Anything other than a read goes on to whatever handles it.
const LIVE_API = (process.env.ORDER_API || 'https://www.myisraelrental.com/api').replace(/\/$/, '');
async function livePage(o) {
  const pg = await browser.newPage(o);
  await pg.route(/^http:\/\/(localhost|127\.0\.0\.1):8001\/api\//, async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const r = await fetch(LIVE_API + route.request().url().replace(/^.*?:8001\/api/, '')).catch(() => null);
    if (!r || r.status >= 400) return route.abort();   // as before: a read the live site cannot answer is a local API that is down
    return route.fulfill({ status: r.status, contentType: r.headers.get('content-type') || 'application/json', body: Buffer.from(await r.arrayBuffer()) });
  });
  return pg;
}

for (const url of urls) {
  const origin = new URL(url).origin;
  // ── broken things, layout shift after load, media sizes, glyphs (laptop) ──
  {
    const page = await livePage({ viewport: { width: 1440, height: 900 } });
    const big = [];
    page.on('pageerror', (e) => fail(url, 'BROKEN', `script error: ${e.message}`));
    // A built page calls the local API (localhost:8001) only when served on this computer; the live site uses /api.
    // When that local server is down or refuses this check's random port (CORS), it is the computer's setup, not
    // the page: noted once, not failed (25 Oct 2026, it blocked publishing Blazin' Boards).
    let localApiDown = false;
    page.on('requestfailed', (r) => { if (/localhost:8001\//.test(r.url())) localApiDown = true; });
    page.on('console', (m) => {
      const t = m.text();
      if (m.type() !== 'error' || /favicon/i.test(t)) return;
      if (/localhost:8001\//.test(t) || (localApiDown && /^Failed to load resource: net::ERR_(FAILED|CONNECTION_REFUSED)/.test(t))) {
        if (!localApiDown) localApiDown = true;
        if (!warnedApi) { warnedApi = true; console.log('note: the local API (localhost:8001) did not answer this page; its live data was not tested here'); }
        return;
      }
      fail(url, 'BROKEN', `console error: ${t.slice(0, 140)}`);
    });
    page.on('response', async (r) => {
      const u = r.url(); if (!u.startsWith(origin) || /favicon/.test(u)) return;
      if (r.status() >= 400) fail(url, 'BROKEN', `${r.status()} for ${u.replace(origin, '')}`);
      const len = +(r.headers()['content-length'] || 0); if (/\.(jpe?g|png|webp|avif)(\?|$)/i.test(u) && len > 600 * 1024) big.push(`${u.replace(origin, '')} (${Math.round(len / 1024)} KB)`);
    });
    await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput && performance.now() > 1500) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(3500);
    const cls = await page.evaluate(() => window.__cls);
    if (cls > 0.05) fail(url, 'SHIFT', `the layout moves after loading (shift score ${cls.toFixed(3)}); keep space for late photos and fonts`);
    for (const b of big) fail(url, 'MEDIA', `photo over 600 KB: ${b}`);
    const media = await page.evaluate(() => ({
      noSize: [...document.querySelectorAll('img')].filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).map((i) => i.getAttribute('src')).slice(0, 5),
      noPoster: [...document.querySelectorAll('video')].filter((v) => !v.getAttribute('poster') && !v.poster).length,
    }));
    for (const c of await page.evaluate(classClash, await classParts(page))) fail(url, 'CLASS', c);
    for (const s of media.noSize) fail(url, 'MEDIA', `<img> without width and height (the page jumps when it loads): ${s}`);
    if (media.noPoster) fail(url, 'MEDIA', `${media.noPoster} video(s) without a poster still`);
    // links to the site's own pages open
    const links = await page.evaluate((o) => [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => h.startsWith(o) && !/#/.test(h.replace(/#.*$/, '')) && /\.html|\/$/.test(h.split('?')[0])).map((h) => h.split('#')[0]))], origin);
    for (const l of links) { const r = await page.request.get(l).catch(() => null); if (!r || r.status() >= 400) fail(url, 'BROKEN', `link does not open: ${l.replace(origin, '')}`); }
    // glyphs: a character the font stack does not have renders in a fallback; measured with two
    // different generic families behind the stack: if the stack has it, both widths are the same
    const glyphs = await page.evaluate(async () => {
      await document.fonts.ready;
      const want = /[₪→·×–֐-׿]/g, seen = new Map(), out = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const n = walk.currentNode, el = n.parentElement; if (!el || el.closest('script,style')) continue;
        const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const chars = (n.textContent.match(want) || []); if (!chars.length) continue;
        const stack = cs.fontFamily.split(',').map((f) => f.trim()).filter((f) => !/^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+|-apple-system|emoji)$/i.test(f)).join(', ');
        for (const ch of new Set(chars)) {
          const key = stack + '|' + ch; if (seen.has(key)) continue;
          const c = document.createElement('canvas').getContext('2d');
          // a canvas only uses faces already loaded; a face loaded on demand (Google's &text= subsets) may not be yet
          await document.fonts.load(`${cs.fontWeight} 40px ${stack}`, ch).catch(() => {});
          c.font = `${cs.fontWeight} 40px ${stack}, serif`; const a = c.measureText(ch).width;
          c.font = `${cs.fontWeight} 40px ${stack}, monospace`; const b = c.measureText(ch).width;
          const missing = stack && Math.abs(a - b) > 0.5; seen.set(key, missing);
          if (missing) out.push(`"${ch}" in ${stack} (e.g. "${n.textContent.trim().slice(0, 40)}")`);
        }
      }
      return out;
    });
    for (const g of glyphs) fail(url, 'GLYPH', `the fonts have no ${g}: add a face that has it to the stack`);
    // hover and pressed states on buttons and button-like links
    const targets = await page.evaluate(() => {
      const els = [...document.querySelectorAll('a.btn, a.btn-line, button, .btn, [role="button"]')].filter((e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 20 && r.height > 20 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none' && !e.disabled; });
      const kinds = new Map(); els.forEach((e, i) => { const k = e.className.trim().split(/\s+/).sort().join('.') + e.tagName; if (!kinds.has(k)) { kinds.set(k, i); e.setAttribute('data-site-i', i); } });
      return [...kinds.values()];
    });
    for (const i of targets.slice(0, 14)) {
      const sel = `[data-site-i="${i}"]`;
      const el = await page.$(sel); if (!el) continue;
      try {
        await el.scrollIntoViewIfNeeded(); await page.mouse.move(1, 1); await page.waitForTimeout(250);
        const look = () => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return ''; const c = getComputedStyle(e); const ch = e.firstElementChild ? getComputedStyle(e.firstElementChild) : c;
          return [c.backgroundColor, c.color, c.borderColor, c.transform, c.boxShadow, c.textDecorationLine, c.filter, c.opacity, ch.transform, ch.color].join('|'); }, sel);
        const rest = await look(); const box = await el.boundingBox(); if (!box) continue;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(450); const hover = await look();
        await page.mouse.down(); await page.waitForTimeout(160); const press = await look();
        await page.mouse.move(1, 1); await page.mouse.up(); await page.waitForTimeout(100);
        const name = await page.evaluate((s) => { const e = document.querySelector(s); return (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30); }, sel);
        // what the pointer really lands on: a giant word or picture lying over the button reads as "no hover" (mir-meat,
        // 9 Dec 2026: the footer's WHOLESALE covered "Build my order", so it could not be tapped at all)
        const over = await page.evaluate(([s, x, y]) => { const e = document.querySelector(s), t = document.elementFromPoint(x, y);
          if (!t || e.contains(t)) return ''; return `${t.tagName.toLowerCase()}${t.className && typeof t.className === 'string' ? '.' + t.className.trim().split(/\s+/).join('.') : ''}`; },
          [sel, box.x + box.width / 2, box.y + box.height / 2]);
        if (over) fail(url, 'COVERED', `"${name}" is covered by ${over}: a tap lands on that, not the button (give it pointer-events: none or put the button above it)`);
        else if (hover === rest) fail(url, 'STATE', `"${name}" does not change when the pointer is on it`);
        if (!over && press === hover && press === rest) fail(url, 'STATE', `"${name}" does not react when pressed`);
      } catch { /* moved or detached by its own handler */ }
    }
    // alignment, same-kind buttons, card hierarchy
    const align = await page.evaluate(() => {
      const out = [];
      for (const sec of document.querySelectorAll('section, header.page-head')) {
        const wrap = sec.querySelector('.wrap') || sec; const W = wrap.getBoundingClientRect(); if (!W.width) continue;
        const pad = parseFloat(getComputedStyle(wrap).paddingLeft) || 0, edge = W.left + pad;
        for (const e of wrap.querySelectorAll(':scope > h1, :scope > h2, :scope > p, :scope > .lede, :scope > .caps, :scope > div > h2, :scope > div > p.lede')) {
          const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).textAlign === 'center') continue;
          const off = Math.abs(r.left - edge); if (off >= 2 && off <= 12) out.push(`"${e.textContent.trim().slice(0, 30)}" starts ${Math.round(off)} px off its section's edge`);
        }
      }
      const groups = new Map();
      for (const b of document.querySelectorAll('.btn, .btn-line')) {
        const r = b.getBoundingClientRect(); if (!r.height || b.closest('.bar, .step')) continue;
        const k = b.className.split(/\s+/).filter((c) => /^btn/.test(c)).sort().join('.') + '@' + (b.closest('section, header, footer')?.className || ''); const cs = getComputedStyle(b);
        (groups.get(k) || groups.set(k, []).get(k)).push([Math.round(r.height), cs.borderRadius, b.textContent.trim().slice(0, 20)]);
      }
      for (const [k, list] of groups) { const h = new Set(list.map((x) => x[0])), rad = new Set(list.map((x) => x[1]));
        if (h.size > 1 && Math.max(...h) - Math.min(...h) > 4) out.push(`buttons of one kind (${k.split('@')[0]}) have different heights: ${list.map((x) => `"${x[2]}" ${x[0]}px`).join(', ')}`);
        if (rad.size > 1) out.push(`buttons of one kind (${k.split('@')[0]}) have different corners`); }
      for (const h of document.querySelectorAll('h3')) {
        const p = h.parentElement && [...h.parentElement.children].find((c) => c !== h && c.matches('p, small, .meta, .pr')); if (!p || !p.textContent.trim()) continue;
        const a = parseFloat(getComputedStyle(h).fontSize), b = parseFloat(getComputedStyle(p).fontSize);
        if (a / b < 1.25) out.push(`"${h.textContent.trim().slice(0, 30)}" is only ${(a / b).toFixed(2)}x the line under it (at least 1.25x)`);
      }
      return [...new Set(out)];
    });
    for (const a of align) fail(url, 'ALIGN', a);
    await page.close();
  }
  // ── choices must not move the sections after them ──
  {
    const page = await livePage({ viewport: { width: 1440, height: 900 } });
    await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1500);
    const n = await page.evaluate(() => { const bs = [...document.querySelectorAll('button[aria-pressed], label.opt, label.plan')]; bs.forEach((b, i) => b.setAttribute('data-site-c', i)); return bs.length; });
    for (let i = 0; i < Math.min(n, 8); i++) {
      const moved = await page.evaluate(async (i) => {
        document.documentElement.style.scrollBehavior = 'auto';
        const b = document.querySelector(`[data-site-c="${i}"]`); if (!b) return null; const own = b.closest('section') || document.body;
        const after = [...document.querySelectorAll('section')].filter((s) => s !== own && (own.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING));
        // a section with no height before and after (hidden, empty) is not seen moving (Clean Plus's empty gift section, 23 Nov 2026)
        const before = after.map((s) => [s.getBoundingClientRect().top + scrollY, s.offsetHeight]);
        b.click(); await new Promise((r) => setTimeout(r, 1400));
        const now = after.map((s) => [s.getBoundingClientRect().top + scrollY, s.offsetHeight]);
        const d = now.map(([y, h], k) => (h || before[k][1] ? Math.abs(y - before[k][0]) : 0)); const m = Math.max(0, ...d);
        return m > 4 && !b.closest('.plans, #plans, .mix') ? [m, (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 30)] : null;
      }, i);
      if (moved) fail(url, 'SHIFT', `choosing "${moved[1]}" moves the page below it by ${Math.round(moved[0])} px (keep the space fixed)`);
    }
    await page.close();
  }
  // ── phone: sideways scroll, tap sizes, overlaps, the bottom bar at the end ──
  for (const [w, h] of [[390, 844], [360, 640]]) {
    const page = await livePage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    const r = await page.evaluate(async () => {
      const out = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push(['PHONE', `the page scrolls sideways (${document.documentElement.scrollWidth}px wide)`]);
      const taps = [...document.querySelectorAll('a, button, input[type=radio] + *, label.chip, label.opt, label.plan, [role="button"]')].filter((e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width && r.height && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('p, li > small, .foot, footer, .err') ; });
      const small = new Set();
      for (const e of taps) { const r = e.getBoundingClientRect(); if (Math.min(r.width, r.height) < 40 && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline')) small.add((e.getAttribute('aria-label') || e.textContent || e.className).trim().replace(/\s+/g, ' ').slice(0, 28)); }
      for (const s of [...small].slice(0, 6)) out.push(['TAP', `"${s}" is smaller than 40 px to tap`]);
      document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.documentElement.scrollHeight); await new Promise((r) => setTimeout(r, 700));
      const bar = [...document.querySelectorAll('.bar, .dock, [class*="bar"]')].find((b) => { const cs = getComputedStyle(b), r = b.getBoundingClientRect(); return cs.position === 'fixed' && r.bottom >= innerHeight - 2 && r.height < innerHeight * .3 && cs.visibility !== 'hidden' && +cs.opacity > .1 && r.top < innerHeight; });
      if (bar) { const br = bar.getBoundingClientRect();
        for (const e of document.querySelectorAll('main a, main button')) { if (bar.contains(e)) continue; const r = e.getBoundingClientRect(); if (r.height && r.bottom > br.top + 4 && r.top < br.bottom) { out.push(['PHONE', `at the end of the page the bottom bar covers "${e.textContent.trim().slice(0, 28)}"`]); break; } } }
      return out;
    });
    for (const [k, m] of r) fail(url, k, `${m} at ${w}x${h}`);
    await page.close();
  }
  // ── the home page opens on a full-screen film or event (page rules 3h; Tzvi, 21 Oct 2026: "why do you keep
  // making bland websites"): the picture fills the first screen, and the first screen changes on its own or as you scroll ──
  // ── each site follows real sites of its own category (page rules 3t; Tzvi, 22 Oct 2026: "not all websites look
  // like the moto one"): the page names its category, and the checks below follow it ──
  const CATS = ['food-shop', 'place', 'fashion-shop', 'beauty', 'events', 'trainer', 'service', 'rental'];
  let category = '';
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage(); await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(800);
    category = await page.evaluate(() => (document.querySelector('meta[name="site-category"]') || {}).content || '');
    if (!CATS.includes(category)) fail(url, 'CATEGORY', `the page names no known category (${category || 'none'}): add <meta name="site-category" content="one of ${CATS.join(', ')}"> and follow that row of 3t`);
    if (['food-shop', 'fashion-shop'].includes(category) && /\/(index\.html)?$/.test(new URL(url).pathname)) {
      // BUY: a price and an Add or Order control visible within the first two screens
      const seen = await page.evaluate(async () => {
        const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && cs.visibility !== 'hidden' && +cs.opacity > .2; };
        const look = () => {
          const price = [...document.querySelectorAll('body *')].some((e) => e.children.length < 3 && /(₪|\$)\s?\d|\d\s?(₪|\$)/.test(e.textContent) && e.textContent.length < 60 && vis(e));
          const buy = [...document.querySelectorAll('a, button')].some((e) => /\b(add|order|buy|shop|basket)\b/i.test(e.textContent + ' ' + (e.getAttribute('aria-label') || '')) && vis(e));
          return { price, buy };
        };
        const a = look(); scrollTo(0, innerHeight); await new Promise((r) => setTimeout(r, 900)); const b = look();
        return { price: a.price || b.price, buy: a.buy || b.buy };
      });
      if (!seen.price || !seen.buy) fail(url, 'BUY', `within the first two screens there is ${seen.price ? '' : 'no price'}${!seen.price && !seen.buy ? ' and ' : ''}${seen.buy ? '' : 'no Add or Order control'}: a ${category} sells from the top (3t)`);
    }
    await ctx.close();
  }
  if (/\/(index\.html)?(\?.*)?$/.test(new URL(url).pathname + new URL(url).search)) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage(); await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(600);
    const coverAt = () => page.evaluate(() => {
      // how much of the first screen is picture (video, canvas, image or a background image), sampled on a grid
      let hit = 0, n = 0;
      for (let x = 40; x < innerWidth; x += 80) for (let y = 90; y < innerHeight; y += 80) {
        n++; for (const e of document.elementsFromPoint(x, y)) {  // every layer at that point: a film often sits under the words
          if (e === document.body || e === document.documentElement) break;
          const cs = getComputedStyle(e); if (+cs.opacity > .2 && (/^(VIDEO|CANVAS|IMG|PICTURE)$/.test(e.tagName) || (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)))) { hit++; break; } }
      }
      return hit / n;
    });
    // measured at 0.6 s and again once the opening has settled, the larger kept: an opening whose photo turns or drops
    // in (Bawk Bawk's platter lands at 1.7 s) read as 0% picture at 0.6 s (26 Nov 2026)
    const cover0 = await coverAt();
    const a = await page.screenshot(); await page.waitForTimeout(2500); const b = await page.screenshot();
    const cover = Math.max(cover0, await coverAt());
    await page.mouse.wheel(0, 500); await page.waitForTimeout(900); const c = await page.screenshot();
    const differ = (x, y) => { let d = 0; for (let i = 0; i < x.length && i < y.length; i += 997) d += x[i] !== y[i] ? 1 : 0; return d / (Math.min(x.length, y.length) / 997); };
    // every category (Tzvi, 22 Oct 2026, "why do i keep needing to tell you to make the wow moment": limiting this
    // to four categories let American Crust open at 13% picture; a shop's price and Add fit on the second screen, BUY allows it)
    if (cover < .7) fail(url, 'OPENING', `the first screen is only ${Math.round(cover * 100)}% picture: the opening must be a full-screen film or photo, not a box beside the words (3h.1)`);
    // no scroll cues (rules: "No scroll cues"; the 17 Oct audit found one on The Brown Box and I added another to American Crust on 22 Oct)
    const cue = await page.evaluate(() => [...document.querySelectorAll('body *')].some((e) => !e.children.length && /^\s*(scroll( down| to (explore|see more))?|swipe up)\s*[↓⌄]?\s*$/i.test(e.textContent) && e.getBoundingClientRect().height > 0));
    if (cue) fail(url, 'OPENING', 'a "Scroll" cue on the page: scroll cues are banned (page rules, no scroll cues)');
    if (differ(a, b) < .05 && differ(b, c) < .05) fail(url, 'OPENING', 'nothing happens on the first screen, on its own or when you start to scroll: the opening must be an event (3h)');
    await ctx.close();
    // a dead band on a phone between the opening picture and the words under it (mir-meat, 9 Dec 2026: both judges saw a
    // dark band about 70 px tall where the photo's empty counter met the ground, and no check did): the plain rows right
    // above the first words under the picture, measured in the screenshot; 64 px or more of nothing fails
    const pctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const pp = await pctx.newPage(); await pp.goto(url, { waitUntil: 'load' }); await pp.waitForTimeout(1500);
    const shot = (await pp.screenshot()).toString('base64');
    const band = await pp.evaluate(async (png) => {
      const pics = [...document.querySelectorAll('img, video, canvas, picture')].map((e) => [e, e.getBoundingClientRect()])
        .filter(([e, r]) => r.top < innerHeight * .5 && r.width > innerWidth * .6 && r.height > 150 && !(e.tagName === 'IMG' && !e.naturalWidth)).sort((x, y) => y[1].width * y[1].height - x[1].width * x[1].height);
      if (!pics.length) return 0;
      const pr = pics[0][1];
      const words = [...document.querySelectorAll('p, h2, h3, li, a, button')].map((e) => e.getBoundingClientRect())
        .filter((r) => r.height > 8 && r.width > 40 && r.top > pr.top + pr.height * .5 && r.top < innerHeight).sort((x, y) => x.top - y.top);
      if (!words.length) return 0;
      const t = Math.floor(words[0].top);
      // only words that sit right under the picture (within 120 px of its foot), on the first screen
      if (t - pr.bottom > 120 || t > innerHeight) return 0;
      const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const k = img.width / innerWidth, d = g.getImageData(0, 0, img.width, img.height).data, W = img.width;
      const plain = (y) => { const row = Math.round(y * k); let s = 0, s2 = 0, n = 0; for (let x = 0; x < W; x += 3) { const i = (row * W + x) * 4, v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; n++; } const m = s / n; return Math.sqrt(Math.max(0, s2 / n - m * m)) < 7; };
      let y = t - 1; while (y > pr.top && plain(y)) y--;
      return t - 1 - y;
    }, shot);
    if (band >= 64 && band < 400) fail(url, 'OPENING', `on a phone, ${band} px of plain ground sit between the opening picture and the words under it: let the photo reach the words or fade into them`);
    await pctx.close();
  }
  // ── sections change worlds (page rules 3t; Tzvi, 21 Oct 2026, after moto-card.com: "it changes to pictures,
  // not everything is just one colour"): on the home page, no three sections in a row on the same plain ground,
  // and at least a third of the sections mostly picture or film ──
  if (category === 'trainer' && /\/(index\.html)?$/.test(new URL(url).pathname)) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage(); await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(800);
    const secs = await page.evaluate(async () => {
      const top = [...document.querySelectorAll('main > section, main > div, body > section, main > article')].filter((e) => e.getBoundingClientRect().height > innerHeight * .4);
      const out = [];
      for (const e of top) {
        e.scrollIntoView({ block: 'start', behavior: 'instant' }); await new Promise((r) => setTimeout(r, 500));
        const r = e.getBoundingClientRect(); let hit = 0, n = 0;
        for (let x = 40; x < innerWidth; x += 90) for (let y = Math.max(r.top, 80); y < Math.min(r.bottom, innerHeight); y += 90) {
          n++; for (const el of document.elementsFromPoint(x, y)) { if (el === document.body || el === document.documentElement) break;
            const cs = getComputedStyle(el); if (+cs.opacity > .2 && (/^(VIDEO|CANVAS|IMG|PICTURE)$/.test(el.tagName) || (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)))) { hit++; break; } } }
        let bg = 'transparent'; for (let el = e; el && bg === 'transparent'; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) bg = c; }
        out.push({ id: e.id || e.className.toString().split(' ')[0] || e.tagName, pic: n ? hit / n : 0, bg });
      }
      return out;
    });
    if (secs.length >= 4) {
      const picture = secs.filter((x) => x.pic >= .5).length;
      if (picture < Math.ceil(secs.length / 3)) fail(url, 'WORLDS', `only ${picture} of ${secs.length} sections are mostly picture or film: at least a third should be (3t)`);
      for (let i = 2; i < secs.length; i++) {
        const [a, b, c] = [secs[i - 2], secs[i - 1], secs[i]];
        if (a.pic < .3 && b.pic < .3 && c.pic < .3 && a.bg === b.bg && b.bg === c.bg) { fail(url, 'WORLDS', `three sections in a row on the same plain ground (${a.id}, ${b.id}, ${c.id}): change the ground or put a picture between them (3t)`); break; }
      }
    }
    await ctx.close();
  }
  // ── motion switched off: nothing stays hidden ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(800);
    const hidden = await page.evaluate(async () => {
      document.documentElement.style.scrollBehavior = 'auto';
      const els = [...document.querySelectorAll('main h1, main h2, main h3, main p, main .btn')].filter((e) => e.getBoundingClientRect().height && e.textContent.trim()).slice(0, 60);
      const op = (e) => { let o = 1; for (let n = e; n; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
      // anything seen on screen at any stop of the scroll was shown: words in a pinned scene fade out again later in the
      // scene, and scrollIntoView lands past their moment (L.A. Cholent's opening words, 26 Oct 2026)
      const seen = new Set();
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * .8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120));
        for (const e of els) { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && op(e) >= .3) seen.add(e); } }
      // judge each item while it is on screen: a scroll engine may fade things out again once they are scrolled past
      const out = [];
      for (const e of els.filter((x) => !seen.has(x))) { e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((r) => setTimeout(r, 450));
        if (op(e) < .3) out.push(e.textContent.trim().slice(0, 30)); if (out.length >= 4) break; }
      return out;
    });
    for (const t of hidden) fail(url, 'MEDIA', `with motion switched off, "${t}" stays hidden`);
    await ctx.close();
  }
  // ── the order or booking flow, if the page has one ──
  {
    const page = await livePage({ viewport: { width: 1280, height: 900 } });
    // SAVE (page rules 3k; Tzvi, 22 Oct 2026): every order is saved to MyIsraelRental before WhatsApp opens.
    // Record every POST the page makes, and when the WhatsApp tab is opened.
    await page.addInitScript(() => { window.__posts = []; const f0 = window.fetch; window.fetch = function (u, o) { try { if (o && /post/i.test(o.method || '')) window.__posts.push({ u: String(u && u.url || u), t: performance.now(), b: typeof o.body === 'string' ? o.body : '' }); } catch (e) { /* none */ } return f0.apply(this, arguments); }; const x0 = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (/post/i.test(m)) window.__posts.push({ u: String(u), t: performance.now() }); return x0.apply(this, arguments); }; });
    await page.addInitScript(() => { window.__sent = ''; window.open = (u) => { if (u) { window.__sent = String(u); window.__sentAt = window.__sentAt || performance.now(); } const tab = { closed: false, close() {}, focus() {}, document: { write() {}, title: '' }, location: { set href(x) { window.__sent = String(x); window.__sentAt = window.__sentAt || performance.now(); }, get href() { return window.__sent; }, replace(x) { window.__sent = String(x); }, assign(x) { window.__sent = String(x); } } }; return tab; }; try { localStorage.clear(); } catch (e) { /* none */ } });
    await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(900);
    const hasForm = await page.$('form button[type=submit], form#form');
    if (hasForm) {
      await page.evaluate(() => { const s = document.querySelector('form button[type=submit]') || document.querySelector('#send'); s && s.click(); });
      await page.waitForTimeout(300);
      const empty = await page.evaluate(() => ({ sent: window.__sent, errors: [...document.querySelectorAll('.err, [role=alert]')].filter((e) => e.textContent.trim()).length }));
      if (empty.sent) fail(url, 'FLOW', 'the form sends with nothing filled in');
      else if (!empty.errors) fail(url, 'FLOW', 'sending an empty form shows no message saying what is missing');
      // sent: a WhatsApp message, or, on a shop whose order texts are on (gig.whatsapp false, L.A. Cholent), a saved order and
      // no WhatsApp at all (15 Nov 2026); check-order-data compares that order with the page's total
      const went = () => page.evaluate(() => !!window.__sent || (window.__posts || []).some((p) => /order-form\/[0-9a-f-]{36}\/orders/.test(p.u)));
      // an order in steps (page rules 3k.1): fill what each step shows, press its button, up to 4 steps
      for (let stepN = 0; stepN < 4; stepN++) {
      await page.evaluate((first) => {
        const clickFirst = (sel) => { const e = document.querySelector(sel); if (e) e.click(); };
        // a shop with a delivery minimum needs enough in the basket: add twice (Bake Away, 14 Nov 2026: one ₪16 doughnut is under its ₪20 minimum)
        if (first) for (let n = 0; n < 2; n++) { if (document.querySelector('#st-add')) clickFirst('#st-add'); else { const a = [...document.querySelectorAll('button')].find((b) => b.offsetParent !== null && (/^\s*\+?\s*add\b/i.test(b.textContent) || /^(one )?more\b/i.test(b.getAttribute('aria-label') || ''))); if (a) a.click(); }
          // an Add that opens the item's sheet to choose a flavour (Cakes by Tova, 20 Nov 2026: the first card has
          // choices): choose its first one, press the sheet's Add and close it, as a visitor does
          const sh = document.querySelector('dialog[open]');
          if (sh) { const o = sh.querySelector('[role=radio], .chip'); if (o) o.click(); const ad = sh.querySelector('#sh-add') || [...sh.querySelectorAll('button')].find((b) => /^\s*add(?![a-z])/i.test(b.textContent)); if (ad) ad.click(); if (sh.open) sh.close(); } }
        if (first) clickFirst('#svcs input');
        const groups = {}; for (const r of document.querySelectorAll('form input[type=radio]')) if (!groups[r.name] && r.offsetParent !== null && r.name !== 'pack') { groups[r.name] = 1; r.click(); }
        // choices made with checkboxes (Chicken Munch's kinds of chicken): tick the first visible one of each group none of which is ticked
        const boxes = {}; for (const c of document.querySelectorAll('form input[type=checkbox]')) { if (c.offsetParent === null) continue; const g = c.name || (c.closest('fieldset, [role=group]') || {}).id || 'x'; (boxes[g] = boxes[g] || []).push(c); }
        for (const g of Object.values(boxes)) if (!g.some((c) => c.checked)) g[0].click();
        // local date, not toISOString: just after midnight in Israel the UTC date is the day before, a Saturday on Sunday 00:08 (8 Nov 2026)
        const d = new Date(Date.now() + 5 * 864e5); while (d.getDay() === 6 || d.getDay() === 5) d.setDate(d.getDate() + 1);
        for (const i of document.querySelectorAll('form input, form textarea')) {
          if (i.type === 'radio' || i.type === 'checkbox' || i.offsetParent === null) continue;
          const v = i.type === 'tel' ? '0501234567' : i.type === 'date' ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : i.type === 'email' ? 'test@example.com' : i.tagName === 'TEXTAREA' ? '' : 'Test 1';
          i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }, stepN === 0);
      await page.waitForTimeout(400);
      await page.evaluate(() => { const t = [...document.querySelectorAll('#times input')].find((r) => r.offsetParent !== null); if (t && !document.querySelector('#times input:checked')) t.click(); });
      await page.waitForTimeout(200);
      await page.evaluate(() => { const s = document.querySelector('form button[type=submit]') || document.querySelector('#send'); s && s.click(); });
      for (let w = 0; w < 14 && !(await page.evaluate(() => !!window.__sent)); w++) await page.waitForTimeout(500);  // a page may save the order first (up to a few seconds)
      if (await went()) break;
      }
      const res = await page.evaluate(() => ({ sent: decodeURIComponent((window.__sent.split('text=')[1] || '')), total: (document.querySelector('#total') || {}).textContent || '', errs: [...document.querySelectorAll('.err')].map((e) => e.textContent.trim()).filter(Boolean) }));
      const savedOnly = !res.sent && await went();
      if (!res.sent && !savedOnly) fail(url, 'FLOW', `filled in, the form sends nothing${res.errs.length ? ` (it says: ${res.errs.join('; ')})` : ''}`);
      else if (res.sent && res.total && !res.sent.replace(/\s/g, '').includes(res.total.replace(/\s/g, ''))) fail(url, 'FLOW', `the message does not carry the total the page shows (${res.total})`);
      else if (!savedOnly && !/wa\.me|whatsapp/i.test(res.sent + '') && !res.sent) fail(url, 'FLOW', 'no WhatsApp message');
      if (res.sent) {
        const saved = await page.evaluate(() => (window.__posts || []).some((p) => /\/api\//.test(p.u) && /order|book|quote|enquir|request/i.test(p.u) && p.t <= (window.__sentAt || Infinity)));
        if (!saved) fail(url, 'SAVE', 'the order goes straight to WhatsApp without being saved to MyIsraelRental first (POST it through the order form, then open WhatsApp; rules 3k)');
        // SAVE ids (Bake away, 28 Oct 2026): a POST whose product ids are null or not in the live shop is refused by the
        // server, so the order never saves although a POST went out. Every product_id must be one the live order form lists.
        for (const p of await page.evaluate(() => (window.__posts || []).filter((x) => /order-form\/[0-9a-f-]{36}\/orders/.test(x.u)))) {
          let ids = []; try { ids = (JSON.parse(p.b).lines || []).map((l) => l.product_id); } catch (e) { /* not JSON */ }
          const gig = p.u.match(/order-form\/([0-9a-f-]{36})/)[1];
          let live = null; try { const r = await fetch(`https://myisraelrental.com/api/marketplace/order-form/${gig}`); live = r.ok ? (await r.json()).products.map((x) => x.id) : []; } catch (e) { /* offline: skip */ }
          const bad = live ? ids.filter((i) => !live.includes(i)) : [];
          if (live && (!ids.length || bad.length)) fail(url, 'SAVE', `the order is POSTed with product ids the live shop does not have (${bad.map(String).join(', ') || 'no lines'}), so it is not saved: load the menu as shop products with fixed ids (rules 3k, build step 3)`);
        }
      }
    }
    await page.close();
  }
  console.log(`${url.replace(/\?.*$/, '')}: checked`);
}
await browser.close();
if (fails.length) { console.error(`\n${fails.length} problem(s). Page rules 3s.`); process.exit(1); }
console.log('site: no glitches found');
