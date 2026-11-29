// "Chanukah is on 5 December. Send something for it" on a food, gift or flower
// business's page, from three weeks before (backend occasion_reminders.holiday_soon).
// Automatic: nothing for the owner to set up. Opens the business's first shop listing.
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Gift } from 'lucide-react';

export default function HolidaySoonBar({ holiday, gigId }) {
  const { t, i18n } = useTranslation();
  if (!holiday || !gigId) return null;
  const [y, m, d] = holiday.date.split('-').map(Number);
  const when = new Intl.DateTimeFormat((i18n.language || '').startsWith('he') ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
  const name = t(`remindNext.o.${holiday.key}`, holiday.key);
  return (
    <Link to={`/order/${gigId}`} className="flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm bg-white"
      style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid="holiday-soon">
      <Gift size={16} aria-hidden="true" className="shrink-0" style={{ color: 'var(--gold)' }} />
      <span className="flex-1">{t('remindNext.holidaySoon', '{{name}} is on {{date}}.', { name, date: when })}</span>
      <span className="font-semibold underline shrink-0">{t('remindNext.holidaySend', 'Send something')}</span>
    </Link>
  );
}
