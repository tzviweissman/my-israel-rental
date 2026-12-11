/* Prerendering for the site's own pages (Tzvi, 10 Dec 2026: "Let's add the
   prerender and start fixing the site", after the site audit).

   Without this, every route is the same empty index.html: one generic
   <title>, no description, no canonical, and "You need to enable
   JavaScript to run this app." for any reader that does not run the app.
   That is every AI assistant (ChatGPT, Claude, Perplexity) and, on a first
   pass, Google and Bing too.

   What it does, per request for one of the routes in ROUTES:
     * Everyone gets index.html with that page's own <title>, description,
       canonical and Open Graph tags in the HTML. No fetch, no wait: the
       values are the same ones the page sets with <PageMeta> once it runs.
       The extra tags carry data-prerender and src/index.js removes them
       before React mounts, so the page never has two descriptions or two
       canonicals once PageMeta adds its own.
     * Search engines and AI assistants (isSearchBot in server.js) also get
       the page's real content inside <div id="root">: the heading, the
       intro, and the live lists (stays, businesses, restaurants, features)
       as links. React replaces it on mount, so a crawler that runs the app
       sees the app.

   Listing pages (/property/<id>, /businesses/<id>) are left as they were
   unless SEO_FREE_LISTINGS=1: since 18 Oct 2026 readable listing pages are
   part of the paid page upgrade (backend routes/seo.py, answered earlier in
   server.js), and opening them to every listing is Tzvi's call.

   Fails open everywhere: any error or slow backend gives the plain
   index.html, which is what every page got before this file. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ORIGIN = 'https://myisraelrental.com';
const SRC = path.join(__dirname, 'src');
const CACHE_MS = 10 * 60 * 1000;
const FREE_LISTINGS = process.env.SEO_FREE_LISTINGS === '1';

const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------------------------------------------------------------- copy
   The English copy and the feature list are ES modules that CRA bundles.
   Read here as text and evaluated, so the words a crawler gets are the
   words the page shows, with one source. Either failing just means the
   routes that need it fall back to their fixed title. */
function loadEsm(file, exportsExpr) {
  try {
    let code = fs.readFileSync(path.join(SRC, file), 'utf8');
    if (/^import\s/m.test(code)) return null;   // not self-contained: leave it
    code = code.replace(/^export default\s+/m, 'return ')
      .replace(/^export\s+(const|function|let)\s/gm, '$1 ');
    // eslint-disable-next-line no-new-func
    return new Function(`${code}\n${exportsExpr || ''}`)();
  } catch (err) {
    console.warn(`[prerender] could not read ${file}: ${err.message}`);
    return null;
  }
}

/* Several ES modules read as one script: their imports of each other are
   dropped (each file listed before the one that imports it) and `export`
   removed. For the small self-contained chains the page and this file
   share, so a crawler reads the same words the page sets. */
function loadEsmChain(files, exportsExpr) {
  try {
    const code = files.map((file) => fs.readFileSync(path.join(SRC, file), 'utf8')
      .replace(/^import\s+[^;]*?\sfrom\s+['"][^'"]+['"];?\s*$/gm, '')
      .replace(/^export default\s+[^;]+;?\s*$/gm, '')
      .replace(/^export\s+(const|function|let)\s/gm, '$1 ')).join('\n;\n');
    if (/^import\s/m.test(code)) return null;   // an import we did not supply
    // eslint-disable-next-line no-new-func
    return new Function(`${code}\n${exportsExpr}`)();
  } catch (err) {
    console.warn(`[prerender] could not read ${files.join(', ')}: ${err.message}`);
    return null;
  }
}

const EN = loadEsm('locales/en.js') || {};
/* A stay page's title and description (src/utils/stayMeta.js, 11 Dec 2026),
   the same function PropertyDetail gives PageMeta. */
const STAY = loadEsmChain(
  ['constants/locations.js', 'utils/areaNames.js', 'utils/propertyTitle.js', 'utils/listingPrice.js', 'utils/stayMeta.js'],
  'return { stayMeta, regularShown };',
);
const FEATURES = (loadEsm('data/featureLibrary.js', 'return FEATURES;') || []);

/** i18next's t() for the English copy, {{name}} interpolation included. */
function t(key, vars = {}, fallback = '') {
  const tree = EN.translation || EN;
  let v = key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), tree);
  if (typeof v !== 'string') v = fallback;
  return v.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (k in vars ? vars[k] : m));
}

