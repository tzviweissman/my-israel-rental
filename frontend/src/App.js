import React, { useState, useEffect, useLayoutEffect, Suspense, lazy } from 'react';
import { Helmet } from 'react-helmet-async';

import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
import { apexUrl, currentBusinessHostSlug } from './utils/businessHost';
import useBuildRefresh from './hooks/useBuildRefresh';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import './i18n';
import '@/App.css';
// The flow theme, LAST of all the stylesheets. It overrides token values and
// a handful of button rules that App.css also defines, and App.css evaluates
// after everything index.js imports - so loading the theme there left the old
// gold buttons winning on equal specificity. See styles/theme-flow.css.
import '@/styles/theme-flow.css';
// Per-business page theming. Everything in it is scoped to
// `[data-page-theme]`, which only a business page's composed body sets.
import '@/styles/page-theme.css';
// styles/theme-neon.css is the five-colour palette tried on 3 September and
// declined the same evening. It is kept, not deleted, so the next "let me
// see it" is one import line here rather than a rebuild from a description.

import Navigation, { isSignupPath } from './components/Navigation';
import ImpersonationBanner from './components/ImpersonationBanner';
import WhatsAppButton from './components/WhatsAppButton';
import SiteVisitTracker from './components/SiteVisitTracker';
import TourProvider from './components/tour/TourProvider';
import AccessibilityButton from './components/AccessibilityButton';
import ThemePreviewOverride from './components/ThemePreviewOverride';
import { installStaleBuildInterceptor } from './utils/staleBuildInterceptor';
import { startVersionWatcher } from './utils/appVersion';
import ShortLinkRedirect from './pages/ShortLinkRedirect';
import BusinessPage from './pages/BusinessPage';
import ProviderRedirect from './pages/ProviderRedirect';

// Install the "backend hasn't caught up with this build" detector exactly
// once at module-load. Surfaces a single "Please refresh" toast when a
// freshly-deployed frontend hits an API route the backend rollout hasn't
// reached yet — catches the post-deploy race that previously made users
// think a feature was broken when it was just stale.
installStaleBuildInterceptor();
// Frontend-only deploys move no backend header and break no route, so the
// interceptor above never sees them. This watches the bundle itself.
startVersionWatcher();

/**
 * The floating WhatsApp CTA, suppressed on the cinematic home page.
 *
 * Not hidden with CSS — not rendered at all, so it costs nothing on that
 * route and cannot flash before being hidden.
 *
 * Two reasons it goes. It floats over scene media and captions for the full
 * length of an immersive full-bleed story that was never laid out around it.
 * And it argues against the page: a generic WhatsApp bubble hovering beside
 * the scene whose whole message is "chat happens inside MyIsraelRental"
 * undercuts the thing being said. The home page carries its own CTAs in the
 * hero and the finale for anyone ready to act.
 *
 * Every other route keeps it. This is a wrapper rather than a check inside
 * WhatsAppButton so the widget stays a generic component that knows nothing
 * about routing.
 */
function FloatingContact() {
  const { pathname } = useLocation();
  // nor on the Super Admin console, where a help bubble to our own number only covers the numbers (7 Dec 2026)
  if (pathname === '/' || isSignupPath(pathname) || pathname.startsWith('/admin')) return null;
  return <WhatsAppButton />;
}

/* A signed-out visitor at a gated route goes to sign in (or sign up)
   WITH the page they wanted in `redirect`, so they come back to it. The
   bare <Navigate to="/auth/login" /> these guards used dropped the
   marketing CTAs' `?tab=` and the post-a-job intent on the floor.
   (Dead-ends audit 2026-09-03, #3 and #6.) */
function ToAuth({ to = '/auth/login' }) {
  const { pathname, search } = useLocation();
  return <Navigate to={`${to}?redirect=${encodeURIComponent(pathname + search)}`} replace />;
}

