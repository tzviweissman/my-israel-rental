/**
 * "Get your own website" (Tzvi, 8 Dec 2026: "Start with 1 and 2"). The door in the app for a custom site; before
 * this, site orders came only from outside. It asks only what the business record does not already hold (what the
 * site should do, looks they like as links or pictures, a free line): the build reads the page answers, photos and products itself
 * (routes/marketplace/site_requests.py, scrollcraft/starter/fetch_business.py). No price is shown here.
 */
import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Globe, ImagePlus, Loader2, X } from 'lucide-react';
import { API, AuthContext } from '../../App';
import { useOnboarding } from '../onboarding/OnboardingProvider';
import { apiErrorMessage } from '../../utils/apiError';
import { uploadFilesFast } from '../../utils/fastUpload';
import SitePay, { money } from './SitePay';

const ID = 'box.siteRequest';
const WANTS = ['orders', 'bookings', 'show', 'stand_out'];
const box = 'rounded-2xl border p-4 sm:p-5 mb-6 relative';
const boxStyle = { background: 'var(--surface)', borderColor: 'var(--brand-border)' };
const primary = 'px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 min-h-[44px]';
const primaryStyle = { background: 'var(--action)', color: 'var(--action-ink)' };
const inputCls = 'mt-1 w-full px-3 py-2 rounded-lg border text-base sm:text-sm';
const inputStyle = { borderColor: 'var(--brand-border)', background: 'var(--surface)' };

