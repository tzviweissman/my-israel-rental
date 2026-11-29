/**
 * Pause orders for a holiday (Tzvi, 6 Nov 2026). The switch saves at once;
 * dates and a line for customers are optional. With a last day, orders come
 * back by themselves the day after. Backend: orders.py pause_of.
 * The owner says when orders OPEN again, as she would say it ("not until Sunday"; Tzvi, 29 Nov 2026, Cakes by Tova):
 * one tap on a day of the week, or a date. It is kept as the last closed day (until = that day minus one).
 */
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { toast } from 'sonner';

const box = 'w-full px-3 py-2 rounded-lg border text-sm bg-white min-h-[44px]';
const boxStyle = { borderColor: 'var(--brand-border)', color: 'var(--ink)' };

export default function PauseOrders({ API, auth, businessId, onChanged }) {
  const { t, i18n } = useTranslation();
  const [d, setD] = useState(null);
  const [state, setState] = useState(null);
  const url = `${API}/marketplace/businesses/${businessId}/orders/pause`;
  const take = (data) => {
    setD({ on: !!data.on, from: data.from || '', until: data.until || '', note: data.note || '' });
    setState(data.state || null);
  };
  useEffect(() => { axios.get(url, auth).then(({ data }) => take(data)).catch(() => setD(null)); }, [url, auth]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null;

  const save = async (next) => {
    try {
      const { data } = await axios.put(url, { on: next.on, from: next.from || null, until: next.until || null, note: next.note || null }, auth);
      take(data);
      if (onChanged) onChanged();
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.detail || t('pauseOrders.failed', 'Could not save. Try again.'));
      return false;
    }
  };
  const flip = () => { const next = { ...d, on: !d.on }; setD(next); save(next).then((ok) => { if (!ok) setD(d); }); };
  const nice = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(i18n.language?.startsWith('he') ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long' });
  const bad = d.from && d.until && d.until < d.from;
  const iso = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  const shift = (s, n) => { const dt = new Date(`${s}T12:00:00`); dt.setDate(dt.getDate() + n); return iso(dt); };
  const reopen = d.until ? shift(d.until, 1) : '';
  // the next such day after today (Sunday on a Sunday is next week's)
  const nextDay = (wd) => { const dt = new Date(); dt.setHours(12); do dt.setDate(dt.getDate() + 1); while (dt.getDay() !== wd); return iso(dt); };
  const openOn = (day) => { const next = { ...d, until: day ? shift(day, -1) : '' }; setD(next); save(next).then((ok) => { if (ok) toast.success(t('pauseOrders.saved', 'Saved')); }); };
  const he = i18n.language?.startsWith('he');
  const dayName = (wd) => new Date(2026, 10, 29 + wd, 12).toLocaleDateString(he ? 'he-IL' : 'en-GB', { weekday: 'long' });

  let status = null;
  if (state?.active) status = state.back_on ? t('pauseOrders.activeUntil', 'Customers cannot order now. Orders come back on {{date}}.', { date: nice(state.back_on) }) : t('pauseOrders.active', 'Customers cannot order now, until you turn this off.');
  else if (state) status = t('pauseOrders.upcoming', 'Customers cannot order for these days. Pause starts on {{date}}.', { date: nice(state.from) });

  return (
    <div className="mt-4 rounded-xl p-3" style={{ background: '#F9FAFB' }} data-testid="pause-orders">
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm">
          <p className="font-semibold" style={{ color: 'var(--ink)' }}>{t('pauseOrders.title', 'Pause orders')}</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--brand-muted)' }}>{t('pauseOrders.hint', 'For a holiday or time away. Your page stays up and customers see that orders are paused.')}</p>
        </div>
        <button type="button" role="switch" aria-checked={d.on} aria-label={t('pauseOrders.title', 'Pause orders')} onClick={flip} data-testid="pause-orders-switch"
                className="relative w-10 h-6 rounded-full shrink-0 mt-1" style={{ background: d.on ? 'var(--ink)' : '#D1D5DB' }}>
          <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white" style={{ insetInlineStart: d.on ? '18px' : '2px' }} />
        </button>
      </div>
      {d.on && (
        <div className="mt-3 space-y-2">
          {status && <p className="text-sm font-semibold" role="status" style={{ color: 'var(--ink)' }} data-testid="pause-orders-status">{status}</p>}
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{t('pauseOrders.openOn', 'Orders open again on')}</p>
            <div className="flex flex-wrap gap-1.5 mt-1" role="group" aria-label={t('pauseOrders.openOn', 'Orders open again on')}>
              {[0, 1, 2, 3, 4, 5, 6].map((wd) => {
                const day = nextDay(wd), on = reopen === day;
                return (
                  <button key={wd} type="button" onClick={() => openOn(day)} aria-pressed={on} data-testid={`pause-orders-day-${wd}`}
                          className="px-3 min-h-[44px] rounded-full border text-sm font-semibold"
                          style={on ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' } : { background: '#fff', color: 'var(--ink)', borderColor: 'var(--brand-border)' }}>
                    {dayName(wd)}
                  </button>
                );
              })}
              <button type="button" onClick={() => openOn('')} aria-pressed={!reopen} data-testid="pause-orders-day-none"
                      className="px-3 min-h-[44px] rounded-full border text-sm font-semibold"
                      style={!reopen ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' } : { background: '#fff', color: 'var(--ink)', borderColor: 'var(--brand-border)' }}>
                {t('pauseOrders.untilOff', 'Until I turn it off')}
              </button>
            </div>
            <label className="block text-xs font-semibold mt-2" style={{ color: 'var(--brand-muted)' }}>
              {t('pauseOrders.openOnDate', 'Or pick a date')}
              <input type="date" className={`${box} mt-1`} style={boxStyle} value={reopen} min={nextDay(new Date().getDay())}
                     onChange={(e) => e.target.value && openOn(e.target.value)} data-testid="pause-orders-until" />
            </label>
          </div>
          <details>
            <summary className="text-xs font-semibold cursor-pointer min-h-[44px] flex items-center" style={{ color: 'var(--brand-muted)' }}>{t('pauseOrders.later', 'Close later, not today')}</summary>
            <label className="block text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
              {t('pauseOrders.from', 'First day closed (optional)')}
              <input type="date" className={`${box} mt-1`} style={boxStyle} value={d.from} onChange={(e) => setD({ ...d, from: e.target.value })} data-testid="pause-orders-from" />
            </label>
          </details>
          <label className="block text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
            {t('pauseOrders.note', 'A line for customers (optional)')}
            <input className={`${box} mt-1`} style={boxStyle} maxLength={140} dir="auto" value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })}
                   placeholder={t('pauseOrders.notePlaceholder', 'Closed for Sukkot, back on 20 October')} data-testid="pause-orders-note" />
          </label>
          {bad && <p className="text-xs" role="alert" style={{ color: 'var(--error-text)' }}>{t('pauseOrders.badDates', 'The last day is before the first day.')}</p>}
          <button type="button" disabled={bad} onClick={() => save(d).then((ok) => { if (ok) toast.success(t('pauseOrders.saved', 'Saved')); })}
                  className="inline-flex items-center px-4 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="pause-orders-save">
            {t('pauseOrders.save', 'Save')}
          </button>
        </div>
      )}
    </div>
  );
}