const titleCase = (slug) => String(slug || '').split('-').filter(Boolean)
  .map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

/* ------------------------------------------------------------- live data
   Bots only: a person never waits on these. Cached ten minutes; a miss is
   retried after one. `api` is server.js's fetchApi (same short budget,
   same fail-open). */
const cache = new Map();
async function getJson(api, apiPath) {
  const hit = cache.get(apiPath);
  if (hit && Date.now() - hit.at < (hit.value ? CACHE_MS : 60 * 1000)) return hit.value;
  let value = null;
  try {
    const text = await api(apiPath, null, 'application/json');
    value = text ? JSON.parse(text) : null;
  } catch { value = null; }
  cache.set(apiPath, { at: Date.now(), value });
  return value;
}
const cached = (apiPath) => cache.get(apiPath)?.value || null;

const CURRENCY = { ILS: '₪', USD: '$', EUR: '€', GBP: '£' };
function money(amount, currency) {
  if (!(Number(amount) > 0)) return '';
  const sym = CURRENCY[(currency || 'ILS').toUpperCase()] || `${currency} `;
  return `${sym}${Math.round(Number(amount)).toLocaleString('en-US')}`;
}

const RENTAL_LABEL = { 'long-term': 'Long-term rental', 'short-term': 'Short-term rental', vacation: 'Vacation rental' };

function stayLine(p) {
  const bits = [RENTAL_LABEL[p.rental_type] || '', p.area || ''];
  if (Number(p.bedrooms) > 0) bits.push(`${p.bedrooms} bedroom${Number(p.bedrooms) === 1 ? '' : 's'}`);
  // The price the site shows (listingPrice.js regularShown): a long-term flat
  // with both boxes filled is its monthly rent, not its nightly one.
  const shown = STAY && STAY.regularShown ? STAY.regularShown(p) : null;
  if (shown) bits.push(`${money(shown.amount, shown.currency)} a ${shown.per}`);
  return `<li><a href="/property/${encodeURIComponent(p.id)}">${esc(p.title)}</a>`
    + ` <span>${esc(bits.filter(Boolean).join(' · '))}</span></li>`;
}

async function staysList(api, filter) {
  const list = await getJson(api, '/api/properties?limit=1000');
  if (!Array.isArray(list)) return '';
  const rows = list.filter((p) => p && p.id && p.title && (!filter || filter(p)));
  if (!rows.length) return '';
  return `<section><h2>${rows.length} ${rows.length === 1 ? 'stay' : 'stays'}</h2><ul>${rows.slice(0, 400).map(stayLine).join('')}</ul></section>`;
}

async function businessesList(api) {
  const [gigs, cats] = await Promise.all([
    getJson(api, '/api/marketplace/gigs?limit=0'),
    getJson(api, '/api/marketplace/categories'),
  ]);
  if (!Array.isArray(gigs) || !gigs.length) return '';
  const label = new Map((Array.isArray(cats) ? cats : []).map((c) => [c.slug, c.label]));
  const items = gigs.filter((g) => g && g.id && (g.title_en || g.title)).slice(0, 400).map((g) => {
    const bits = [label.get(g.category) || titleCase(g.category), g.area || g.location || ''].filter(Boolean);
    return `<li><a href="/businesses/${encodeURIComponent(g.id)}">${esc(g.title_en || g.title)}</a>`
      + `${bits.length ? ` <span>${esc(bits.join(' · '))}</span>` : ''}</li>`;
  });
  return `<section><h2>${items.length} ${items.length === 1 ? 'business' : 'businesses'}</h2><ul>${items.join('')}</ul></section>`;
}

async function restaurantCities(api) {
  const facets = await getJson(api, '/api/restaurants/facets');
  const cities = (facets?.cities || []).filter((c) => c.count > 0 && c.slug);
  if (!cities.length) return '';
  return `<section><h2>Kosher restaurants by city</h2><ul>${cities.map((c) => (
    `<li><a href="/restaurants/${encodeURIComponent(c.slug)}">${esc(t('restaurants.title', { place: c.name }, `Kosher restaurants in ${c.name}`))}</a> <span>${c.count} places</span></li>`
  )).join('')}</ul></section>`;
}

