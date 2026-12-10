/**
 * useDashboardNav — the dashboard's navigation, as data.
 *
 * ONE list, read by two renderers: the sidebar on wide screens and the tab
 * strip on narrow ones. Before this the groups lived inside DashboardTabs,
 * and giving the desktop a sidebar would have meant a second copy of the
 * role gating, the badge wiring and the labels — which is how the tab and
 * its panel drifted apart once already (see the note on My Gigs in
 * Dashboard.js). Two renderers of one list cannot disagree about what
 * exists.
 *
 * Everything below is lifted verbatim from DashboardTabs: the role checks,
 * the `showGigTabs` rule, the badge sources, the order. Only the Overview
 * entry is new. It is first because it is the page the dashboard should
 * open on (docs/dashboard-ux-spec.md, "nothing summarises what needs
 * attention"), and it is shown to every role because every role has
 * something to keep track of, even if for a renter that is only bookings
 * and replies.
 */
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Building2, Layers, Store, CalendarCheck, CalendarClock, Inbox, Briefcase, ClipboardList, Bike, ShoppingBag,
  Home, MessageCircle, Bell, Heart, KeyRound, FileText, Network, Users, SlidersHorizontal, Contact, TicketPercent, BarChart3, UserCog, DoorOpen, CalendarDays,
  Megaphone, Palette, MessageSquare, Globe } from 'lucide-react';
import { canPublishGigs } from '../../utils/providerTrial';

