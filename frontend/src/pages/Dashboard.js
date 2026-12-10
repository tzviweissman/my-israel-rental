import React, { useState, useEffect, useContext } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { Plus, Upload, Home, Sparkles } from 'lucide-react';

import { API, AuthContext } from '../App';

import ContractManager from '../components/ContractManager';
import BookingsList from '../components/dashboard/BookingsList';
import SettingsTab from '../components/dashboard/SettingsTab';
import SavedSearchesTab from '../components/dashboard/SavedSearchesTab';
import LikedTab from '../components/dashboard/LikedTab';
import SubleasesTab from '../components/dashboard/SubleasesTab';
import MyRequestsTab from '../components/dashboard/MyRequestsTab';
import PropertyList from '../components/dashboard/PropertyList';
import AddPropertyModal from '../components/dashboard/AddPropertyModal';
import BulkUploadModal from '../components/dashboard/BulkUploadModal';
import BulkManagerTab from '../components/dashboard/BulkManagerTab';
import MessagesTab from '../components/dashboard/MessagesTab';
import MyBusinessesTab from '../components/dashboard/MyBusinessesTab';
import WebAddressTab from '../components/dashboard/WebAddressTab';
import BusinessSettingsPane from '../components/dashboard/BusinessSettingsPane';
import { AdvertisingSection } from '../components/dashboard/AdvertisingTab';
import GoogleReviewsCard from '../components/dashboard/GoogleReviewsCard';
// Upgraded pages only; renders nothing for anyone else (backend routes/seo.py).
import GetFoundCard from '../components/dashboard/GetFoundCard';
import OrdersTab from '../components/dashboard/OrdersTab';
import MembersTab from '../components/dashboard/MembersTab';
import ToolsTab from '../components/dashboard/ToolsTab';
import CustomersTab from '../components/dashboard/CustomersTab';
import DiscountsTab from '../components/dashboard/DiscountsTab';
import SummaryTab from '../components/dashboard/SummaryTab';
import StaffTab from '../components/dashboard/StaffTab';
import CheckinTab from '../components/dashboard/CheckinTab';
import ClassesTab from '../components/dashboard/ClassesTab';
import DeliveriesTab from '../components/dashboard/DeliveriesTab';
import NetworkTab from '../components/dashboard/NetworkTab';
import MyOrdersTab from '../components/dashboard/MyOrdersTab';
import AppointmentsTab from '../components/dashboard/AppointmentsTab';
import JobRequestsTab from '../components/dashboard/JobRequestsTab';
import MyJobsTab from '../components/dashboard/MyJobsTab';
import ManagerHeader from '../components/dashboard/ManagerHeader';
import DashboardTabs from '../components/dashboard/DashboardTabs';
import DashboardShell from '../components/ui/dashboard-shell';
import useDashboardNav, { ALL_TAB_IDS } from '../components/dashboard/useDashboardNav';
import OverviewTab from '../components/dashboard/OverviewTab';
import useIsWide from '../hooks/useIsWide';
import OnboardingProvider from '../components/onboarding/OnboardingProvider';
import SetupChecklist from '../components/onboarding/SetupChecklist';
import FillForMe from '../components/onboarding/FillForMe';
import SiteRequestCard from '../components/dashboard/SiteRequestCard';
import { canSeeHidden } from '../utils/hidden';
import ShowMeAroundOffer from '../components/onboarding/ShowMeAroundOffer';
import { useOnboarding } from '../components/onboarding/OnboardingProvider';
import AttentionStrip from '../components/dashboard/AttentionStrip';
import { canPublishGigs } from '../utils/providerTrial';

/** A deliberate empty state for a pane this person has nothing in yet. */
const EmptyPane = ({ title, body, cta, onClick, testid }) => (
  <div className="bg-white rounded-2xl border p-8 text-center max-w-xl" style={{ borderColor: 'var(--brand-border)' }} data-testid={testid}>
    <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{title}</h2>
    <p className="text-sm mb-5" style={{ color: 'var(--brand-muted)' }}>{body}</p>
    <button type="button" onClick={onClick} className="btn-primary inline-flex items-center justify-center min-h-[44px] px-5 text-sm">{cta}</button>
  </div>
);