export default function SiteRequestCard() {
  const { t, i18n } = useTranslation();
  const { token } = useContext(AuthContext);
  const ctx = useOnboarding();
  const [biz, setBiz] = useState(undefined); // undefined loading, null none
  const [sent, setSent] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ wants: [], links: [''], pictures: [], note: '' });
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    if (!token) return;
    axios.get(`${API}/marketplace/businesses`, auth)
      .then(({ data }) => {
        const b = (data || []).find((x) => x.active) || null;
        setBiz(b);
        if (b) axios.get(`${API}/marketplace/businesses/${b.id}/site-request`, auth).then(({ data: r }) => setSent(r || null)).catch(() => {});
      })
      .catch(() => setBiz(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // `?site=1&from=<old site>` (the domain box's "Build me a better website"): open the questions, the old site as
  // the first link, even if the card was put away.
  const [asked] = useState(() => { const q = new URLSearchParams(window.location.search); return q.get('site') === '1' ? (q.get('from') || '') : null; });
  const ref = React.useRef(null);
  useEffect(() => {
    if (asked === null || !biz) return;
    if (!sent) { setForm((f) => ({ ...f, links: asked ? [asked] : f.links })); setOpen(true); }
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [asked, biz, sent]);

  if (!biz || (!sent && asked === null && ctx?.dismissed?.has(ID))) return null;

  const edit = () => {
    setForm({ wants: sent?.wants || [], links: sent?.links?.length ? sent.links : [''], pictures: sent?.pictures || [], note: sent?.note || '' });
    setOpen(true);
  };
  const toggle = (w) => setForm((f) => ({ ...f, wants: f.wants.includes(w) ? f.wants.filter((x) => x !== w) : [...f.wants, w] }));
  const addPictures = async (files) => {
    const room = 6 - form.pictures.length;
    if (!files.length || room <= 0) return;
    setUploading(true);
    try {
      const done = await uploadFilesFast(files.slice(0, room), API, token);
      setForm((f) => ({ ...f, pictures: [...f.pictures, ...done.map((d) => d.url).filter(Boolean)].slice(0, 6) }));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('siteRequest.uploadFailed', 'Could not add that picture. Please try again.')));
    } finally {
      setUploading(false);
    }
  };
  const setLink = (i, v) => setForm((f) => ({ ...f, links: f.links.map((x, j) => (j === i ? v : x)) }));
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, links: form.links.map((x) => x.trim()).filter(Boolean) };
      const { data } = await axios.post(`${API}/marketplace/businesses/${biz.id}/site-request`, body, auth);
      setSent(data);
      setOpen(false);
    } catch (err) {
      toast.error(apiErrorMessage(err, t('siteRequest.failed', 'Could not send. Please try again.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section ref={ref} className={box} style={boxStyle} data-testid="site-request">
      {!sent && !open && ctx?.dismiss && (
        <button type="button" onClick={() => ctx.dismiss(ID)} aria-label={t('siteRequest.notNow', 'Not now')}
          className="absolute top-1 end-1 w-11 h-11 grid place-items-center rounded-lg" style={{ color: 'var(--brand-muted)' }}>
          <X size={18} />
        </button>
      )}
      <div className="flex items-start gap-3 pe-8">
        <Globe size={22} className="shrink-0 mt-1" style={{ color: 'var(--gold)' }} aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-head)', color: 'var(--ink)' }}>
            {t('siteRequest.title', 'Get your own website')}
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--brand-muted)' }}>
            {sent?.payment
              ? t('siteRequest.paidLead', 'Paid {{price}}, thank you. We are putting your website live and will message you when it is up.', { price: money(sent.payment, i18n.language) })
              : sent?.quote && !open
              ? t('siteRequest.quotedLead', 'Your draft website is ready. Look it over, then pay below and we put it live.')
              : sent && !open
              ? t('siteRequest.sentLead', 'We have your request and will message you to plan your website.')
              : t('siteRequest.lead', 'A website designed for your business alone, with your photos, your products and its own look. We already have what you added here, so there are only three questions.')}
          </p>
        </div>
      </div>

      {sent?.quote?.draft_url && !open && (
        <a href={sent.quote.draft_url} target="_blank" rel="noopener noreferrer" className={`${primary} mt-4 border`} style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }} data-testid="site-request-draft">
          {t('siteRequest.seeDraft', 'See your draft website')}
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      )}

      {sent?.quote && !sent.payment && !open && <SitePay businessId={biz.id} quote={sent.quote} onPaid={setSent} />}

      {!open && !sent?.payment && (
        <button type="button" onClick={edit} className={`${primary} mt-4`} style={sent ? { color: 'var(--gold)' } : primaryStyle} data-testid="site-request-open">
          {sent ? t('siteRequest.change', 'Change my answers') : t('siteRequest.start', 'Tell us what you want')}
        </button>
      )}

      {open && (
        <form onSubmit={send} className="mt-4 space-y-4">
          <fieldset>
            <legend className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{t('siteRequest.wantsQ', 'What should it do most?')}</legend>
            <div className="flex flex-wrap gap-2 mt-2">
              {WANTS.map((w) => (
                <button key={w} type="button" aria-pressed={form.wants.includes(w)} onClick={() => toggle(w)}
                  className="px-3 py-2 rounded-full border text-sm min-h-[44px]"
                  style={form.wants.includes(w)
                    ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }
                    : { borderColor: 'var(--brand-border)', color: 'var(--ink)' }}>
                  {t(`siteRequest.want.${w}`, { orders: 'Take orders', bookings: 'Take bookings', show: 'Show my work', stand_out: 'Stand out from others' }[w])}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{t('siteRequest.looksQ', 'A look you like (optional)')}</legend>
            <p className="text-sm mt-1" style={{ color: 'var(--brand-muted)' }}>
              {t('siteRequest.looksHint', 'Links to websites or posts you like, or screenshots and pictures of a look you love.')}
            </p>
            {form.links.map((l, i) => (
              <input key={i} dir="ltr" type="text" inputMode="url" value={l} maxLength={300}
                onChange={(e) => setLink(i, e.target.value)} aria-label={t('siteRequest.linkLabel', 'Link {{n}}', { n: i + 1 })}
                placeholder="www.example.com" className={inputCls} style={inputStyle} data-testid="site-request-link" />
            ))}
            <div className="flex flex-wrap gap-x-4 mt-2">
              {form.links.length < 3 && (
                <button type="button" onClick={() => setForm({ ...form, links: [...form.links, ''] })}
                  className="text-sm font-semibold min-h-[44px]" style={{ color: 'var(--gold)' }}>
                  {t('siteRequest.addLink', '+ Another link')}
                </button>
              )}
              {form.pictures.length < 6 && (
                <label className="inline-flex items-center gap-2 text-sm font-semibold min-h-[44px] cursor-pointer" style={{ color: 'var(--gold)' }}>
                  {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} aria-hidden="true" />}
                  {t('siteRequest.addPictures', 'Add pictures or screenshots')}
                  <input type="file" accept="image/*" multiple hidden disabled={uploading} data-testid="site-request-pictures"
                    onChange={(e) => { const f = [...(e.target.files || [])]; e.target.value = ''; addPictures(f); }} />
                </label>
              )}
            </div>
            {form.pictures.length > 0 && (
              <ul className="flex flex-wrap gap-2 mt-2">
                {form.pictures.map((u) => (
                  <li key={u} className="relative">
                    <img src={u} alt="" className="w-20 h-20 object-cover rounded-lg border" style={{ borderColor: 'var(--brand-border)' }} />
                    <button type="button" onClick={() => setForm((f) => ({ ...f, pictures: f.pictures.filter((x) => x !== u) }))}
                      aria-label={t('siteRequest.removePicture', 'Remove picture')}
                      className="absolute -top-2 -end-2 w-7 h-7 rounded-full grid place-items-center after:absolute after:-inset-2 after:content-['']"
                      style={{ background: 'var(--ink)', color: '#fff' }}>
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
          <label className="block text-sm font-semibold" style={{ color: 'var(--ink)' }}>
            {t('siteRequest.noteQ', 'Anything else we should know? (optional)')}
            <textarea dir="auto" rows={3} value={form.note} maxLength={600}
              onChange={(e) => setForm({ ...form, note: e.target.value })} className={inputCls} style={inputStyle} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || uploading} className={primary} style={primaryStyle} data-testid="site-request-send">
              {busy && <Loader2 size={14} className="animate-spin" />}
              {t('siteRequest.send', 'Send')}
            </button>
            <button type="button" onClick={() => setOpen(false)} disabled={busy}
              className="px-4 py-2 rounded-lg text-sm font-semibold min-h-[44px]" style={{ color: 'var(--brand-muted)' }}>
              {t('siteRequest.cancel', 'Cancel')}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
