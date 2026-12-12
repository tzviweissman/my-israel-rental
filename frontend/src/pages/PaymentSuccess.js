import React, { useContext, useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { CheckCircle2, Loader2, ArrowRight, ArrowLeft, Receipt } from 'lucide-react';
import { API, AuthContext } from '../App';
import { AddressPreview, topPick } from '../components/dashboard/OwnDomainField';

/** Right after upgrading: "Now you can get <free address>" on their own page (the Wix moment). Nothing if none is free. */
function ProDomainOffer({ token }) {
  const { t } = useTranslation();
  const [offer, setOffer] = useState(null);
  useEffect(() => {
    const auth = { headers: { Authorization: `Bearer ${token}` } };
    (async () => {
      const { data } = await axios.get(`${API}/marketplace/businesses`, auth);
      const biz = (Array.isArray(data) ? data : data.businesses || data.items || []).find((b) => !b.custom_domain_host && !b.domain_request);
      if (!biz) return;
      const r = await axios.get(`${API}/marketplace/businesses/${biz.id}/domain-search`, { ...auth, params: { q: biz.slug || biz.name } });
      const pick = topPick(r.data.results);
      if (pick) setOffer({ biz, domain: pick.domain });
    })().catch(() => {});
  }, [token]);
  if (!offer) return null;
  const to = `/dashboard?tab=my-businesses&details=${offer.biz.id}&domain=1`;
  return (
    <div className="space-y-3 border-t border-gray-100 pt-5" data-testid="pro-domain-offer">
      <p className="text-base font-semibold text-gray-900">{t('domain.offerTitle', 'Now you can get {{d}}', { d: offer.domain })}</p>
      <AddressPreview business={offer.biz} domain={offer.domain} />
      <p className="text-gray-600">{t('domain.offerBody', 'Your page at its own address. We register it and connect it for you.')}</p>
      <Link to={to} className="w-full primary-btn flex items-center justify-center gap-2" data-testid="pro-domain-get">{t('domain.getIt', 'Get it')}</Link>
      <Link to={to} className="block text-center text-xs underline text-gray-500">{t('domain.connectOwn', 'Already have an address? Connect it')}</Link>
    </div>
  );
}

// Same number the global floating WhatsAppButton uses.
/**
 * Shown after a PayPal redirect (return_url).
 *
 * Supports two landing modes:
 *   1. From our own PayPalButtons flow we already captured before redirecting.
 *      The URL has `?orderId=...` (our internal id) and status is 'captured'.
 *   2. Directly from PayPal after a redirect-based checkout. URL has `?token=...`
 *      which is the PayPal order id. We look it up and capture if needed.
 */
const PaymentSuccess = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const internalId = searchParams.get('orderId');
  const paypalToken = searchParams.get('token'); // PayPal order id when they redirect us
  const flow = searchParams.get('flow'); // e.g. 'marketplace-subscription'
  const [subState, setSubState] = useState(null); // {status, subscribed_until}
  const fakePaid = process.env.NODE_ENV === 'development' && searchParams.get('paid') === '1';

  useEffect(() => {
    let cancelled = false;
    const auth = { headers: { Authorization: `Bearer ${token}` } };

    // --- Marketplace subscription flow ---
    // PayPal redirects here after the provider approves the subscription.
    // We hit /marketplace/subscription/activate which re-fetches the
    // subscription from PayPal and flips the provider row to 'active'.
    if (flow === 'marketplace-subscription') {
      // Local only: `&paid=1` shows the after-upgrade screen without a PayPal round trip (CLAUDE.md, Local dev).
      if (fakePaid) {
        setSubState({ ok: true });
        setLoading(false);
        return undefined;
      }
      (async () => {
        try {
          const res = await axios.post(`${API}/marketplace/subscription/activate`, {}, auth);
          if (!cancelled) setSubState(res.data);
        } catch (e) {
          if (!cancelled) setError(e.response?.data?.detail || e.message || 'Activation failed');
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
      return () => { cancelled = true; };
    }

    const load = async () => {
      try {
        let orderId = internalId;
        if (!orderId && paypalToken) {
          // Look up our internal id via /payments/my
          const mine = await axios.get(`${API}/payments/my`, auth);
          const match = (mine.data || []).find(o => o.paypal_order_id === paypalToken);
          if (!match) throw new Error('Order not found');
          orderId = match.id;
          // If the order hasn't been captured yet, try to capture now.
          if (match.status !== 'captured') {
            await axios.post(`${API}/payments/orders/${orderId}/capture`, {}, auth);
          }
        }
        if (!orderId) throw new Error('Missing order id');
        const res = await axios.get(`${API}/payments/orders/${orderId}`, auth);
        if (!cancelled) setOrder(res.data);
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.detail || e.message || 'Failed to load order');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [internalId, paypalToken, token, flow, fakePaid]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="payment-success-loading">
        <Loader2 size={32} className="animate-spin text-[var(--brand-primary)]" />
      </div>
    );
  }

  // --- Marketplace subscription success screen ---
  if (flow === 'marketplace-subscription') {
    return (
      <div className="min-h-screen bg-[#fafafa] pb-16 px-4" style={{ paddingTop: 'calc(var(--nav-h, 68px) + 28px)' }} data-testid="subscription-success-page">
        <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-br from-[var(--brand-primary)] to-[#155454] px-8 py-10 text-white text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={36} />
            </div>
            <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: 'var(--font-head)' }}>
              {subState?.ok ? t('paymentSuccess.proTitle', "You're now Pro.") : t('paymentSuccess.proPending', 'Subscription pending')}
            </h1>
            <p className="text-white/80 text-sm">
              {subState?.ok
                ? t('paymentSuccess.proActive', 'Your MyIsraelRental Pro subscription is active.')
                : (subState?.message || t('paymentSuccess.proProcessing', 'PayPal is still processing your approval.'))}
            </p>
          </div>
          <div className="p-8 space-y-4 text-sm">
            {subState?.subscribed_until && (
              <div className="flex justify-between border-b border-gray-100 pb-2.5">
                <dt className="text-gray-500">{t('paymentSuccess.nextBilling', 'Next billing')}</dt>
                <dd className="text-gray-900 font-medium" data-testid="subscription-next-billing">
                  {new Date(subState.subscribed_until).toLocaleDateString()}
                </dd>
              </div>
            )}
            <p className="text-gray-600">
              {t('paymentSuccess.proBenefits', 'Your Pro benefits are live now: publish unlimited gigs, appear in category browse, and get a Pro badge on your provider profile.')}
            </p>
            <button
              onClick={() => navigate('/dashboard?tab=my-businesses')}
              className="w-full mt-4 primary-btn flex items-center justify-center gap-2"
              data-testid="subscription-goto-my-gigs"
            >
              {t('paymentSuccess.goToGigs', 'Go to My Gigs')} <ArrowRight size={16} className="rtl:rotate-180" />
            </button>
            {error && <p className="text-xs text-red-500 text-center">{error}</p>}
            {subState?.ok && <ProDomainOffer token={token} />}
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" data-testid="payment-success-error">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-red-100 text-center">
          <h1 className="text-xl font-bold text-red-600 mb-2">{t('paymentSuccess.couldNotLoad')}</h1>
          <p className="text-sm text-gray-500 mb-6">{error || t('common.loading')}</p>
          <button onClick={() => navigate('/dashboard')} className="primary-btn" data-testid="payment-success-back-dashboard">
            {t('paymentSuccess.viewDashboard')}
          </button>
        </div>
      </div>
    );
  }

  const currencySymbol = order.currency === 'ILS' ? '₪' : '$';
  const statusLabel = order.status === 'captured' ? 'Paid' : (order.status || 'Pending').replace(/_/g, ' ');


  return (
    <div className="min-h-screen bg-[#fafafa] pb-16 px-4" style={{ paddingTop: 'calc(var(--nav-h, 68px) + 28px)' }} data-testid="payment-success-page">
      <div className="max-w-xl mx-auto">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-[var(--brand-primary)] mb-4 transition-colors"
          data-testid="payment-success-back-link"
        >
          <ArrowLeft size={16} /> {t('paymentSuccess.viewDashboard')}
        </button>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-br from-[var(--brand-primary)] to-[#155454] px-8 py-10 text-white text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={36} />
            </div>
            <h1 className="text-3xl font-bold mb-1" style={{ fontFamily: 'var(--font-head)' }}>{t('paymentSuccess.title')}</h1>
            <p className="text-white/80 text-sm">{t('paymentSuccess.thankYou')}</p>
          </div>
          <div className="p-8">
            <h2 className="text-base font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Receipt size={18} className="text-[var(--gold)]" /> Order summary
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-gray-100 pb-2.5">
                <dt className="text-gray-500">Description</dt>
                <dd className="text-gray-900 font-medium text-right max-w-[60%]" data-testid="order-description">{order.description}</dd>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2.5">
                <dt className="text-gray-500">{t('paymentSuccess.orderId')}</dt>
                <dd className="text-gray-900 font-mono text-xs" data-testid="order-id">{order.id.slice(0, 8).toUpperCase()}</dd>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2.5">
                <dt className="text-gray-500">{t('paymentSuccess.paypalTxn')}</dt>
                <dd className="text-gray-900 font-mono text-xs" data-testid="order-paypal-id">{order.paypal_order_id}</dd>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2.5">
                <dt className="text-gray-500">Amount</dt>
                <dd className="text-gray-900 font-semibold" data-testid="order-amount">
                  {currencySymbol}{Number(order.amount).toFixed(2)} {order.currency}
                </dd>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2.5">
                <dt className="text-gray-500">Status</dt>
                <dd>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700" data-testid="order-status">
                    <CheckCircle2 size={12} /> {statusLabel}
                  </span>
                </dd>
              </div>
              {order.captured_at && (
                <div className="flex justify-between pb-2.5">
                  <dt className="text-gray-500">{t('paymentSuccess.paidAt')}</dt>
                  <dd className="text-gray-900" data-testid="order-captured-at">{new Date(order.captured_at).toLocaleString()}</dd>
                </div>
              )}
            </dl>

            <button
              onClick={() => navigate(order.product_type === 'domain' ? '/dashboard?tab=web-address' : '/dashboard')}
              className="w-full mt-8 primary-btn flex items-center justify-center gap-2"
              data-testid="payment-success-dashboard-btn"
            >
              {t('paymentSuccess.viewDashboard')} <ArrowRight size={16} />
            </button>


            <p className="text-center text-xs text-gray-400 mt-4">
              Need help? <Link to="/" className="text-[var(--brand-primary)] hover:underline">{t('paymentSuccess.contactUs')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
