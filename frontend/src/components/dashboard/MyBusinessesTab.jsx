/**
 * Dashboard → Businesses (spec M8).
 *
 * A person can run more than one business — a landlord who also does AC
 * repair, a mover who also sells furniture. Until this screen existed the
 * data model allowed it and nothing let anyone do it.
 *
 * Deactivate rather than delete, deliberately: it hides the business and
 * its listings from the public but keeps its reviews, which are the one
 * thing an owner cannot recreate. The confirm says exactly how many
 * listings will disappear, because "deactivate" on its own does not tell
 * anyone what they are about to hide.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { PageLoading, LoadFailed } from '../common/LoadState';
import { apiErrorMessage } from '../../utils/apiError';
import { Briefcase, Plus, Loader2, Eye, EyeOff, Check, X, Pencil, Palette, LayoutList, Timer, Megaphone, MessageSquare, Info, BellRing, PauseCircle, Globe } from 'lucide-react';
import TextNotificationsPanel from './TextNotificationsPanel';
import { askForNotice } from './NoticeEditor';
import { toast } from 'sonner';
import CoverPlaceholder from '../common/CoverPlaceholder';
import BusinessDetailsForm from './BusinessDetailsForm';
import BusinessPageEditor from './BusinessPageEditor';
import BlockTimePanel from './BlockTimePanel';
import CalendarSyncPanel from './CalendarSyncPanel';
import MyGigsTab from './MyGigsTab';
import { BusinessHoursPanel } from './OrdersTab';
import LookingForYou from './LookingForYou';
import ReviewBadgePanel from './ReviewBadgePanel';
import { nextHoliday } from './AdMaker';
import { businessPublicUrl } from '../../utils/businessHost';
import { handBuiltList } from '../../utils/handBuiltPages';
import WebsiteHelp from './WebsiteHelp';

const MAX_ACTIVE = 5;

/** The business the dashboard is showing, remembered across visits and shared with Web address. */
export const BIZ_KEY = 'dashboard.biz';
export const pickSaved = (items, wanted) => {
  let saved = null;
  try { saved = localStorage.getItem(BIZ_KEY); } catch { /* private mode */ }
  return items.find((b) => b.id === wanted) || items.find((b) => b.id === saved) || items.find((b) => b.active) || items[0];
};

const ToolGroup = ({ title, children }) => (
  <section>
    <h3 className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--brand-muted)' }}>{title}</h3>
    <div className="flex flex-col gap-2 [&>button]:w-full">{children}</div>
  </section>
);

const Tool = ({ Icon, onClick, testid, tour, expanded, children }) => (
  <button type="button" onClick={onClick} aria-expanded={expanded}
    className="flex items-center gap-2.5 w-full min-h-[48px] px-3 rounded-xl border bg-white text-sm font-semibold text-start hover:bg-[#F9FAFB]"
    style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid={testid} data-tour={tour}>
    <Icon size={16} className="shrink-0" style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
    <span className="flex-1">{children}</span>
  </button>
);