export default function useDashboardNav({ role, user, unreadMessages = 0, hasPostedJobs = false, summary = {} }) {
  const { t } = useTranslation();
  const isRenter = role === 'renter';
  const isPropertyLister = ['owner', 'manager', 'admin'].includes(role);
  const canPublish = canPublishGigs(user);
  const hasGigs = (summary?.gigs_count || 0) > 0;
  const showGigTabs = canPublish || hasGigs;

  // Grouped by what the person RUNS, not by type of record (Tzvi, 22 Sep
  // 2026: "we need to make the dashboard workflow easier to use"). Each
  // section shows only to people it applies to, and an item that can be
  // either side (bookings, appointments, jobs) sits in exactly one place:
  // with the business or rentals when the person runs one, otherwise
  // under what they ordered. "My gigs" is gone as a separate item: a
  // business's services are inside it, in Businesses.
  const runsRentals = isPropertyLister;
  // The same rule Dashboard.js renders these panels on; a looser one here
  // would show menu items that open an empty page.
  const runsBusiness = showGigTabs;
  // Which business tools this person uses, by what the business sells
  // and their own choices (backend utils/business_tools.py, Tzvi 14 Oct
  // 2026). Until the summary arrives the menu uses what they had last visit,
  // or leaves these out: showing all of them made Members and Classes appear
  // and then vanish (Tzvi, 6 Nov 2026).
  const summaryReady = summary.orders_new !== undefined;
  const toolsKey = `dashboard.tools.${user?.id || ''}`;
  useEffect(() => {
    if (!summary.business_tools) return;
    try { localStorage.setItem(toolsKey, JSON.stringify(summary.business_tools)); } catch { /* private mode */ }
  }, [summary.business_tools, toolsKey]);
  const lastTools = () => {
    try { return JSON.parse(localStorage.getItem(toolsKey)) || {}; } catch { return {}; }
  };
  const tool = (id) => runsBusiness && (summaryReady ? (!summary.business_tools || !!summary.business_tools[id]) : !!lastTools()[id]);
  // Areas this person has as staff at someone else's business (backend
  // routes/marketplace/staff.py): shown whether or not they run one.
  const staff = (area) => (summary.staff_permissions || []).includes(area);
  // Ordered by how often each is opened (Tzvi, 17 Oct 2026: "the more
  // commonly used things are more easily accessible"): Overview and
  // Messages first, then the day-to-day work (orders, appointments,
  // members), then setting the business up and growing it, then rentals,
  // what the person ordered, and settings.
  const groups = [
    {
      key: 'overview',
      tabs: [
        { id: 'overview', label: t('dashboard.overview', 'Overview'), Icon: LayoutDashboard, show: true },
        { id: 'messages', label: t('dashboard.messages'), Icon: MessageCircle, badge: unreadMessages, urgent: true, show: true },
      ],
    },
    {
      key: 'daily',
      label: t('dashboard.groupDaily', 'Day to day'),
      tabs: [
        { id: 'orders', label: t('dashboard.orders', 'Orders'), Icon: ClipboardList, badge: summary.orders_new, show: tool('orders') || staff('orders') },
        // Waiting appointments always show: a badge nobody can see is a
        // customer nobody answers.
        { id: 'appointments', label: t('dashboard.appointments', 'Appointments'), Icon: CalendarClock, badge: summary.service_bookings_pending, show: tool('appointments') || (runsBusiness && ((summary.service_bookings_pending || 0) > 0 || !!summary.has_sessions)) },
        { id: 'members', label: t('dashboard.members', 'Members'), Icon: Users, badge: summary.members_waiting, show: tool('members') || staff('members') },
        { id: 'classes', label: t('dashboard.classes', 'Classes'), Icon: CalendarDays, show: tool('members') || staff('members') || staff('checkin') },
        // Staff who only check members in (backend business_access.py "checkin").
        { id: 'checkin', label: t('dashboard.checkin', 'Check-in'), Icon: DoorOpen, show: staff('checkin') },
        // A courier's own deliveries: shown to anyone a business invited.
        { id: 'deliveries', label: t('dashboard.deliveries', 'Deliveries'), Icon: Bike, badge: (summary.courier_deliveries_open || 0) + (summary.courier_invites || 0), show: (summary.courier_businesses || 0) > 0 || (summary.courier_invites || 0) > 0 },
      ],
    },
    {
      key: 'business',
      label: t('dashboard.groupBusiness', 'My business'),
      tabs: [
        { id: 'my-businesses', label: t('dashboard.myBusinessesPage', 'My page and services'), Icon: Store, show: runsBusiness },
        { id: 'page-design', label: t('pageDesign.open', 'Design your page'), Icon: Palette, show: runsBusiness },
        { id: 'web-address', label: t('dashboard.webAddress', 'Web address'), Icon: Globe, show: runsBusiness },
        { id: 'text-notifications', label: t('orderTexts.title', 'Text notifications'), Icon: MessageSquare, show: runsBusiness },
        { id: 'advertising', label: t('dashboard.advertising', 'Advertising'), Icon: Megaphone, show: runsBusiness || runsRentals },
        // The owner's sales summary is on Overview; the tab stays for staff
        // whose area it is and who have no Overview of the business.
        { id: 'summary', label: t('dashboard.summary', 'Sales summary'), Icon: BarChart3, show: !runsBusiness && staff('summary') },
        // Every business has customers, whatever it sells: not a tool to switch.
        { id: 'customers', label: t('dashboard.customers', 'Customers'), Icon: Contact, badge: summary.leads_waiting, show: runsBusiness || staff('customers') },
        { id: 'discounts', label: t('dashboard.discountsGifts', 'Discounts and gift cards'), Icon: TicketPercent, badge: summary.gift_cards_waiting, show: tool('orders') || tool('members') || staff('discounts') },
        { id: 'network', label: t('dashboard.network', 'Network'), Icon: Network, badge: summary.network_requests_in, show: tool('network') || (summary.network_requests_in || 0) > 0 },
        { id: 'job-requests', label: t('dashboard.jobRequests', 'Work Offers'), Icon: Briefcase, badge: summary.work_offers_open, show: tool('job-requests') },
        { id: 'my-jobs', label: t('dashboard.myJobs', "Jobs I've Posted"), Icon: Briefcase, show: runsBusiness && (hasPostedJobs || (summaryReady && !summary.business_tools)) },
        { id: 'staff', label: t('dashboard.staff', 'Staff'), Icon: UserCog, show: runsBusiness },
        { id: 'tools', label: t('dashboard.toolsOnOff', 'Turn tools on or off'), Icon: SlidersHorizontal, show: runsBusiness },
      ],
    },
    {
      key: 'rentals',
      label: t('dashboard.groupRentals', 'My rentals'),
      tabs: [
        { id: 'properties', label: t('dashboard.myProperties'), Icon: Building2, show: runsRentals },
        { id: 'bookings', label: t('dashboard.rentalBookings', 'Bookings'), Icon: CalendarCheck, badge: summary.bookings_awaiting_reply, show: runsRentals },
        { id: 'bulk-manager', label: t('dashboard.bulkManager'), Icon: Layers, show: runsRentals },
        { id: 'contracts', label: t('dashboard.contracts', 'Contracts'), Icon: FileText, show: runsRentals },
      ],
    },
    {
      key: 'mine',
      label: t('dashboard.groupMine', 'What I ordered'),
      tabs: [
        // A renter's side of the same tabs, when the person runs nothing
        // that would already show them above.
        { id: 'bookings', label: t('dashboard.myBookings'), Icon: CalendarCheck, show: !runsRentals && (isRenter || (summary.my_rental_bookings || 0) > 0) },
        { id: 'appointments', label: t('dashboard.appointments', 'Appointments'), Icon: CalendarClock, show: !runsBusiness && (summary.my_service_bookings || 0) > 0 },
        { id: 'my-orders', label: t('dashboard.myOrders', 'My orders'), Icon: ShoppingBag, show: (summary.customer_orders || 0) > 0 },
        { id: 'my-requests', label: t('dashboard.myRequests', 'My Requests'), Icon: Inbox, badge: summary.requests_with_responses, show: true },
        { id: 'my-jobs', label: t('dashboard.myJobs', "Jobs I've Posted"), Icon: Briefcase, show: !runsBusiness && hasPostedJobs },
        { id: 'subleases', label: t('dashboard.subleases'), Icon: Home, show: isRenter },
        // Saved searches and liked homes are for someone looking for a
        // place. A business or owner sees them only if they have used them,
        // so nothing anyone saved disappears.
        { id: 'alerts', label: t('dashboard.alerts'), Icon: Bell, show: isRenter || !!summary.has_saved_searches },
        { id: 'liked', label: t('dashboard.liked'), Icon: Heart, show: isRenter || !!summary.has_liked },
      ],
    },
    {
      key: 'account',
      label: t('dashboard.groupAccount', 'Account'),
      tabs: [
        { id: 'settings', label: t('dashboard.settings'), Icon: KeyRound, show: true },
      ],
    },
  ]
    .map((g) => ({ ...g, tabs: g.tabs.filter((tab) => tab.show) }))
    .filter((g) => g.tabs.length > 0);

  const ids = groups.flatMap((g) => g.tabs.map((t) => t.id));
  return { groups, ids, isRenter, isPropertyLister, showGigTabs };
}

/**
 * EVERY tab id this hook can produce, for any role. Used to validate a
 * `?tab=` deep link: the owner checklist pointed at `my-properties` for
 * months while the tab is `properties`, and the dashboard set whatever
 * the URL said, so the pane rendered empty (dead-ends audit 2026-09-04).
 *
 * Deliberately the FULL set, not the ids visible right now: the role
 * gating depends on `summary`, which arrives a moment after the first
 * render, so validating against the visible subset would bounce a
 * perfectly good link to the Overview and never come back.
 */
export const ALL_TAB_IDS = [
  'overview',
  'properties',
  'bulk-manager',
  'my-businesses',
  'page-design',
  'web-address',
  'text-notifications',
  'my-gigs',
  'advertising',
  'contracts',
  'bookings',
  'appointments',
  'orders',
  'members',
  'tools',
  'customers',
  'discounts',
  'summary',
  'staff',
  'checkin',
  'classes',
  'network',
  'deliveries',
  'my-orders',
  'my-requests',
  'my-jobs',
  'job-requests',
  'subleases',
  'messages',
  'alerts',
  'liked',
  'settings',
];
