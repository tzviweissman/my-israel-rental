#!/usr/bin/env node
/**
 * Built-but-hidden features stay hidden (9 Dec 2026, after website orders and card payment shipped hidden: until
 * then "hidden" was true only because someone read the code). Opens the local dashboard as an owner, a provider and
 * a renter with localStorage 'mir-hidden-off' set (frontend/src/utils/hidden.js), so the local build gates exactly
 * as the live site does, and fails if any HIDDEN feature shows. Then opens it once without the flag and fails if
 * the first feature does NOT show, so a broken selector cannot pass by seeing nothing.
 *
 * Needs the local app and API with DEV_AUTOLOGIN (node scripts/dev-worktree.mjs prints both).
 *   node scripts/check-hidden.mjs [base=http://localhost:3210]
 */
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(path.join(ROOT, 'frontend', 'package.json'))('playwright');
const BASE = (process.argv[2] || 'http://localhost:3210').replace(/\/$/, '');

// data-testid of every feature gated by canSeeHidden(); the first is used for the "can the check see it" run.
const HIDDEN = [
  { id: 'site-request', what: 'Get your own website card (website orders and card payment)' },
  // Inside Business details, with an address being connected (OwnDomainField.jsx BeforeSwitch).
  { id: 'own-domain-build', what: '"Build me a better website" in the domain box' },
];

const browser = await chromium.launch();
const look = async (as, hiddenOff) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  if (hiddenOff) await ctx.addInitScript(() => localStorage.setItem('mir-hidden-off', '1'));
  const page = await ctx.newPage();
  page.setDefaultTimeout(90000);
  await page.goto(`${BASE}/dashboard?as=${as}`, { waitUntil: 'networkidle', timeout: 180000 });
  await page.waitForTimeout(2500); // cards fetch after the page settles
  const seen = [];
  for (const h of HIDDEN) if (await page.locator(`[data-testid="${h.id}"]`).count()) seen.push(h);
  // Inside Business details: the domain box's offer shows only while an address is being connected, so the
  // address is played (only this read; nothing is saved).
  await page.route(/\/custom-domain$/, (r) => (r.request().method() === 'GET'
    ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ domain: 'www.check-hidden.test', status: 'pending', records: [] }) })
    : r.continue()));
  await page.goto(`${BASE}/dashboard?tab=my-businesses&as=${as}`, { waitUntil: 'networkidle', timeout: 180000 });
  const details = page.locator('[data-testid^="business-details-"]').first();
  if (await details.count()) {
    await details.click();
    await page.locator('[data-testid="own-domain-before"]').waitFor({ timeout: 15000 }).catch(() => {});
    for (const h of HIDDEN) if (!seen.includes(h) && await page.locator(`[data-testid="${h.id}"]`).count()) seen.push(h);
    seen.detailsOpened = true;
  }
  await ctx.close();
  return seen;
};

let failed = false;
for (const as of ['owner', 'provider', 'renter']) {
  const seen = await look(as, true);
  for (const h of seen) { failed = true; console.log(`FAIL  ${as} sees a hidden feature: ${h.what} [${h.id}]`); }
  if (!seen.length) console.log(`ok    ${as} sees none of ${HIDDEN.length} hidden feature(s)`);
}
const control = await look('provider', false);
if (!control.some((h) => h.id === HIDDEN[0].id)) {
  failed = true;
  console.log(`FAIL  the check is blind: without the flag the provider should see [${HIDDEN[0].id}] and does not`);
} else console.log(`ok    without the flag it shows, so the check can see it`);
if (!control.detailsOpened) console.log(`note  the provider has no business, so Business details was not opened`);
else if (!control.some((h) => h.id === 'own-domain-build')) {
  failed = true;
  console.log(`FAIL  the check is blind inside Business details: without the flag [own-domain-build] should show and does not`);
} else console.log(`ok    inside Business details too`);
await browser.close();
process.exit(failed ? 1 : 0);