async function restaurantsList(api, citySlug) {
  const q = citySlug ? `&city=${encodeURIComponent(citySlug)}` : '';
  const pages = await Promise.all([1, 2, 3].map((n) => getJson(api, `/api/restaurants?limit=100&page=${n}${q}`)));
  const items = pages.flatMap((p) => (p && Array.isArray(p.items) ? p.items : []));
  if (!items.length) return '';
  const total = pages[0]?.total || items.length;
  const lines = items.map((r) => {
    const bits = [r.city, r.neighborhood, r.kashrut, r.certification].filter(Boolean);
    return `<li>${esc(r.name_en || r.name_he)}${bits.length ? ` <span>${esc(bits.join(' · '))}</span>` : ''}</li>`;
  });
  return `<section><h2>${total} kosher restaurants${items.length < total ? ` (first ${items.length})` : ''}</h2><ul>${lines.join('')}</ul></section>`;
}

function featuresList() {
  if (!FEATURES.length) return '';
  return `<section><ul>${FEATURES.map((f) => (
    `<li><a href="/features/${esc(f.slug)}">${esc(t(`features.item.${f.slug}.title`, {}, f.slug))}</a>`
    + ` <span>${esc(t(`features.item.${f.slug}.benefit`))}</span></li>`
  )).join('')}</ul></section>`;
}

const MAIN_LINKS = `<nav><ul>
<li><a href="/stays">Stays in Israel</a></li>
<li><a href="/kosher-stays-in-israel">Kosher stays in Israel</a></li>
<li><a href="/businesses">Local businesses</a></li>
<li><a href="/restaurants">Kosher restaurants</a></li>
<li><a href="/requests">Requests board</a></li>
<li><a href="/what-you-can-do">What you can do here</a></li>
<li><a href="/showcase">Business pages</a></li>
<li><a href="/faq">FAQ</a></li>
<li><a href="/contact">Contact us</a></li>
</ul></nav>`;

/* --------------------------------------------------------------- routes
   title and description are copied from each page's <PageMeta> (`src`
   names the file); scripts/test-seo-prerender.mjs fails if a page's copy
   changes and this table does not. `canonical` is the path PageMeta uses
   (/businesses names /services, as Services.jsx does). */
const KOSHER = {
  title: 'Kosher Stays in Israel, Sabbath-observant vacation rentals & apartments | MyIsraelRental',
  description: 'Browse kosher stays in Israel with kosher-certified kitchens, Shabbat elevators, and synagogues + mikvehs nearby. Long-term, short-term & vacation rentals for observant travelers in Jerusalem, Tel Aviv, Bnei Brak, Beit Shemesh and more.',
  heroLede: 'Sabbath-observant vacation rentals & apartments - every listing below has a kosher-certified kitchen, Shabbat elevator, and synagogue + mikveh nearby. Adjust the filters to widen or narrow the match.',
  amenities: ['Kosher-certified kitchen', 'Shabbat elevator', 'Synagogue nearby', 'Mikveh nearby'],
};

const SERVICES = {
  src: 'pages/Services.jsx',
  title: 'Hire Proven Local Talent in Israel - Cleaners, Movers, Plumbers & more | MyIsraelRental',
  description: 'Hire proven talent who deliver - post a job, get bids immediately, see verified work history, reviews and certifications. Cleaning, movers, plumbers, electricians, photographers, barbers, tour guides and more. Zero booking fees.',
  canonical: '/services',
  h1: 'Local businesses across Israel',
  extra: businessesList,
};

const PROPERTY_TYPES = {
  all: ['All rentals in Israel - apartments, vacation, long & short term | MyIsraelRental',
    'Search every rental on MyIsraelRental - long-term apartments, short-term lets, vacation homes - across Jerusalem, Tel Aviv, Haifa and more. Free for renters.'],
  'long-term': ['Long-term apartment rentals in Israel | MyIsraelRental',
    '12-month and longer apartment rentals across Israel. Browse verified listings in Jerusalem, Tel Aviv, Haifa, Beit Shemesh and more - free to search and contact owners directly.'],
  'short-term': ['Short-term rentals in Israel (1–6 months) | MyIsraelRental',
    'Furnished short-term rentals across Israel - perfect for olim, students, and remote workers. Browse 1-to-6 month stays in Jerusalem, Tel Aviv, Haifa and more.'],
  vacation: ['Vacation rentals in Israel - nightly stays | MyIsraelRental',
    'Nightly vacation rentals across Israel. Find apartments and homes for Pesach, Sukkot, summer holidays and weekend getaways - Jerusalem, Tel Aviv, Eilat and beyond.'],
};

