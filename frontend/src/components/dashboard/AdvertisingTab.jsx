/**
 * The Advertising section (Tzvi, 5 Nov 2026): one place with the ads, the
 * personal link and its QR code. The same page for a business, a rental and
 * Super Admin, who advertises the site itself: `targets` is all that differs.
 * A target is { type, id, name, ...the record itself }.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { PageLoading, LoadFailed } from '../common/LoadState';
import { useSearchParams } from 'react-router-dom';
import ShareListingsPanel from './ShareListingsPanel';
import AdMaker from './AdMaker';
import QrShareCard from '../common/QrShareCard';
import ShareLinkButtons from '../common/ShareLinkButtons';
import { BadgeCheck, Download, Share2 } from 'lucide-react';

// The free moving ad made at sign-up (backend/utils/moving_ad.py): sent to the phone's share sheet as a video file,
// the way the ad maker sends its own videos; downloaded where a browser cannot share files.
async function shareClip(src, text) {
  const blob = await (await fetch(src)).blob();
  const file = new File([blob], 'moving-ad.mp4', { type: 'video/mp4' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], text }).catch(() => {});
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// A person's own businesses and rentals, as targets.
export function AdvertisingSection({ API, token, properties, ownerId }) {
  const [businesses, setBusinesses] = useState(null);
  useEffect(() => {
    axios.get(`${API}/marketplace/businesses`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => setBusinesses(data)).catch(() => setBusinesses([]));
  }, [API, token]);
  if (!businesses) return <PageLoading className="py-10" />;
  const targets = [
    ...businesses.map((b) => ({ ...b, type: 'business', id: b.id, name: b.name })),
    ...(properties || []).map((p) => ({ ...p, type: 'property', name: p.title })),
  ];
  return (
    <>
      <AdvertisingTab API={API} token={token} targets={targets} />
      {(properties || []).length > 0 && (
        <div className="mt-4" data-testid="advertising-all-rentals">
          <ShareListingsPanel userId={ownerId} propertyCount={properties.length} API={API} token={token} />
        </div>
      )}
    </>
  );
}

export default function AdvertisingTab({ API, token, targets }) {
  const { t } = useTranslation();
  // The business card, a listing or an "ad is ready" line sends people here with what to open.
  const [params] = useSearchParams();
  const wanted = targets.findIndex((x) => String(x.id) === params.get('target'));
  const [idx, setIdx] = useState(wanted >= 0 ? wanted : 0);
  const [start] = useState(() => (params.get('look') || params.get('item') ? { look: params.get('look') || undefined, item: params.get('item') || undefined } : null));
  const [link, setLink] = useState(null);
  const target = targets[Math.min(idx, targets.length - 1)];
  const type = target?.type;
  const id = target?.id;

  const shown = useRef('');
  shown.current = `${type}-${id}`;
  const load = useCallback(async () => {
    if (!id) return;
    const auth = { headers: { Authorization: `Bearer ${token}` } };
    const asked = `${type}-${id}`;
    const got = await axios.post(`${API}/short-links`, { target_type: type, target_id: id }, auth).then((r) => r.data).catch(() => 'error');
    // A late reply for the business picked before must not show its link under this one.
    if (shown.current === asked) setLink(got);
  }, [API, token, type, id]);
  useEffect(() => { setLink(null); load(); }, [load]);

  if (!target) return null;
  // On their own address once it works (short_links.py `host`); visits are still counted.
  const url = link && link !== 'error' ? `${link.host ? `https://${link.host}` : window.location.origin}${link.path}` : '';
  const card = 'rounded-xl border bg-white p-4 sm:p-5';
  const border = { borderColor: 'var(--brand-border)' };
  const heading = { fontFamily: 'var(--font-head)', color: 'var(--ink)' };

  return (
    <div className="space-y-4" data-testid="advertising-tab">
      {targets.length > 1 && (
        <label className="block text-sm font-semibold" style={{ color: 'var(--ink)' }}>
          {t('advertising.which', 'What are you advertising?')}
          <select className="mt-1 block w-full sm:w-80 rounded-lg border px-3 py-2 text-sm font-normal" value={idx}
            onChange={(e) => setIdx(Number(e.target.value))} data-testid="advertising-target">
            {targets.map((x, i) => <option key={`${x.type}-${x.id}`} value={i}>{x.name}</option>)}
          </select>
        </label>
      )}

      {target.moving_ad?.url && (
        <section className={card} style={border} data-testid="advertising-moving-ad">
          <h2 className="text-lg font-semibold mb-1" style={heading}>{t('advertising.movingTitle', 'Your moving ad')}</h2>
          <p className="text-sm mb-3" style={{ color: 'var(--brand-muted)' }}>
            {t('advertising.movingBody', 'We made this short clip from your product photo. Share it on WhatsApp Status, Instagram or anywhere you post.')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <video src={target.moving_ad.url} muted loop playsInline autoPlay
              className="w-full max-w-[240px] max-h-[50vh] rounded-xl bg-gray-100 object-contain" />
            <button type="button" onClick={() => shareClip(target.moving_ad.url, url)}
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold"
              data-testid="advertising-moving-share">
              {navigator.canShare ? <Share2 size={15} /> : <Download size={15} />}
              {navigator.canShare ? t('advertising.movingShare', 'Share the clip') : t('advertising.movingSave', 'Download the clip')}
            </button>
          </div>
        </section>
      )}

      <section className={card} style={border} data-testid="advertising-ads">
        <h2 className="text-lg font-semibold mb-3" style={heading}>{t('advertising.adsTitle', 'Your ads')}</h2>
        <AdMaker key={`${type}-${id}`} inline API={API} token={token} targetType={type} target={target} start={idx === wanted ? start : null} />
      </section>

      <section className={card} style={border} data-testid="advertising-link">
        <h2 className="text-lg font-semibold mb-1" style={heading}>{t('advertising.linkTitle', 'Your link and QR code')}</h2>
        <p className="text-sm mb-3" style={{ color: 'var(--brand-muted)' }}>
          {t('advertising.linkBody', 'Both go to the same place and stay the same forever, so they are safe to print.')}
        </p>
        {url ? (
          <div className="grid sm:grid-cols-2 gap-5 items-start">
            <div className="min-w-0 space-y-3">
              {link.host && (
                <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  style={{ background: 'var(--success-bg)', color: 'var(--success)' }} data-testid="advertising-own-address">
                  <BadgeCheck size={14} aria-hidden="true" />{t('advertising.ownAddress', 'Your own address')}
                </span>
              )}
              <p className="text-sm font-semibold break-all" dir="ltr" style={{ color: 'var(--ink)' }} data-testid="advertising-url">{url}</p>
              <ShareLinkButtons url={url} testidPrefix="advertising-share" />
              <p className="text-sm" style={{ color: 'var(--ink)' }} data-testid="advertising-visits">
                {t('advertising.visits', 'Visits so far: {{n}}', { n: link.scan_count || 0 })}
              </p>
            </div>
            {/* The code keeps our address: printed signs outlive a lapsed own address, and it lands there while it works. */}
            <QrShareCard url={`${window.location.origin}${link.path}`} filename={`myisraelrental-${link.slug}-qr`} testidPrefix="advertising-qr" />
          </div>
        ) : (
          link === 'error' ? <LoadFailed className="py-4" onRetry={() => { setLink(null); load(); }} /> : <PageLoading className="py-4" />
        )}
      </section>

    </div>
  );
}
