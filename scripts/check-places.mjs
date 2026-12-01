// check-places.mjs: a page seen from two places, for anything that depends on where the visitor is (time zone,
// currency, language). Made 1 Dec 2026 (Tzvi: "Do all 4"): Homespread's Friday switch "Jerusalem time / My time"
// showed the same hours for a visitor in Israel, two choices that changed nothing.
//
//   node scripts/check-places.mjs <url> [--phone]   as a visitor in Israel (Asia/Jerusalem, he-IL) and one in New York
//                                                   (America/New_York, en-US), at 1440x900 (or 390x844 with --phone)
//   node scripts/check-places.mjs --self-test       flags a time switch that does nothing in Israel, passes one that is hidden there
//
// Prints:
//   DIFFERS  text shown differently in the two places, at the same place on the page (a time, a price, a date): a
//            note, not a fault; look that each is right for its place
//   ONLY     an element shown in one place and hidden in the other
//   SAME     a switch whose choices all show the same thing in a place (fails): hide it there, or make its choices differ
// A switch is a group of 2 to 4 toggles side by side (buttons with aria-pressed, or tabs), never a plain button, a link,
// a submit or an Add (steppers, arrows and dialog buttons would change the page or the basket); each choice is tapped
// and the whole page's words read; a tap that leaves the page ends the switch test there.
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PLACES = [['Israel', 'Asia/Jerusalem', 'he-IL'], ['abroad', 'America/New_York', 'en-US']];

// every visible leaf's words, keyed by where it is in the page (its path of tags and positions)
const READ = () => {
  const key = (e) => { const p = []; for (let x = e; x && x !== document.body; x = x.parentElement) p.unshift(x.tagName.toLowerCase() + ':' + [...x.parentElement.children].indexOf(x)); return p.join('/'); };
  const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const seen = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || x.hidden) return false; } return true; };
  const text = {}, shown = {};
  for (const e of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(e.tagName)) continue;
    const k = key(e), v = seen(e); shown[k] = [v, name(e)];
    if (v && !e.childElementCount && e.textContent.trim()) text[k] = [e.textContent.trim().replace(/\s+/g, ' ').slice(0, 80), name(e)];
  }
  return { text, shown };
};

