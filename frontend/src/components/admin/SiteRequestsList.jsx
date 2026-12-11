/** Website orders owners sent from their dashboard (routes/marketplace/site_requests.py). Hidden while there are none. */
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { API } from '../../App';
import { formatDate } from '../../utils/formatDate';
import { apiErrorMessage } from '../../utils/apiError';
import { money } from '../dashboard/SitePay';

/** The price an owner pays for their website (Tzvi, 8 Dec 2026). Set here; the owner pays it on their dashboard card. */
function Price({ r, token, onSaved }) {
  const { t, i18n } = useTranslation();
  const [amount, setAmount] = useState(r.quote?.amount ?? '');
  const [currency, setCurrency] = useState(r.quote?.currency || 'ILS');
  const [draft, setDraft] = useState(r.quote?.draft_url || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (r.payment) {
    return (
      <p className="mt-2 font-semibold" style={{ color: 'var(--success)' }} data-testid="admin-site-paid">
        {t('siteRequest.admin.paid', 'Paid {{price}} on {{date}}', { price: money(r.payment, i18n.language), date: formatDate(r.payment.paid_at) })}
        <span className="font-normal text-gray-500" dir="ltr"> · #{r.payment.transaction_id}</span>
      </p>
    );
  }
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await axios.post(`${API}/marketplace/site-requests/${r.business_id}/quote`, { amount: Number(amount), currency, draft_url: draft.trim() },
        { headers: { Authorization: `Bearer ${token}` } });
      onSaved({ ...r, ...data });
    } catch (err) {
      setError(apiErrorMessage(err, t('siteRequest.admin.priceFailed', 'Could not save the price.')));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={save} className="mt-2 flex flex-wrap items-center gap-2" data-testid="admin-site-price">
      <span className="text-gray-600">{r.quote ? t('siteRequest.admin.priced', 'Price sent, not paid yet:') : t('siteRequest.admin.setPrice', 'Price:')}</span>
      <input type="number" min="1" step="1" required value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr"
        aria-label={t('siteRequest.admin.amount', 'Amount')} className="w-28 px-2 py-1 rounded-lg border text-base sm:text-sm" style={{ borderColor: 'var(--brand-border)' }} />
      <input type="url" required value={draft} onChange={(e) => setDraft(e.target.value)} dir="ltr" placeholder="https://…"
        aria-label={t('siteRequest.admin.draft', 'Link to their draft website')} title={t('siteRequest.admin.draft', 'Link to their draft website')}
        className="flex-1 min-w-[12rem] px-2 py-1 rounded-lg border text-base sm:text-sm" style={{ borderColor: 'var(--brand-border)' }} />
      <select value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label={t('siteRequest.admin.currency', 'Currency')}
        className="px-2 py-1 rounded-lg border text-base sm:text-sm" style={{ borderColor: 'var(--brand-border)' }}>
        <option value="ILS">₪ ILS</option>
        <option value="USD">$ USD</option>
      </select>
      <button type="submit" disabled={busy} className="px-3 py-1 rounded-lg text-sm font-semibold min-h-[36px] disabled:opacity-60"
        style={{ background: 'var(--action)', color: 'var(--action-ink)' }}>
        {r.quote ? t('siteRequest.admin.updatePrice', 'Update price') : t('siteRequest.admin.sendPrice', 'Send price')}
      </button>
      {error && <span role="alert" style={{ color: 'var(--error-text)' }}>{error}</span>}
    </form>
  );
}

export default function SiteRequestsList({ token }) {
  const { t } = useTranslation();
  const [rows, setRows] = useState([]);

  useEffect(() => {
    if (!token) return;
    axios.get(`${API}/marketplace/site-requests`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => setRows(data || [])).catch(() => setRows([]));
  }, [token]);

  if (!rows.length) return null;
  return (
    <section className="rounded-2xl border p-4 sm:p-5 mb-8" style={{ background: 'var(--surface)', borderColor: 'var(--brand-border)' }} data-testid="admin-site-requests">
      <h2 className="flex items-center gap-2 text-lg font-semibold" style={{ fontFamily: 'var(--font-head)', color: 'var(--ink)' }}>
        <Globe size={18} aria-hidden="true" style={{ color: 'var(--gold)' }} />
        {t('siteRequest.admin.title', 'Website requests')} ({rows.length})
      </h2>
      <ul className="mt-3 divide-y divide-[var(--brand-border)] text-sm">
        {rows.map((r) => {
          const phone = r.owner?.whatsapp_number || r.owner?.phone;
          return (
            <li key={r.business_id} className="py-3 min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <a href={`/business/${r.slug || r.business_id}`} className="font-semibold underline" dir="auto">{r.business_name}</a>
                <span className="text-gray-500">{formatDate(r.updated_at)}</span>
              </div>
              <p className="text-gray-600 mt-1" dir="auto">
                {(r.wants || []).map((w) => t(`siteRequest.want.${w}`, w)).join(', ') || t('siteRequest.admin.noWants', 'Nothing chosen')}
              </p>
              {(r.links || []).map((l) => (
                <p key={l} className="mt-1 break-all"><a href={l} target="_blank" rel="noopener noreferrer" className="underline" dir="ltr">{l}</a></p>
              ))}
              {(r.pictures || []).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {r.pictures.map((u) => (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer">
                      <img src={u} alt="" className="w-16 h-16 object-cover rounded-lg border" style={{ borderColor: 'var(--brand-border)' }} />
                    </a>
                  ))}
                </div>
              )}
              {r.note && <p className="mt-1 whitespace-pre-line" dir="auto">{r.note}</p>}
              <p className="mt-1 text-gray-500" dir="auto">
                {[r.owner?.name, r.owner?.email].filter(Boolean).join(' · ')}
                {phone && <> · <a href={`https://wa.me/${String(phone).replace(/\D/g, '').replace(/^0/, '972')}`} target="_blank" rel="noopener noreferrer" className="underline" dir="ltr">{phone}</a></>}
              </p>
              <Price r={r} token={token} onSaved={(n) => setRows((rs) => rs.map((x) => (x.business_id === n.business_id ? n : x)))} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
