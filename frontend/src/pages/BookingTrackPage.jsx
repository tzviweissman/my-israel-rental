/**
 * /bookings/track/:token — a booking's status page, no account needed.
 *
 * Booking needs no sign-in (Tzvi, 7 Oct 2026), so a guest has no dashboard:
 * this page is where the business's answer arrives. Once the business marks
 * the booking completed, it offers a review, with this link as the proof.
 * Mirrors OrderTrackPage. Refreshes itself while open.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { PageLoading, LoadFailed } from '../components/common/LoadState';
import { StarInput } from '../components/reviews/ReviewsSection';
import { Loader2, CalendarCheck } from 'lucide-react';
import { API } from '../lib/apiBase';
import ChangeBooking from '../components/bookings/ChangeBooking';
import AddToCalendar from '../components/bookings/AddToCalendar';
import PayLinks from '../components/forms/PayLinks';
import { money } from '../utils/currency';
import WhatsAppAboutThis from '../components/marketplace/WhatsAppAboutThis';
import RemindNextYear from '../components/forms/RemindNextYear';

const REFRESH_MS = 30_000;

export default function BookingTrackPage() {
  const { token } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [reviewsOn, setReviewsOn] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  const [loadErr, setLoadErr] = useState(false);
  const load = useCallback(async () => {
    try {
      const { data: d } = await axios.get(`${API}/marketplace/bookings/track/${encodeURIComponent(token)}`);
      setData(d);
      setLoadErr(false);
    } catch (err) {
      if (err?.response?.status === 404) setData(false);
      else setLoadErr(true);
    }
  }, [token]);

  // No site chrome, like the order status page (OrderTrackPage).
  useEffect(() => {
    document.body.classList.add('orders-bare');
    return () => document.body.classList.remove('orders-bare');
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) load(); }, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);
  useEffect(() => {
    axios.get(`${API}/reviews/config`).then(({ data: c }) => setReviewsOn(!!c.native)).catch(() => {});
  }, []);

  const startReview = async (stars) => {
    setReviewMsg('');
    try {
      const { data: r } = await axios.post(`${API}/bookings/track/${encodeURIComponent(token)}/review-link`);
      navigate(`/review/${encodeURIComponent(r.token)}${stars ? `?rating=${stars}` : ''}`);
    } catch (err) {
      const code = err?.response?.data?.detail?.code;
      setReviewMsg(code === 'already_reviewed' ? t('bookingTrack.reviewDone', 'Thank you, you already reviewed this booking.')
        : t('bookingTrack.reviewClosed', 'This booking can no longer be reviewed.'));
    }
  };

  const lang = String(i18n.language || 'en').split('-')[0];
  if (loadErr && !data) return <LoadFailed className="py-24" onRetry={() => { setLoadErr(false); load(); }} />;
  if (data === null) return <PageLoading words={t('loadState.loadingYours', 'Loading your page…')} />;
  if (data === false) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center" data-testid="booking-track-bad-link">
        <h1 className="text-lg font-bold" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{t('bookingTrack.badLink', 'This link no longer works')}</h1>
        <p className="text-sm mt-2" style={{ color: 'var(--brand-muted)' }}>{t('orders.track.badLinkBody', 'Ask the store to send it again.')}</p>
      </div>
    );
  }

  const bizName = (lang === 'he' && data.business?.name_he) || data.business?.name || '';
  const title = (lang === 'he' && data.gig_title_he) || data.gig_title;
  const STATUS = {
    pending: t('bookingTrack.pending', 'Waiting for the business to reply'),
    accepted: t('bookingTrack.accepted', 'Confirmed'),
    declined: t('bookingTrack.declined', 'The business could not take this one'),
    completed: t('bookingTrack.completed', 'Done'),
    cancelled: t('bookingTrack.cancelled', 'Cancelled'),
    expired: t('bookingTrack.expired', 'No reply in time, so the time is free again'),
    cancellation_requested: t('bookingTrack.cancelling', 'Cancellation requested'),
  };
  const when = [data.preferred_date, data.time_slot, data.staff_name].filter(Boolean).join(' · ');

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }} data-testid="booking-track-page" data-status={data.status}>
      <main className="max-w-md mx-auto px-4 py-10">
        <p className="text-xs uppercase tracking-wide" style={{ color: 'var(--brand-muted)' }}>{t('bookingTrack.from', 'Your booking with')}</p>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }} dir="auto">{bizName}</h1>

        <section className="mt-5 rounded-2xl border bg-white p-5" style={{ borderColor: 'var(--brand-border)' }}>
          <p className="inline-flex items-center gap-2 text-base font-semibold" style={{ color: 'var(--ink)' }} data-testid="booking-track-status">
            <CalendarCheck size={18} aria-hidden="true" /> {STATUS[data.status] || data.status}
          </p>
          <p className="mt-3 text-sm" style={{ color: 'var(--ink)' }} dir="auto">{title}{data.tier_name ? ` · ${data.tier_name}` : ''}</p>
          {when && <p className="mt-1 text-sm" style={{ color: 'var(--brand-muted)' }}>{when}</p>}
          {data.discount && !data.discount.returned && (
            <p className="mt-1 text-sm font-semibold" style={{ color: 'var(--ink)' }} data-testid="booking-track-discount">
              {data.discount.amount > 0
                ? `${t('discounts.line', 'Discount {{code}}', { code: data.discount.code })}: −${money(data.discount.amount, data.currency || 'ILS')} · ${t('discounts.after', 'After the code: {{price}}', { price: money(data.price - data.discount.amount, data.currency || 'ILS') })}`
                : t('discounts.applied', 'Code {{code}} applied', { code: data.discount.code })}
            </p>
          )}
          {data.status === 'accepted' && (
            <AddToCalendar uid={`booking-${token}`} title={`${title}${bizName ? ` · ${bizName}` : ''}`} day={data.preferred_date} time={data.time_slot} minutes={data.duration_minutes} />
          )}
          {data.provider_reply && (
            <div className="mt-4 ps-3 border-s-2" style={{ borderColor: 'var(--gold)' }}>
              <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{t('bookingTrack.reply', 'Reply from the business')}</p>
              <p className="text-sm mt-0.5 whitespace-pre-line" style={{ color: 'var(--ink)' }} dir="auto">{data.provider_reply}</p>
            </div>
          )}
        </section>

        {/* Book here, then talk on WhatsApp: the booking is already on the
            site, so this is the conversation, not a customer leaving. */}
        {data.whatsapp && ['pending', 'accepted'].includes(data.status) && (
          <WhatsAppAboutThis
            gigId={data.gig_id}
            after="booking"
            testid="booking-track-whatsapp"
            label={t('afterOrder.bookingWhatsapp', 'Message them on WhatsApp about this booking')}
            text={t('afterOrder.bookingText', {
              defaultValue: 'Hi, I just booked with you on MyIsraelRental: {{what}}{{when}}\nMy booking: {{link}}',
              what: `${title}${data.tier_name ? ` - ${data.tier_name}` : ''}`,
              when: when ? ` (${when})` : '',
              link: window.location.href,
              interpolation: { escapeValue: false },
            })}
          />
        )}
        {/* A deposit to pay the business directly (backend deposits.py). */}
        {data.deposit && ['pending', 'accepted'].includes(data.status) && (
          <section className="mt-4 rounded-2xl border bg-white p-4 text-sm" style={{ borderColor: data.deposit.status === 'due' ? 'var(--ink)' : 'var(--brand-border)', color: 'var(--ink)' }} data-testid="booking-track-deposit" data-deposit={data.deposit.status}>
            {data.deposit.status === 'due' ? (
              <>
                <p className="font-semibold">{t('deposit.dueTitle', 'A {{v}} deposit holds this time', { v: money(data.deposit.amount, 'ILS') })}</p>
                <p className="mt-1" style={{ color: 'var(--brand-muted)' }}>{t('deposit.dueBody', 'Pay the business directly. They confirm it here once it arrives. Cancel at least 24 hours before and it is returned.')}</p>
                {data.deposit_note && <p className="mt-2 whitespace-pre-line" dir="auto">{data.deposit_note}</p>}
                <div className="mt-3"><PayLinks links={data.payment_links} testid="booking-deposit-links" /></div>
              </>
            ) : data.deposit.status === 'paid' ? (
              <p>{t('deposit.paidNote', 'Deposit of {{v}} received. Thank you.', { v: money(data.deposit.amount, 'ILS') })}</p>
            ) : null}
          </section>
        )}

        <ChangeBooking token={token} data={data} onChanged={load} />

        {/* Only for a listing with a business: the reminder is sent from it, and the server refuses one without (occasion_reminders.remind_booking; dead-ends audit 29 Nov 2026). */}
        {['accepted', 'completed'].includes(data.status) && data.business?.name && <RemindNextYear kind="booking" token={token} />}
        {reviewsOn && data.status === 'completed' && (
          <section className="mt-4 rounded-2xl border bg-white p-4 text-center" style={{ borderColor: 'var(--brand-border)' }} data-testid="booking-track-review">
            <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{t('bookingTrack.reviewAsk', 'How did it go?')}</p>
            {/* Five stars, not a "Write a review" button (UI audit 8 Oct 2026,
                foot-in-the-door): tapping one is the small first step, and the
                form opens with that rating already chosen. */}
            <div className="mt-2 flex justify-center">
              <StarInput value={0} onChange={(n) => startReview(n)} size={28}
                label={t('bookingTrack.reviewStars', 'Tap a star to rate')} testid="booking-track-review-stars" />
            </div>
            <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('bookingTrack.reviewStars', 'Tap a star to rate')}</p>
            {reviewMsg && <p className="text-xs mt-2" style={{ color: 'var(--brand-muted)' }} role="status">{reviewMsg}</p>}
          </section>
        )}

        <p className="text-xs mt-6 text-center" style={{ color: 'var(--brand-muted)' }}>
          {t('bookingTrack.keep', 'Keep this page: the business\'s reply appears here.')}
        </p>
      </main>
    </div>
  );
}
