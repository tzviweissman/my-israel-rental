/**
 * Super Admin → Site results: which hand-built business sites turn visitors into customers, and which parts of a
 * site go with more of them (Tzvi, 6 Dec 2026: "we can use the data to learn and keep making better and better
 * sites"). Reads GET /admin/site-results (routes/admin/site_results.py); the parts each site is built from come from
 * the parts library (scripts/parts.mjs), refreshed weekly. A "tap" here is a WhatsApp, phone, email or order tap.
 */
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { API } from '../../App';

const BORDER = 'var(--brand-border)';
const fmt = (n) => (n == null ? '-' : String(n));

function Card({ title, hint, children, testid }) {
  return (
    <section className="bg-white rounded-xl border p-4 sm:p-5" style={{ borderColor: BORDER }} data-testid={testid}>
      <h2 className="text-lg font-semibold" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{title}</h2>
      {hint && <p className="text-sm mt-1 mb-3" style={{ color: 'var(--brand-muted)' }}>{hint}</p>}
      {children}
    </section>
  );
}

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-start" style={{ color: 'var(--brand-muted)' }}>
            {head.map((h, i) => <th key={i} className={`py-2 pe-3 font-medium whitespace-nowrap ${i ? 'text-end' : 'text-start'}`}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, j) => (
            <tr key={j} className="border-t" style={{ borderColor: BORDER, color: 'var(--ink)' }}>
              {r.map((c, i) => <td key={i} className={`py-2 pe-3 ${i ? 'text-end whitespace-nowrap' : 'text-start min-w-[11rem]'}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Few = ({ t }) => (
  <span className="ms-1 text-[11px] px-1.5 py-0.5 rounded whitespace-nowrap" style={{ background: 'var(--surface-muted, #F9FAFB)', color: 'var(--brand-muted)' }}>
    {t('admin.siteResults.few', 'few visitors')}
  </span>
);

export default function SiteResultsTab({ token }) {
  const { t, i18n } = useTranslation();
  // before and after read in the page's direction: in Hebrew the arrow points left, toward the newer number
  const toward = i18n.dir() === 'rtl' ? '←' : '→';
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setD(null); setFailed(false);
    axios.get(`${API}/admin/site-results`, { params: { days }, headers: { Authorization: `Bearer ${token}` } })
      .then((r) => live && setD(r.data)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [days, token]);

  const picker = (
    <div className="flex gap-2" role="group" aria-label={t('admin.siteResults.range', 'Time range')}>
      {[30, 90, 365].map((n) => (
        <button key={n} type="button" onClick={() => setDays(n)} aria-pressed={days === n}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${days === n ? 'bg-black text-white border-black' : 'bg-white'}`}
          style={days === n ? undefined : { borderColor: BORDER, color: 'var(--ink)' }}>
          {n === 365 ? t('admin.siteResults.year', 'Year') : t('admin.siteResults.days', '{{n}} days', { n })}
        </button>
      ))}
    </div>
  );

  if (failed) return <p className="text-sm" style={{ color: 'var(--ink)' }}>{t('admin.siteResults.failed', 'Could not load the site results.')}</p>;
  if (!d) return <div className="flex justify-center py-16"><Loader2 className="animate-spin" /></div>;

  const avg = d.total.acts_per100;
  const f = d.funnel;
  const steps = [
    [t('admin.siteResults.fVisitors', 'Visitors'), f.visitors],
    [t('admin.siteResults.fShop', 'Shop or order page opened'), f.shop_views],
    [t('admin.siteResults.fOrderTaps', 'Order buttons tapped'), f.order_taps],
    [t('admin.siteResults.fOrders', 'Orders sent'), f.orders],
  ];
  const change = (c) => {
    if (!c) return '-';
    const b = c.before.per100, a = c.after.per100;
    const up = a != null && b != null && a > b;
    return (
      <span title={t('admin.siteResults.changeTip', '{{days}} days before and after {{date}}', { days: c.days, date: c.changed })}>
        {c.changed}: {fmt(b)} {toward} <b style={{ color: up ? 'var(--success)' : 'var(--ink)' }}>{fmt(a)}</b>
      </span>
    );
  };

  return (
    <div className="space-y-5" data-testid="site-results">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm max-w-2xl" style={{ color: 'var(--brand-muted)' }}>
          {t('admin.siteResults.intro', 'Our hand-built business sites: how many visitors tap to contact or order, which sites do best, and which parts go with more taps. Taps per 100 visitors can pass 100, since one person can tap more than once.')}
        </p>
        {picker}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" data-testid="site-results-totals">
        {[[t('admin.siteResults.sites', 'Sites'), d.total.sites], [t('admin.siteResults.visitors', 'Visitors'), d.total.visitors],
          [t('admin.siteResults.tapsPer100', 'Taps per 100 visitors'), fmt(d.total.acts_per100)], [t('admin.siteResults.ordersPer100', 'Orders per 100 visitors'), fmt(d.total.orders_per100)]]
          .map(([k, v]) => (
            <div key={k} className="bg-white rounded-xl border p-3" style={{ borderColor: BORDER }}>
              <div className="text-xs" style={{ color: 'var(--brand-muted)' }}>{k}</div>
              <div className="text-2xl font-semibold" style={{ color: 'var(--ink)' }}>{v}</div>
            </div>
          ))}
      </div>

      <Card title={t('admin.siteResults.funnelTitle', 'From visit to order')} testid="site-results-funnel"
        hint={t('admin.siteResults.funnelHint', 'All sites together. A big drop between two steps shows where people give up.')}>
        <div className="space-y-2">
          {steps.map(([k, n]) => (
            <div key={k}>
              <div className="flex justify-between text-sm" style={{ color: 'var(--ink)' }}><span>{k}</span><b>{n}</b></div>
              <div className="h-2 rounded" style={{ background: 'var(--surface-muted, #F9FAFB)' }}>
                <div className="h-2 rounded" style={{ width: `${f.visitors ? Math.max(1, (100 * n) / f.visitors) : 0}%`, background: 'var(--gold, #167AB8)' }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title={t('admin.siteResults.sitesTitle', 'Sites, best first')} testid="site-results-sites"
        hint={t('admin.siteResults.sitesHint', 'Sites with 20 or more visitors first. "Last change" is taps per 100 visitors in the same number of days before and after the newest publish that can be judged.')}>
        <Table
          head={[t('admin.siteResults.site', 'Site'), t('admin.siteResults.visitors', 'Visitors'), t('admin.siteResults.contact', 'Contact taps'),
            t('admin.siteResults.orderTaps', 'Order taps'), t('admin.siteResults.orders', 'Orders'), t('admin.siteResults.tapsPer100', 'Taps per 100 visitors'),
            t('admin.siteResults.judges', 'Judges'), t('admin.siteResults.lastChange', 'Last change')]}
          rows={d.sites.map((s) => [
            <span>
              <a href={`/business/${s.slug}`} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: 'var(--ink)' }}>{s.name}</a>
              {s.few && <Few t={t} />}
            </span>,
            s.visitors, s.contact, s.order_taps, s.orders, <b>{fmt(s.acts_per100)}</b>, fmt(s.rating), change(s.change)])}
        />
      </Card>

      <Card title={t('admin.siteResults.partsTitle', 'What goes with more taps')} testid="site-results-parts"
        hint={t('admin.siteResults.partsHint', 'Each part over every site built with it, beside all sites together ({{avg}} taps per 100 visitors). A hint, not proof: each site is a different business. "Taps in it" counts taps inside that part itself, counted from 6 Dec 2026. "Reached" is the share of page views that scrolled to it, counted from 7 Dec 2026.', { avg: fmt(avg) })}>
        <Table
          head={[t('admin.siteResults.part', 'Part'), t('admin.siteResults.sites', 'Sites'), t('admin.siteResults.visitors', 'Visitors'),
            t('admin.siteResults.tapsPer100', 'Taps per 100 visitors'), t('admin.siteResults.ordersPer100', 'Orders per 100 visitors'), t('admin.siteResults.tapsIn', 'Taps in it'), t('admin.siteResults.reached', 'Reached')]}
          rows={d.parts.map((p) => [
            <span>{p.name}{p.few && <Few t={t} />}</span>, p.sites, p.visitors,
            <b style={{ color: avg != null && p.acts_per100 > avg ? 'var(--success)' : 'var(--ink)' }}>{fmt(p.acts_per100)}</b>,
            fmt(p.orders_per100), p.taps_in_it || '-', p.reach == null ? '-' : `${fmt(p.reach)}%`])}
        />
      </Card>

      {d.tests?.length > 0 && (
        <Card title={t('admin.siteResults.testsTitle', 'Site tests')} testid="site-results-tests"
          hint={t('admin.siteResults.testsHint', 'Half the visitors see version A of a part, half see B. A winner is named only when each version has {{n}} visitors and the gap is too big to be chance. A and B show tappers per 100 visitors · visitors.', { n: d.ab_min })}>
          <Table
            head={[t('admin.siteResults.site', 'Site'), t('admin.siteResults.result', 'Result'), 'A', 'B']}
            rows={[...(d.pooled_tests || []).map((x) => ({ ...x, name: t('admin.siteResults.pooled', '{{n}} sites together', { n: x.sites.length }) })), ...d.tests].map((x) => [
              <span>{x.name}<span className="block text-xs" style={{ color: 'var(--brand-muted)' }}>{t('admin.siteResults.test', 'Test')}: {x.test}</span></span>,
              <b style={{ color: x.verdict === 'a' || x.verdict === 'b' ? 'var(--success)' : 'var(--ink)' }}>
                {t(`admin.siteResults.verdict_${x.verdict}`, { early: 'Too early', tie: 'No clear winner', a: 'A wins', b: 'B wins' }[x.verdict])}
              </b>,
              ...['a', 'b'].map((k) => <span key={k}><b>{fmt(x[k].per100)}</b> · {x[k].visitors}</span>)])}
          />
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {[['sources', t('admin.siteResults.sourcesTitle', 'Where visitors came from')], ['devices', t('admin.siteResults.devicesTitle', 'Phone or laptop')]].map(([k, title]) => (
          <Card key={k} title={title} testid={`site-results-${k}`}>
            <Table head={['', t('admin.siteResults.visitors', 'Visitors'), t('admin.siteResults.taps', 'Taps'), t('admin.siteResults.per100', 'Per 100')]}
              rows={d[k].slice(0, 10).map((r) => [t(`visits.${k === 'sources' ? 'source' : 'device'}_${r.key}`, r.key), r.visits, r.acts, fmt(r.per100)])} />
          </Card>
        ))}
      </div>
      <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>
        {t('admin.siteResults.foot', 'Which parts each site is built from comes from the parts library, refreshed every Sunday and when a site is published.')}
      </p>
    </div>
  );
}
