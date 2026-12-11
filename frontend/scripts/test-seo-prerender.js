#!/usr/bin/env node
/**
 * seoPrerender.js (10 Dec 2026): each page's title, description and
 * canonical in the HTML, and for search engines and AI assistants its
 * content too. Checks, with a fake API and no network:
 *   1. every fixed title and description in ROUTES still appears in the
 *      page file that sets it with <PageMeta> (the two must never drift);
 *   2. a person gets the head tags and an empty root, a crawler gets the
 *      content, and nothing else is touched (dashboard, unknown pages,
 *      filtered /services, free listings while SEO_FREE_LISTINGS is off);
 *   3. text from the API is escaped;
 *   4. the sitemap lists only the business category and city pages that
 *      have listings, never the old fixed list of empty filtered pages.
 *
 *   node frontend/scripts/test-seo-prerender.js      exit 1 when it fails
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const FRONTEND = path.join(__dirname, '..');
const pr = require(path.join(FRONTEND, 'seoPrerender.js'));

let failed = 0;
const check = (ok, what) => {
  if (!ok) { failed += 1; console.error(`FAIL  ${what}`); } else console.log(`ok    ${what}`);
};

// 1. No drift from the pages.
for (const [route, r] of Object.entries(pr._test.ROUTES)) {
  if (!r.src) continue;
  const src = fs.readFileSync(path.join(FRONTEND, 'src', r.src), 'utf8');
  for (const field of ['title', 'description']) {
    if (typeof r[field] !== 'string') continue;   // from the English copy: one source already
    check(src.includes(r[field]), `${route} ${field} matches ${r.src}`);
  }
}
const props = fs.readFileSync(path.join(FRONTEND, 'src/pages/Properties.js'), 'utf8');
for (const [type, [title, description]] of Object.entries(pr._test.PROPERTY_TYPES)) {
  check(props.includes(title) && props.includes(description), `/properties/${type} matches Properties.js`);
}
check(pr._test.FEATURES.length > 5, `feature library read (${pr._test.FEATURES.length} features)`);
check(Object.keys(pr._test.EN).length > 0, 'English copy read');

// 2 and 3. Behaviour, with a fake API.
const build = fs.mkdtempSync(path.join(os.tmpdir(), 'prerender-'));
fs.copyFileSync(path.join(FRONTEND, 'public/index.html'), path.join(build, 'index.html'));
const data = {
  '/api/properties?limit=1000': [
    { id: 'abc12345-1', title: 'Sunny 3BR <script>x</script>', area: 'Jerusalem', rental_type: 'vacation', bedrooms: 3, nightly_price: 950, currency: 'ILS' },
  ],
  '/api/marketplace/gigs?limit=0': [
    { id: 'gig00001', title: 'Chicken Munch', category: 'food', area: 'Jerusalem' },
    { id: 'gig00002', title: 'Sparkle Clean', category: 'cleaning-services', area: 'Jerusalem, Old City' },
    { id: 'gig00003', title: 'Ship anywhere', category: 'shops-products', area: '' },
    { id: 'gig00004', title: 'Old slug', category: 'photography', area: "Ra'anana" },
  ],
  '/api/marketplace/categories': [
    { slug: 'cleaning-services', label: 'Cleaning Services' },
    { slug: 'shops-products', label: 'Shops & Products' },
    { slug: 'pet-services', label: 'Pet Services' },
  ],
  '/api/marketplace/locations': [
    { slug: 'jerusalem', label: 'Jerusalem' }, { slug: 'raanana', label: "Ra'anana" }, { slug: 'haifa', label: 'Haifa' },
  ],
  '/api/restaurants/facets': { cities: [{ name: 'Jerusalem', slug: 'jerusalem', count: 12 }] },
};
const api = async (p) => (p in data ? JSON.stringify(data[p]) : null);
const ctx = (bot, search = '') => ({ buildDir: build, bot, api, handBuilt: new Set(), search });
const root = (html) => /<div id="root">([\s\S]*?)<\/div>\s*<!--/.exec(html)?.[1] ?? /<div id="root">(.*?)<\/div>/.exec(html)?.[1];

(async () => {
  const person = await pr.prerender('/stays', ctx(false));
  check(/<title>Stays in Israel/.test(person), 'person: /stays has its own title');
  check(person.includes('<link rel="canonical" href="https://myisraelrental.com/stays" data-prerender>'), 'person: canonical');
  check(person.includes('<meta name="description" content="Discover stays'), 'person: description');
  check(person.includes('<div id="root"></div>'), 'person: root left empty (the app draws the page)');

  const bot = await pr.prerender('/stays', ctx(true));
  check(/<h1>Stays in Israel<\/h1>/.test(bot), 'crawler: heading');
  check(bot.includes('href="/property/abc12345-1"'), 'crawler: stays listed as links');
  check(!bot.includes('<script>x</script>') && bot.includes('&lt;script&gt;'), 'crawler: API text escaped');
  check(!bot.includes('You need to enable JavaScript'), 'crawler: no "enable JavaScript" line');

  const biz = await pr.prerender('/businesses', ctx(true));
  check(biz.includes('href="https://myisraelrental.com/services"') && biz.includes('href="/businesses/gig00001"'), '/businesses: canonical /services, businesses listed');
  const rest = await pr.prerender('/restaurants', ctx(true));
  check(rest.includes('href="/restaurants/jerusalem"'), '/restaurants: city pages linked');

  for (const p of ['/dashboard', '/features/no-such-feature', '/property/abc12345-1', '/businesses/gig00001', '/business/chicken-munch']) {
    check(await pr.prerender(p, ctx(true)) === null, `${p} left to the normal handler`);
  }
  check(await pr.prerender('/services', ctx(true, '?category=cleaning')) === null, 'filtered /services left to the page');
  check(root(await pr.prerender('/', ctx(false))) === '', '/ for a person: root empty');

  const offline = await pr.prerender('/stays', { ...ctx(true), api: async () => null });
  check(/<h1>Stays in Israel<\/h1>/.test(offline), 'backend down: heading and intro still served');

  // 4. Sitemap: only the filtered pages that have something on them.
  const facets = await pr.serviceFacetPaths(api);
  check(JSON.stringify(facets) === JSON.stringify([
    '/services?category=cleaning-services', '/services?category=shops-products',
    '/services?location=jerusalem', '/services?location=raanana',
    '/services?category=cleaning-services&location=jerusalem',
  ]), `sitemap: business pages with listings only (${JSON.stringify(facets)})`);
  delete require.cache[require.resolve(path.join(FRONTEND, 'seoPrerender.js'))];
  const fresh = require(path.join(FRONTEND, 'seoPrerender.js'));   // its own empty cache
  check(await fresh.serviceFacetPaths(async () => null) === null, 'sitemap: backend down gives null, not an empty list');
  const staticMap = fs.readFileSync(path.join(FRONTEND, 'public/sitemap.xml'), 'utf8');
  check(!/<loc>[^<]*\/services\?/.test(staticMap), 'public/sitemap.xml: no fixed filtered /services pages');

  fs.rmSync(build, { recursive: true, force: true });
  if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
  console.log('\nall passed');
})();
