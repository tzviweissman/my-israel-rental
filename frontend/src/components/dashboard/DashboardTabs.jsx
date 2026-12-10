import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Layers, KeyRound, Home, Sparkles, Bell, Heart, MessageCircle, Briefcase,
  Inbox, MoreHorizontal, Store, Menu,
} from 'lucide-react';
import useDashboardNav from './useDashboardNav';

/**
 * Horizontal tab navigation for the Dashboard. Pure presentational —
 * caller owns the active state and passes role to control visibility.
 *
 * The tabs are DATA now, not markup (spec D2/D9). They used to be sixteen
 * hand-written <button> blocks in a flat row, which is why they could not
 * be grouped, counted, or moved into an overflow without rewriting each
 * one. A list of descriptors gets all three for free, and adding a tab is
 * one row rather than a copied block.
 *
 * Three groups, in this order, with a thin divider between them:
 *   listings  — what the user is offering
 *   activity  — what is happening to them
 *   account   — the rest
 *
 * A divider only appears between two groups that BOTH have something in
 * them, so a renter (who has no listings group at all) does not get a rule
 * floating at the start of their strip.
 */
const BASE =
  'w-[calc(50%-0.125rem)] min-h-[44px] py-2 px-3 rounded-lg text-sm font-medium transition-all text-start !justify-start';
// D8 — the strip read as a grey admin panel bolted onto a limestone site.
// These are the brand's own colours now. The ink/muted pair also fixes a
// contrast problem nobody had measured: gray-500 on gray-100 is 4.0:1,
// under the 4.5 an inactive-but-readable label needs.
const INACTIVE = 'text-[var(--brand-muted)] hover:text-[var(--ink)]';
const ACTIVE_TEAL = 'bg-white text-[var(--brand-primary)] shadow-sm';
const ACTIVE_GOLD = 'bg-white text-[var(--gold)] shadow-sm';
const ACTIVE_RED = 'bg-white text-red-500 shadow-sm';

// D4 — a count that is merely information, in the brand blue. Red is kept
// for the one thing that is genuinely time-sensitive (unread messages),
// which is what makes red mean anything at all: four red badges teach a
// person to ignore red.
const BADGE_NEUTRAL = 'bg-[var(--brand-primary)] text-white';
const BADGE_URGENT = 'bg-red-500 text-white';

const cls = (active, activeColor = ACTIVE_TEAL) =>
  `${BASE} ${active ? activeColor : INACTIVE}`;

// D9 — on a phone the strip WRAPS instead of scrolling sideways.
//
// The spec asked for an overflow "More" menu, and I built one first. Then
// I measured: at 375px the strip is 710px of tabs in a 343px box, so
// folding the four account tabs still leaves five that do not fit. The
// menu moved the scroll bar without removing it, and put half the
// dashboard behind a click.
//
// Wrapping to two short rows shows every tab at once, which is what the
// spec actually wanted ("tabs beyond the fold are effectively invisible")
// and what Tzvi asked for in the same breath — everything reachable. It
// costs about 40px of height and hides nothing.
//
// The More menu is kept in the code for the case where a future role has
// enough tabs to justify it, but it is off unless that happens.
const MOBILE_TAB_LIMIT = 99;

