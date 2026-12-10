/**
 * "Use your own domain" under the business's web address (backend
 * routes/marketplace/custom_domains.py). Folded to one line until opened;
 * opens by itself once a domain is set, so its records and status show.
 */
import React, { useContext, useEffect, useRef, useState } from 'react';
import { AuthContext } from '../../App';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { toast } from 'sonner';
import { Loader2, ChevronDown, ChevronUp, Globe, Copy, CheckCircle2, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiErrorMessage } from '../../utils/apiError';
import { canSeeHidden } from '../../utils/hidden';
import { FILL_HANDOFF } from '../onboarding/FillForMe';

// Where to add the two records at the sellers owners use most. Words only: their screens change, and a picture of one
// that moved misleads more than a sentence. Cloudflare's orange cloud breaks the check, so it says to turn it grey.
const SELLERS = [
  ['GoDaddy', 'domain.helpGodaddy', 'Sign in, open My Products, then DNS next to your address. Press Add New Record, choose the type, and paste the name and value.'],
  ['Namecheap', 'domain.helpNamecheap', 'Sign in, open Domain List, press Manage next to your address, then Advanced DNS. Press Add New Record and paste each one.'],
  ['Cloudflare', 'domain.helpCloudflare', 'Open your address, then DNS and Records. Press Add record and paste each one. Set the CNAME to DNS only (grey cloud), or it will not connect.'],
  ['Wix', 'domain.helpWix', 'Open Domains, press the three dots next to your address, then Manage DNS Records. Add each record in its section.'],
];

/** Step-by-step help for where the records go, folded under one line. */
function SellerHelp() {
  const { t } = useTranslation();
  return (
    <details className="rounded-lg border" style={{ borderColor: 'var(--brand-border)' }} data-testid="own-domain-help">
      <summary className="px-3 min-h-[44px] flex items-center text-sm font-semibold cursor-pointer">{t('domain.helpTitle', 'Where do I add these?')}</summary>
      <ul className="px-3 pb-3 space-y-2 text-xs">
        {SELLERS.map(([name, key, text]) => (
          <li key={name}><b dir="ltr">{name}:</b> {t(key, text)}</li>
        ))}
        <li style={{ color: 'var(--brand-muted)' }}>{t('domain.helpOther', 'Anywhere else: look for DNS, DNS records or Zone settings next to your address. Your email keeps working, so do not delete the records already there.')}</li>
      </ul>
    </details>
  );
}

/** Before the address moves here: its old site stops showing, so offer to copy it in, and (where offered) a new site. */
function BeforeSwitch({ business, domain, API, auth }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = React.useContext(AuthContext) || {};
  const [busy, setBusy] = useState(false);
  const site = `https://${domain}`;
  const copyIn = async () => {
    setBusy(true);
    try {
      // The same reader and handoff as "Fill it in for me": the add form opens filled from the old site.
      const { data } = await axios.post(`${API}/marketplace/socials/read`, { links: { website: site } }, auth);
      const f = data.fields || {};
      if (!Object.keys(f).length) { toast(t('domain.copyNothing', 'We could not read that site. You can still add your details by hand.'), { duration: 8000 }); return; }
      try { sessionStorage.setItem(FILL_HANDOFF, JSON.stringify({ ...f, socials: data.links })); } catch { /* private mode */ }
      navigate('/businesses/add?fill=1');
    } catch (err) { toast.error(apiErrorMessage(err, t('domain.copyFailed', 'Could not read that site. Try again.'))); }
    finally { setBusy(false); }
  };
  return (
    <div className="rounded-lg p-3 space-y-2" style={{ background: '#F9FAFB' }} data-testid="own-domain-before">
      <p className="font-semibold">{t('domain.beforeTitle', 'Before you switch')}</p>
      <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>
        {t('domain.beforeBody', 'Once the records are in, {{d}} opens your page here and your old site stops showing. Copy what is on it first.', { d: domain })}
      </p>
      {/* The result first, not a promise: their own page under their own address, beside the offer to build it. */}
      {canSeeHidden(user) && <AddressPreview business={business} domain={domain} />}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copyIn} disabled={busy} className="px-4 min-h-[44px] rounded-full border text-sm font-semibold disabled:opacity-50" style={boxStyle} data-testid="own-domain-copy">
          {busy ? <Loader2 size={14} className="animate-spin" /> : t('domain.copyOld', 'Copy my old site here')}
        </button>
        {/* SiteRequestCard is still shown only to canSeeHidden users; offer it where it exists. */}
        {canSeeHidden(user) && (
          <button type="button" onClick={() => navigate(`/dashboard?site=1&from=${encodeURIComponent(site)}`)}
                  className="px-4 min-h-[44px] rounded-full text-sm font-semibold" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="own-domain-build">
            {t('domain.buildNew', 'Build me a better website')}
          </button>
        )}
      </div>
    </div>
  );
}

