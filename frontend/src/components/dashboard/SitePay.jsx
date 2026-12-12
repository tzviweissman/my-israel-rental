/**
 * Paying for a custom website by card (Tzvi, 8 Dec 2026), inside SiteRequestCard once an admin has set the price.
 * The card fields are NMI's own frames (Collect.js, loaded with the public tokenization key), so the card number
 * never touches our page or server: Collect.js hands back a one-time token and the backend charges the saved price
 * (routes/marketplace/site_requests.py, utils/nmi.py). Shows nothing while payments are off.
 */
import React, { useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { CreditCard, Loader2, Lock } from 'lucide-react';
import { API, AuthContext } from '../../App';
import { apiErrorMessage } from '../../utils/apiError';

const field = 'mt-1 h-11 px-3 rounded-lg border flex items-center';
const fieldStyle = { borderColor: 'var(--brand-border)', background: 'var(--surface)' };

export const money = (q, lng) => new Intl.NumberFormat(lng === 'he' ? 'he-IL' : 'en-US',
  { style: 'currency', currency: q.currency, minimumFractionDigits: Number.isInteger(q.amount) ? 0 : 2 }).format(q.amount);

export default function SitePay({ businessId, quote, onPaid }) {
  const { t, i18n } = useTranslation();
  const { token } = useContext(AuthContext);
  const [cfg, setCfg] = useState(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const paying = useRef(false);
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    axios.get(`${API}/marketplace/site-request-payment-config`, auth).then(({ data }) => setCfg(data)).catch(() => setCfg({ enabled: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!cfg?.enabled) return undefined;
    const pay = async (resp) => {
      if (!resp?.token) {
        paying.current = false;
        setBusy(false);
        setError(t('siteRequest.pay.unavailable', 'Card payment is not available right now. Please try again later.'));
        return;
      }
      try {
        const { data } = await axios.post(`${API}/marketplace/businesses/${businessId}/site-request/pay`, { payment_token: resp.token }, auth);
        onPaid(data);
      } catch (err) {
        setError(apiErrorMessage(err, t('siteRequest.pay.failed', 'The payment did not go through. You were not charged.')));
      } finally {
        paying.current = false;
        setBusy(false);
      }
    };
    const configure = () => {
      if (!window.CollectJS) { setError(t('siteRequest.pay.unavailable', 'Card payment is not available right now. Please try again later.')); return; }
      window.CollectJS.configure({
        variant: 'inline',
        fields: {
          ccnumber: { selector: '#nmi-ccnumber', placeholder: '0000 0000 0000 0000' },
          ccexp: { selector: '#nmi-ccexp', placeholder: 'MM / YY' },
          cvv: { selector: '#nmi-cvv', placeholder: 'CVV' },
        },
        fieldsAvailableCallback: () => setReady(true),
        validationCallback: (f, ok, msg) => { if (!ok && paying.current) { setError(msg); paying.current = false; setBusy(false); } },
        timeoutDuration: 15000,
        timeoutCallback: () => { paying.current = false; setBusy(false); setError(t('siteRequest.pay.timeout', 'The card check took too long. Please try again.')); },
        callback: pay,
      });
    };
    // Marked by id: Collect.js reads every data-* attribute on its own tag as a setting and refuses unknown ones.
    let s = document.getElementById('nmi-collect-js');
    if (s && window.CollectJS) { configure(); return undefined; }
    if (!s) {
      s = document.createElement('script');
      s.src = cfg.collect_js;
      s.setAttribute('data-tokenization-key', cfg.tokenization_key);
      s.id = 'nmi-collect-js';
      document.body.appendChild(s);
    }
    s.addEventListener('load', configure);
    return () => s.removeEventListener('load', configure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg]);

  if (!cfg?.enabled) return null;

  const start = () => {
    if (paying.current) return;
    setError('');
    paying.current = true;
    setBusy(true);
    window.CollectJS.startPaymentRequest();
  };

  return (
    <div className="mt-4 rounded-xl border p-4" style={{ borderColor: 'var(--brand-border)' }} data-testid="site-pay">
      <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
        {t('siteRequest.pay.title', 'Your website: {{price}}', { price: money(quote, i18n.language) })}
      </p>
      {quote.note && <p className="text-sm mt-1" dir="auto" style={{ color: 'var(--brand-muted)' }}>{quote.note}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]" dir="ltr">
        <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
          {t('siteRequest.pay.number', 'Card number')}
          <div id="nmi-ccnumber" className={field} style={fieldStyle} />
        </label>
        <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
          {t('siteRequest.pay.exp', 'Expiry')}
          <div id="nmi-ccexp" className={field} style={fieldStyle} />
        </label>
        <label className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
          {t('siteRequest.pay.cvv', 'CVV')}
          <div id="nmi-cvv" className={field} style={fieldStyle} />
        </label>
      </div>
      {error && <p className="text-sm mt-2" role="alert" style={{ color: 'var(--error-text)' }}>{error}</p>}
      <button type="button" onClick={start} disabled={!ready || busy} data-testid="site-pay-button"
        className="mt-3 px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 min-h-[44px]"
        style={{ background: 'var(--action)', color: 'var(--action-ink)' }}>
        {busy ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={16} aria-hidden="true" />}
        {t('siteRequest.pay.button', 'Pay {{price}} and start', { price: money(quote, i18n.language) })}
      </button>
      <p className="text-xs mt-2 inline-flex items-center gap-1" style={{ color: 'var(--brand-muted)' }}>
        <Lock size={12} aria-hidden="true" />
        {t('siteRequest.pay.safe', 'Your card goes straight to our secure payment provider. We never see the number.')}
      </p>
    </div>
  );
}
