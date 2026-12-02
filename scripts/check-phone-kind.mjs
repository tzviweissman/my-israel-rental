// The order pages' phone check (public/pages/mir-order.js phoneKind) must agree with the server's
// (backend/utils/whatsapp_link.py): a number the page lets through is one the server can place in a country.
// American Crust, 2 Dec 2026: 9295676525 (US, no +1) went through the page and the server refused the order.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../frontend/public/pages/mir-order.js', import.meta.url), 'utf8');
const fn = /function phoneKind\(raw\) \{[\s\S]*?\n  \}/.exec(src);
assert.ok(fn, 'phoneKind not found in mir-order.js');
const k = new Function(`${fn[0]}; return phoneKind;`)();
const cases = { '9295676525': 'us', '+1 929 567 6525': 'ok', '0529295676': 'ok', '052-929-5676': 'ok', '529295676': 'ok',
  '972529295676': 'ok', '0044 7911 123456': 'ok', '7911123456': 'us', '12345678': 'unclear', '19295676525': 'unclear', '': 'empty' };
for (const [n, want] of Object.entries(cases)) assert.equal(k(n), want, `${n}: ${k(n)}, want ${want}`);
console.log(`phoneKind: ${Object.keys(cases).length} numbers as expected`);