const box = 'px-3 py-2 rounded-lg border text-sm bg-white min-h-[44px]';
const boxStyle = { borderColor: 'var(--brand-border)', color: 'var(--ink)' };

/** Honest price (docs/selling-domains-plan.md): an ending that more than doubles after year one is never the top pick. */
export const honest = (r) => r.available && !(r.yearly > 2 * r.first_year);
// ponytail: every business is in Israel today; read the business's country here once it has one.
export const LOCAL = '.co.il';
/** A typed ending (`q` has a dot) stays on top; otherwise the cheapest honest yearly price. */
export const topPick = (results, q = '') => {
  const free = (results || []).filter((r) => r.available);
  if (q.includes('.')) return free[0];
  const ok = free.filter(honest).sort((a, b) => (a.yearly ?? a.first_year) - (b.yearly ?? b.first_year) || a.first_year - b.first_year);
  return ok[0] || free[0];
};

/** Their own page in a browser frame with `domain` in the address bar. */
export function AddressPreview({ business, domain }) {
  const p0 = (business.photos || [])[0];
  const pic = business.cover_url || (typeof p0 === 'string' ? p0 : p0?.url) || business.logo_url;
  return (
    <div className="rounded-xl border overflow-hidden shadow-sm" style={{ borderColor: 'var(--brand-border)' }} dir="ltr" aria-hidden="true" data-testid="domain-preview">
      <div className="flex items-center gap-2 px-3 py-2" style={{ background: '#F9FAFB', borderBottom: '1px solid var(--brand-border)' }}>
        <span className="flex gap-1 shrink-0">{[0, 1, 2].map((i) => <span key={i} className="w-2 h-2 rounded-full" style={{ background: '#D1D5DB' }} />)}</span>
        <span className="flex-1 min-w-0 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-xs" style={{ border: '1px solid var(--brand-border)', color: 'var(--ink)' }}>
          <Lock size={11} className="shrink-0" /> <span className="truncate font-semibold">{domain}</span>
        </span>
      </div>
      <div className="relative h-28" style={pic ? { backgroundImage: `url("${pic}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: 'var(--gold)' }}>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,.6), transparent 65%)' }} />
        <span className="absolute bottom-2 left-3 right-3 text-white text-lg font-semibold truncate" style={{ fontFamily: 'var(--font-head)' }}>{business.name}</span>
      </div>
    </div>
  );
}

/** Search a free address, pay the first year on PayPal, and we register it (custom_domains.py, payments.py). */
function NewDomain({ business, API, auth, auto }) {
  const { t, i18n } = useTranslation();
  const base = `${API}/marketplace/businesses/${business.id}`;
  const [q, setQ] = useState((business.slug || business.name || '').toLowerCase().replace(/[^a-z0-9-]/g, ''));
  const [res, setRes] = useState(null);
  const [pick, setPick] = useState(null);
  const [req, setReq] = useState(null);
  const [busy, setBusy] = useState('');
  // Whom the address is registered to (the registry's records), asked once Buy is tapped.
  const { user } = useContext(AuthContext) || {};
  const [buying, setBuying] = useState(null);
  const [ct, setCt] = useState({ name: user?.name || '', company: '', street: '', city: '', zipcode: '', country: 'IL', phone: user?.phone || '', email: user?.email || '' });
  const formRef = useRef(null);
  useEffect(() => { if (buying) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [buying]);

  useEffect(() => {
    axios.get(`${base}/domain-request`, auth).then(({ data }) => setReq(data.domain_request)).catch(() => {});
    if (auto && q.length >= 2) search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base]);

  async function search(e) {
    e?.preventDefault();
    setBusy('search');
    try {
      const results = (await axios.get(`${base}/domain-search`, { ...auth, params: { q } })).data.results;
      const top = topPick(results, q);
      // Cheapest first: the pick, then free ones by yearly price, honest ones before the price jumps, taken last.
      const rank = (r) => (r === top ? -1 : !r.available ? 3 : honest(r) ? 1 : 2);
      setRes([...results].sort((a, b) => rank(a) - rank(b) || (a.yearly ?? a.first_year ?? 0) - (b.yearly ?? b.first_year ?? 0)));
      setPick(top?.domain || null);
    }
    catch (err) { toast.error(apiErrorMessage(err, t('auto.failed', 'Could not save. Try again.'))); }
    finally { setBusy(''); }
  }
  const choose = async (domain) => {
    setBusy(domain);
    // Pay the first year on PayPal; once it is taken the request is saved (payments.py, product "domain").
    try {
      const { data } = await axios.post(`${API}/payments/orders`, { product_type: 'domain', metadata: { business_id: business.id, domain, contact: ct } }, auth);
      window.location.assign(data.approve_url);
    } catch (err) { toast.error(apiErrorMessage(err, t('auto.failed', 'Could not save. Try again.'))); setBusy(''); }
  };
  const money = (n) => (Number.isInteger(n) ? n : n.toFixed(2));

  // Each year the owner pays again (custom_domains.py renewals): the button opens 60 days before, closes 30 after.
  const renew = async () => {
    setBusy('renew');
    try {
      const { data } = await axios.post(`${API}/payments/orders`, { product_type: 'domain_renewal', metadata: { business_id: business.id } }, auth);
      window.location.assign(data.approve_url);
    } catch (err) { toast.error(apiErrorMessage(err, t('auto.failed', 'Could not save. Try again.'))); setBusy(''); }
  };
  if (req?.expires) {
    const left = Math.round((new Date(`${req.expires}T12:00:00`) - new Date()) / 86400000);
    const date = new Date(`${req.expires}T12:00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });
    return (
      <div className="space-y-2" data-testid="new-domain-renewal">
        <p className="flex items-start gap-2 font-semibold" style={{ color: left < 0 ? '#B42318' : 'var(--ink)' }}>
          <CheckCircle2 size={16} className="shrink-0 mt-0.5" style={{ color: left < 0 ? '#B42318' : '#2E7D4F' }} />
          <span>{left < 0
            ? t('domain.expired', '{{d}} expired on {{date}}. Renew it within {{n}} days to keep it.', { d: req.domain, date, n: Math.max(0, 30 + left) })
            : t('domain.renewsOn', '{{d}} is yours until {{date}}.', { d: req.domain, date })}</span>
        </p>
        {left <= 60 && left >= -30 && (
          <button type="button" onClick={renew} disabled={!!busy} className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50"
                  style={{ background: '#000', color: '#fff' }} data-testid="new-domain-renew">
            {busy === 'renew' && <Loader2 size={14} className="animate-spin" />}
            {req.yearly ? t('domain.renewFor', 'Renew for a year, ${{p}}', { p: money(req.yearly) }) : t('domain.renew', 'Renew for a year')}
          </button>
        )}
        {left < -30 && <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('domain.restore', 'It expired too long ago to renew here. Write to us and we will restore it.')}</p>}
      </div>
    );
  }
  if (req) {
    return (
      <p className="flex items-start gap-2 font-semibold" style={{ color: '#2E7D4F' }} data-testid="new-domain-requested">
        <CheckCircle2 size={16} className="shrink-0 mt-0.5" /> {t('domain.requested', "We're registering {{d}} for you and will connect it to your page, usually within a day.", { d: req.domain })}
      </p>
    );
  }
  return (
    <div className="space-y-2" data-testid="new-domain">
      <p className="font-semibold">{t('domain.getTitle', 'Get a new address')}</p>
      <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>
        {t('domain.getBody', "Search for a free address. We register it in your business's name and connect it to your page. Nothing for you to set up.")}
      </p>
      <form onSubmit={search} className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} dir="ltr" placeholder="mybakery" autoCapitalize="none" autoComplete="off"
               className={`${box} flex-1 min-w-[10rem]`} style={boxStyle} aria-label={t('domain.getTitle', 'Get a new address')} data-testid="new-domain-input" />
        <button type="submit" disabled={!!busy || q.trim().length < 2}
                className="px-4 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="new-domain-search">
          {busy === 'search' ? <Loader2 size={14} className="animate-spin" /> : t('domain.search', 'Search')}
        </button>
      </form>
      {pick && <AddressPreview business={business} domain={pick} />}
      {res && (
        <ul className="divide-y rounded-lg border" style={{ borderColor: 'var(--brand-border)' }} data-testid="new-domain-results">
          {res.map((r) => (
            <li key={r.domain} className="flex items-center justify-between gap-2 px-3 py-2 min-h-[52px]"
                style={r.domain === pick ? { background: '#F9FAFB' } : undefined}>
              <button type="button" className="min-w-0 text-start flex-1" disabled={!r.available} onClick={() => setPick(r.domain)}
                      aria-pressed={r.domain === pick} data-testid="new-domain-preview-pick">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold truncate" dir="ltr" style={{ color: r.available ? 'var(--ink)' : 'var(--brand-muted)' }}>{r.domain}</span>
                  {r.available && r.domain.endsWith(LOCAL) && (
                    <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ background: 'rgba(36,175,235,.33)', color: 'var(--ink)' }} data-testid="new-domain-local">
                      {t('domain.local', 'Local favourite')}
                    </span>
                  )}
                </span>
                {r.available && r.first_year != null && (
                  <span className="block text-xs" style={{ color: 'var(--brand-muted)' }}>
                    {r.yearly == null || r.yearly === r.first_year
                      ? t('domain.priceSame', '${{p}} a year', { p: money(r.first_year) })
                      : t('domain.price', '${{f}} the first year, then ${{p}} a year', { f: money(r.first_year), p: money(r.yearly) })}
                  </span>
                )}
              </button>
              {r.available ? (
                <button type="button" onClick={() => { setBuying(r.domain); setPick(r.domain); }} disabled={!!busy}
                        className="px-4 min-h-[44px] rounded-full border text-sm font-semibold shrink-0 disabled:opacity-50" style={boxStyle} data-testid="new-domain-choose">
                  {t('domain.buy', 'Buy')}
                </button>
              ) : <span className="text-xs shrink-0" style={{ color: 'var(--brand-muted)' }}>{t('domain.taken', 'Taken')}</span>}
            </li>
          ))}
        </ul>
      )}
      {buying && (
        <form ref={formRef} onSubmit={(e) => { e.preventDefault(); choose(buying); }} className="rounded-xl border p-3 space-y-3" style={{ borderColor: 'var(--brand-border)' }} data-testid="new-domain-contact">
          <p className="font-semibold"><span dir="ltr">{buying}</span>: {t('domain.whoTitle', 'whose name is it registered in?')}</p>
          <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('domain.whoBody', 'The registry keeps these details for the owner of the address. Write them in English letters.')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('domain.f.name', 'Full name')}
              <input value={ct.name} onChange={(e) => setCt({ ...ct, name: e.target.value })} dir="ltr" required
                     className="mt-1 block w-full px-3 min-h-[44px] rounded-lg border bg-white text-sm font-normal" style={boxStyle} data-testid="new-domain-f-name" />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('domain.f.company', 'Business name (optional)')}
              <input value={ct.company} onChange={(e) => setCt({ ...ct, company: e.target.value })} dir="ltr"
                     className="mt-1 block w-full px-3 min-h-[44px] rounded-lg border bg-white text-sm font-normal" style={boxStyle} data-testid="new-domain-f-company" />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('domain.f.street', 'Street and house number')}
              <input value={ct.street} onChange={(e) => setCt({ ...ct, street: e.target.value })} dir="ltr" required
                     className="mt-1 block w-full px-3 min-h-[44px] rounded-lg border bg-white text-sm font-normal" style={boxStyle} data-testid="new-domain-f-street" />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('domain.f.city', 'City')}
              <input value={ct.city} onChange={(e) => setCt({ ...ct, city: e.target.value })} dir="ltr" required
                     className="mt-1 block w-full px-3 min-h-[44px] rounded-lg border bg-white text-sm font-normal" style={boxStyle} data-testid="new-domain-f-city" />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('domain.f.zipcode', 'Postcode')}
              <input value={ct.zipcode} onChange={(e) => setCt({ ...ct, zipcode: e.target.value })} dir="ltr" required
                     className="mt-1 block w-full px-3 min-h-[44px] rounded-lg border bg-white text-sm font-normal" style={boxStyle} data-testid="new-domain-f-zipcode" />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('domain.f.country', 'Country')}
              <select value={ct.country} onChange={(e) => setCt({ ...ct, country: e.target.value })}
                      className="mt-1 block w-full px-3 min-h-[44px] rounded-lg border bg-white text-sm font-normal" style={boxStyle} data-testid="new-domain-f-country">
                <option value="IL">{t('domain.f.israel', 'Israel')}</option>
                <option value="US">{t('domain.f.us', 'United States')}</option>
              </select>
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('domain.f.phone', 'Phone')}
              <input value={ct.phone} onChange={(e) => setCt({ ...ct, phone: e.target.value })} dir="ltr" required type="tel"
                     className="mt-1 block w-full px-3 min-h-[44px] rounded-lg border bg-white text-sm font-normal" style={boxStyle} data-testid="new-domain-f-phone" />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('domain.f.email', 'Email')}
              <input value={ct.email} onChange={(e) => setCt({ ...ct, email: e.target.value })} dir="ltr" required type="email"
                     className="mt-1 block w-full px-3 min-h-[44px] rounded-lg border bg-white text-sm font-normal" style={boxStyle} data-testid="new-domain-f-email" />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={!!busy} className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50"
                    style={{ background: '#000', color: '#fff' }} data-testid="new-domain-pay">
              {busy === buying && <Loader2 size={14} className="animate-spin" />} {t('domain.toPayPal', 'Continue to payment')}
            </button>
            <button type="button" onClick={() => setBuying(null)} className="px-4 min-h-[44px] rounded-full text-sm font-semibold" style={{ color: 'var(--brand-muted)' }}>
              {t('domain.cancel', 'Cancel')}
            </button>
          </div>
        </form>
      )}
      {res && <p className="text-xs" style={{ color: 'var(--brand-muted)' }} data-testid="new-domain-pay-note">{t('domain.payNote', 'You pay the first year now with PayPal or a card. No refunds once an address is registered.')}</p>}
    </div>
  );
}

