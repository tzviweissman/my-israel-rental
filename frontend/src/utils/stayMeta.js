/**
 * The search-result title and description of one stay page (/property/<id>).
 *
 * Why (Tzvi, 11 Dec 2026: yes to "fixing the stay page titles"): every stay
 * page had the site's one generic title, in the HTML and even after the app
 * ran, so Google listed all of them under the same name. 120 of the stored
 * titles are only the neighbourhood ("Geula", "Ramat Eshkol"), so the stored
 * title alone would still give dozens of pages the same name.
 *
 * Built only from the listing's own data (what the page itself shows):
 *
 *   area-only title  ->  "4-bedroom apartment for rent in Ramat Eshkol, Jerusalem"
 *   a real title     ->  "Spacious 1 BR on Levi Eshkol · Long-term rental in Ramat Eshkol, Jerusalem"
 *
 * The bedroom count is used only when the owner's title says nothing,
 * because a few stored counts are wrong (a 3 BR stored as 9) and the
 * owner's own words are the safer name.
 *
 * ONE SOURCE for both places that need it: the page itself (PropertyDetail
 * passes it to PageMeta) and the server (frontend/seoPrerender.js reads this
 * file, with areaNames.js, propertyTitle.js and constants/locations.js, as
 * text and evaluates it, so the HTML title is the title the page sets).
 * So import nothing beyond those four self-contained files (listingPrice.js too), and keep it
 * English only: the canonical page is the English one.
 *
 * Content of a free listing stays out of the HTML (the paid page upgrade,
 * 18 Oct 2026): this is the title and description only.
 */
import { canonicalArea, storedArea } from './areaNames';
import { isAreaOnlyTitle } from './propertyTitle';
import { LOCATION_OPTIONS } from '../constants/locations';
import { regularShown } from './listingPrice';

const BRAND = 'MyIsraelRental';

const STAY_CITIES = LOCATION_OPTIONS
  .map((g) => g.city)
  .filter((c) => c !== 'Other Cities');

const TYPE_WORD = { apartment: 'apartment', house: 'house', villa: 'villa' };

const CURRENCY_SIGN = { ILS: '₪', USD: '$', EUR: '€', GBP: '£' };