const ROUTES = {
  '/': {
    src: 'pages/HomeNext.jsx',
    title: 'MyIsraelRental - Find your perfect rental in Israel | Free to search',
    description: 'Browse long-term, short-term, and vacation rentals across Israel - free to search and contact owners directly. Listings in Jerusalem, Tel Aviv, Haifa and more, in English.',
    h1: 'Stays, local businesses and restaurants across Israel',
    extra: async () => MAIN_LINKS,
  },
  '/stays': {
    src: 'pages/Stays.jsx',
    title: 'Stays in Israel - Long-term, short-term & vacation rentals | MyIsraelRental',
    description: 'Discover stays across Israel - vacation apartments, short-term lets and long-term rentals in Jerusalem, Tel Aviv, Haifa and beyond. Filter by area, dates, price and amenities.',
    h1: 'Stays in Israel',
    extra: (api) => staysList(api),
  },
  '/kosher-stays-in-israel': {
    src: 'App.js',
    title: KOSHER.title,
    description: KOSHER.description,
    h1: 'Kosher stays in Israel',
    intro: KOSHER.heroLede,
    // Same rule as the page's default filters: every listed amenity present.
    extra: (api) => staysList(api, (p) => KOSHER.amenities.every((a) => (p.amenities || []).includes(a))),
  },
  '/services': SERVICES,
  '/businesses': SERVICES,
  '/what-you-can-do': {
    src: 'pages/WhatYouCanDo.jsx',
    title: () => `${t('features.metaTitle', {}, 'What you can do here')} | MyIsraelRental`,
    description: () => t('features.metaDescription', {}, 'Everything MyIsraelRental does for businesses, hosts and travellers - free to list, free to be found.'),
    h1: () => t('features.metaTitle', {}, 'What you can do here'),
    extra: async () => featuresList(),
  },
  '/showcase': {
    src: 'pages/Showcase.jsx',
    title: () => t('showcase.metaTitle', {}, 'Business pages | MyIsraelRental'),
    description: () => t('showcase.intro', {}, 'Pages built for businesses listed on MyIsraelRental. Open one to see it the way their customers do.'),
    h1: () => t('showcase.title', {}, 'Business pages'),
    extra: async (api, ctx) => (ctx.handBuilt && ctx.handBuilt.size
      ? `<section><ul>${[...ctx.handBuilt].map((s) => `<li><a href="/business/${esc(s)}">${esc(titleCase(s))}</a></li>`).join('')}</ul></section>`
      : ''),
  },
  '/getting-started': {
    src: 'pages/GrowthGuide.jsx',
    title: () => `${t('guide.metaTitle', {}, 'How this site grows your business')} | MyIsraelRental`,
    description: () => t('guide.introWalk', {}, 'Once you add your business, a short walk takes you through the site, one page at a time.'),
  },
  '/why-list': {
    src: 'pages/WhyList.jsx',
    title: 'List your service on MyIsraelRental | For service providers',
    description: 'Get found by people across Israel, at the moment they need you. Bilingual profile, real reviews, and a jobs board where customers come to you.',
  },
  '/for-providers': {
    src: 'pages/WhyList.jsx',
    title: 'List your service on MyIsraelRental | For service providers',
    description: 'Get found by people across Israel, at the moment they need you. Bilingual profile, real reviews, and a jobs board where customers come to you.',
    canonical: '/why-list',
  },
  '/why-host': {
    src: 'pages/WhyHost.jsx',
    title: 'List your property on MyIsraelRental | For owners',
    description: 'List your apartment or vacation rental free - no listing fee, no booking fees, no commission. Renters message you directly, contracts are signed digitally, and your calendar stays in sync.',
  },
  '/faq': {
    src: 'pages/FAQ.js',
    title: 'FAQ - Renting in Israel made simple | MyIsraelRental',
    description: 'Answers about booking, payments, cancellations, deposits and contracts when renting in Israel. Learn how MyIsraelRental keeps it free for renters and owners.',
  },
  '/requests': {
    src: 'pages/RequestsBoard.jsx',
    title: 'Housing & services requests | MyIsraelRental',
    description: 'See what renters and homeowners across Israel are looking for right now - and answer the ones you can help with. Free to post, free to browse.',
  },
  '/businesses/jobs': {
    src: 'pages/JobsBoard.jsx',
    title: () => t('jobsBoard.metaTitle', {}, 'Open jobs · MyIsraelRental'),
    description: () => t('jobsBoard.metaDescription', {}, 'Browse jobs posted by renters and owners on MyIsraelRental - apply directly to reach customers.'),
  },
  '/terms': { title: () => t('terms.metaTitle'), description: () => t('terms.metaDescription') },
  '/privacy': { title: () => t('privacy.metaTitle'), description: () => t('privacy.metaDescription') },
  '/contact': { title: () => t('contactPage.metaTitle'), description: () => t('contactPage.metaDescription') },
  '/join-rules': { title: () => t('joinRules.metaTitle'), description: () => t('joinRules.metaDescription') },
};

