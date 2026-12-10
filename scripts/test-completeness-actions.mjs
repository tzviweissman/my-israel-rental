#!/usr/bin/env node
/**
 * Every row on the business setup list opens a form that can actually close it.
 *
 * WHY. The card's old "Your page is N% complete" list sent "Add a logo" to the details form, which had no logo
 * field: every business stalled at 75% with a row that could not be done, and two owners sent videos of
 * themselves re-saving the form looking for it. Since 10 Dec 2026 there is one list (backend/routes/onboarding.py),
 * and each row's link names the field it opens (`&field=`). This reads both sides and fails when a row names a
 * field the form does not mark, or a page that does not read `field=`.
 *
 *   node scripts/test-completeness-actions.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const rows = read('backend/routes/onboarding.py');
// Where a `field=` lands: the details form marks each field with data-field.
const pages = { 'my-businesses': read('frontend/src/components/dashboard/BusinessDetailsForm.jsx') };
const reads = { 'my-businesses': /searchParams\.get\('field'\)/.test(read('frontend/src/components/dashboard/MyBusinessesTab.jsx')) };
// Settings opens at the WhatsApp number with `section=whatsapp` (SettingsTab.jsx).
const settings = read('frontend/src/components/dashboard/SettingsTab.jsx');

const links = [...rows.matchAll(/"id":\s*"(biz\.[a-z_]+)"[\s\S]*?"href":\s*"([^"]+)"/g)].map((m) => ({ id: m[1], href: m[2] }));
let failed = 0;
console.log('\nbusiness setup list → each row opens the field that closes it\n');
if (links.length < 8) { console.log(`  FAIL  parsed only ${links.length} rows from onboarding.py; the pattern no longer matches`); failed++; }
for (const { id, href } of links) {
  const q = new URLSearchParams(href.split('?')[1] || '');
  const field = q.get('field');
  if (q.get('section') === 'whatsapp' && !settings.includes("get('section') !== 'whatsapp'")) {
    console.log(`  FAIL  ${id} → ${href} (SettingsTab no longer opens at section=whatsapp)`); failed++; continue;
  }
  if (!field) { console.log(`  ok    ${id} → ${href}`); continue; }
  const page = pages[q.get('tab')];
  const ok = !!page && reads[q.get('tab')] && page.includes(`data-field="${field}"`);
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${id} → ${href}${ok ? '' : ' (no data-field for it, or the page does not read field=)'}`);
  if (!ok) failed++;
}
console.log();
if (failed) { console.log(`${failed} dead end(s)`); process.exit(1); }
console.log('every row reaches its field');