const DashboardTabs = ({
  activeTab, setActiveTab, role, user, unreadMessages = 0, hasPostedJobs = false,
  summary = {},
}) => {
  const { t } = useTranslation();
  // Property-listing tabs are hidden for pure service providers — they
  // only need bookings + messages + My Gigs.
  // My Gigs is unlocked for pure providers AND for anyone else (owner /
  // manager / renter / admin) who accepted the $0 provider trial from
  // the "Take Your Services to the Next Level" upsell modal.
  // ...but ALSO for anyone who simply has services, whatever their role.
  //
  // The role check alone was hiding people's own listings from them: an
  // owner who added a service could create it and then had no tab to
  // view, edit or delete it. Roles are not exclusive here — per CLAUDE.md
  // the site serves anyone with something to offer, and the multi-business
  // work assumes one person can be both a landlord and a plumber.
  //
  // Owning a gig is the honest test of whether this tab is useful to you.
  // It does not widen who may CREATE one — that is still the provider
  // check on the create path, untouched.

  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);
  const moreRef = useRef(null);

  // Width, not a media query in CSS, because the decision is about how many
  // tabs exist — which only JS knows — not about the viewport alone.
  useEffect(() => {
    const check = () => setIsNarrow(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const onDown = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setMoreOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  // The groups come from useDashboardNav, shared with the desktop sidebar,
  // so the two renderers cannot disagree about what exists. The role gating
  // that used to live here lives there now.
  const { groups: GROUPS } = useDashboardNav({ role, user, unreadMessages, hasPostedJobs, summary });

  const totalVisible = GROUPS.reduce((n, g) => n + g.tabs.length, 0);
  // Only fold when there is actually too much AND folding would help — an
  // overflow menu holding one item is worse than the item.
  const accountGroup = GROUPS.find((g) => g.key === 'account');
  const foldAccount = isNarrow && totalVisible > MOBILE_TAB_LIMIT && (accountGroup?.tabs.length || 0) > 1;
  const shownGroups = foldAccount ? GROUPS.filter((g) => g.key !== 'account') : GROUPS;
  const overflowTabs = foldAccount ? accountGroup.tabs : [];

  const allTabs = GROUPS.flatMap((g) => g.tabs);
  const currentLabel = allTabs.find((tab) => tab.id === activeTab)?.label;

  // Phones and tablets: a bar fixed to the bottom with the four most used
  // places and More, as Squarespace, Deel and Rover do (Tzvi, 10 Dec 2026).
  // More opens the full grouped list below as a sheet.
  const byId = (id) => allTabs.find((tab) => tab.id === id);
  const work = ['orders', 'appointments', 'bookings', 'members'].map(byId).find(Boolean);
  const mine = byId('my-businesses') || byId('properties') || byId('my-requests');
  const SHORT = { overview: t('dashboard.barHome', 'Home'), 'my-businesses': t('dashboard.barBusiness', 'My business'), 'my-requests': t('dashboard.myRequests', 'My Requests') };
  const barTabs = [byId('overview'), work, byId('messages'), mine].filter(Boolean);
  const moreBadge = allTabs.reduce((n, tab) => n + (barTabs.includes(tab) ? 0 : (tab.badge || 0)), 0);
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bottom-nav-h', '64px');
    document.body.style.paddingBottom = 'calc(64px + env(safe-area-inset-bottom, 0px))';
    return () => { root.style.removeProperty('--bottom-nav-h'); document.body.style.paddingBottom = ''; };
  }, []);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);
  const barItem = (tab, onClick, active, label, badge, urgent, testid) => (
    <button key={testid} type="button" onClick={onClick} aria-current={active ? 'page' : undefined}
      className="relative flex flex-1 flex-col items-center justify-center gap-0.5 min-w-0 h-full text-[11px] font-semibold"
      style={{ color: active ? 'var(--ink)' : 'var(--brand-muted)' }} data-testid={testid}>
      {tab ? <tab.Icon size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      <span className="max-w-full truncate px-1">{label}</span>
      {badge > 0 && (
        <span className={`absolute top-1.5 start-1/2 ms-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold leading-none ${urgent ? BADGE_URGENT : BADGE_NEUTRAL}`}>
          {badge > 9 ? '9+' : badge}
        </span>
      )}
      {active && <span className="absolute top-0 inset-x-4 h-0.5 rounded-full" style={{ background: 'var(--ink)' }} aria-hidden="true" />}
    </button>
  );

  const renderTab = (tab) => (
    <button
      key={tab.id}
      onClick={() => { setActiveTab(tab.id); setMenuOpen(false); }}
      className={`${cls(activeTab === tab.id, tab.colour)} ${tab.Icon || tab.badge ? 'flex items-center justify-center gap-1.5 relative' : ''}`}
      data-testid={`tab-${tab.id}`}
      // Only this one tab is a tour target. `data-tour` is put on the
      // element on purpose, so a refactor that moves the tab strip
      // carries the anchor with it instead of breaking the tour.
      data-tour={tab.id === 'messages' ? 'messages-tab' : undefined}
    >
      {tab.Icon && <tab.Icon size={14} />}
      {tab.label}
      {tab.badge > 0 && (
        <span
          className={`ms-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold leading-none ${tab.urgent ? BADGE_URGENT : BADGE_NEUTRAL}`}
          data-testid={tab.id === 'messages' ? 'messages-unread-badge' : `tab-badge-${tab.id}`}
        >
          {tab.badge > 9 ? '9+' : tab.badge}
        </span>
      )}
    </button>
  );

  return (
    <div className="relative">
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-white" aria-label={t('dashboard.menu', 'Menu')}
        style={{ height: 'calc(64px + env(safe-area-inset-bottom, 0px))', paddingBottom: 'env(safe-area-inset-bottom, 0px)', borderColor: 'var(--brand-border)' }}
        data-testid="dashboard-bottom-bar">
        {barTabs.map((tab) => barItem(tab, () => { setActiveTab(tab.id); setMenuOpen(false); }, !menuOpen && activeTab === tab.id, SHORT[tab.id] || tab.label, tab.badge, tab.urgent, `bar-${tab.id}`))}
        {barItem(null, () => setMenuOpen((o) => !o), menuOpen || !barTabs.some((tab) => tab.id === activeTab), t('dashboard.more', 'More'), moreBadge, false, 'dashboard-menu-button')}
      </nav>

      {/* More: every place, in its groups, as a sheet above the bar. The page
          you are on is named at the top so a deep page is never a mystery. */}
      {menuOpen && <button type="button" aria-label={t('dashboard.close', 'Close')} className="fixed inset-0 z-[55] bg-black/30" onClick={() => setMenuOpen(false)} />}
      {!barTabs.some((tab) => tab.id === activeTab) && currentLabel && (
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--brand-muted)' }} data-testid="dashboard-current">{currentLabel}</p>
      )}

      <div
        id="dashboard-tabs-list"
        // A class, not the `hidden` attribute: Tailwind's `.flex` outranks it.
        className={`${menuOpen ? 'flex' : 'hidden'} fixed inset-x-0 z-[60] flex-wrap content-start gap-1 rounded-t-2xl bg-white p-3 shadow-2xl overflow-y-auto`}
        style={{ bottom: 'calc(64px + env(safe-area-inset-bottom, 0px))', maxHeight: '75vh' }}
        data-testid="dashboard-tabs"
      >
        {shownGroups.map((group, i) => (
          <React.Fragment key={group.key}>
            {i > 0 && (
              // A hairline, not a gap: the groups have to read as one strip
              // with seams, or the dashboard grows three separate toolbars.
              <span
                aria-hidden="true"
                className="hidden lg:block self-center mx-1 h-5 w-px flex-shrink-0"
                style={{ background: 'var(--brand-border)' }}
                data-testid={`tab-divider-${group.key}`}
              />
            )}
            {/* On a phone the menu wraps, so each section gets its name
                on a line of its own: "My business", "My rentals"... */}
            {group.label && (
              <span className="basis-full px-2 pt-2 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--brand-muted)' }}>
                {group.label}
              </span>
            )}
            {group.tabs.map(renderTab)}
          </React.Fragment>
        ))}

        {foldAccount && (
          <div className="relative flex-shrink-0" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={`${cls(overflowTabs.some((tab) => tab.id === activeTab))} flex items-center justify-center gap-1.5`}
              data-testid="tab-more"
            >
              <MoreHorizontal size={14} />
              {t('dashboard.more', 'More')}
              {unreadMessages > 0 && (
                <span
                  className="ms-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-none"
                  data-testid="more-unread-badge"
                >
                  {unreadMessages > 9 ? '9+' : unreadMessages}
                </span>
              )}
            </button>
            {moreOpen && (
              <div
                role="menu"
                className="absolute z-30 mt-1 end-0 min-w-[190px] rounded-xl border bg-white py-1 shadow-lg"
                style={{ borderColor: 'var(--brand-border)' }}
                data-testid="tab-more-menu"
              >
                {overflowTabs.map((tab) => (
                  <button
                    key={tab.id}
                    role="menuitem"
                    type="button"
                    onClick={() => { setActiveTab(tab.id); setMoreOpen(false); }}
                    className="flex w-full items-center gap-2 px-3.5 py-2.5 text-start text-sm"
                    style={{ color: activeTab === tab.id ? 'var(--brand-primary)' : 'var(--ink)' }}
                    data-testid={`tab-more-${tab.id}`}
                  >
                    {tab.Icon && <tab.Icon size={14} aria-hidden="true" />}
                    <span className="flex-1">{tab.label}</span>
                    {tab.badge > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-none">
                        {tab.badge > 9 ? '9+' : tab.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardTabs;
