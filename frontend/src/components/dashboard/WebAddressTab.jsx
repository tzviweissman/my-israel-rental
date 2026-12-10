/**
 * Dashboard → Web address: get a new address or connect one, for the business
 * chosen in My page and services (Tzvi, 10 Dec 2026: it was hidden inside
 * "Details and opening hours").
 */
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { PageLoading, LoadFailed } from '../common/LoadState';
import OwnDomainField from './OwnDomainField';
import { BIZ_KEY, pickSaved } from './MyBusinessesTab';

export default function WebAddressTab({ API, token }) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState(false);
  const [selId, setSelId] = useState(params.get('biz'));

  useEffect(() => {
    axios.get(`${API}/marketplace/businesses`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => setItems(data)).catch(() => setErr(true));
  }, [API, token]);

  if (err) return <LoadFailed onRetry={() => window.location.reload()} />;
  if (!items) return <PageLoading className="py-16" />;
  if (!items.length) return <p className="text-sm" style={{ color: 'var(--brand-muted)' }}>{t('businesses.empty', 'No businesses yet. Add one to start listing.')}</p>;
  const b = pickSaved(items, selId);
  const pick = (id) => { setSelId(id); try { localStorage.setItem(BIZ_KEY, id); } catch { /* private mode */ } };

  return (
    <div className="max-w-2xl space-y-4" data-testid="web-address-tab">
      <h1 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: 'var(--font-head)', color: 'var(--ink)' }}>{t('dashboard.webAddress', 'Web address')}</h1>
      {items.length > 1 && (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span style={{ color: 'var(--brand-muted)' }}>{t('dashboard.webAddressFor', 'For')}</span>
          <select value={b.id} onChange={(e) => pick(e.target.value)} className="px-3 min-h-[44px] rounded-lg border bg-white font-semibold"
            style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid="web-address-business">
            {items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
      )}
      <OwnDomainField key={b.id} business={b} API={API} token={token} defaultOpen />
    </div>
  );
}
