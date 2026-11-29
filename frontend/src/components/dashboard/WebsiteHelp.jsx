/**
 * "Change your website", on a business card whose site we designed (Tzvi, 29 Nov 2026, from Cakes by Tova: "make sure
 * its not complicated for her to do in her dashboard make it very user friendly"). One plain row per thing an owner
 * asks us to do, each with the one button that does it. Nothing new to learn: every row opens a screen that exists.
 *   - words or a photo on the site: the page editor
 *   - a price, an item, its photo, sold out, a holiday menu on or off: the listings (the site follows them,
 *     public/pages/mir-listings.js)
 *   - closed for a week: Pause orders (the site's Add buttons stop, public/pages/mir-paused.js)
 */
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Palette, Tag, PauseCircle, CalendarHeart, BadgePercent } from 'lucide-react';
import SiteDeal from './SiteDeal';

export default function WebsiteHelp({ business, onListings, API, auth, onSaved }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // only a site with a holiday place (data-mir-holiday) shows and hides a holiday part by itself
  const [follows, setFollows] = useState(false);
  const [dealOpen, setDealOpen] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(`/pages/${business.slug}/index.html`).then((r) => (r.ok ? r.text() : '')).then((h) => { if (live) setFollows(/data-mir-holiday/.test(h)); }).catch(() => {});
    return () => { live = false; };
  }, [business.slug]);
  // after its last day the site drops the deal by itself (page_edits.live_deal); say so here too (dead-ends audit 29 Nov 2026)
  const dealEnded = !!business.deal?.ends_on && business.deal.ends_on < new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
  const rows = [
    [Palette, t('websiteHelp.words', 'Change words or a photo on your site'), t('websiteHelp.wordsHow', 'Tap anything on the page to change it.'),
      t('websiteHelp.wordsBtn', 'Edit your page'), () => navigate(`/dashboard/page-editor/${business.id}`)],
    [Tag, t('websiteHelp.items', 'Add an item, change a price or a photo, or mark it sold out'), t('websiteHelp.itemsHow', 'Your site shows your listings as they are. Turn off "In stock" when something is sold out.'),
      t('websiteHelp.itemsBtn', 'Your listings'), onListings],
    follows && [CalendarHeart, t('websiteHelp.holiday', 'Show or hide a holiday menu'), t('websiteHelp.holidayHow', 'Pause the holiday listing and its part of your site goes away. Turn it back on and it comes back. A new holiday listing gets its own part of the site.'),
      t('websiteHelp.holidayBtn', 'Your listings'), onListings],
    [BadgePercent, t('websiteHelp.deal', 'Advertise a special deal'), business.deal?.title ? (dealEnded ? t('websiteHelp.dealEnded', 'Its last day has passed, so it is off your site: {{title}}', { title: business.deal.title }) : t('websiteHelp.dealOn', 'On your site now: {{title}}', { title: business.deal.title })) : t('websiteHelp.dealHow', 'A card on your site with your deal, until the day you choose.'),
      dealOpen ? t('websiteHelp.dealClose', 'Close') : (business.deal?.title ? t('websiteHelp.dealEdit', 'Change the deal') : t('websiteHelp.dealBtn', 'Add a deal')), () => setDealOpen(!dealOpen), 'deal'],
    [PauseCircle, t('websiteHelp.pause', 'Close orders for a while'), t('websiteHelp.pauseHow', 'Your site says when orders open again, and nobody can order until then.'),
      t('websiteHelp.pauseBtn', 'Pause orders'), () => navigate(`/dashboard?tab=orders&panel=pause&business=${encodeURIComponent(business.id)}`)],
  ].filter(Boolean);
  return (
    <div className="col-span-full rounded-xl border p-3 sm:p-4" style={{ borderColor: 'var(--brand-border)', background: '#F9FAFB' }} data-testid={`website-help-${business.id}`}>
      <h4 className="text-sm font-bold mb-2" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{t('websiteHelp.title', 'Change your website')}</h4>
      <ul className="space-y-2">
        {rows.map(([Icon, what, how, btn, go, id]) => (
          <li key={what} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Icon size={16} aria-hidden="true" style={{ color: 'var(--gold)', flex: 'none' }} />
            <div className="flex-1 min-w-[12rem]">
              <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{what}</p>
              <p className="text-xs" style={{ color: '#666666' }}>{how}</p>
            </div>
            <button type="button" onClick={go} aria-expanded={id === 'deal' ? dealOpen : undefined} className="min-h-[44px] px-3 rounded-lg bg-black text-white text-xs font-semibold">{btn}</button>
            {id === 'deal' && dealOpen && <div className="basis-full"><SiteDeal API={API} auth={auth} business={business} onSaved={() => { setDealOpen(false); if (onSaved) onSaved(); }} /></div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