export default function MyBusinessesTab({ API, token }) {
  const { t } = useTranslation();
  const [items, setItems] = useState(null);
  // Businesses whose page was designed for them: theirs is edited in place
  // (pages/PageEditor.jsx), not with the page designer.
  const [handBuilt, setHandBuilt] = useState([]);
  useEffect(() => { handBuiltList().then(setHandBuilt); }, []);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  // Which business is open. The dashboard tab stays put; this is a view
  // WITHIN it, so the tab bar and the browser's back button behave the
  // way someone expects from a dashboard rather than a page tree.
  const [openBiz, setOpenBiz] = useState(null);
  // Per business: visits from its ads this week and the products with no ad
  // yet (GET /ads/summary), for the "your ad is ready" line on its card.
  const [adSummary, setAdSummary] = useState({});
  const [holiday] = useState(() => nextHoliday());
  // One home for ads, the link and the QR code (Tzvi, 6 Nov 2026).
  const openAd = (b, start = null) => {
    const q = new URLSearchParams({ tab: 'advertising', target: b.id, ...(start || {}) });
    navigate(`/dashboard?${q}`);
  };
  // Which business is having its Good-to-know facts edited (spec C6).
  const [detailsBiz, setDetailsBiz] = useState(null);
  // `&field=` from a checklist row: the details form opens at that field.
  const [detailsField, setDetailsField] = useState(null);
  // K3 — which business's PAGE is being designed. A separate full-screen
  // view rather than a third modal: the preview needs the whole width to
  // show a page at the shape a customer reads it in.
  const [designBiz, setDesignBiz] = useState(null);
  const [editName, setEditName] = useState('');
  const [selId, setSelId] = useState(null);
  const pickBiz = (id) => {
    setSelId(id);
    setHoursBizId(null);
    setTextsBizId(null);
    try { localStorage.setItem(BIZ_KEY, id); } catch { /* private mode */ }
  };

  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const [loadErr, setLoadErr] = useState(false);
  const load = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/marketplace/businesses`, auth);
      setItems(data);
    } catch {
      setLoadErr(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API, token]);

  useEffect(() => { load(); }, [load]);
  const loadAdSummary = useCallback(() => {
    axios.get(`${API}/ads/summary`, auth).then(({ data }) => setAdSummary(data.businesses || {})).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API, token]);
  useEffect(() => { loadAdSummary(); }, [loadAdSummary]);

  // `?details=<business id | 1>` opens the Business details form on
  // arrival. The setup checklist, the listing page's owner link and the
  // public page's owner button all send people here for hours, areas and
  // the logo - and landing on the card with a small "Business details"
  // link at its foot was not enough: an owner wrote in that he could not
  // find where to change his hours. Consumed once, then removed from the
  // URL so a reload or Cancel does not reopen it.
  const [hoursBizId, setHoursBizId] = useState(null);
  const [textsBizId, setTextsBizId] = useState(null);
  const hoursRef = React.useRef(null);
  useEffect(() => { if (hoursBizId) hoursRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [hoursBizId]);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  useEffect(() => {
    if (!items || items.length === 0) return;   // items is null until the first load
    const wantDetails = searchParams.get('details');
    const wantServices = searchParams.get('services');
    // `?design=<business id>`, from the sidebar's Design your page.
    const wantDesign = searchParams.get('design');
    if (wantDesign) {
      const biz = items.find((b) => b.id === wantDesign);
      searchParams.delete('design');
      setSearchParams(searchParams, { replace: true });
      if (biz) {
        handBuiltList().then((built) => {
          if (built.includes(biz.slug)) navigate(`/dashboard/page-editor/${biz.id}`);
          else setDesignBiz(biz);
        });
      }
      return;
    }
    if (!wantDetails && !wantServices) return;
    if (wantDetails === '0') {
      // `0` closes it: the walk's stops on this page that are not about the
      // details window ask for it shut, or the one opened by the bio-link
      // stop stayed open over the next stops (19 Oct 2026).
      setDetailsBiz(null);
    } else if (wantDetails) {
      // `1` is the checklist's "any of mine" sentinel (the backend computes
      // that list across all businesses). A real id that matches nothing
      // opens NOTHING - the positional fallback would have opened, and let
      // the owner save over, whichever business sorts first.
      const target = wantDetails === '1' ? items[0] : items.find((b) => b.id === wantDetails);
      if (target) { setDetailsBiz(target); setSelId(target.id); setDetailsField(searchParams.get('field')); }
    }
    // `?services=<id>` opens the business's services (listings, photos,
    // add/edit) - the screen that was only reachable by clicking the
    // business NAME, which one owner never found.
    if (wantServices) {
      const target = wantServices === '1' ? items[0] : items.find((b) => b.id === wantServices);
      if (target) setOpenBiz(target);
    }
    const next = new URLSearchParams(searchParams);
    next.delete('details');
    next.delete('services');
    next.delete('field');
    setSearchParams(next, { replace: true });
    // `searchParams` too, not only `items`: the walk's "Do it now" adds
    // `details=1` to the page the owner is already on, which does not
    // remount this tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, searchParams]);

  const add = async (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (clean.length < 2) return;
    setBusy(true);
    try {
      await axios.post(`${API}/marketplace/businesses`, { name: clean }, auth);
      setName('');
      setAdding(false);
      await load();
      toast.success(t('businesses.added', 'Business added'));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('businesses.addFailed', 'Could not add that business'), t));
    } finally {
      setBusy(false);
    }
  };

  const rename = async (id) => {
    const clean = editName.trim();
    if (clean.length < 2) return;
    setBusy(true);
    try {
      await axios.patch(`${API}/marketplace/businesses/${id}`, { name: clean }, auth);
      setEditingId(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, t('businesses.saveFailed', 'Could not save'), t));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (biz) => {
    // Turning one OFF hides listings, so say how many first. Turning one
    // back on takes nothing away and needs no confirmation.
    if (biz.active) {
      const msg = biz.gig_count
        ? t('businesses.confirmHide', {
            defaultValue:
              'Hide "{{name}}"? Its {{n}} listing(s) stop showing publicly. Reviews are kept, and you can switch it back on any time.',
            name: biz.name,
            n: biz.gig_count,
          })
        : t('businesses.confirmHideEmpty', {
            defaultValue: 'Hide "{{name}}"? You can switch it back on any time.',
            name: biz.name,
          });
      // eslint-disable-next-line no-alert
      if (!window.confirm(msg)) return;
    }
    setBusy(true);
    try {
      await axios.patch(`${API}/marketplace/businesses/${biz.id}`, { active: !biz.active }, auth);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, t('businesses.saveFailed', 'Could not save'), t));
    } finally {
      setBusy(false);
    }
  };

  // Inside a business: its own listings, in its own vocabulary.
  const detailsModal = detailsBiz ? (
    <BusinessDetailsForm
      business={detailsBiz}
      API={API}
      token={token}
      focusField={detailsField}
      onClose={() => { setDetailsBiz(null); setDetailsField(null); }}
      onSaved={load}
    />
  ) : null;

  if (designBiz) {
    return (
      <BusinessPageEditor
        business={designBiz}
        API={API}
        token={token}
        onClose={() => setDesignBiz(null)}
        onSaved={load}
      />
    );
  }

  if (openBiz) {
    return (
      <MyGigsTab
        API={API}
        token={token}
        business={openBiz}
        onBack={() => { setOpenBiz(null); load(); }}
      />
    );
  }

  if (items === null && loadErr) return <LoadFailed onRetry={() => { setLoadErr(false); load(); }} />;
  if (items === null) return <PageLoading className="py-16" />;

  const activeCount = items.filter((b) => b.active).length;
  const atCap = activeCount >= MAX_ACTIVE;
  const sel = items.length ? pickSaved(items, selId) : null;

  return (
    <div data-testid="my-businesses-tab">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
          {t('businesses.title', 'Your businesses')}
        </h2>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            disabled={atCap}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white disabled:opacity-50"
            style={{ background: 'var(--brand-primary)' }}
            data-testid="businesses-add-open"
          >
            <Plus size={13} /> {t('businesses.add', 'Add a business')}
          </button>
        )}
      </div>
      <p className="text-sm mb-4" style={{ color: 'var(--brand-muted)' }}>
        {atCap
          ? t('businesses.atCap', 'You have the maximum of {{n}} active businesses. Hide one to add another.', { n: MAX_ACTIVE })
          : t('businesses.body', 'Run more than one? Add each separately - they each get their own listings, page and QR code.')}
      </p>

      {adding && (
        <form onSubmit={add} className="flex flex-wrap gap-2 mb-5" data-testid="businesses-add-form">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('businesses.namePh', 'Business name - e.g. Cohen Movers')}
            className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border text-sm"
            style={{ borderColor: 'var(--brand-border)' }}
            data-testid="businesses-name-input"
          />
          <button
            type="submit"
            disabled={busy || name.trim().length < 2}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
            style={{ background: 'var(--brand-primary)' }}
            data-testid="businesses-add-submit"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : t('businesses.save', 'Save')}
          </button>
          <button
            type="button"
            onClick={() => { setAdding(false); setName(''); }}
            className="px-3 py-2 rounded-lg text-sm font-semibold"
            style={{ color: 'var(--brand-muted)' }}
          >
            {t('businesses.cancel', 'Cancel')}
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ borderColor: 'var(--brand-border)', color: 'var(--brand-muted)' }}
          data-testid="businesses-empty"
        >
          <Briefcase size={22} className="inline mb-2" />
          <p className="text-sm">{t('businesses.empty', 'No businesses yet. Add one to start listing.')}</p>
        </div>
      ) : (
        <>
        {/* One business at a time, its tools in three groups (Tzvi, 10 Dec 2026:
            "disorganized"; five cards of twelve buttons each). The switcher
            picks which; the sidebar and the phone bar reach everything else. */}
        {items.length > 1 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4 -mx-1 px-1" role="tablist" aria-label={t('businesses.switch', 'Your businesses')} data-testid="business-switcher">
            {items.map((x) => (
              <button key={x.id} type="button" role="tab" aria-selected={x.id === sel.id} onClick={() => pickBiz(x.id)}
                className="shrink-0 inline-flex items-center gap-2 ps-1.5 pe-3 min-h-[44px] rounded-full border text-sm font-semibold"
                style={x.id === sel.id ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' } : { borderColor: 'var(--brand-border)', color: 'var(--ink)', opacity: x.active ? 1 : 0.6 }}
                data-testid={`business-switch-${x.id}`}>
                <span className="size-8 rounded-full overflow-hidden shrink-0 bg-white">
                  {x.logo_url ? <img src={x.logo_url} alt="" className="w-full h-full object-cover" /> : <CoverPlaceholder name={x.name} category={(x.categories || [])[0]} className="w-full h-full" />}
                </span>
                <span className="max-w-[12rem] truncate" dir="auto">{x.name}</span>
              </button>
            ))}
          </div>
        )}
        {[sel].map((b) => (
          <div key={b.id} className="rounded-2xl border bg-white" style={{ borderColor: 'var(--brand-border)' }} data-testid={`business-card-${b.id}`}>
            <div className="flex items-center gap-4 p-4 border-b" style={{ borderColor: 'var(--brand-border)' }}>
              <div className="size-16 sm:size-20 rounded-xl overflow-hidden shrink-0" style={{ opacity: b.active ? 1 : 0.6 }}>
                {b.logo_url ? <img src={b.logo_url} alt="" className="w-full h-full object-cover" />
                  : <CoverPlaceholder name={b.name} category={(b.categories || [])[0]} className="w-full h-full" />}
              </div>
              <div className="min-w-0 flex-1">
                {editingId === b.id ? (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      <input value={editName} onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 min-w-0 px-2 py-1 rounded border text-sm" style={{ borderColor: 'var(--brand-border)' }}
                        data-testid={`business-rename-input-${b.id}`} />
                      <button type="button" onClick={() => rename(b.id)} disabled={busy} className="p-1.5 rounded" style={{ color: 'var(--brand-primary)' }}
                        aria-label={t('businesses.save', 'Save')} data-testid={`business-rename-save-${b.id}`}><Check size={14} /></button>
                      <button type="button" onClick={() => setEditingId(null)} className="p-1.5 rounded" style={{ color: 'var(--brand-muted)' }}
                        aria-label={t('businesses.cancel', 'Cancel')}><X size={14} /></button>
                    </div>
                    {/* The address follows a rename, and old links keep working. */}
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--brand-muted)' }} data-testid={`business-rename-hint-${b.id}`}>
                      {t('businesses.renameHint', 'Your page address updates to match. Your old link keeps working, so anything already shared or printed still opens your page.')}
                    </p>
                  </div>
                ) : (
                  <button type="button" onClick={() => setOpenBiz(b)} className="block max-w-full text-start text-lg font-bold truncate hover:underline"
                    style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }} title={t('businesses.open', 'Open')} dir="auto" data-testid={`business-name-${b.id}`}>
                    {b.name}
                  </button>
                )}
                <div className="flex flex-wrap items-center gap-x-3 text-xs mt-0.5" style={{ color: 'var(--brand-muted)' }}>
                  {!b.active && <span className="font-semibold">{t('businesses.hidden', 'hidden')}</span>}
                  <button type="button" onClick={() => { setEditingId(b.id); setEditName(b.name); }} className="inline-flex items-center gap-1 min-h-[32px] font-semibold" data-testid={`business-rename-${b.id}`}>
                    <Pencil size={12} /> {t('businesses.rename', 'Rename')}
                  </button>
                  <button type="button" onClick={() => toggleActive(b)} disabled={busy} className="inline-flex items-center gap-1 min-h-[32px] font-semibold disabled:opacity-60"
                    style={{ color: b.active ? undefined : 'var(--brand-primary)' }} data-testid={`business-toggle-${b.id}`}>
                    {b.active ? <EyeOff size={12} /> : <Eye size={12} />} {b.active ? t('businesses.hide', 'Hide') : t('businesses.show', 'Show')}
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 space-y-5">
              {/* The services: the thing owners came for first. */}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setOpenBiz(b)} className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold"
                  style={{ background: 'var(--action, #000)', color: 'var(--action-ink, #fff)' }} data-testid={`business-services-${b.id}`} data-tour="business-services">
                  <LayoutList size={15} /> {t('businesses.manageServices', 'Services & photos')} <span className="opacity-80">({b.gig_count || 0})</span>
                </button>
                <button type="button" onClick={() => navigate(`/businesses/add?business=${encodeURIComponent(b.id)}`)}
                  className="inline-flex items-center gap-1 px-4 min-h-[44px] rounded-full border text-sm font-semibold" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
                  data-testid={`business-add-service-${b.id}`}>
                  <Plus size={15} /> {t('businesses.addServiceCta', 'Add a service')}
                </button>
              </div>

              {/* To do: what is waiting for them, in one place. */}
              {adSummary[b.id] && (holiday || adSummary[b.id].unadvertised?.length > 0 || adSummary[b.id].week_visits > 0) && (
                <div className="rounded-xl px-4 py-3 space-y-1.5" style={{ background: '#F9FAFB' }} data-testid={`business-ad-nudge-${b.id}`}>
                  <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--brand-muted)' }}>{t('businesses.todo', 'To do')}</p>
                  {holiday && (
                    <button type="button" onClick={() => openAd(b, { look: holiday })} className="flex items-center gap-2 min-h-[36px] text-sm font-semibold text-start" style={{ color: 'var(--brand-primary)' }} data-testid={`business-ad-holiday-${b.id}`}>
                      <Megaphone size={14} aria-hidden="true" /> {t('ads.nudgeHoliday', '{{holiday}} is coming: your {{holiday}} ad is ready', { holiday: t(`ads.look.${holiday}`) })}
                    </button>
                  )}
                  {adSummary[b.id].unadvertised?.length > 0 && (
                    <button type="button" onClick={() => openAd(b, { item: adSummary[b.id].unadvertised[0] })} className="flex items-center gap-2 min-h-[36px] text-sm font-semibold text-start" style={{ color: 'var(--brand-primary)' }} data-testid={`business-ad-item-${b.id}`}>
                      <Megaphone size={14} aria-hidden="true" /> {t('ads.nudgeItem', 'Your ad for {{item}} is ready', { item: adSummary[b.id].unadvertised[0] })}
                    </button>
                  )}
                  {adSummary[b.id].week_visits > 0 && (
                    <p className="text-sm" style={{ color: 'var(--ink)' }} data-testid={`business-ad-visits-${b.id}`}>{t('ads.nudgeVisits', 'Visits from your ads this week: {{n}}', { n: adSummary[b.id].week_visits })}</p>
                  )}
                </div>
              )}

              <div className="grid gap-5 lg:grid-cols-3" data-testid={`business-settings-${b.id}`}>
                <ToolGroup title={t('businesses.groupPage', 'Your page')}>
                  {handBuilt.includes(b.slug) ? (
                    <Tool Icon={Palette} onClick={() => navigate(`/dashboard/page-editor/${b.id}`)} testid={`business-edit-page-${b.id}`}>{t('pageEditor.open', 'Edit your page')}</Tool>
                  ) : (
                    <Tool Icon={Palette} onClick={() => setDesignBiz(b)} testid={`business-design-${b.id}`} tour="business-design">{t('pageDesign.open', 'Design your page')}</Tool>
                  )}
                  <Tool Icon={Info} onClick={() => setDetailsBiz(b)} testid={`business-details-${b.id}`}>{t('businesses.editDetailsHours', 'Details and opening hours')}</Tool>
                  <Tool Icon={Globe} onClick={() => navigate(`/dashboard?tab=web-address&biz=${encodeURIComponent(b.id)}`)} testid={`business-web-address-${b.id}`}>{t('dashboard.webAddress', 'Web address')}</Tool>
                  <Tool Icon={BellRing} onClick={() => { askForNotice(); if (handBuilt.includes(b.slug)) navigate(`/dashboard/page-editor/${b.id}`); else setDesignBiz(b); }} testid={`business-notice-${b.id}`}>{t('notice.cardButton', 'Notice on my page')}</Tool>
                  {handBuilt.includes(b.slug) && <WebsiteHelp business={b} onListings={() => setOpenBiz(b)} API={API} auth={auth} onSaved={load} />}
                </ToolGroup>
                <ToolGroup title={t('businesses.groupOrders', 'Orders and delivery')}>
                  <Tool Icon={Timer} onClick={() => { setTextsBizId(null); setHoursBizId(hoursBizId === b.id ? null : b.id); }} expanded={hoursBizId === b.id} testid={`business-hours-${b.id}`} tour="business-hours">{t('businesses.hoursFees', 'Hours, delivery & fees')}</Tool>
                  <Tool Icon={PauseCircle} onClick={() => { setTextsBizId(null); setHoursBizId(b.id); }} testid={`business-pause-${b.id}`}>{t('pauseOrders.cardButton', 'Pause orders for a holiday')}</Tool>
                  <Tool Icon={MessageSquare} onClick={() => { setHoursBizId(null); setTextsBizId(textsBizId === b.id ? null : b.id); }} expanded={textsBizId === b.id} testid={`business-texts-${b.id}`}>{t('orderTexts.title', 'Text notifications')}</Tool>
                </ToolGroup>
                <ToolGroup title={t('businesses.groupFound', 'Getting found')}>
                  <Tool Icon={Megaphone} onClick={() => openAd(b)} testid={`business-advertising-${b.id}`} tour="business-share">{t('advertising.cardButton', 'Advertising: ads, link and QR code')}</Tool>
                  <ReviewBadgePanel API={API} business={b} pageUrl={b.own_host ? `https://${b.own_host}` : businessPublicUrl(b.slug, b.id, { origin: 'https://myisraelrental.com' })} />
                </ToolGroup>
              </div>

              {/* Full width under the tools, for the business shown. */}
              {hoursBizId === b.id && (
                <div ref={hoursRef} data-testid="business-hours-panel">
                  <BusinessHoursPanel API={API} token={token} businessId={b.id} onClose={() => setHoursBizId(null)} />
                </div>
              )}
              {textsBizId === b.id && (
                <div data-testid="business-texts-panel">
                  <TextNotificationsPanel API={API} token={token} businessId={b.id} onClose={() => setTextsBizId(null)} />
                </div>
              )}
            </div>
          </div>
        ))}
        </>
      )}

      {/* About the person, not one business: their time off and calendar. */}
      <div className="mt-6 space-y-3">
        <LookingForYou API={API} token={token} />
        <BlockTimePanel API={API} token={token} />
        <CalendarSyncPanel API={API} token={token} />
      </div>

      {detailsModal}
    </div>
  );
}
