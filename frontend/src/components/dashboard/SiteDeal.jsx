/**
 * "Advertise a special deal" on a designed site (Tzvi, 29 Nov 2026). A headline, a line more, which item (or the whole
 * shop), a discount code and a last day, all but the headline optional. Saved on the business (businesses.py SiteDeal)
 * and shown as a card on every page of the site (public/pages/mir-deal.js) until its last day. It names no price of
 * its own: the item's price is the listing's, a saving comes from lowering it there or from a code, so the deal never
 * promises what the order will not charge.
 */
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { toast } from 'sonner';

const box = 'w-full px-3 py-2 rounded-lg border text-sm bg-white min-h-[44px]';
const boxStyle = { borderColor: 'var(--brand-border)', color: 'var(--ink)' };

export default function SiteDeal({ API, auth, business, onSaved }) {
  const { t } = useTranslation();
  const start = business.deal || {};
  const [d, setD] = useState({ title: start.title || '', text: start.text || '', product_id: start.product_id || '', code: start.code || '', ends_on: start.ends_on || '' });
  const [products, setProducts] = useState([]);
  const [codes, setCodes] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    axios.get(`${API}/marketplace/business/${business.slug}/page-edits`).then(({ data }) => setProducts(data.products || [])).catch(() => {});
    axios.get(`${API}/marketplace/businesses/${business.id}/discount-codes`, auth).then(({ data }) => setCodes((Array.isArray(data) ? data : data.codes || []).filter((c) => c.active !== false))).catch(() => {});
  }, [API, business.id, business.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const put = async (deal) => {
    setBusy(true);
    try {
      await axios.patch(`${API}/marketplace/businesses/${business.id}`, { deal }, auth);
      toast.success(deal ? t('siteDeal.saved', 'Your deal is on your site') : t('siteDeal.removed', 'The deal is off your site'));
      if (onSaved) onSaved();
    } catch (err) {
      toast.error(err?.response?.data?.detail || t('siteDeal.failed', 'Could not save. Try again.'));
    } finally { setBusy(false); }
  };
  const save = (e) => {
    e.preventDefault();
    if (!d.title.trim()) return;
    put({ title: d.title.trim(), text: d.text.trim() || null, product_id: d.product_id || null, code: d.code || null, ends_on: d.ends_on || null });
  };
  return (
    <form onSubmit={save} className="mt-2 space-y-2" data-testid={`site-deal-${business.id}`}>
      <label className="block text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
        {t('siteDeal.title', 'The deal, in a few words')}
        <input className={`${box} mt-1`} style={boxStyle} maxLength={60} dir="auto" required value={d.title} onChange={set('title')}
               placeholder={t('siteDeal.titlePlaceholder', 'A dozen doughnuts, 10% off')} data-testid="site-deal-title" />
      </label>
      <label className="block text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
        {t('siteDeal.text', 'A line more (optional)')}
        <input className={`${box} mt-1`} style={boxStyle} maxLength={140} dir="auto" value={d.text} onChange={set('text')}
               placeholder={t('siteDeal.textPlaceholder', 'This week only, while they last')} data-testid="site-deal-text" />
      </label>
      {products.length > 0 && (
        <label className="block text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
          {t('siteDeal.product', 'Which item (optional)')}
          <select className={`${box} mt-1`} style={boxStyle} value={d.product_id} onChange={set('product_id')} data-testid="site-deal-product">
            <option value="">{t('siteDeal.anyProduct', 'No one item, the whole shop')}</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span className="block font-normal mt-1">{t('siteDeal.priceHint', 'The price shown is the item\'s price in your listing. To lower it, change it there.')}</span>
        </label>
      )}
      {codes.length > 0 && (
        <label className="block text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
          {t('siteDeal.code', 'A discount code to show (optional)')}
          <select className={`${box} mt-1`} style={boxStyle} value={d.code} onChange={set('code')} data-testid="site-deal-code">
            <option value="">{t('siteDeal.noCode', 'No code')}</option>
            {codes.map((c) => <option key={c.id || c.code} value={c.code}>{c.code}</option>)}
          </select>
        </label>
      )}
      <label className="block text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
        {t('siteDeal.ends', 'Last day (optional)')}
        <input type="date" className={`${box} mt-1`} style={boxStyle} value={d.ends_on} onChange={set('ends_on')} data-testid="site-deal-ends" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || !d.title.trim()} className="min-h-[44px] px-4 rounded-full bg-black text-white text-sm font-semibold disabled:opacity-50" data-testid="site-deal-save">
          {t('siteDeal.save', 'Put it on my site')}
        </button>
        {start.title && (
          <button type="button" disabled={busy} onClick={() => put(null)} className="min-h-[44px] px-4 rounded-full border text-sm font-semibold" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid="site-deal-remove">
            {t('siteDeal.remove', 'Take it off')}
          </button>
        )}
      </div>
    </form>
  );
}
