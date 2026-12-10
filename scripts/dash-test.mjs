/**
 * Open the local dashboard signed in, with chosen API calls played instead of sent, for testing a dashboard box or
 * pop-up on a phone and a laptop, in English and Hebrew. Four one-off scripts did this before (16 Nov to 10 Dec 2026).
 *
 *   import { dash, layout } from './dash-test.mjs';
 *   const { page, sent, close } = await dash({
 *     path: '/dashboard?tab=my-businesses', size: 'phone', lang: 'he',
 *     business: { name: 'Old Bakery' },                       // played as the signed-in owner's only business
 *     mocks: { '/custom-domain$': { domain: 'www.x.co.il', status: 'pending', records: [] } },
 *   });
 *   await page.locator('[data-testid="business-details-b1"]').click();
 *   console.log(await layout(page, '[data-testid="business-details-form"]'));  // sideways, overlaps, small type
 *   await close();
 *
 * Frontend: any local dev server (`base`, default http://localhost:3210). API: the local one on :8001 for every call
 * not in `mocks`. Played calls answer GETs with the value given (a function gets the request and returns the value);
 * every POST, PUT, PATCH or DELETE is recorded in `sent` and answered from `mocks` or with the business, never sent,
 * so nothing is saved. `?as=owner` and `lng=` are added to the address for you.
 *
 * `newUser: true` plays the signed-in owner as just signed up, with no business yet, and opens the sign-up
 * (`/businesses/add`) unless `path` says otherwise: its first screen is the Fill box.
 */
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(path.join(ROOT, 'frontend', 'package.json'))('playwright');
const SIZES = { phone: [390, 844], laptop: [1280, 800] };
const API = /^http:\/\/localhost:8001\//;

export async function dash({ base = 'http://localhost:3210', path: at, size = 'phone', lang = 'en', as = 'owner', business, newUser = false, mocks = {} } = {}) {
  at = at || (newUser ? '/businesses/add' : '/dashboard');
  const [width, height] = SIZES[size] || size;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  const origin = new URL(base).origin;
  const cors = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
  const biz = business ? { id: 'b1', slug: 'b1', active: true, areas: [], socials: {}, ...business } : null;
  const play = [...Object.entries(mocks).map(([re, v]) => [new RegExp(re), v]),
    ...(biz || newUser ? [[/\/marketplace\/businesses(\?|$)/, biz ? [biz] : []]] : [])];
  const sent = [];
  const answer = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });

  await page.route(API, async (route) => {
    const r = route.request(); const u = r.url(); const m = r.method();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...cors, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const hit = play.find(([re]) => re.test(u.split('?')[0]) || re.test(u));
    if (m !== 'GET') {
      let body = null; try { body = JSON.parse(r.postData() || 'null'); } catch { body = r.postData(); }
      sent.push({ method: m, url: u.replace(API, '/'), body });
      const v = hit ? (typeof hit[1] === 'function' ? await hit[1](r, body) : hit[1]) : { ...(biz || {}), ok: true };
      return answer(route, v);
    }
    if (hit) return answer(route, typeof hit[1] === 'function' ? await hit[1](r) : hit[1]);
    // Everything else goes to the local API, which only accepts its own frontend origin by default.
    const res = await fetch(u, { headers: { ...r.headers(), origin: 'http://localhost:3210' } }).catch(() => null);
    if (!res) return route.abort();
    const headers = Object.fromEntries(res.headers); Object.assign(headers, cors);
    delete headers['content-encoding']; delete headers['content-length'];
    return route.fulfill({ status: res.status, headers, body: Buffer.from(await res.arrayBuffer()) });
  });

  const url = new URL(at, base);
  url.searchParams.set('as', as); url.searchParams.set('lng', lang);
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  return { page, sent, browser, close: () => browser.close() };
}

/** Inside `scope`: how far it scrolls sideways, how many controls overlap, and any typing box under 16px (phones zoom on those). */
export async function layout(page, scope = 'body') {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return { missing: sel };
    const box = root.querySelector(':scope > div') || root;
    // Only controls showing at their own centre: one scrolled under a sticky footer is hidden, not overlapping.
    const shown = (e) => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return top && (e === top || e.contains(top)); };
    const ctl = [...root.querySelectorAll('button, a, input, textarea, select, summary')].filter((e) => e.offsetParent && shown(e)).map((e) => e.getBoundingClientRect());
    let overlaps = 0;
    for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
      const a = ctl[i], c = ctl[j];
      if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) overlaps++;
    }
    const smallType = [...root.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select')]
      .filter((e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16 && innerWidth < 640).length;
    return { dir: document.documentElement.dir, sideways: Math.max(document.documentElement.scrollWidth - innerWidth, box.scrollWidth - box.clientWidth), overlaps, smallType };
  }, scope);
}
