// Photos picked BEFORE signing in must upload AFTER sign-in (DOMINA, 30 Nov 2026).
//
// The sign-up form asks for an account only when it needs one: picking photos
// signed out opens "Save your page", and after sign-in the waiting upload runs.
// It once ran with zero photos, silently, because the picker's live FileList was
// emptied when the input reset itself. No error showed, so only this catches it.
//
// Runs signed out on an iPhone (WebKit, Hebrew), an Android-size phone (Chromium,
// English) and a laptop (Chromium, Hebrew): picks 4 photos (one named .HEIC),
// signs in the way Google sign-in does (AuthContext.login, same page, no reload),
// and needs 4 uploaded photos on the page. Uploads 12 small pictures to Cloudinary.
//
// Needs the local frontend and API (DEV_AUTOLOGIN=1):
//   node scripts/check-signup-photos.mjs [--app http://localhost:3210] [--api http://localhost:8001] [--only phone-he]
import { chromium, webkit, devices } from 'playwright';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const APP = arg('--app', 'http://localhost:3210');
const API = arg('--api', 'http://localhost:8001');
const ONLY = arg('--only', '');
const iphone = devices['iPhone 13'];
const RUNS = [
  ['phone-he', webkit, { ...iphone, viewport: { width: 390, height: 844 }, userAgent: `${iphone.userAgent} mir-check` }, 'he'],
  ['phone-en', chromium, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, 'en'],
  ['laptop-he', chromium, { viewport: { width: 1366, height: 820 } }, 'he'],
];

// Real, decodable JPEGs without any files: screenshots of coloured pages.
async function makePhotos(browser) {
  const p = await browser.newPage({ viewport: { width: 900, height: 1200 } });
  const shots = [];
  for (const c of ['#c0556e', '#3a7bd5', '#e0a030', '#2e7d4f']) {
    await p.setContent(`<body style="margin:0;background:${c}"></body>`);
    shots.push(await p.screenshot({ type: 'jpeg', quality: 90 }));
  }
  await p.close();
  return shots.map((buffer, i) => (i === 3
    ? { name: 'IMG_0001.HEIC', mimeType: 'image/heic', buffer }
    : { name: `photo-${i}.jpg`, mimeType: 'image/jpeg', buffer }));
}

let failed = 0;
for (const [name, engine, ctxOpt, lng] of RUNS.filter((r) => !ONLY || r[0] === ONLY)) {
  const browser = await engine.launch();
  try {
    const photos = await makePhotos(browser);
    const page = await (await browser.newContext(ctxOpt)).newPage();
    await page.goto(`${APP}/businesses/add?lng=${lng}`);
    await page.waitForLoadState('networkidle');
    await page.click('[data-testid=wizard-find-skip]');
    await page.click('[data-testid=wizard-offer-order]'); // a shop: the products step
    await page.waitForTimeout(1200); // the form saves itself on this device
    await page.goto(`${APP}/businesses/add?lng=${lng}&step=2`); // ?step= works in development only
    await page.waitForLoadState('networkidle');
    await page.setInputFiles('[data-testid=wizard-products-photos-input]', photos);
    await page.waitForSelector('[data-testid=wizard-account-sheet]', { timeout: 10000 });
    const signedIn = await page.evaluate(async (api) => {
      const d = await (await fetch(`${api}/api/auth/dev-login?role=owner`)).json();
      const root = document.getElementById('root');
      const stack = [root[Object.keys(root).find((k) => k.startsWith('__reactContainer'))]];
      while (stack.length) {
        const f = stack.pop();
        if (!f) continue;
        const v = f.memoizedProps?.value;
        if (v && typeof v.login === 'function' && 'token' in v) { v.login(d.token, d.user); return true; }
        stack.push(f.child, f.sibling);
      }
      return false;
    }, API);
    if (!signedIn) throw new Error('could not sign in (is DEV_AUTOLOGIN=1 set on the local API?)');
    const count = () => page.$$eval('img', (a) => a.filter((i) => /cloudinary|\/uploads\//.test(i.src)).length);
    const deadline = Date.now() + 60000;
    let n = 0;
    while (Date.now() < deadline && (n = await count()) < photos.length) await page.waitForTimeout(1000);
    const ok = n >= photos.length;
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${n} of ${photos.length} photos uploaded after sign-in`);
  } catch (err) {
    failed++;
    console.log(`FAIL ${name}: ${err.message.split('\n')[0]}`);
  } finally {
    await browser.close();
  }
}
process.exit(failed ? 1 : 0);