/** The page a path is, or null when this file has nothing to say about it. */
function routeFor(pathname, search = '') {
  const p = (pathname || '/').replace(/\/+$/, '') || '/';
  // A filtered /services page has its own title and canonical, built from
  // the category and area names (Services.jsx): leave it to the page.
  if ((p === '/services' || p === '/businesses') && /[?&](category|location)=/.test(search)) return null;
  if (ROUTES[p]) return { ...ROUTES[p], canonical: ROUTES[p].canonical || p };

  let m = /^\/properties\/([a-z-]+)$/.exec(p);
  if (m && PROPERTY_TYPES[m[1]]) {
    const [title, description] = PROPERTY_TYPES[m[1]];
    return {
      src: 'pages/Properties.js', title, description, canonical: p,
      h1: title.split(' | ')[0],
      extra: (api) => staysList(api, m[1] === 'all' ? null : (x) => x.rental_type === m[1] || (x.rental_types || []).includes(m[1])),
    };
  }

  m = /^\/features\/([a-z0-9-]{1,60})$/.exec(p);
  if (m && FEATURES.some((f) => f.slug === m[1])) {
    const slug = m[1];
    const title = t(`features.item.${slug}.title`, {}, slug);
    return {
      title: `${title} | MyIsraelRental`,
      description: t(`features.item.${slug}.benefit`),
      canonical: p,
      h1: title,
      extra: async () => [t(`features.item.${slug}.body`), t(`features.item.${slug}.forWho`)]
        .filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('')
        + '<p><a href="/what-you-can-do">Everything you can do here</a></p>',
    };
  }

  if (p === '/restaurants' || /^\/restaurants\/[a-z0-9-]{1,60}$/.test(p)) {
    const citySlug = p === '/restaurants' ? null : p.split('/')[2];
    // The city's own name when the facets are already cached, else from
    // its slug: a person never waits on a fetch for a title.
    const known = (cached('/api/restaurants/facets')?.cities || []).find((c) => c.slug === citySlug);
    const place = citySlug ? (known?.name || titleCase(citySlug)) : t('restaurants.israel', {}, 'Israel');
    const title = t('restaurants.title', { place }, `Kosher restaurants in ${place}`);
    return {
      src: 'pages/Restaurants.jsx',
      title: `${title} | MyIsraelRental`,
      description: t('restaurants.metaDescription', { place },
        `Kosher restaurants in ${place} with their hechsher, meat or dairy, and how to call, message or find them.`),
      canonical: p,
      h1: title,
      extra: async (api) => (citySlug ? '' : await restaurantCities(api)) + await restaurantsList(api, citySlug),
    };
  }

  if (FREE_LISTINGS) {
    m = /^\/property\/([A-Za-z0-9-]{8,64})$/.exec(p);
    if (m) return { listing: 'property', id: m[1], canonical: p };
  }
  // Every stay page: its own title and description in the head, for
  // everyone. No content in the body: that stays the paid upgrade's.
  m = /^\/property\/([A-Za-z0-9-]{8,64})$/.exec(p);
  if (m) return { stay: m[1], canonical: p };
  if (FREE_LISTINGS) {
    m = /^\/(?:businesses|services)\/(?!jobs$|add$|post-job$|provider$)([A-Za-z0-9-]{8,64})$/.exec(p);
    if (m) return { listing: 'gig', id: m[1], canonical: `/businesses/${m[1]}` };
  }
  return null;
}

/* A free listing's own page (SEO_FREE_LISTINGS=1 only). Bots only, since
   it needs a fetch; the page's own JS sets what a person sees. */
