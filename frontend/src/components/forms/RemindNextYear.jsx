// "Remind me next time" on the customer's order and booking status pages
// (backend occasion_reminders.py; Tzvi, 29 Nov 2026). No sign-in: the status
// link's token is enough. A week before the day comes round, one text or email
// with the same order ready to send again.
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { Bell, Check } from 'lucide-react';
import { API } from '../../lib/apiBase';

const PERSONAL = ['birthday', 'anniversary', 'other'];
const HOLIDAYS = ['rosh_hashana', 'chanukah', 'purim', 'pesach', 'shavuot', 'sukkot'];

// With `onChange` it is a question on the order form instead: no button, the
// answer goes with the order (orders.py WebsiteOrderIn.remind), or null.
export default function RemindNextYear({ kind, token, onChange }) {
  const { t, i18n } = useTranslation();
  const [occasion, setOccasion] = useState('');
  const [day, setDay] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);
  const [err, setErr] = useState('');
  const personal = PERSONAL.includes(occasion);
  React.useEffect(() => {
    if (!onChange) return;
    onChange(occasion && (!personal || day) ? { occasion, month_day: personal ? day.slice(5) : null, for_name: personal ? name || null : null } : null);
  }, [occasion, day, name]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setBusy(true); setErr('');
    try {
      const { data } = await axios.post(`${API}/marketplace/${kind === 'booking' ? 'bookings' : 'orders'}/track/${encodeURIComponent(token)}/remind`,
        { occasion, month_day: personal ? day.slice(5) : null, for_name: personal ? name || null : null });
      setSaved(data);
    } catch (e) {
      setErr(t('remindNext.failed', 'That did not save. Please try again.'));
    } finally { setBusy(false); }
  };

  if (saved) {
    const d = new Date(`${saved.occasion_date}T12:00:00`).toLocaleDateString(i18n.language === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    return (
      <section className="mt-4 rounded-2xl border bg-white p-4 text-sm flex gap-2 items-start" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} role="status" data-testid="remind-saved">
        <Check size={18} aria-hidden="true" style={{ color: '#2E7D4F', flexShrink: 0, marginTop: 1 }} />
        <span>{t('remindNext.saved', 'Done. We will remind you a week before {{date}}.', { date: d })}</span>
      </section>
    );
  }

  const chip = (k) => (
    <button key={k} type="button" onClick={() => setOccasion(onChange && occasion === k ? '' : k)} aria-pressed={occasion === k}
      className="px-3 min-h-[40px] rounded-full text-sm border"
      style={occasion === k ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' } : { borderColor: 'var(--brand-border)', color: 'var(--ink)', background: '#fff' }}
      data-testid={`remind-${k}`}>
      {t(`remindNext.o.${k}`, k)}
    </button>
  );

  return (
    <section className={`${onChange ? '' : 'mt-4 '}rounded-2xl border bg-white p-4`} style={{ borderColor: 'var(--brand-border)' }} data-testid="remind-next">
      <p className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--ink)' }}>
        <Bell size={16} aria-hidden="true" /> {t('remindNext.title', 'Remind me next time')}
      </p>
      <p className="text-xs mt-1" style={{ color: 'var(--brand-muted)' }}>{onChange ? t('remindNext.formBody', 'Optional. Is it for a day that comes round every year? A week before next time, we will send you one message to order again.') : t('remindNext.body', 'What was it for? A week before it comes round again, we will send you one message to order again.')}</p>
      <div className="flex flex-wrap gap-2 mt-3">{PERSONAL.map(chip)}{HOLIDAYS.map(chip)}</div>
      {personal && (
        <div className="grid gap-2 mt-3 sm:grid-cols-2">
          <label className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('remindNext.day', 'The day')}
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="mt-1 block w-full min-h-[44px] rounded-lg border px-3 text-base" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid="remind-day" />
          </label>
          <label className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('remindNext.who', 'Who it is for (optional)')}
            <input type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} dir="auto" className="mt-1 block w-full min-h-[44px] rounded-lg border px-3 text-base" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid="remind-who" />
          </label>
        </div>
      )}
      {occasion && !onChange && (
        <button type="button" onClick={save} disabled={busy || (personal && !day)}
          className="mt-3 w-full min-h-[48px] rounded-full text-sm font-semibold disabled:opacity-50"
          style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="remind-save">
          {t('remindNext.save', 'Remind me')}
        </button>
      )}
      {err && <p className="text-xs mt-2" style={{ color: '#B42318' }} role="alert">{err}</p>}
    </section>
  );
}