const tidy = (v) => (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim();

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "in Ramat Eshkol, Jerusalem" parts: { neighbourhood, city }. */
export const stayPlace = (property) => {
  const raw = tidy(property?.area);
  if (!raw) return { neighbourhood: '', city: '' };
  const canonical = canonicalArea(raw);
  if (canonical && STAY_CITIES.includes(canonical)) return { neighbourhood: '', city: canonical };
  if (STAY_CITIES.includes(raw)) return { neighbourhood: '', city: raw };

  // storedArea knows which city a neighbourhood belongs to (the catalogue,
  // plus the one ambiguous name production data settles), and leaves a
  // value it cannot place unchanged.
  const stored = tidy(storedArea(raw));
  const dash = stored.indexOf(' - ');
  let city = dash > 0 && STAY_CITIES.includes(stored.slice(0, dash)) ? stored.slice(0, dash) : '';
  let neighbourhood = canonical || (dash > 0 && city ? stored.slice(dash + 3) : raw);
  if (!city) {
    // "Ramat Eshkol, Jerusalem" / "Jerusalem - X" with X outside the catalogue.
    const m = /^(.+?)\s*,\s*([^,]+)$/.exec(raw) || /^([^-]+?)\s+-\s+(.+)$/.exec(raw);
    if (m) {
      if (STAY_CITIES.includes(tidy(m[2]))) { city = tidy(m[2]); neighbourhood = canonical || tidy(m[1]); }
      else if (STAY_CITIES.includes(tidy(m[1]))) { city = tidy(m[1]); neighbourhood = canonical || tidy(m[2]); }
    }
  }
  if (!city && raw.includes('/')) {
    // "Givat Hamivtar / Ramat Eshkol": on a boundary; placed when its
    // halves agree on the city.
    const cities = raw.split('/').map((part) => tidy(storedArea(tidy(part))))
      .map((v) => (v.indexOf(' - ') > 0 ? v.slice(0, v.indexOf(' - ')) : ''));
    if (cities.every((c) => c && c === cities[0]) && STAY_CITIES.includes(cities[0])) [city] = cities;
  }
  if (!city) {
    // A shared name ("Old City", "City Center") is placed only when the
    // listing's own address names the city.
    const address = tidy(property?.address);
    city = STAY_CITIES.find((c) => new RegExp(`\\b${escapeRe(c)}\\b`, 'i').test(address)) || '';
  }
  if (neighbourhood === city) neighbourhood = '';
  return { neighbourhood, city };
};

const placeText = ({ neighbourhood, city }) => [neighbourhood, city].filter(Boolean).join(', ') || 'Israel';

// The everyday price the listing page shows (listingPrice.js, the one
// definition): a vacation stay's nightly price only, else monthly, else
// nightly. Not worked out here a second time (audit 11 Dec 2026: a vacation
// stay with only a monthly figure was described "a month").
const priceText = (p) => {
  const shown = regularShown(p);
  if (!shown) return '';
  const sign = CURRENCY_SIGN[String(shown.currency).toUpperCase()] || `${tidy(shown.currency)} `;
  return `${sign}${Math.round(shown.amount).toLocaleString('en-US')} a ${shown.per}`;
};

const count = (n, one, many) => {
  const v = Number(n);
  if (!(v > 0)) return '';
  const shown = Number.isInteger(v) ? String(v) : String(Math.round(v * 10) / 10);
  return `${shown} ${v === 1 ? one : many}`;
};

/**
 * { title, description } for a stay. `property` is a listing as the list or
 * the detail endpoint returns it; only fields both return are read.
 */
export const stayMeta = (property) => {
  const p = property || {};
  const place = stayPlace(p);
  const where = placeText(place);
  const type = TYPE_WORD[tidy(p.property_type).toLowerCase()] || 'apartment';
  const beds = Math.round(Number(p.bedrooms) || 0);
  const kind = tidy(p.rental_type);
  const ownTitle = tidy(p.title).replace(/[\s,.;:·|-]+$/, '');

  // What the place is, as a phrase: "4-bedroom apartment for rent".
  const shape = `${beds > 0 ? `${beds}-bedroom ` : ''}${type}`;
  const phrase = {
    'long-term': `${shape} for rent`,
    'short-term': `${shape} for short-term rent`,
    vacation: `${beds > 0 ? `${beds}-bedroom vacation ` : 'Vacation '}${type}`,
    storage: 'Storage space for rent',
  }[kind] || `${shape} for rent`;
  const kindLabel = {
    'long-term': 'Long-term rental', 'short-term': 'Short-term rental',
    vacation: 'Vacation rental', storage: 'Storage for rent',
  }[kind] || 'Rental';

  let head;
  if (ownTitle && !isAreaOnlyTitle(ownTitle, p.area)) {
    // The owner's title, then what it may not say. A title that already
    // names the neighbourhood gets only the city after it.
    const named = place.neighbourhood && place.neighbourhood.split('/').map(tidy).filter(Boolean)
      .some((part) => new RegExp(`\\b${escapeRe(part)}\\b`, 'i').test(ownTitle));
    const tailPlace = named ? (place.city || '') : where;
    head = `${ownTitle} · ${kindLabel}${tailPlace ? ` in ${tailPlace}` : ''}`;
  } else {
    head = `${phrase} in ${where}`;
  }
  head = head.charAt(0).toUpperCase() + head.slice(1);

  // Description: the facts a searcher compares, then what to do.
  const facts = [
    count(p.bedrooms, 'bedroom', 'bedrooms'),
    count(p.bathrooms, 'bathroom', 'bathrooms'),
    Number(p.square_meters) > 0 ? `${Math.round(Number(p.square_meters))} m²` : '',
    priceText(p),
  ].filter(Boolean);
  const lead = `${kindLabel} in ${where}`;
  const description = `${lead}${facts.length ? `: ${facts.join(', ')}` : ''}.`
    + ` Contact the owner directly on ${BRAND}.`;

  return { title: `${head} | ${BRAND}`, description };
};

export default stayMeta;
