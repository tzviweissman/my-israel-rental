/**
 * /orders/track/:token — the customer's status link (spec O7).
 *
 * Sent once by the store in the chat or WhatsApp thread. Shows the step
 * the order is at — Preparing → Ready → Out for delivery → Delivered
 * (or Ready to collect → Collected for a pickup) — with what was
 * ordered and when it is needed. It makes a one-person bakery look like
 * it has a system, and it cuts the "where's my order?" messages that are
 * most of a Friday's inbound.
 *
 * For a delivery it also carries the line the spec requires: the
 * delivery person will see your number to reach you. No login, no site
 * chrome, refreshes itself while open.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { PageLoading, LoadFailed } from '../components/common/LoadState';
import { StarInput } from '../components/reviews/ReviewsSection';
import { Loader2, ClipboardList, Bike, Store as StoreIcon, Clock, MapPin, Truck, RotateCcw, ThumbsUp } from 'lucide-react';
import { API } from '../lib/apiBase';
import { money } from '../utils/currency';
import ReferralCard from '../components/forms/ReferralCard';
import RemindNextYear from '../components/forms/RemindNextYear';
import WhatsAppAboutThis from '../components/marketplace/WhatsAppAboutThis';
import OrderSteps from '../components/orders/OrderSteps';
import OrderJourney from '../components/orders/OrderJourney';
import KeepExploring from '../components/orders/KeepExploring';

const REFRESH_MS = 30_000;

export default function OrderTrackPage() {
  const { token } = useParams();
  const { t, i18n } = useTranslation();
  const [data, setData] = useState(null);
  const navigate = useNavigate();
  // Once the order is done, the customer can review it from here with no
  // account: this tracking link is the proof they placed it.
  const [reviewsOn, setReviewsOn] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  useEffect(() => {
    axios.get(`${API}/reviews/config`).then(({ data: c }) => setReviewsOn(!!c.native)).catch(() => {});
  }, []);
  const startReview = async (stars) => {
    setReviewMsg('');
    try {
      const { data: r } = await axios.post(`${API}/orders/track/${encodeURIComponent(token)}/review-link`);
      navigate(`/review/${encodeURIComponent(r.token)}${stars ? `?rating=${stars}` : ''}`);
    } catch (err) {
      const code = err?.response?.data?.detail?.code;
      setReviewMsg(code === 'already_reviewed' ? t('orders.track.reviewDone', 'Thank you, you already reviewed this order.')
        : t('orders.track.reviewClosed', 'This order can no longer be reviewed.'));
    }
  };

  useEffect(() => {
    document.body.classList.add('orders-bare');
    return () => document.body.classList.remove('orders-bare');
  }, []);

  const [loadErr, setLoadErr] = useState(false);
  const load = useCallback(async () => {
    try {
      const { data: d } = await axios.get(`${API}/marketplace/orders/track/${encodeURIComponent(token)}`);
      setData(d);
      setLoadErr(false);
    } catch (err) {
      if (err?.response?.status === 404) setData(false);
      else setLoadErr(true);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) load(); }, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const lang = String(i18n.language || 'en').split('-')[0];

  if (loadErr && !data) return <LoadFailed className="py-24" onRetry={() => { setLoadErr(false); load(); }} />;
  if (data === null) return <PageLoading words={t('loadState.loadingYours', 'Loading your page…')} />;
  if (data === false) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center" data-testid="track-bad-link">
        <ClipboardList size={26} className="inline mb-3" style={{ color: 'var(--brand-muted)' }} />
        <h1 className="text-lg font-bold" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{t('orders.track.badLinkTitle', 'This link no longer works')}</h1>
        <p className="text-sm mt-2" style={{ color: 'var(--brand-muted)' }}>{t('orders.track.badLinkBody', 'Ask the store to send it again.')}</p>
      </div>
    );
  }

  const bizName = (lang === 'he' && data.business?.name_he) || data.business?.name || '';
  const delivery = data.fulfilment === 'delivery';
  const closedBad = data.status === 'cancelled' || data.status === 'failed';
  const nb = data.needed_by || '';
  const when = nb ? new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(nb.includes('T') ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(new Date(nb.includes('T') ? nb : `${nb}T00:00`)) : '';

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }} data-testid="track-page" data-status={data.status}>
      <main className="max-w-md mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          {data.business?.logo_url && <img src={data.business.logo_url} alt="" className="w-11 h-11 rounded-xl object-cover" />}
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--brand-muted)' }}>{t('orders.track.yourOrderFrom', 'Your order from')}{data.order_no ? ` · ${t('ownerOrder.orderNo', 'Order {{no}}', { no: data.order_no })}` : ''}</p>
            <h1 className="text-lg font-bold truncate" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>
              {data.business?.slug ? <Link to={`/business/${data.business.slug}`}>{bizName}</Link> : bizName}
            </h1>
          </div>
        </div>

        <section className="rounded-2xl border bg-white p-4" style={{ borderColor: 'var(--brand-border)' }}>
          {closedBad ? (
            <p className="text-base font-semibold" style={{ color: 'var(--ink)' }} data-testid="track-closed">
              {data.status === 'cancelled'
                ? t('orders.track.cancelled', 'This order was cancelled. If that is a surprise, get in touch with the store.')
                : t('orders.track.failed', "We couldn't deliver this one. The store will be in touch to sort it out.")}
            </p>
          ) : (
            <>
            <OrderJourney status={data.status} fulfilment={data.fulfilment} table={data.table} />
            <OrderSteps status={data.status} fulfilment={data.fulfilment} table={data.table} courierNote={delivery && !data.out_for_delivery} />
            </>
          )}
          {data.status === 'new' && (
            <p className="text-xs mt-3" style={{ color: 'var(--brand-muted)' }}>{t('orders.track.received', 'The store has your order and will start on it soon.')}</p>
          )}
        </section>

        <section className="rounded-2xl border bg-white p-4 mt-3 text-sm space-y-2" style={{ borderColor: 'var(--brand-border)' }}>
          {when && <p className="flex items-center gap-2" style={{ color: 'var(--ink)' }}><Clock size={14} /> {when}</p>}
          <p className="flex items-center gap-2" style={{ color: 'var(--ink)' }}>
            {delivery ? <Bike size={14} /> : <StoreIcon size={14} />}
            {data.table ? t('tableOrder.table', 'Table {{n}}', { n: data.table }) : delivery ? t('orders.delivery', 'Delivery') : t('orders.track.pickupAtStore', 'Pickup at the store')}
          </p>
          {delivery && data.address && <p className="flex items-start gap-2" dir="auto" style={{ color: 'var(--ink)' }}><MapPin size={14} className="mt-0.5 shrink-0" /> <span>{data.address}</span></p>}
          <p className="whitespace-pre-line pt-1 border-t" dir="auto" style={{ color: 'var(--ink)', borderColor: 'var(--brand-border)' }}>{data.items}</p>
          {/* Part of the order a partner delivers on its own (dropship.py):
              shown only while it is somewhere other than the order as a
              whole, so a one-part order reads as one order. */}
          {(data.parts || []).some((p) => p.status !== data.status) && (data.parts || []).map((p, i) => (
            <p key={i} className="flex items-start gap-2 text-xs" style={{ color: 'var(--brand-muted)' }} data-testid="track-part">
              <Truck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span dir="auto">
                {t('orders.track.partSeparate', 'Coming separately: {{items}}', { items: (p.items || '').split('\n').join(', ') })}
                {' · '}
                {p.status === 'done'
                  ? t('orders.track.partDelivered', 'delivered')
                  : p.out_for_delivery
                    ? t('orders.track.partOnTheWay', 'on its way')
                    : t(`orders.status.${p.status}`, p.status)}
              </span>
            </p>
          ))}
          {data.total != null && (
            <p style={{ color: 'var(--ink)' }}>
              {data.price_to_confirm && !data.price_confirmed
                ? t('priceKind.trackFrom', 'Total, starting at {{n}}. The store will confirm the final price here.', { n: money(data.total, data.currency) })
                : data.price_to_confirm
                  ? t('priceKind.trackFinal', 'Final price, confirmed by the store: {{n}}', { n: money(data.total, data.currency) })
                  : t('orders.track.total', 'Total: {{n}}', { n: money(data.total, data.currency) })}
              {data.paid && <span className="ms-2" style={{ color: 'var(--status-open)' }}>· {t('orders.paidShort', 'paid')}</span>}
            </p>
          )}
          {(data.payment_note || data.payment_links?.length > 0) && (
            <div className="pt-1" data-testid="track-pay">
              <p className="font-semibold" style={{ color: 'var(--ink)' }}>{t('orders.track.howToPay', 'How to pay')}</p>
              {data.payment_note && <p style={{ color: 'var(--brand-muted)' }}>{data.payment_note}</p>}
              {(data.payment_links || []).map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="block underline" style={{ color: 'var(--gold-text-on-light)' }}>{l.label || l.url}</a>
              ))}
            </div>
          )}
        </section>

        {/* Order here, then talk on WhatsApp: the order is already on the
            site, so this is the conversation, not a customer leaving. */}
        {data.whatsapp && !closedBad && (
          <WhatsAppAboutThis
            gigId={data.gig_id}
            after="order"
            testid="track-whatsapp"
            label={t('afterOrder.orderWhatsapp', 'Message them on WhatsApp about this order')}
            text={t('afterOrder.orderText', {
              defaultValue: 'Hi, I just ordered from you on MyIsraelRental:\n{{items}}\nMy order: {{link}}',
              items: data.items || '',
              link: window.location.href,
              interpolation: { escapeValue: false },
            })}
          />
        )}
        {/* The business's photo of the order being made, until the delivery photo replaces it. */}
        {data.making_photo_url && !data.delivered_photo_url && (
          <section className="rounded-2xl border bg-white p-4 mt-3" style={{ borderColor: 'var(--brand-border)' }} data-testid="track-making-photo">
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--brand-muted)' }}>{data.status === 'done' ? t('orders.track.makingTitleDone', 'Your order, as it was made') : t('orders.track.makingTitle', 'Your order, being made')}</p>
            <a href={data.making_photo_url} target="_blank" rel="noopener noreferrer"><img src={data.making_photo_url} alt={t('orders.track.makingAlt', 'Photo of your order being made')} className="w-full rounded-xl object-cover aspect-[4/3] max-h-72" /></a>
            {data.making_photo_note && <p className="text-sm mt-2" style={{ color: 'var(--ink)' }} dir="auto" data-testid="track-making-note">{data.making_photo_note}</p>}
            {/* One tap back to the business (orders.py like_making_photo); no sign-in. */}
            <button type="button" disabled={data.making_photo_liked}
              onClick={() => { setData((d) => ({ ...d, making_photo_liked: true })); axios.post(`${API}/marketplace/orders/track/${encodeURIComponent(token)}/making-photo/like`).catch(() => setData((d) => ({ ...d, making_photo_liked: false }))); }}
              className="mt-3 inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold border disabled:opacity-100"
              style={data.making_photo_liked ? { borderColor: 'transparent', background: '#E6F4EA', color: '#2E7D4F' } : { borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
              data-testid="track-making-like">
              {data.making_photo_liked ? t('orders.track.likedPhoto', 'Thanks, the business will see it') : <><ThumbsUp size={16} aria-hidden="true" />{t('orders.track.likePhoto', 'Looks great')}</>}
            </button>
          </section>
        )}
        {data.delivered_photo_url && (
          <section className="rounded-2xl border bg-white p-4 mt-3" style={{ borderColor: 'var(--brand-border)' }} data-testid="track-photo">
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--brand-muted)' }}>{t('orders.track.photoTitle', 'Delivered {{time}}', { time: String(data.delivered_at || '').slice(11, 16) })}</p>
            <a href={data.delivered_photo_url} target="_blank" rel="noopener noreferrer"><img src={data.delivered_photo_url} alt={t('orders.track.photoAlt', 'Photo of the delivery at your door')} className="w-full rounded-xl object-cover aspect-[4/3] max-h-72" /></a>
          </section>
        )}
        {/* The same order again (backend orders.reorder_path). */}
        {data.reorder_path && (
          <a href={data.reorder_path} className="mt-4 flex items-center justify-center gap-2 w-full min-h-[48px] rounded-full text-sm font-semibold"
             style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="track-reorder">
            <RotateCcw size={15} aria-hidden="true" /> {t('reorder.button', 'Order again')}
          </a>
        )}

        {!data.table && !['cancelled', 'failed'].includes(data.status) && <RemindNextYear kind="order" token={token} />}

        {reviewsOn && data.status === 'done' && (
          <section className="mt-4 rounded-2xl border bg-white p-4 text-center" style={{ borderColor: 'var(--brand-border)' }} data-testid="track-review">
            <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{t('orders.track.reviewAsk', 'How was your order?')}</p>
            {/* Five stars, not a "Write a review" button (UI audit 8 Oct 2026,
                foot-in-the-door): tapping one is the small first step, and the
                form opens with that rating already chosen. */}
            <div className="mt-2 flex justify-center">
              <StarInput value={0} onChange={(n) => startReview(n)} size={28}
                label={t('orders.track.reviewStars', 'Tap a star to rate')} testid="track-review-stars" />
            </div>
            <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('orders.track.reviewStars', 'Tap a star to rate')}</p>
            {reviewMsg && <p className="text-xs mt-2" style={{ color: 'var(--brand-muted)' }} role="status">{reviewMsg}</p>}
          </section>
        )}
        {delivery && !closedBad && data.status !== 'done' && (
          <p className="text-xs mt-4 px-1" style={{ color: 'var(--brand-muted)' }} data-testid="track-phone-notice">
            {t('orders.track.phoneNotice', 'The delivery person will see your number to reach you.')}
          </p>
        )}
        <ReferralCard kind="order" token={token} />
        <KeepExploring token={token} businessName={bizName} currency={data.currency} />
        <p className="text-[11px] mt-6 text-center" style={{ color: 'var(--brand-muted)' }}>
          {t('orders.track.footer', 'Questions about the order? Contact the store directly.')}
        </p>
      </main>
    </div>
  );
}