// the switches: groups of 2 to 4 plain buttons in one parent, each choice tapped and its section's words read
const SWITCHES = async (p) => {
  const groups = await p.evaluate(() => {
    const ok = (b) => (b.getAttribute('role') === 'tab' || b.hasAttribute('aria-pressed')) && b.type !== 'submit' && !b.hasAttribute('data-add') && b.getClientRects().length > 0 && b.textContent.trim().length < 40;
    const out = [], done = new Set();
    for (const b of document.querySelectorAll('button, [role="tab"]')) {
      if (!ok(b)) continue;
      let par = b.parentElement; if (par.children.length === 1) par = par.parentElement;   // buttons each in their own <li>
      if (done.has(par)) continue; done.add(par);
      const bs = [...par.querySelectorAll('button, [role="tab"]')].filter(ok);
      if (bs.length < 2 || bs.length > 4) continue;
      const id = 'pl' + out.length; bs.forEach((x, i) => x.setAttribute('data-place-check', id + '-' + i));
      out.push({ id, n: bs.length, labels: bs.map((x) => x.textContent.trim().replace(/\s+/g, ' ')) });
    }
    return out;
  });
  const res = [], home = p.url();
  try {
    for (const g of groups) {
      const after = [];
      for (let i = 0; i < g.n; i++) {
        await p.click(`[data-place-check="${g.id}-${i}"]`, { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(350);
        if (p.url() !== home) return res;   // a tap left the page: nothing more to compare
        after.push(await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim()));
      }
      await p.click(`[data-place-check="${g.id}-0"]`, { timeout: 3000 }).catch(() => {});   // back to the first choice
      res.push({ ...g, same: after.every((t) => t === after[0]) });
    }
  } catch { /* the page went away under a tap */ }
  return res;
};

async function look(browser, url, [place, tz, loc], phone) {
  const ctx = await browser.newContext({ timezoneId: tz, locale: loc, viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  // down the page and back, so every reveal has run
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 700) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(120); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
  const r = await p.evaluate(READ);
  r.switches = await SWITCHES(p);
  r.place = place;
  await ctx.close();
  return r;
}

async function check(browser, url, phone) {
  const [a, b] = [await look(browser, url, PLACES[0], phone), await look(browser, url, PLACES[1], phone)];
  // ONLY: shown in one place and hidden in the other (the outermost such element); DIFFERS: words at the same place in
  // the page that read differently, unless they sit inside an ONLY element (matched by position, never by name)
  const onlyKeys = Object.keys(a.shown).filter((k) => b.shown[k] && a.shown[k][0] !== b.shown[k][0]);
  const top = onlyKeys.filter((k) => !onlyKeys.some((o) => o !== k && k.startsWith(o + '/')));
  const inside = (k) => top.some((o) => k === o || k.startsWith(o + '/'));
  const differs = [], lines = [];
  for (const k of new Set([...Object.keys(a.text), ...Object.keys(b.text)])) {
    const x = a.text[k], y = b.text[k];
    if (x && y && x[0] !== y[0] && !inside(k)) differs.push(`DIFFERS ${x[1]}: ${a.place} "${x[0]}", ${b.place} "${y[0]}"`);
  }
  for (const k of top) { const x = a.shown[k]; lines.push(`ONLY ${x[1]}: shown ${x[0] ? a.place : b.place} only`); }
  const same = [];
  for (const r of [a, b]) for (const g of r.switches) if (g.same) same.push(`SAME ${r.place}: the switch "${g.labels.join(' / ')}" shows the same thing whichever is chosen; hide it there or make its choices differ`);
  return { lines: [...differs, ...lines.filter((l) => l.startsWith('ONLY')), ...same], fail: same.length > 0 };
}

if (process.argv[2] === '--self-test') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'places-'));
  // a Friday switch: Jerusalem time or the visitor's own; "hide" hides it when the two clocks give the same hour
  const page = (hide) => `<!doctype html><body><section><h2>This Friday</h2><p id="hrs">12:00</p>
    <div class="sw"><button type="button" aria-pressed="true">Jerusalem time</button><button type="button" aria-pressed="false">My time</button></div></section>
    <script>
      var fmt = function (tz) { return new Date(Date.UTC(2026, 11, 4, 10)).toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }); };
      var il = fmt('Asia/Jerusalem'), me = fmt(Intl.DateTimeFormat().resolvedOptions().timeZone), bs = document.querySelectorAll('.sw button');
      bs[0].onclick = function () { document.getElementById('hrs').textContent = il; };
      bs[1].onclick = function () { document.getElementById('hrs').textContent = me; };
      document.getElementById('hrs').textContent = il;
      ${hide ? "if (il === me) document.querySelector('.sw').hidden = true;" : ''}
    </script></body>`;
  fs.writeFileSync(path.join(dir, 'plain.html'), page(false)); fs.writeFileSync(path.join(dir, 'hidden.html'), page(true));
  const browser = await chromium.launch();
  const plain = await check(browser, pathToFileURL(path.join(dir, 'plain.html')).href, false);
  const hidden = await check(browser, pathToFileURL(path.join(dir, 'hidden.html')).href, false);
  await browser.close(); fs.rmSync(dir, { recursive: true, force: true });
  const ok = plain.fail && plain.lines.some((l) => /^SAME Israel/.test(l)) && !plain.lines.some((l) => /^SAME abroad/.test(l))
    && !hidden.fail && hidden.lines.some((l) => /^ONLY div\.sw: shown abroad only/.test(l));
  console.log(ok ? 'self-test: flags a time switch that changes nothing in Israel; passes one hidden there, reported as shown abroad only'
    : `self-test FAILED\n${JSON.stringify({ plain, hidden }, null, 1)}`);
  process.exit(ok ? 0 : 1);
}

const url = process.argv.slice(2).find((u) => /^(https?|file):/.test(u));
if (!url) { console.error('usage: node scripts/check-places.mjs <url> [--phone] | --self-test'); process.exit(2); }
const browser = await chromium.launch();
const r = await check(browser, url, process.argv.includes('--phone'));
await browser.close();
console.log(r.lines.length ? r.lines.join('\n') : 'nothing differs between Israel and abroad');
console.log(`${url}: ${r.fail ? 'a switch changes nothing in a place' : 'checked (Israel and abroad)'}`);
process.exit(r.fail ? 1 : 0);