const Dashboard = () => {
  const { t } = useTranslation();
  const { user, token } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  // D3 — the My Jobs tab is gated on this. Fetched once here rather than
  // inside the tab strip, which is presentational and should not make
  // network calls to decide what to draw. A failure leaves the tab hidden,
  // which is the same state as "no jobs" and therefore safe.
  const [hasPostedJobs, setHasPostedJobs] = useState(false);
  // D4/D5 — one call feeding both the tab badges and the attention strip,
  // so the two can never show different numbers for the same fact.
  const [summary, setSummary] = useState({});
  const staffIn = (area) => (summary.staff_permissions || []).includes(area);
  // Show the service tabs to anyone who may publish OR who already owns a
  // service — an owner who added one had no way to manage it before.
  const showGigTabs = canPublishGigs(user) || (summary?.gigs_count || 0) > 0;
  const [bookings, setBookings] = useState([]);
  const [showAddProperty, setShowAddProperty] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  // The dashboard opens on the Overview for everyone. It used to open on
  // a list of properties (or gigs, or bookings, by role), which answers
  // "what do I have" when the question a person arrives with is "what
  // changed" - docs/dashboard-ux-spec.md, item 5.
  const [activeTab, setActiveTab] = useState('overview');
  // The owner's sales summary moved into Overview (15 Oct 2026); an old
  // link or bookmark to the tab lands there.
  useEffect(() => { if (activeTab === 'summary' && showGigTabs) setActiveTab('overview'); }, [activeTab, showGigTabs]);
  // The setup checklist removes itself once complete; the offer that lived
  // inside its "complete" state - the one route to the feature library for
  // someone who has already taken the tour - is rendered here instead.
  const onboarding = useOnboarding();
  const setupLists = onboarding?.state?.checklists || [];
  const setupAllDone = setupLists.length > 0 && setupLists.every((l) => l.done === l.total);
  const [unreadConversations, setUnreadConversations] = useState(0);

  // One list for both renderers (spec: the tab and its panel drifted once).
  // Declared HERE, above the effects that read it: a const referenced by
  // something that runs earlier in the body is a temporal dead zone, and
  // this file's neighbours have been bitten by exactly that.
  const nav = useDashboardNav({ role: user?.role, user, unreadMessages: unreadConversations, hasPostedJobs, summary });

  // Land everyone on a tab they actually have.
  //
  // The default was always 'properties', with a renter-only correction. A
  // provider has no Properties tab at all (it's gated to owner / manager /
  // admin), so they opened their dashboard on a tab that isn't in their tab
  // bar and renders nothing — a blank page on the first screen after signup.
  //
  // Keyed off role rather than patching case by case, so a role added later
  // gets a deliberate answer instead of an empty panel.
  useEffect(() => {
    // Overview is the front page for every role now; nothing to redirect.
    if (!user) return;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Post-signup onboarding hook — when the auth callback lands an owner
  // here with `?welcome=1`, auto-open the AddPropertyModal so the very
  // first thing they see is "list your first property". We then strip
  // the flag from the URL to keep refresh-friendly behaviour (no popup
  // on every reload). Provider signups are handled by CreateGig.jsx.
  const welcomeParam = searchParams.get('welcome');
  useEffect(() => {
    if (welcomeParam === '1' && user?.role === 'owner') {
      setShowAddProperty(true);
      // Strip the flag from the URL without adding a history entry.
      const url = new URL(window.location.href);
      url.searchParams.delete('welcome');
      navigate(url.pathname + (url.search ? url.search : '') + url.hash, { replace: true });
    }
  }, [welcomeParam, user?.role, navigate]);

  const fetchUnreadConversations = async () => {
    if (!user) return;
    try {
      const res = await axios.get(`${API}/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUnreadConversations((res.data || []).filter((c) => c.unread).length);
    } catch (err) {
      console.error('Failed to fetch conversations', err);
    }
  };

  const fetchProperties = async () => {
    if (!user) return;
    try {
      const res = await axios.get(`${API}/properties?owner_id=${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProperties(res.data);
    } catch (err) {
      console.error('Failed to fetch properties', err);
    }
  };

  const fetchBookings = async () => {
    try {
      const res = await axios.get(`${API}/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBookings(res.data);
    } catch (err) {
      console.error('Failed to fetch bookings', err);
    }
  };

  // Initial load whenever user identity changes
  useEffect(() => {
    if (user) {
      fetchProperties();
      fetchBookings();
      fetchUnreadConversations();
      // D3 — decides whether the "Jobs I've Posted" tab exists at all.
      // Silent on failure: no jobs and a failed fetch both mean "do not
      // show the tab", which is the safe direction to be wrong in.
      axios
        .get(`${API}/marketplace/my-jobs`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => setHasPostedJobs((r.data || []).length > 0))
        .catch(() => {});
      // Silent on failure: no badges and no strip is the same as nothing
      // needing attention, and an error banner over a dashboard because a
      // COUNT failed would be worse than the missing count.
      axios
        .get(`${API}/dashboard/summary`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => setSummary(r.data || {}))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Poll unread conversations badge while on the dashboard
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(fetchUnreadConversations, 20000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Handle tab query parameter from notifications
  useEffect(() => {
    // A tab id from the URL is only honoured if it EXISTS. The owner
    // checklist linked to `my-properties` for months while the tab is
    // `properties`, and this line set it regardless - so the sidebar
    // highlighted nothing and the pane rendered empty, with no error.
    // An unknown id now falls back to the Overview, which is at least a
    // page. (Dead-ends audit 2026-09-04.)
    const tab = searchParams.get('tab');
    // "My gigs" folded into Businesses (22 Sep 2026). Old links, emails and
    // notifications still say tab=my-gigs: they open the business's
    // services, which is the same list.
    if (tab === 'my-gigs') {
      const next = new URLSearchParams(searchParams);
      next.set('tab', 'my-businesses');
      if (!next.get('services')) next.set('services', '1');
      setSearchParams(next, { replace: true });
      return;
    }
    if (tab) setActiveTab(ALL_TAB_IDS.includes(tab) ? tab : 'overview');
    // `?edit=<property id>` means the properties tab whatever else the URL
    // says: the quarantine email and the availability nudge both send
    // people here to change one listing.
    if (searchParams.get('edit')) setActiveTab('properties');
    // Support the /dashboard/settings deep-link (used by notification
    // emails with ?section=notifications). Any path that ends in
    // /settings auto-selects the settings tab; NotificationSettings
    // itself reads ?section from the URL and scrolls into view.
    if (typeof window !== 'undefined' && window.location.pathname.endsWith('/dashboard/settings')) {
      setActiveTab('settings');
    }
  }, [searchParams]);

  // `?edit=<property id>` opens that listing's edit form once the list
  // has loaded, then leaves the URL so a reload or Cancel does not reopen
  // it. Two emails linked here for months and nothing read the param.
  useEffect(() => {
    const editId = searchParams.get('edit');
    if (!editId || !properties.length) return;
    const target = properties.find((p) => p.id === editId);
    if (target) {
      setEditingProperty(target);
      setShowAddProperty(true);
    }
    const next = new URLSearchParams(searchParams);
    next.delete('edit');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [properties, searchParams]);

  // Refetch bookings whenever the user lands on the Bookings tab,
  // and whenever a notification deep-links here with a `highlight=` param.
  const highlightBookingId = searchParams.get('highlight');
  useEffect(() => {
    if (!user) return;
    if (activeTab === 'bookings') fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, highlightBookingId, user]);

  // Keep Properties + Bulk-Manager live whenever the user re-enters either view
  useEffect(() => {
    if (!user) return;
    if (activeTab === 'properties' || activeTab === 'bulk-manager' || activeTab === 'overview') {
      fetchProperties();
      fetchBookings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, user]);

  // Refetch when the user returns to the tab (visibilitychange)
  useEffect(() => {
    if (!user) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchProperties();
        fetchBookings();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const isRenter = user?.role === 'renter';
  const isOwnerLike = user && user.role !== 'renter';
  // The sidebar needs 256px it can spare; below that the tab strip stays.
  const isWide = useIsWide(1024);
  // Providers only interact with the marketplace (My Gigs). Hide all the
  // property-listing / contract / bulk-import UI from them so their
  // dashboard stays focused. Owner/manager/admin still see everything.
  const isPropertyLister = user && ['owner', 'manager', 'admin'].includes(user.role);
  // Each page is titled by what it is, the way the sidebar names it; the
  // Overview keeps the dashboard's own name.
  const onOverview = activeTab === 'overview';
  const activeLabel = nav.groups.flatMap((g) => g.tabs).find((tab) => tab.id === activeTab)?.label;
  // Tabs that already open on their own heading (usually with their main
  // action beside it) get no second one from the shell.
  const OWN_TITLE = ['properties', 'my-businesses', 'web-address', 'advertising', 'orders', 'members', 'tools', 'customers', 'discounts', 'summary', 'staff', 'checkin', 'classes', 'network', 'deliveries', 'my-orders', 'my-requests', 'liked', 'settings', 'alerts', 'bookings', 'contracts'];
  const pageTitle = OWN_TITLE.includes(activeTab) ? null : (onOverview || !activeLabel ? t('dashboard.title') : activeLabel);
  // "Add property" and "Bulk upload" on the rentals tabs, and on Overview
  // only for someone who runs rentals and no business: a bakery owner who
  // also lets one flat should not open their dashboard on property buttons.
  const showListingActions = (onOverview && !showGigTabs) || activeTab === 'properties' || activeTab === 'bulk-manager';

  return (
    /* Wraps the WHOLE dashboard, not just the checklist: the tips live
       deep inside the tab components, and the "only one on screen at a
       time" rule can only be enforced from a common ancestor. */
    <OnboardingProvider>
    <div className="min-h-screen" data-testid="dashboard-page">
      <div className="max-w-7xl mx-auto px-4 md:px-6 pb-12" style={{ paddingTop: 'calc(var(--nav-h, 68px) + 28px)' }}>
        {/* Wide screens get the sidebar; narrow ones keep the tab strip. Same
            groups, same badges, one source: useDashboardNav. */}
        <DashboardShell
          groups={isWide ? nav.groups : []}
          selected={activeTab}
          onSelect={setActiveTab}
          hideLabel={t('dashboard.hideSidebar', 'Hide')}
          className={isWide ? '' : 'hv-shell-narrow'}
          brand={(open) => (
            <div className="flex items-center gap-3 px-2 py-1">
              <span className="grid size-9 shrink-0 place-content-center rounded-lg text-sm font-bold" style={{ background: 'var(--action, #000)', color: 'var(--action-ink, #fff)' }} aria-hidden="true">
                {(user?.name || user?.email || '?').trim().charAt(0).toUpperCase()}
              </span>
              {open && (
                <span className="min-w-0">
                  <span className="block text-sm font-semibold truncate" style={{ color: 'var(--ink)' }}>{user?.name || user?.email}</span>
                  <span className="block text-xs truncate" style={{ color: 'var(--brand-muted)' }}>{t(`dashboard.role_${user?.role || 'renter'}`, user?.role || '')}</span>
                </span>
              )}
            </div>
          )}
        >
        {!isWide && (
          <DashboardTabs
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            role={user?.role}
            user={user}
            unreadMessages={unreadConversations}
            hasPostedJobs={hasPostedJobs}
            summary={summary}
          />
        )}

        {(pageTitle || (isPropertyLister && showListingActions) || (isRenter && onOverview)) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-5">
          {/* `var(--font-head)`, not the literal face: an inline
              'Playfair Display' beats the RTL variable swap, and Playfair
              has no Hebrew glyphs — so a Hebrew reader silently got a
              system serif. Fixed here because this heading was touched. */}
          {pageTitle ? (
            <h1 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: 'var(--font-head)' }}>
              {pageTitle}
            </h1>
          ) : <span />}
          {isPropertyLister && showListingActions && (
            <div className="flex gap-2 justify-end sm:justify-start sm:w-auto">
              <button
                onClick={() => setShowBulkUpload(true)}
                className="secondary-btn flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap !px-3.5 sm:!px-8 !py-2 sm:!py-3 text-xs sm:text-sm"
                data-testid="bulk-upload-button"
              >
                <Upload size={14} className="sm:w-4 sm:h-4" />
                {t('dashboard.bulkUpload')}
              </button>
              <button
                onClick={() => {
                  setEditingProperty(null);
                  setShowAddProperty(true);
                }}
                className="primary-btn flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap !px-3.5 sm:!px-8 !py-2 sm:!py-3 text-xs sm:text-sm"
                data-testid="add-property-button"
                data-tour="add-property"
              >
                <Plus size={14} className="sm:w-[18px] sm:h-[18px]" />
                {t('dashboard.addProperty')}
              </button>
            </div>
          )}
          {isRenter && onOverview && (
            <button
              onClick={() => setActiveTab('subleases')}
              className="primary-btn flex items-center justify-center gap-2 whitespace-nowrap w-full sm:w-auto"
              data-testid="sublease-property-button"
            >
              <Home size={18} />
              {t('dashboard.subleaseProperty')}
            </button>
          )}
        </div>
        )}

        {/* Manager-only — owners don't need a public manager page or
            business logo since they typically list a single property. */}
        {onOverview && (user?.role === 'manager' || user?.role === 'admin') && (
          <ManagerHeader user={user} token={token} API={API} />
        )}

        {/* D6 — the share link used to live here, above the tabs, always
            open, showing a raw uuid, and rendered even with zero listings.
            It now sits at the bottom of My Properties (ShareListingsPanel),
            collapsed, and disappears entirely when there is nothing to
            share. The dashboard opens on the user's properties instead of
            on a URL. */}

        <AttentionStrip
          summary={summary}
          unreadMessages={unreadConversations}
          onGoToTab={setActiveTab}
        />

        {/* T7 — first dashboard load after signup. One quiet line, never a
            popup, and it competes for the same single slot as everything
            else so it cannot stack with a tip. */}
        {onOverview && <ShowMeAroundOffer moment="firstLogin" />}

        {/* T1 — the backbone. Above the tabs because it is about the
            account as a whole, not about whichever tab is open. */}
        {/* Overview only (20 Sep 2026). It sat above EVERY tab, so at laptop
            height Orders, Businesses and the rest all opened on the same
            two checklists with their own content below the fold. */}
        {/* Rendered inside Overview, under "Needs your attention" (17 Oct
            2026): what is waiting on someone comes before setup tasks. */}
        {activeTab === 'overview' && (
          <OverviewTab
            setup={(
              <>
                {/* Above the list: an empty page is filled in one go, not row by row (16 Nov 2026). */}
                <FillForMe />
                <SetupChecklist />
                {/* Hidden until website orders and their payment are ready (Tzvi, 8 Dec 2026):
                    admins and local builds only. */}
                {canSeeHidden(user) && <SiteRequestCard />}
                {setupAllDone && (
                  <div className="mb-6 text-sm">
                    <ShowMeAroundOffer moment="complete" eligible={setupAllDone} inline />
                  </div>
                )}
              </>
            )}
            API={API}
            token={token}
            user={user}
            summary={summary}
            unreadMessages={unreadConversations}
            bookings={bookings}
            isPropertyLister={!!isPropertyLister}
            showGigTabs={showGigTabs}
            onGoToTab={setActiveTab}
          />
        )}

        {activeTab === 'contracts' && isPropertyLister && (
          <ContractManager properties={properties} />
        )}
        {/* A renter sent here (the "sign without printing" feature page)
            used to get a blank pane: say where their contracts are. */}
        {activeTab === 'contracts' && !isPropertyLister && (
          <EmptyPane
            testid="contracts-not-lister"
            title={t('dashboard.contractsForRenterTitle', 'Contracts you sign')}
            body={t('dashboard.contractsForRenterBody', 'When a host sends you a contract, the link comes by email and the booking shows it here in your bookings. You sign on your phone, nothing to print.')}
            cta={t('dashboard.contractsForRenterCta', 'Go to my bookings')}
            onClick={() => navigate('/dashboard?tab=bookings')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab user={user} token={token} API={API} runsBusiness={showGigTabs} />
        )}

        {/* Not gated on isRenter — see the note beside this tab in
            useDashboardNav. The panel and the tab have to agree, and the
            tab is now shown to everyone. */}
        {activeTab === 'alerts' && (
          <SavedSearchesTab API={API} token={token} />
        )}

        {activeTab === 'liked' && <LikedTab API={API} token={token} />}

        {activeTab === 'my-requests' && (
          <MyRequestsTab API={API} token={token} />
        )}

        {activeTab === 'subleases' && isRenter && (
          <SubleasesTab API={API} token={token} />
        )}

        {/* Mounted for every tab: the header's Add / Bulk buttons show on the
            Overview too, where these used to not exist, so the buttons did
            nothing there. */}
        {isPropertyLister && (
          <>
            <AddPropertyModal
              isOpen={showAddProperty}
              onClose={() => {
                setShowAddProperty(false);
                setEditingProperty(null);
              }}
              editingProperty={editingProperty}
              onSaved={fetchProperties}
              API={API}
              token={token}
            />
            <BulkUploadModal
              isOpen={showBulkUpload}
              onClose={() => setShowBulkUpload(false)}
              onDone={fetchProperties}
              API={API}
              token={token}
            />
          </>
        )}

        {activeTab === 'properties' && isPropertyLister && (
          <>
            {/* Rentals-only people need a way in too; renders nothing
                unless Google review import is switched on. */}
            <GoogleReviewsCard API={API} token={token} returnTab="properties" />
            <GetFoundCard API={API} token={token} kind="rental" />
            <PropertyList
              properties={properties}
              bookings={bookings}
              onEdit={(p) => {
                setEditingProperty(p);
                setShowAddProperty(true);
              }}
              onAddProperty={() => {
                setEditingProperty(null);
                setShowAddProperty(true);
              }}
              onRefresh={fetchProperties}
              ownerId={user?.id}
              API={API}
              token={token}
            />
          </>
        )}

        {activeTab === 'bulk-manager' && isPropertyLister && (
          <BulkManagerTab
            properties={properties}
            onRefresh={fetchProperties}
            API={API}
            token={token}
          />
        )}
        {activeTab === 'bulk-manager' && !isPropertyLister && (
          <EmptyPane
            testid="no-rentals-yet"
            title={t('dashboard.noRentalsTitle', 'No rentals listed yet')}
            body={t('dashboard.noRentalsBody', 'Editing many listings at once works once you list a rental. Listing is free, with no commission.')}
            cta={t('dashboard.noRentalsCta', 'See how hosting works')}
            onClick={() => navigate('/why-host')}
          />
        )}

        {activeTab === 'bookings' && (
          <BookingsList
            bookings={bookings}
            onUpdate={fetchBookings}
            user={user}
            token={token}
            API={API}
            highlightId={highlightBookingId}
          />
        )}

        {/* Ungated on purpose, like `my-orders` and `liked`: the component
            renders only the sections the caller actually has, and a booking
            notification deep-links here for the BUYER too, whose role would
            fail any seller-side test. */}
        {activeTab === 'appointments' && (
          <AppointmentsTab API={API} token={token} />
        )}

        {activeTab === 'messages' && (
          <MessagesTab API={API} token={token} onUnreadChange={setUnreadConversations} />
        )}

        {/* Same rule as the TAB in DashboardTabs — role OR ownership.
            These were gated on the role alone while the tab used its own
            check, which is exactly the drift providerTrial.js warns
            about: fixing only the tab would have shown a My Gigs button
            that rendered an empty panel. */}
        {activeTab === 'advertising' && <AdvertisingSection API={API} token={token} properties={properties} ownerId={user?.id} />}
        {activeTab === 'page-design' && <BusinessSettingsPane API={API} token={token} setting="design" />}
        {activeTab === 'web-address' && showGigTabs && <WebAddressTab API={API} token={token} />}
        {activeTab === 'text-notifications' && <BusinessSettingsPane API={API} token={token} setting="texts" />}
        {activeTab === 'my-businesses' && showGigTabs && (
          <>
            {/* Renders nothing unless Google review import is switched on. */}
            <GoogleReviewsCard API={API} token={token} />
            <GetFoundCard API={API} token={token} kind="business" />
            <MyBusinessesTab API={API} token={token} />
          </>
        )}
        {/* Feature pages, tours and emails link here; for someone with no
            business yet this pane was blank (dead ends, 24 Sep and 4 Oct). */}
        {activeTab === 'my-businesses' && !showGigTabs && (
          <EmptyPane
            testid="no-business-yet"
            title={t('dashboard.noBusinessTitle', 'No business page yet')}
            body={t('dashboard.noBusinessBody', 'Add your business and what you offer. Free to list, free to be found, no commission.')}
            cta={t('dashboard.noBusinessCta', 'Add your business, free')}
            onClick={() => navigate('/businesses/add')}
          />
        )}

        {activeTab === 'orders' && (showGigTabs || staffIn('orders')) && (
          <OrdersTab API={API} token={token} newOrders={summary.orders_new || 0} newByBusiness={summary.orders_new_by_business} />
        )}
        {activeTab === 'members' && (showGigTabs || staffIn('members')) && (
          <MembersTab API={API} token={token} />
        )}
        {activeTab === 'summary' && (showGigTabs || staffIn('summary')) && (
          <SummaryTab API={API} token={token} />
        )}
        {activeTab === 'classes' && (showGigTabs || staffIn('members') || staffIn('checkin')) && (
          <ClassesTab API={API} token={token} />
        )}
        {activeTab === 'checkin' && staffIn('checkin') && (
          <CheckinTab API={API} token={token} />
        )}
        {activeTab === 'staff' && showGigTabs && (
          <StaffTab API={API} token={token} />
        )}
        {activeTab === 'discounts' && (showGigTabs || staffIn('discounts')) && (
          <DiscountsTab API={API} token={token} />
        )}
        {activeTab === 'customers' && (showGigTabs || staffIn('customers')) && (
          <CustomersTab API={API} token={token} leadsWaiting={summary.leads_waiting || 0} />
        )}
        {activeTab === 'tools' && showGigTabs && (
          <ToolsTab
            API={API}
            token={token}
            onChanged={() => axios.get(`${API}/dashboard/summary`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => setSummary(r.data || {})).catch(() => {})}
          />
        )}
        {/* The feature page's "orders" button lands here for anyone; with
            no business it was blank (dead ends, 7 Oct 2026). */}
        {activeTab === 'orders' && !showGigTabs && (
          <EmptyPane
            testid="no-orders-business"
            title={t('dashboard.noOrdersTitle', 'Orders come in through your business page')}
            body={t('dashboard.noBusinessBody', 'Add your business and what you offer. Free to list, free to be found, no commission.')}
            cta={t('dashboard.noBusinessCta', 'Add your business, free')}
            onClick={() => navigate('/businesses/add')}
          />
        )}

        {activeTab === 'network' && (
          <NetworkTab API={API} token={token} listings={isPropertyLister ? properties : []} />
        )}
        {activeTab === 'deliveries' && (
          <DeliveriesTab API={API} token={token} />
        )}

        {activeTab === 'my-orders' && (
          <MyOrdersTab API={API} token={token} />
        )}

        {activeTab === 'job-requests' && showGigTabs && (
          <JobRequestsTab API={API} token={token} />
        )}

        {activeTab === 'my-jobs' && (
          <MyJobsTab API={API} token={token} />
        )}
        </DashboardShell>
      </div>
    </div>
    </OnboardingProvider>
  );
};

export default Dashboard;