async function listingRoute(api, r) {
  if (r.listing === 'property') {
    const p = await getJson(api, `/api/properties/${encodeURIComponent(r.id)}`);
    if (!p || !p.title || p.is_hidden) return null;
    const desc = String(p.description || '').replace(/\s+/g, ' ').trim();
    return {
      ...r,
      title: `${p.title} | MyIsraelRental`,
      description: desc.slice(0, 155) || `${p.title} in ${p.area || 'Israel'} on MyIsraelRental.`,
      h1: p.title,
      body: `<ul>${stayLine(p).replace(/^<li><a[^>]*>[^<]*<\/a>/, '<li>')}</ul>${desc ? `<p>${esc(desc)}</p>` : ''}`
        + `${(p.amenities || []).length ? `<h2>Amenities</h2><ul>${p.amenities.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}`
        + '<p><a href="/stays">More stays in Israel</a></p>',
    };
  }
  const g = await getJson(api, `/api/marketplace/gigs/${encodeURIComponent(r.id)}`);
  const name = g && (g.title_en || g.title);
  if (!name) return null;
  const desc = String(g.description_en || g.description || '').replace(/\s+/g, ' ').trim();
  return {
    ...r,
    title: `${name} | MyIsraelRental Services`,
    description: desc.slice(0, 155) || `Book ${name} on MyIsraelRental.`,
    h1: name,
    body: `${desc ? `<p>${esc(desc)}</p>` : ''}<p><a href="/businesses">More local businesses</a></p>`,
  };
}

/* A stay page's head: its title and description from the public stay list
   (the endpoint /stays already reads, one fetch per ten minutes for the
   whole site). Never the detail endpoint: that counts a view. A person
   never waits on it: a cold or stale list is refreshed in the background
   and this request gets the plain page. A crawler waits, with the usual
   short budget. Hidden or unknown stays get the plain page too. */
const STAYS_API = '/api/properties?limit=1000';
let staysRefresh = null;
async function stayRoute(api, r, bot) {
  if (!STAY || typeof STAY.stayMeta !== 'function') return null;
  let list = cached(STAYS_API);
  const hit = cache.get(STAYS_API);
  const fresh = hit && Date.now() - hit.at < (hit.value ? CACHE_MS : 60 * 1000);
  if (!fresh) {
    if (bot) list = await getJson(api, STAYS_API);
    else if (!staysRefresh) staysRefresh = getJson(api, STAYS_API).finally(() => { staysRefresh = null; });
  }
  if (!Array.isArray(list)) return null;
  const p = list.find((x) => x && x.id === r.stay);
  if (!p || p.is_hidden) return null;
  const { title, description } = STAY.stayMeta(p);
  if (!title) return null;
  return { ...r, title, description, headOnly: true };
}

/* ----------------------------------------------------------------- HTML */
let template = null;
function indexHtml(buildDir) {
  if (template === null) {
    try { template = fs.readFileSync(path.join(buildDir, 'index.html'), 'utf8'); } catch { template = ''; }
  }
  return template;
}

const val = (x) => (typeof x === 'function' ? x() : x);

function headTags(title, description, canonical) {
  const url = `${ORIGIN}${canonical}`;
  return [
    description && `<meta name="description" content="${esc(description)}" data-prerender>`,
    `<link rel="canonical" href="${esc(url)}" data-prerender>`,
    `<meta property="og:title" content="${esc(title)}" data-prerender>`,
    description && `<meta property="og:description" content="${esc(description)}" data-prerender>`,
    `<meta property="og:url" content="${esc(url)}" data-prerender>`,
    `<meta name="twitter:title" content="${esc(title)}" data-prerender>`,
    description && `<meta name="twitter:description" content="${esc(description)}" data-prerender>`,
  ].filter(Boolean).join('');
}

/**
 * The page's HTML, or null to leave the request to the normal handler.
 * ctx: { buildDir, bot (search engine or AI assistant), api (fetchApi),
 *        handBuilt (Set of hand-built slugs), preview (REACT_APP_PREVIEW) }
 */
async function prerender(pathname, ctx) {
  let r = routeFor(pathname, ctx.search || '');
  if (!r) return null;
  if (r.listing) {
    if (!ctx.bot) return null;
    r = await listingRoute(ctx.api, r);
    if (!r) return null;
  } else if (r.stay) {
    r = await stayRoute(ctx.api, r, ctx.bot);
    if (!r) return null;
  }
  const base = indexHtml(ctx.buildDir);
  if (!base || !base.includes('<div id="root"></div>')) return null;

  const title = val(r.title);
  const description = val(r.description);
  if (!title) return null;
  // Replacements are functions, never strings: in a replacement string "$&",
  // "$`" and "$'" are patterns, so an owner's title with "$&" pasted pieces of
  // the page into it (audit 11 Dec 2026).
  let html = base.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  html = html.replace('</head>', () => `${headTags(title, description, r.canonical)}${ctx.preview ? '<meta name="robots" content="noindex,nofollow" data-prerender>' : ''}</head>`);

  if (ctx.bot && !r.headOnly) {
    let body = r.body || '';
    if (!body && r.extra) {
      try { body = await r.extra(ctx.api, ctx); } catch { body = ''; }
    }
    const h1 = val(r.h1) || title.split(' | ')[0];
    const intro = val(r.intro) || description;
    const main = `<main><h1>${esc(h1)}</h1>${intro ? `<p>${esc(intro)}</p>` : ''}${body}</main>`;
    html = html.replace('<div id="root"></div>', () => `<div id="root">${main}</div>`)
      .replace(/<noscript>[^<]*<\/noscript>/, '');
  }
  return html;
}

/** Every fixed page this file answers for, for the sitemap. */
function staticPaths() {
  // Aliases (/businesses, /for-providers) name another page as canonical,
  // and a sitemap lists canonical addresses only.
  return [...Object.keys(ROUTES).filter((p) => !ROUTES[p].canonical || ROUTES[p].canonical === p),
    ...Object.keys(PROPERTY_TYPES).map((k) => `/properties/${k}`),
    '/restaurants', ...FEATURES.map((f) => `/features/${f.slug}`)];
}

/* The filtered business pages worth a crawl: each category, each city and
   each category in a city that has at least one listing today, in the
   address Services.jsx gives as its canonical (category first). A page
   with nothing on it is left out. A city counts a listing only when the
   listing's own area names it: a business that serves the whole country
   shows on every city's page, but it does not make that page about the
   city. Null when the listings cannot be read, so the caller can tell
   "none" from "unknown". */
async function serviceFacetPaths(api) {
  const [gigs, cats, locs] = await Promise.all([
    getJson(api, '/api/marketplace/gigs?limit=0').then((g) => g || getJson(api, '/api/marketplace/gigs?limit=200')),
    getJson(api, '/api/marketplace/categories'),
    getJson(api, '/api/marketplace/locations'),
  ]);
  if (!Array.isArray(gigs) || !Array.isArray(cats) || !Array.isArray(locs)) return null;
  const catSlugs = new Set(cats.map((c) => c && c.slug).filter(Boolean));
  const cities = locs.filter((l) => l && l.slug && l.label);
  const seen = new Set();
  for (const g of gigs) {
    if (!g) continue;
    const cat = catSlugs.has(g.category) ? g.category : null;
    const area = String(g.area || '').toLowerCase();
    if (cat) seen.add(`category=${cat}`);
    for (const l of cities) {
      if (!area.includes(l.label.toLowerCase())) continue;
      seen.add(`location=${l.slug}`);
      if (cat) seen.add(`category=${cat}&location=${l.slug}`);
    }
  }
  // Category order, then city order, as the site's own lists have them.
  const out = [];
  for (const c of cats) if (seen.has(`category=${c.slug}`)) out.push(`/services?category=${c.slug}`);
  for (const l of cities) if (seen.has(`location=${l.slug}`)) out.push(`/services?location=${l.slug}`);
  for (const c of cats) {
    for (const l of cities) {
      if (seen.has(`category=${c.slug}&location=${l.slug}`)) out.push(`/services?category=${c.slug}&location=${l.slug}`);
    }
  }
  return out;
}

/** Each city's restaurant page, from the facets (null when unreachable). */
async function restaurantCityPaths(api) {
  const facets = await getJson(api, '/api/restaurants/facets');
  if (!facets) return null;
  return (facets.cities || []).filter((c) => c.count > 0 && c.slug).map((c) => `/restaurants/${c.slug}`);
}

module.exports = { prerender, routeFor, staticPaths, restaurantCityPaths, serviceFacetPaths, t, _test: { ROUTES, PROPERTY_TYPES, FEATURES, EN, STAY, cache } };
