/** Website orders owners sent from their dashboard (routes/marketplace/site_requests.py). Hidden while there are none. */
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { API } from '../../App';
import { formatDate } from '../../utils/formatDate';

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
            </li>
          );
        })}
      </ul>
    </section>
  );
}
