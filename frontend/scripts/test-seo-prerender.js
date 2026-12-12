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
 *   4. each stay page gets its own title and description (utils/stayMeta.js)
 *      and nothing else, and a person never waits for it;
 *   5. the sitemap lists only the business category and city pages that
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
    // Shapes copied from the live stay list (11 Dec 2026).
    { id: 'stay0001-area-only', title: 'Ramat Eshkol', area: 'Ramat Eshkol', rental_type: 'long-term', property_type: 'apartment', bedrooms: 4, bathrooms: 2, square_meters: 0, monthly_price: 14000, nightly_price: 0, currency: 'ILS', address: '' },
    { id: 'stay0002-machal', title: 'Machal', area: 'Machal', rental_type: 'long-term', property_type: 'apartment', bedrooms: 2, bathrooms: 1, monthly_price: 9500, currency: 'ILS' },
    { id: 'stay0003-geula-vac', title: 'Geula', area: 'Geula', rental_type: 'vacation', property_type: 'apartment', bedrooms: 2, bathrooms: 2, monthly_price: 0, nightly_price: 1238, currency: 'ILS', address: 'Malchai Yisreal 32' },
    { id: 'stay0004-own-title', title: 'Brand new Penthouse with 50m porch in Ramat Eshkol', area: 'Ramat Eshkol', rental_type: 'vacation', property_type: 'apartment', bedrooms: 5, bathrooms: 3, nightly_price: 630, currency: 'USD' },
    { id: 'stay0005-wrapped', title: 'Fully Furnished 1 BR Ground Floor with Mamad in Givat Hamivtar', area: 'Givat Hamivtar, Jerusalem', rental_type: 'long-term', bedrooms: 1, bathrooms: 1, monthly_price: 6500, currency: 'ILS' },
    { id: 'stay0006-old-city', title: 'Old City', area: 'Old City', rental_type: 'vacation', property_type: 'apartment', bedrooms: 2, bathrooms: 2, nightly_price: 1400, currency: 'ILS', address: 'Raul Wallenberg Street 3, 9435703 Jerusalem, Israel' },
    { id: 'stay0007-no-area', title: 'MD/Ramat Eshkol 3BR Triple Ensuite, Sleeps 9+Crib', area: '', rental_type: 'vacation', bedrooms: 9, bathrooms: 3, nightly_price: 0, monthly_price: 0 },
    { id: 'stay0008-short', title: 'Romema', area: 'Romema', rental_type: 'short-term', property_type: 'apartment', bedrooms: 1, bathrooms: 1, square_meters: 65, nightly_price: 7500, currency: 'ILS' },
    { id: 'stay0009-villa', title: 'Huge 7-bedroom villa with backyard in Givat Hamivtar', area: 'Givat Hamivtar / Ramat Eshkol', rental_type: 'vacation', property_type: 'villa', bedrooms: 8, bathrooms: 5, nightly_price: 1000, currency: 'USD' },
    { id: 'stay0010-dash', title: 'Summer rental Jaffa street ', area: 'Jerusalem - Mekor Baruch', rental_type: 'vacation', bedrooms: 1, bathrooms: 1, square_meters: 65, nightly_price: 200, currency: 'USD' },
    { id: 'stay0011-city-center', title: 'City Center', area: 'City Center', rental_type: 'long-term', bedrooms: 1, bathrooms: 1, monthly_price: 4200, currency: 'ILS', address: '' },
    { id: 'stay0012-quote', title: 'Cosy "loft" <b>', area: 'Gush 80', rental_type: 'long-term', bedrooms: 0, monthly_price: 0 },
    // "$`" and "$&" are replacement patterns if the HTML is built with a string replace (audit 11 Dec 2026).
    { id: 'stay0013-dollar', title: 'Sea view $` and $& flat', area: 'Gush 80', rental_type: 'long-term', bedrooms: 2, monthly_price: 5000, nightly_price: 250, currency: 'ILS' },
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
  // Stay pages (11 Dec 2026). First, before anything fills the cache: a
  // person never waits on the stay list.
  check(await pr.prerender('/property/stay0001-area-only', ctx(false)) === null, 'stay, person, cold cache: plain page at once');
  await new Promise((r) => setTimeout(r, 20));   // the background refresh lands
  const stayPerson = await pr.prerender('/property/stay0001-area-only', ctx(false));
  check(/<title>4-bedroom apartment for rent in Ramat Eshkol, Jerusalem \| MyIsraelRental<\/title>/.test(stayPerson || ''), 'stay, person: own title once the list is in');
  check((stayPerson || '').includes('<meta name="description" content="Long-term rental in Ramat Eshkol, Jerusalem: 4 bedrooms, 2 bathrooms, ₪14,000 a month.'), 'stay, person: own description');
  check((stayPerson || '').includes('<link rel="canonical" href="https://myisraelrental.com/property/stay0001-area-only" data-prerender>'), 'stay: canonical');
  check(root(stayPerson || '') === '', 'stay, person: root empty');
  const stayBot = await pr.prerender('/property/stay0004-own-title', ctx(true));
  check(/<title>Brand new Penthouse with 50m porch in Ramat Eshkol · Vacation rental in Jerusalem \| MyIsraelRental<\/title>/.test(stayBot || ''), 'stay, crawler: own title');
  check(root(stayBot || '') === '', 'stay, crawler: no content in the body (the paid upgrade keeps that)');
  check(await pr.prerender('/property/not-a-stay-0000', ctx(true)) === null, 'unknown or hidden stay: plain page');
  const quoted = await pr.prerender('/property/stay0012-quote', ctx(true));
  check(quoted && !quoted.includes('<b>') && quoted.includes('&quot;loft&quot;'), 'stay: title escaped');
  const dollar = await pr.prerender('/property/stay0013-dollar', ctx(true));
  const crawlStays = await pr.prerender('/stays', ctx(true));
  check(/Sea view[^<]*<\/a> <span>[^<]*₪5,000 a month<\/span>/.test(crawlStays || ''), 'crawler /stays: a long-term stay with both prices shows its monthly rent, as the site does');
  check(!pr._test.STAY.stayMeta({ title: 'Garden flat', area: 'Gush 80', rental_type: 'vacation', monthly_price: 9000 }).description.includes('a month'), 'vacation stay with only a monthly figure: no "a month" price (the site shows none)');
  check(dollar && (dollar.match(/<html/g) || []).length === 1 && dollar.includes('Sea view $` and $&amp; flat'), 'stay: "$`" and "$&" in a title kept as typed');
  const titles = {};
  for (const x of data['/api/properties?limit=1000']) {
    const m = pr._test.STAY.stayMeta(x);
    titles[x.id] = m;
    console.log(`      ${m.title}\n        ${m.description}`);
  }
  check(titles['stay0002-machal'].title.startsWith('2-bedroom apartment for rent in Ramat Eshkol, Jerusalem'), 'Machal folds into Ramat Eshkol, Jerusalem');
  check(titles['stay0003-geula-vac'].title.startsWith('2-bedroom vacation apartment in Geula, Jerusalem'), 'vacation wording, city from the catalogue');
  check(titles['stay0006-old-city'].title.includes('in Old City, Jerusalem'), 'shared name placed by its own address');
  check(titles['stay0011-city-center'].title.includes('in City Center |'), 'shared name with no address: no city guessed');
  check(!/9-bedroom/.test(titles['stay0007-no-area'].title), "owner's title preferred over a stored bedroom count");
  check(titles['stay0010-dash'].title.startsWith('Summer rental Jaffa street · Vacation rental in Mekor Baruch, Jerusalem'), 'trailing space trimmed, "City - X" area');
  check(titles['stay0008-short'].description.includes('65 m²'), 'size in the description');
  const detail = fs.readFileSync(path.join(FRONTEND, 'src/pages/PropertyDetail.js'), 'utf8');
  check(/stayMeta\(property\)/.test(detail) && /<PageMeta/.test(detail), 'PropertyDetail sets the same title with PageMeta');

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

  for (const p of ['/dashboard', '/features/no-such-feature', '/businesses/gig00001', '/business/chicken-munch']) {
    check(await pr.prerender(p, ctx(true)) === null, `${p} left to the normal handler`);
  }
  check(await pr.prerender('/services', ctx(true, '?category=cleaning')) === null, 'filtered /services left to the page');
  check(root(await pr.prerender('/', ctx(false))) === '', '/ for a person: root empty');

  const offline = await pr.prerender('/stays', { ...ctx(true), api: async () => null });
  check(/<h1>Stays in Israel<\/h1>/.test(offline), 'backend down: heading and intro still served');

  // 5. Sitemap: only the filtered pages that have something on them.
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