export default function OwnDomainField({ business, API, token, defaultOpen = false }) {
  const { t } = useTranslation();
  const auth = { headers: { Authorization: `Bearer ${token}` } };
  const url = `${API}/marketplace/businesses/${business.id}/custom-domain`;
  const [d, setD] = useState(null);
  // `?domain=1` (the offer after upgrading to Pro) opens this and searches at once.
  const [fromLink] = useState(() => new URLSearchParams(window.location.search).get('domain') === '1');
  const [open, setOpen] = useState(fromLink || defaultOpen);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState('');
  const ref = React.useRef(null);

  useEffect(() => {
    axios.get(url, auth).then(({ data }) => { setD(data); if (data.domain) { setOpen(true); setValue(data.domain); } }).catch(() => setD(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, token]);
  useEffect(() => { if (fromLink && d) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [fromLink, d]);
  if (d === false) return null;

  const run = async (kind, fn) => {
    setBusy(kind);
    try { setD((await fn()).data); } catch (e) { toast.error(apiErrorMessage(e, t('auto.failed', 'Could not save. Try again.'))); } finally { setBusy(''); }
  };
  const save = () => run('save', () => axios.put(url, { domain: value }, auth));
  const check = () => run('check', () => axios.post(`${url}/check`, null, auth));
  const remove = () => run('remove', async () => { await axios.delete(url, auth); setValue(''); return { data: { domain: null, records: [] } }; });
  const copy = async (s) => { try { await navigator.clipboard.writeText(s); toast.success(t('referrals.copied', 'Copied')); } catch { /* blocked */ } };

  const status = d && d.domain ? d.status : null;
  return (
    <div ref={ref} className="rounded-xl border" style={{ borderColor: 'var(--brand-border)' }} data-testid="own-domain">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center justify-between gap-2 px-3 min-h-[44px] text-start">
        <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--ink)' }}>
          <Globe size={15} aria-hidden="true" /> {t('domain.title', 'Use your own domain')}
          {status === 'live' && <span className="text-xs font-normal" style={{ color: '#2E7D4F' }}>{d.domain}</span>}
        </span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-3 text-sm" style={{ color: 'var(--ink)' }}>
          {d === null ? <Loader2 size={15} className="animate-spin" /> : (
            <>
              {!d.domain && <NewDomain business={business} API={API} auth={auth} auto={fromLink || defaultOpen} />}
              {!d.domain && <p className="font-semibold pt-1">{t('domain.ownOne', 'Already own an address?')}</p>}
              <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>
                {t('domain.body', 'If you own a web address, your page can open on it. Use the www form, like www.mybakery.co.il. You add two records where you bought the address; we do the rest.')}
              </p>
              <div className="flex flex-wrap gap-2">
                <input value={value} onChange={(e) => setValue(e.target.value)} dir="ltr" placeholder="www.mybakery.co.il" autoCapitalize="none" autoComplete="off"
                       className={`${box} flex-1 min-w-[12rem]`} style={boxStyle} aria-label={t('domain.label', 'Your domain')} data-testid="own-domain-input" />
                <button type="button" onClick={save} disabled={!!busy || !value.trim() || value.trim().toLowerCase() === d.domain}
                        className="px-4 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="own-domain-save">
                  {busy === 'save' ? <Loader2 size={14} className="animate-spin" /> : t('domain.save', 'Save')}
                </button>
              </div>

              {status === 'live' && (
                <p className="flex items-center gap-2 font-semibold" style={{ color: '#2E7D4F' }} data-testid="own-domain-live">
                  <CheckCircle2 size={16} /> {t('domain.live', 'Live: your page opens at {{d}}', { d: d.domain })}
                </p>
              )}
              {status === 'setting_up' && (
                <p data-testid="own-domain-setting-up">{t('domain.settingUp', 'We are connecting {{d}} on our side. The two records to add will show here, usually within a day.', { d: d.domain })}</p>
              )}
              {status !== 'live' && d.records && d.records.length > 0 && (
                <div data-testid="own-domain-records">
                  <p className="font-semibold">{t('domain.addRecords', 'Add these two records where you bought the address (the DNS settings):')}</p>
                  <ul className="mt-2 space-y-2">
                    {d.records.map((r) => (
                      <li key={`${r.type}-${r.name}`} className="rounded-lg p-2 text-xs grid gap-1" style={{ background: '#F9FAFB' }} dir="ltr">
                        <span><b>{t('domain.type', 'Type')}:</b> {r.type} {r.ok ? '✓' : ''}</span>
                        <span><b>{t('domain.name', 'Name')}:</b> {r.name}</span>
                        <span className="flex items-center gap-2 min-w-0"><b>{t('domain.value', 'Value')}:</b> <span className="truncate">{r.value}</span>
                          <button type="button" onClick={() => copy(r.value)} className="grid place-content-center w-9 h-9 shrink-0" aria-label={t('referrals.copy', 'Copy')}><Copy size={13} /></button>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs mt-2" style={{ color: 'var(--brand-muted)' }}>{t('domain.wait', 'Changes can take up to a few hours to reach everyone. Then press Check.')}</p>
                </div>
              )}
              {status !== 'live' && d.records && d.records.length > 0 && <SellerHelp />}
              {d.domain && status !== 'live' && <BeforeSwitch business={business} domain={d.domain} API={API} auth={auth} />}
              {d.domain && (
                <div className="flex flex-wrap gap-2">
                  {status !== 'live' && (
                    <button type="button" onClick={check} disabled={!!busy} className="px-4 min-h-[44px] rounded-full border text-sm font-semibold disabled:opacity-50" style={boxStyle} data-testid="own-domain-check">
                      {busy === 'check' ? <Loader2 size={14} className="animate-spin" /> : t('domain.check', 'Check now')}
                    </button>
                  )}
                  <button type="button" onClick={remove} disabled={!!busy} className="px-3 min-h-[44px] text-sm underline" style={{ color: 'var(--brand-muted)' }} data-testid="own-domain-remove">
                    {t('domain.remove', 'Stop using this address')}
                  </button>
                </div>
              )}
              {d.checked_at && status !== 'live' && (
                <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('domain.notYet', 'Not reaching your page yet. Check again after the records are in.')}</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