/* A new page opens at the top; going back returns to where you were (Tzvi, 4 Nov 2026: "when someone clicks
   back to businesses it should take them to the part of the page they were before"). Each page's scroll is
   kept in sessionStorage; the browser's back (POP) and a link with state.restoreScroll bring it back, retried
   while the list is still loading and the page too short to reach it. */
function ScrollToTop() {
  const { pathname, search, state } = useLocation();
  const nav = useNavigationType();
  const restore = nav === 'POP' || !!state?.restoreScroll;
  const key = `scroll:${pathname}${search}`;
  useEffect(() => {
    let want = 0;
    if (restore) { try { want = Number(sessionStorage.getItem(key)) || 0; } catch { /* blocked: open at the top */ } }
    let tries = 0, id;
    const go = () => { window.scrollTo(0, want); if (want && Math.abs(window.scrollY - want) > 2 && tries++ < 40) id = setTimeout(go, 100); };
    go();
    return () => clearTimeout(id);
  }, [key, restore]);
  // a layout effect, so the listener is gone before the next page can clamp the scroll and overwrite the spot
  useLayoutEffect(() => {
    const save = () => { try { sessionStorage.setItem(key, String(Math.round(window.scrollY))); } catch { /* blocked */ } };
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [key]);
  return null;
}

/* Picks up a newly deployed build and applies it at the next route
   change, so a tab left open since this morning stops running this
   morning's code. Renders nothing; it has to sit inside the router
   because it watches navigation. */
function BuildRefresh() {
  useBuildRefresh();
  return null;
}

// Route-level code splitting. Each page becomes its own webpack chunk so
// a visitor landing on `/` only downloads the Home shell instead of also
// pulling in admin dashboards, contract signing, gig marketplace, jobs
// board, etc. Cuts the initial bundle by ~60% on cold loads.
//
// ONLY split page components — small always-mounted chrome (Navigation,
// banners, floating buttons, ThemePreviewOverride) stays static so we
// don't ship a spinner where the chrome should already be visible.
// The home page (15 Oct 2026), also served at /home-preview as the lab copy.
const HomeNext = lazy(() => import('./pages/HomeNext'));
// Prefetch the top destinations users navigate to from Home during
// idle browser time. Webpack emits `<link rel="prefetch">` for these
// chunks, so click-through from Home feels instant while still keeping
// the pages lazy (they don't run on initial paint). Kept conservative
// — over-prefetching burns bandwidth on visitors who never navigate.
const Properties = lazy(() => import(/* webpackPrefetch: true */ './pages/Properties'));
const Stays = lazy(() => import(/* webpackPrefetch: true */ './pages/Stays'));
const RequestsBoard = lazy(() => import(/* webpackPrefetch: true */ './pages/RequestsBoard'));
const RequestDetail = lazy(() => import('./pages/RequestDetail'));
const PostRequest = lazy(() => import('./pages/PostRequest'));
const Services = lazy(() => import(/* webpackPrefetch: true */ './pages/Services'));
const WhyList = lazy(() => import('./pages/WhyList'));
const Showcase = lazy(() => import('./pages/Showcase'));
const WhyHost = lazy(() => import('./pages/WhyHost'));
// The feature library (perks spec Part 1). Lazy like its neighbours:
// it is a marketing surface, not part of the first paint.
const WhatYouCanDo = lazy(() => import('./pages/WhatYouCanDo'));
const PageEditor = lazy(() => import('./pages/PageEditor'));
const Restaurants = lazy(() => import('./pages/Restaurants'));
const GrowthGuide = lazy(() => import('./pages/GrowthGuide'));
const FeatureDetail = lazy(() => import('./pages/FeatureDetail'));
const PropertyDetail = lazy(() => import('./pages/PropertyDetail'));
const SubleaseDetail = lazy(() => import('./pages/SubleaseDetail'));
const Auth = lazy(() => import('./pages/Auth'));
const AuthDeeplink = lazy(() => import('./pages/AuthDeeplink'));
const NotificationSnooze = lazy(() => import('./pages/NotificationSnooze'));
const RequestsEmailsOff = lazy(() => import('./pages/RequestsEmailsOff'));
const InsightsEmailsOff = lazy(() => import('./pages/InsightsEmailsOff'));
const JobsEmailsOff = lazy(() => import('./pages/JobsEmailsOff'));
const SignupJoin = lazy(() => import('./pages/SignupJoin'));
const VerifyPending = lazy(() => import('./pages/VerifyPending'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ManagerPage = lazy(() => import('./pages/ManagerPage'));
const Chat = lazy(() => import('./pages/Chat'));
const SignContract = lazy(() => import('./pages/SignContract'));
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess'));
const PaymentCancel = lazy(() => import('./pages/PaymentCancel'));
const AvailabilityExtended = lazy(() => import('./pages/AvailabilityExtended'));
const GigDetail = lazy(() => import('./pages/GigDetail'));
const StaffOrdersPage = lazy(() => import('./pages/StaffOrdersPage'));
const OrdersPrintPage = lazy(() => import('./pages/OrdersPrintPage'));
const OrderPage = lazy(() => import('./pages/OrderPage'));
const OrderTrackPage = lazy(() => import('./pages/OrderTrackPage'));
const OwnerOrderPage = lazy(() => import('./pages/OwnerOrderPage'));
const OwnerBookingPage = lazy(() => import('./pages/OwnerBookingPage'));
const BookingTrackPage = lazy(() => import('./pages/BookingTrackPage'));
const QuoteTrackPage = lazy(() => import('./pages/QuoteTrackPage'));
const ClaimBusinessPage = lazy(() => import('./pages/ClaimBusinessPage'));
const ReservationPage = lazy(() => import('./pages/ReservationPage'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage'));
const GiftCardBuyPage = lazy(() => import('./pages/GiftCardBuyPage'));
const GiftCardPage = lazy(() => import('./pages/GiftCardPage'));
const LinkPage = lazy(() => import('./pages/LinkPage'));
const TablesPrintPage = lazy(() => import('./pages/TablesPrintPage'));
const MembershipSignupPage = lazy(() => import('./pages/MembershipSignupPage'));
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage'));
const PaymentRequestPage = lazy(() => import('./pages/PaymentRequestPage'));
const StaffJoinPage = lazy(() => import('./pages/StaffJoinPage'));
const MemberPassPage = lazy(() => import('./pages/MemberPassPage'));
const MemberDoorPage = lazy(() => import('./pages/MemberDoorPage'));
const MemberCheckinPage = lazy(() => import('./pages/MemberDoorPage').then((m) => ({ default: m.MemberCheckinPage })));
const WriteReview = lazy(() => import('./pages/WriteReview'));
const CreateGig = lazy(() => import('./pages/CreateGig'));
const JobsBoard = lazy(() => import('./pages/JobsBoard'));
const JobDetail = lazy(() => import('./pages/JobDetail'));
const PostJob = lazy(() => import('./pages/PostJob'));
const FAQ = lazy(() => import('./pages/FAQ'));
// Both signup screens link a REQUIRED "I agree to the Terms & Privacy
// Policy" checkbox here. Without this route that link 404s and the consent
// is to a page nobody can read. See pages/Terms.jsx.
const Terms = lazy(() => import('./pages/Terms'));
// Privacy policy and contact page at their own addresses: Meta's WhatsApp
// Business review looks for both (17 Oct 2026).
const Privacy = lazy(() => import('./pages/Privacy'));
const Contact = lazy(() => import('./pages/Contact'));
// What a business sends and agrees to before joining; the super admin's invite links here.
const JoinRules = lazy(() => import('./pages/JoinRules'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Shared spinner used both by the initial auth-loading gate AND by the
// route <Suspense> fallback so page-to-page transitions feel visually
// identical to app boot.
const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-black border-t-transparent rounded-full animate-spin" />
  </div>
);

import ErrorBoundary from './components/common/ErrorBoundary';

// Preview builds keep the entire app out of search results. Read once at
// module load — CRA inlines REACT_APP_* at build time, so this is a
// constant and the whole block below compiles away in production.
const PREVIEW_NOINDEX = process.env.REACT_APP_PREVIEW === '1';

// The API base is decided in one place — see lib/apiBase.js for the two
// production incidents that made that necessary. Re-exported here
// because ~100 modules already import { API } from '../App'.
//
// IMPORT AND THEN EXPORT, never `export { API } from './lib/apiBase'`.
// A re-export forwards the binding to importers WITHOUT creating one in
// this module, so `${API}` below compiled fine and threw
// "ReferenceError: API is not defined" at runtime — inside
// fetchCurrentUser, whose catch calls logout(). Every signed-in visitor
// was signed out again by their next page load. It shipped because
// nothing in the build checks that a file can use what it re-exports;
// scripts/test-api-base.mjs now does.
import { API } from './lib/apiBase';

export { API };

export const AuthContext = React.createContext();

/**
 * <Routes>, aware of business subdomains.
 *
 * On blazinboards.myisraelrental.com the address bar says "/", and the
 * router must mount the business page for "blazinboards". So the routes are
 * matched against a location whose path is /business/blazinboards, while the
 * address bar keeps showing the short address the owner shared.
 *
 * Any OTHER path on a business host belongs to the main site: the session,
 * Google sign-in and the rest of the app live there. frontend/server.js
 * redirects those on a full page load; this covers navigation inside the app,
 * which never reaches the server (a link from the business page to one of its
 * services, the sign-in button).
 *
 * Off everywhere else, including localhost and the Railway preview host.
 */
const BUSINESS_HOST_SLUG = currentBusinessHostSlug();

function HostAwareRoutes({ children }) {
  const location = useLocation();
  // A business's extra pages live at /page/<slug> on its own address
  // (backend utils/page_composition.py ExtraPage); everything else there is
  // the main site's.
  const extraPage = BUSINESS_HOST_SLUG && /^\/page\/([a-z0-9-]{1,40})\/?$/.exec(location.pathname);
  const offPage = !!BUSINESS_HOST_SLUG && location.pathname !== '/' && !extraPage;
  useEffect(() => {
    if (offPage) window.location.replace(apexUrl(`${location.pathname}${location.search}${location.hash}`));
  }, [offPage, location]);
  if (offPage) return <RouteFallback />;
  const routed = BUSINESS_HOST_SLUG
    ? { ...location, pathname: `/business/${BUSINESS_HOST_SLUG}${extraPage ? `/${extraPage[1]}` : ''}` }
    : location;
  return <Routes location={routed}>{children}</Routes>;
}

function App() {
  const { i18n } = useTranslation();
  const [user, setUser] = useState(null);
  // Use sessionStorage instead of localStorage for better security
  // sessionStorage is cleared when browser tab is closed, reducing XSS attack window
  const [token, setToken] = useState(sessionStorage.getItem('token'));
  // Also "loading" while a dev auto sign-in (`?as=owner`, below) is in
  // flight: the protected routes redirect to /auth/login the moment they
  // render with no user, which is before the sign-in call can answer.
  const [loading, setLoading] = useState(
    !!sessionStorage.getItem('token')
    || (process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).has('as')),
  );

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    }
  }, [token]);

  // Note: <html lang> and <html dir> are managed centrally inside
  // src/i18n.js — it binds a `languageChanged` listener that sets both
  // attributes (LTR for default locales, RTL for he/ar/fa/ur). Don't
  // duplicate the writes here or it'll race the i18n handler.

  const fetchCurrentUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(response.data);
      // Apply the user's saved UI language preference (cross-device), unless the address asks for one
      // (?lng=he): that is a deliberate choice for this page, and it lost to the account's setting (17 Nov 2026).
      const pref = response.data?.preferred_language;
      const asked = new URLSearchParams(window.location.search).has('lng');
      if (!asked && pref && (pref === 'en' || pref === 'he') && !i18n.language.startsWith(pref)) {
        i18n.changeLanguage(pref);
      }
    } catch (error) {
      console.error('Failed to fetch user', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = (newToken, userData) => {
    // Store token in sessionStorage (more secure than localStorage)
    // sessionStorage is cleared when browser tab closes, limiting XSS exposure window
    sessionStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  // Dev-only auto sign-in: `?as=owner` (or renter / provider / admin) on
  // any local URL signs in as a persistent test account and drops the
  // param. Testing a build must never start at a login form (Tzvi,
  // 2026-09-07). Dead in a production bundle: CRA never sets NODE_ENV
  // to development there, and the backend 404s unless DEV_AUTOLOGIN=1
  // AND the database is local. See routes/auth.py dev_login.
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    const params = new URLSearchParams(window.location.search);
    const as = params.get('as');
    if (!as) return;
    axios.get(`${API}/auth/dev-login`, { params: { role: as } })
      .then(({ data }) => {
        login(data.token, data.user);
        params.delete('as');
        const qs = params.toString();
        window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
      })
      .catch((err) => console.error('dev-login failed', err?.response?.data || err))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Admin-only helper: swap into a target user's session while stashing the
  // current admin's token so we can restore it in one click. The banner
  // rendered in App reads `sessionStorage.impersonate_admin_token` to know
  // we're in impersonation mode and offer a "Return to admin" affordance.
  const impersonate = (targetToken, targetUser) => {
    // Stash BEFORE overwriting `token` so we don't lose the admin session.
    // Only stash if we're not already impersonating (nested impersonations
    // would obliterate the original admin token).
    if (!sessionStorage.getItem('impersonate_admin_token') && token && user) {
      sessionStorage.setItem('impersonate_admin_token', token);
      sessionStorage.setItem('impersonate_admin_user', JSON.stringify(user));
    }
    login(targetToken, targetUser);
  };

  const endImpersonation = async () => {
    const adminToken = sessionStorage.getItem('impersonate_admin_token');
    const adminUserJson = sessionStorage.getItem('impersonate_admin_user');
    if (!adminToken || !adminUserJson) return;
    sessionStorage.removeItem('impersonate_admin_token');
    sessionStorage.removeItem('impersonate_admin_user');
    try {
      login(adminToken, JSON.parse(adminUserJson));
    } catch {
      logout();
    }
  };

  const logout = () => {
    sessionStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setLoading(false);
  };

  if (loading) {
    return <RouteFallback />;
  }

  // NOTE: Google Sign-In no longer round-trips through a redirect, so there
  // is no `#session_id=…` fragment to intercept before <Routes> evaluate.
  // Google Identity Services hands us the token in-page — see
  // components/auth/GoogleSignInButton.jsx.

  return (
    <AuthContext.Provider value={{ user, token, login, logout, impersonate, endImpersonation }}>
      <BrowserRouter>
        {/* The walk (components/tour) - app-wide, because it visits pages
            outside the dashboard and its "Continue" bar follows people to
            whatever form "Do it now" opened. */}
        <TourProvider>
        <>
            {/* Preview-environment noindex, emitted ONCE for the whole app.
                It used to live only in PageMeta, which 17 pages never
                render — /join, /auth/*, /dashboard and /property/:id among
                them — so the preview was leaving its most linkable pages
                indexable while the pages that did render PageMeta looked
                correctly protected. Putting it at the root means a new
                route is covered the moment it exists, without anyone
                remembering to add a meta tag. */}
            {PREVIEW_NOINDEX && (
              <Helmet prioritizeSeoTags>
                <meta name="robots" content="noindex,nofollow" />
              </Helmet>
            )}
            <ScrollToTop />
            <SiteVisitTracker />
            <BuildRefresh />
            <ThemePreviewOverride />
            <div className="App">
              <ImpersonationBanner />
              <Navigation />
          {/* The "Start my free month" services upsell used to render here for
              every logged-in non-admin who hadn't actioned it — which meant it
              fired immediately after signup, interrupting someone who had just
              told us what they came to do.

              Removed rather than retimed: the job it was doing is now done
              better and in context by /why-list (what a provider gets, with
              real pricing) and by the gig wizard's plan step, which states the
              free month at the point it actually applies.

              The ServicesUpsellModal component itself was deleted in the
              2026-09-05 dead-code sweep; /api/user/services-pitch/action
              still exists. Re-enabling means restoring the component and
              wiring it back in. `services_pitch_seen_at` on the user doc is
              now unread by the UI. */}
          <FloatingContact />
          <AccessibilityButton />
          {/* Around the ROUTES only: a page-level crash then leaves the
              nav bar intact so the user can click their way out, instead
              of being stranded on a blank document. */}
          <ErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
          <HostAwareRoutes>
            {/* `/` lands on the marketing-style Home page (hero +
                slideshow + featured properties + 3-segment search pill).
                Tapping Search there pushes the renter to `/stays` with
                pre-applied query params for live filtering. `/stays`
                remains directly addressable (e.g. for chip-link sharing
                and bookmarks). `/home` keeps working as an alias so any
                external link juice already pointing there still lands
                on the same hero. */}
            {/* The home page since 15 Oct 2026 (Tzvi): pages/HomeNext.jsx, the
                Old City opening. /home-preview renders the same page as the
                lab, where palette experiments are scoped and search engines
                are kept out. The pages it replaced are pages/HomePreview.jsx
                (19 Sep) and, in git history, pages/Home.js. */}
            <Route path="/" element={<HomeNext />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/home-preview" element={<HomeNext />} />
            <Route path="/properties/:type" element={<Properties />} />
            <Route path="/property/:id" element={<PropertyDetail />} />
            <Route path="/sublease/:id" element={<SubleaseDetail />} />
            <Route path="/auth/:mode" element={<Auth />} />
            <Route path="/signup" element={<SignupJoin />} />
            <Route path="/join" element={<SignupJoin />} />
            <Route path="/verify-pending" element={<VerifyPending />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/dashboard" element={user ? <Dashboard /> : <ToAuth />} />
            {/* Editing a page designed for the business (hand-built), in place. */}
            <Route path="/dashboard/page-editor/:businessId" element={user ? <PageEditor /> : <ToAuth />} />
            <Route path="/dashboard/settings" element={user ? <Dashboard /> : <ToAuth />} />
            <Route path="/auth/deeplink" element={<AuthDeeplink />} />
            <Route path="/notification-snooze" element={<NotificationSnooze />} />
            {/* Public on purpose — the unsubscribe link in the requests
                matching email must work without logging in. */}
            <Route path="/requests-emails-off" element={<RequestsEmailsOff />} />
            <Route path="/insights-emails-off" element={<InsightsEmailsOff />} />
            {/* L2 — the jobs digest now has a real one-click
                unsubscribe, and this is where its link lands. */}
            <Route path="/jobs-emails-off" element={<JobsEmailsOff />} />
            <Route path="/admin" element={user?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/" />} />
            <Route path="/manager/:managerId" element={<ManagerPage />} />
            {/* Where a scanned QR lands. Deliberately NOT lazy like the
                pages around it: this is the first thing someone sees after
                scanning a printed sign, often on a phone on a bad
                connection, and a chunk fetch before the redirect is dead
                time on the one screen nobody should have to look at. */}
            <Route path="/p/:slug" element={<ShortLinkRedirect />} />
            <Route path="/p/:slug/:ad" element={<ShortLinkRedirect />} />
            {/* ToAuth keeps the address, so a reply email clicked while signed
                out comes back to the conversation (dead ends, 4 Oct). */}
            <Route path="/chat/:propertyId" element={user ? <Chat /> : <ToAuth />} />
            <Route path="/sign/:signToken" element={<SignContract />} />
            <Route path="/payment/success" element={user ? <PaymentSuccess /> : <ToAuth />} />
            <Route path="/payment/cancel" element={<PaymentCancel />} />
            <Route path="/availability-extended" element={<AvailabilityExtended />} />
            <Route path="/stays" element={<Stays />} />
            {/* Demand board. Reading is public; posting needs an account,
                which is what keeps the board from being scraped for leads.
                /requests/post sits BEFORE /requests/:id so "post" is never
                swallowed as an id. */}
            <Route path="/requests" element={<RequestsBoard />} />
            {/* C4 — no longer gated. Anyone can fill the wizard in; the
                account is asked for at the final step, with the draft
                preserved across the sign-in round trip. Posting still
                REQUIRES an account, which the server enforces regardless
                of what the UI does — only the timing of the ask moved.
                Sending someone to a signup form before they have seen what
                they are signing up for is where most of them leave. */}
            <Route path="/requests/post" element={<PostRequest />} />
            <Route path="/requests/:id" element={<RequestDetail />} />
            <Route
              path="/kosher-stays-in-israel"
              element={<Stays landing={{
                path: '/kosher-stays-in-israel',
                title: 'Kosher Stays in Israel, Sabbath-observant vacation rentals & apartments | MyIsraelRental',
                description: 'Browse kosher stays in Israel with kosher-certified kitchens, Shabbat elevators, and synagogues + mikvehs nearby. Long-term, short-term & vacation rentals for observant travelers in Jerusalem, Tel Aviv, Bnei Brak, Beit Shemesh and more.',
                heroTitle: 'Kosher stays in Israel',
                heroLede: 'Sabbath-observant vacation rentals & apartments - every listing below has a kosher-certified kitchen, Shabbat elevator, and synagogue + mikveh nearby. Adjust the filters to widen or narrow the match.',
                defaultAmenities: ['Kosher-certified kitchen', 'Shabbat elevator', 'Synagogue nearby', 'Mikveh nearby'],
              }} />}
            />
            {/* Two URLs, one page. The label became "Businesses" because
                the board carries shops as well as trades, but /services is
                already shared, bookmarked and indexed — and the QR rule
                applies to every public URL, not just printed ones: it must
                keep resolving. So /businesses is the name people see and
                /services keeps working, permanently. Neither redirects, so
                a link of either shape lands where it says it will. */}
            <Route path="/services" element={<Services />} />
            <Route path="/businesses" element={<Services />} />
            {/* Value page in front of plan selection. /for-providers is an
                alias so either URL works in outreach. */}
            {/* Two supply-side pitches: /why-list sells to service
                providers, /why-host to property owners. Neither is in
                the nav — both are reached from their role card on /join. */}
            {/* A real page per feature, not a modal, so each one is
                linkable, shareable and indexable — and so the help
                menu has somewhere real to send people. */}
            <Route path="/what-you-can-do" element={<WhatYouCanDo />} />
            {/* The hand-built business pages, shown as live previews. */}
            <Route path="/showcase" element={<Showcase />} />
            <Route path="/restaurants" element={<Restaurants />} />
            <Route path="/restaurants/:city" element={<Restaurants />} />
            <Route path="/getting-started" element={<GrowthGuide />} />
            <Route path="/features/:slug" element={<FeatureDetail />} />
            <Route path="/why-list" element={<WhyList />} />
            <Route path="/why-host" element={<WhyHost />} />
            <Route path="/for-providers" element={<WhyList />} />
            {/* Every /services/* path keeps working, permanently — the
                same promise as /services itself. Nothing redirects, so an
                old link and a new link both land where they say they will,
                and any QR or message already sent stays valid. */}
            <Route path="/services/jobs" element={<JobsBoard />} />
            <Route path="/services/jobs/:id" element={<JobDetail />} />
            <Route path="/services/post-job" element={user ? <PostJob /> : <ToAuth to="/signup" />} />
            <Route path="/services/gig/:id" element={<GigDetail />} />
            <Route path="/services/create-gig" element={<CreateGig />} />

            {/* The names people see and share from now on. */}
            <Route path="/businesses/jobs" element={<JobsBoard />} />
            <Route path="/businesses/jobs/:id" element={<JobDetail />} />
            <Route path="/businesses/post-job" element={user ? <PostJob /> : <ToAuth to="/signup" />} />
            <Route path="/businesses/:id" element={<GigDetail />} />
            <Route path="/businesses/add" element={<CreateGig />} />
            {/* M4 — the public page for ONE business, by slug or by id.
                Both resolve: the spec allows either as canonical and the
                short-link table already points at /business/{id}. */}
            <Route path="/business/:slug" element={<BusinessPage />} />
            <Route path="/business/:slug/:pageSlug" element={<BusinessPage />} />
            {/* Store orders (docs/orders-and-delivery-spec.md O3): the
                counter's board, no login, one capability token per
                business; and the owner's print view. */}
            <Route path="/orders/staff/:token" element={<StaffOrdersPage />} />
            <Route path="/order/:gigId" element={<OrderPage />} />
            <Route path="/orders/track/:token" element={<OrderTrackPage />} />
            <Route path="/orders/owner/:token" element={<OwnerOrderPage />} />
            <Route path="/bookings/owner/:token" element={<OwnerBookingPage />} />
            <Route path="/bookings/track/:token" element={<BookingTrackPage />} />
            <Route path="/quotes/:token" element={<QuoteTrackPage />} />
            {/* Handing a built page to the business it was built for. Public
                on purpose: it must say what it is BEFORE asking anyone to
                sign in, or it reads like a phishing link. */}
            <Route path="/claim/:token" element={<ClaimBusinessPage />} />
            <Route path="/reservations/:token" element={<ReservationPage />} />
            <Route path="/feedback/:token" element={<FeedbackPage />} />
            <Route path="/gift-cards/:slug" element={<GiftCardBuyPage />} />
            <Route path="/gift/:token" element={<GiftCardPage />} />
            <Route path="/link/:slug" element={<LinkPage />} />
            {/* Memberships (routes/marketplace/memberships.py): sign-up with
                no account, the member's pass, and the door. */}
            <Route path="/memberships/:slug" element={<MembershipSignupPage />} />
            <Route path="/unsubscribe/:businessId/:e/:sig" element={<UnsubscribePage />} />
            <Route path="/pay/:token" element={<PaymentRequestPage />} />
            <Route path="/staff/join/:token" element={<StaffJoinPage />} />
            <Route path="/members/door/:token" element={<MemberDoorPage />} />
            <Route path="/members/checkin/:code" element={<MemberCheckinPage />} />
            <Route path="/members/:token" element={<MemberPassPage />} />
            <Route path="/review/booking/:bookingId" element={<WriteReview />} />
            <Route path="/review/:token" element={<WriteReview />} />
            <Route path="/orders/print" element={user ? <OrdersPrintPage /> : <ToAuth />} />
            <Route path="/tables/print" element={user ? <TablesPrintPage /> : <ToAuth />} />

            {/* The old per-person pages keep working, as the spec requires,
                by resolving to that person's first business. Kept for both
                URL spellings so nothing already shared 404s. */}
            <Route path="/businesses/provider/:userId" element={<ProviderRedirect />} />
            <Route path="/services/provider/:userId" element={<ProviderRedirect />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/join-rules" element={<JoinRules />} />
            {/* Catch-all — any URL no route above claims. Without it an
                unknown URL rendered the nav shell over an empty content
                area, which looks like a broken site rather than a wrong
                address. Must stay LAST in this list. */}
            <Route path="*" element={<NotFound />} />
          </HostAwareRoutes>
          </Suspense>
          </ErrorBoundary>
        </div>
          </>
        </TourProvider>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

export default App;