/**
 * The public page for one business (spec M4).
 *
 * There is deliberately no public page for a PERSON. What a customer
 * chooses is a business, and merging them would put a plumber's reviews
 * on a bakery — which is the same reason ratings and verification are
 * per business (M5).
 *
 * Reachable by slug or by id: the spec allows either as canonical and the
 * short-link table already points at /business/{id}, so both resolve and
 * neither will ever break.
 */
import React, { useContext, useEffect, useRef, useState } from 'react';
import ProofLine from '../components/marketplace/ProofLine';
import ReviewsSection from '../components/reviews/ReviewsSection';
import AskBusiness from '../components/business/AskBusiness';
import ClarityPanel, { StrengthChips } from '../components/marketplace/ClarityPanel';
import { CATEGORY_LABELS } from '../lib/categories';
import { localizedTitle } from '../utils/gigLocale';
import { money } from '../utils/currency';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useHandBuilt } from '../utils/handBuiltPages';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { GiftCardPanel } from '../components/marketplace/GiftCardForm';
import { Star, BadgeCheck, MapPin, Loader2, MessageCircle, Zap, CreditCard, Globe, Users, Gift, ArrowLeft } from 'lucide-react';
import { useReturnDestination } from '../hooks/useBackNavigation';
import BusyTimes from '../components/business/BusyTimes';
import { API, AuthContext } from '../App';
import PageMeta from '../components/PageMeta';
import NotFound from './NotFound';
import { businessCanonicalUrl, currentBusinessHostSlug } from '../utils/businessHost';
import BlockList from '../components/pagebuilder/BlockList';
import FeaturedHero from '../components/marketplace/FeaturedHero';
import CardAction, { BasketBar } from '../components/marketplace/CardAction';
import { useBasket } from '../utils/storeBasket';
import { useSavedItems } from '../hooks/useFavorites';
import SaveHeart from '../components/marketplace/SaveHeart';
import V3Hero, { themeVars } from '../components/pagebuilder/v3/V3Hero';
import V3Flyers from '../components/pagebuilder/v3/V3Flyers';
import { resolvePhoto, photosOfKind } from '../components/pagebuilder/v3/photos';
import V3Footer from '../components/pagebuilder/v3/V3Footer';
import V3GateNotice from '../components/pagebuilder/v3/V3GateNotice';
import { primaryLabel } from '../components/pagebuilder/v3/V3Hero';
import { V3BigList, V3Steps, V3Rail, V3Palate, V3Offer, V3StickyBar, V3Faq, V3Reviews } from '../components/pagebuilder/v3/V3Sections';
import { hasFx, needsEngine, useFx, useScrollcraft } from '../components/pagebuilder/v3/effects';
import { v3BodyBlocks } from '../components/pagebuilder/v3/ledger';
import { readComposition } from '../utils/pageComposition';
import { cheapestFirst } from '../utils/gigPrice';
import { PAGE_SIZE } from '../components/pagebuilder/ServicesBlock';
import SiteFooter from '../components/common/SiteFooter';
import { getGigCover } from '../utils/gigAvailability';
import { visitorHeaders } from '../utils/visitorId';
import { countBusinessTap } from '../utils/tapKind';
import BusinessCoverBand, { BusinessLogoMark } from '../components/marketplace/BusinessCoverBand';
import SafeImage from '../components/common/SafeImage';
import ConnectButton from '../components/marketplace/ConnectButton';
import { prettyArea, areaLabel } from '../utils/areaNames';
import { accentFor, accentColors, brandColors } from '../utils/businessAccent';
import { useBrandFonts } from '../utils/brandFonts';
import NoticeBar, { liveNotice } from '../components/marketplace/NoticeBar';
import ShabbatClosedBar from '../components/marketplace/ShabbatClosedBar';
import HolidaySoonBar from '../components/marketplace/HolidaySoonBar';
import BusinessMenu from '../components/marketplace/BusinessMenu';
import useCoverScrim from '../hooks/useCoverScrim';

/**
 * @param {object|null} business  K3 — render THIS business instead of fetching
 *   one. The page editor passes the real payload with the owner's pending
 *   edits applied to it, so the preview is this component and not a second
 *   drawing of it. Undefined everywhere else, which is the route's case.
 * @param {boolean} preview  true when this is being shown inside the editor
 *   rather than being visited.
 */
const BACK_PREFIXES = ['/businesses', '/services', '/stays'];

const BusinessPage = ({ business: injected = null, preview = false, pageSlug: previewPage = null, onPagePick = null }) => {
  const { slug, pageSlug: routePage } = useParams();
  // One of the business's extra pages (backend ExtraPage), or the main page.
  const extraSlug = injected ? previewPage : routePage;
  const navigate = useNavigate();
  const backTo = useReturnDestination(BACK_PREFIXES, '/businesses');
  const { t, i18n } = useTranslation();
  const { token, user } = useContext(AuthContext);
  const [fetched, setFetched] = useState(null);
  const [missing, setMissing] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  /* An injected business wins outright and nothing is requested. Merging
     the two would give the editor a race it cannot win: the fetch would
     land after an edit and quietly put the saved value back on screen,
     which is the one thing an owner must never see a preview do. */
  const biz = injected || fetched;
  // The owner's own fonts, on their content only (utils/brandFonts.js).
  const brandFontStyle = useBrandFonts(biz);
  /* The route has a slug in the URL; the editor does not. Both need one for
     the stored layout choice below, and `undefined` in that key would give
     every previewed business the same entry. */
  const pageSlug = injected ? (injected.slug || injected.id) : slug;
  // null means "follow the automatic default for this many services".
  // A stored choice wins, per business: the threshold is a starting
  // point, not a cage (spec C2).
  const [layout, setLayout] = useState(null);
  /* C8 — how many services are on screen. "Show more" rather than
     infinite scroll: infinite scroll keeps the footer permanently out of
     reach, and the footer is where B7's "Add yours - free" band lives.
     It also leaves the page crawlable, which endless scroll does not. */
  const [shown, setShown] = useState(PAGE_SIZE);
  // Which collections the reader has opened in full (C1's "See all N").
  const [expanded, setExpanded] = useState(() => new Set());
  // C4 — filters this business's own services, in whichever language
  // they were written.
  const [query, setQuery] = useState('');

  useEffect(() => {
    // The editor supplies the payload; there is nothing to go and get.
    if (injected) return undefined;
    let cancelled = false;
    (async () => {
      try {
        // See utils/visitorId — this header is what makes a refresh not
        // count as a second visitor. The sign-in goes too when there is
        // one: the API's owner preview and an admin's view of a v3 page
        // the quality check has not passed yet both depend on it.
        const signedIn = sessionStorage.getItem('token');
        // ?pv= is a page version's preview link (backend utils/page_versions):
        // the visual check renders a version here before it is live.
        const pv = new URLSearchParams(window.location.search).get('pv');
        // ?draft= is the owner's draft preview link (Design your page →
        // Save draft): the unpublished design, for whoever holds the link.
        const draft = new URLSearchParams(window.location.search).get('draft');
        const params = { ...(pv ? { pv } : {}), ...(draft ? { draft } : {}) };
        const { data } = await axios.get(
          `${API}/marketplace/business/${encodeURIComponent(slug)}`,
          {
            headers: { ...visitorHeaders(), ...(signedIn ? { Authorization: `Bearer ${signedIn}` } : {}) },
            params: Object.keys(params).length ? params : undefined,
          },
        );
        if (!cancelled) setFetched(data);
      } catch {
        if (!cancelled) setMissing(true);
      }
    })();
    return () => { cancelled = true; };
  }, [slug, injected]);

  /* A hand-built page replaces this one for a few businesses (Tzvi, 7 Oct
     2026; scripts/publish-page.mjs). The server answers a full load of
     /business/<slug> with it; navigation inside the app never reaches the
     server, so this reloads into it, and holds a loader until it knows, so
     the standard page never shows first (utils/handBuiltPages.js). */
  const handBuilt = useHandBuilt(injected || preview ? null : (fetched?.slug || slug));

  /* Split out of the fetch above so the editor gets the same remembered
     layout the visitor would see. Reading it inside the fetch meant it was
     only ever read on a fetch, and the preview would ignore a choice the
     owner had already made on their own page. */
  useEffect(() => {
    if (!pageSlug) return;
    try {
      setLayout(localStorage.getItem(`biz-layout:${pageSlug}`));
    } catch { /* private mode: fall back to the automatic default */ }
  }, [pageSlug]);

  /* K2 — how much scrim this cover needs, sampled from the photo itself.

     Declared HERE, above every early return, because `useCoverScrim` is a
     hook: React counts hooks per render, and calling it after `if (missing)`
     or `if (!biz)` meant a loading render ran fewer hooks than a loaded one.
     That is "Rendered more hooks than during the previous render", and it
     took the whole page to the error boundary.

     `biz` is null on those early renders and the hook handles null by
     returning the default, so nothing is lost by hoisting it. */
  const coverSrc = biz
    ? (biz.cover_url || (Array.isArray(biz.listings) && biz.listings[0]
        ? getGigCover(biz.listings[0]) : null))
    : null;
  const scrim = useCoverScrim(coverSrc);
  // Phase 4's basket is a hook too, so it is hoisted for the same reason.
  const basket = useBasket(biz ? biz.id : null);
  // Phase 5: the save heart. A hook, hoisted with the rest.
  const { savedIds, toggleSave } = useSavedItems();
  /* The phone's bottom bar (Message, and the basket when it has things in
     it) is fixed, so the page ends with room for its real height: a fixed
     bar must never sit over the last of the content. Hoisted with the
     other hooks. */
  const stickyRef = useRef(null);
  const [stickyH, setStickyH] = useState(0);
  useEffect(() => {
    const el = stickyRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setStickyH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [biz]);

  // v3 pages thin the global nav (styles/page-v3.css). Above the early
  // returns for the same reason as the hook above: every render runs it.
  const v3Shell = Boolean(!extraSlug && biz && biz.page_v3 && biz.design_brief && biz.design_brief.palette);
  const v3OfferRef = useRef(null);
  useEffect(() => {
    if (!v3Shell || preview) return undefined;
    document.body.dataset.pageV3 = '1';
    return () => { delete document.body.dataset.pageV3; };
  }, [v3Shell, preview]);
  // Effects (Tzvi, 6 Oct 2026): entrances wait until each v3 block is seen.
  // Above the early returns too: a hook runs on every render.
  // Not in a preview: those render inside the editor's frame, and these
  // watch and drive the host document, not the frame's.
  useFx(v3Shell && !preview && Boolean(biz.design_brief.effects && biz.design_brief.effects.length));
  useScrollcraft(v3Shell && !preview && needsEngine(biz.design_brief));

  if (missing) {
    // On <slug>.myisraelrental.com there is nothing else at this address,
    // so an unclaimed or mistyped subdomain is a plain 404 page - not
    // "no longer listed", which would claim a business once existed.
    if (!injected && currentBusinessHostSlug()) return <NotFound />;
    return (
      <div className="min-h-screen flex items-center justify-center px-6 text-center"
        style={{ background: 'var(--bg)' }}>
        <div>
          <p className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
            {t('businessPage.gone', 'This business is no longer listed')}
          </p>
          <button type="button" onClick={() => navigate('/businesses')}
            className="mt-4 text-sm font-semibold" style={{ color: 'var(--brand-primary)' }}>
            {t('businessPage.browse', 'Browse businesses')}
          </button>
        </div>
      </div>
    );
  }

  if (!biz || handBuilt.hold) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin" size={20} style={{ color: 'var(--brand-muted)' }} />
      </div>
    );
  }
  const extra = extraSlug ? (biz.pages || []).find((p) => p.slug === extraSlug) || null : null;
  if (extraSlug && !extra) return <NotFound />;

  /* B1 — the page had no way to contact the business at all. A visitor
     who arrived from the owner's own flyer, liked what they saw and
     wanted to hire them had nothing to click; the only contact control
     on screen was the site-wide WhatsApp bubble, which reaches
     MyIsraelRental rather than the business.

     Chat-only by rule: the thread goes through the site, and no phone
     number or email appears here or in the API behind it.

     The conversation is keyed by the business's first listing because
     that is what the chat backend already resolves and labels with the
     business name — a thread keyed by anything else would arrive
     unlabelled in the owner's inbox. */
  const primaryListing = (biz.listings || [])[0];
  const canMessage = !!(primaryListing && biz.owner_user_id);

  const messageBusiness = () => {
    const here = `/business/${biz.slug || biz.id}`;
    if (!token) {
      // Comes straight back here after signing in, so the intent that
      // brought them is not lost on the way.
      navigate(`/auth/login?redirect=${encodeURIComponent(here)}`);
      return;
    }
    navigate(`/chat/${primaryListing.id}?with=${encodeURIComponent(biz.owner_user_id)}`);
  };

  const messageLabel = t('businessPage.message', 'Message');

  /* Phase 4: each card's own action, and the basket its products go into.
     A message about one item opens the thread about that item. */
  const messageAbout = (gig) => {
    if (!token) {
      navigate(`/auth/login?redirect=${encodeURIComponent(`/business/${biz.slug || biz.id}`)}`);
      return;
    }
    navigate(`/chat/${gig.id}?with=${encodeURIComponent(biz.owner_user_id)}`);
  };
  const cardHeart = (gig) => (
    <SaveHeart saved={savedIds.has(gig.id)} t={t} size="sm" testid={`save-${gig.id}`}
      onClick={(e) => toggleSave(gig, `/business/${biz.slug || biz.id}`, e)} />
  );
  const cardAction = (gig) => (
    <CardAction gig={gig} basket={basket} t={t} title={localizedTitle(gig, i18n)} onMessage={messageAbout} />
  );

  /* C2 — the layout follows how much there is. A grid of squares is
     right for a handful and becomes a wall at fifteen; compact rows fit
     six to eight on a phone screen where the grid fits two. The counts
     come from the spec's table. */
  const listingCount = (biz.listings || []).length;

  /* B4 — the page opened with a 64px logo floating in a white bar on a
     wide column, which makes a business with one service look abandoned.
     A cover band is the shape people already read as a storefront, from
     Facebook and Google Business.

     No business has a cover image yet, so the band falls back through
     what actually exists: a cover if one is ever set, else the first
     listing's photo, else CoverPlaceholder's deterministic tint - the
     same tint the cards use, so the page hangs together. Real data or a
     designed blank; never a grey box. */
  const bandImage = biz.cover_url || (primaryListing ? getGigCover(primaryListing) : null);

  /* A wide grid amplifies empty space. Under four listings the column
     narrows, so a small catalogue reads as deliberate rather than as a
     page that failed to load the rest. */
  const columnWidth = listingCount < 4 ? 'max-w-[900px]' : 'max-w-5xl';
  // The owner's own colour on their message buttons, with whichever text
  // reads on it (utils/businessAccent.js); the site's own button otherwise.
  const brand = brandColors(biz.brand_color);
  const brandButton = brand ? { background: brand.tint, color: brand.on, borderColor: brand.tint } : undefined;

  /* Everything that used to be derived here - the search, the grouping,
     the pinned row, how many are on screen - moved into the `services`
     block with the markup that used it (components/pagebuilder/
     ServicesBlock.jsx). What stays is what the whole page needs: the
     header, the share card, and the state below, which the reader owns
     and the composition may not touch. */

  const chooseLayout = (next) => {
    setLayout(next);
    try { localStorage.setItem(`biz-layout:${pageSlug}`, next); } catch { /* private mode */ }
  };
  // member_since is the joining YEAR, already computed by the API.
  const isNewHere = String(biz.member_since || '') === String(new Date().getFullYear());
  // Part A: the proof beside every Message button. Everything a
  // business is known to sell, for the kosher rule (same list the
  // "Good to know" band uses).
  const proof = {
    ratingAvg: biz.rating_avg,
    ratingCount: biz.rating_count,
    verified: biz.verified,
    foundedYear: biz.founded_year,
    memberSince: biz.member_since,
    kosher: biz.kosher_certification,
    categories: [
      ...(biz.listings || []).map((g) => g && g.category),
      ...(biz.listing_categories || []),
      ...(biz.categories || []),
    ].filter(Boolean),
  };

  // Page builder v3 (docs/page-builder-design-rules.md): the API sends the
  // design brief only when the site switch AND this business's switch are on.
  // An extra page is always the standard page with its own sections.
  const v3 = !extra && Boolean(biz.page_v3 && biz.design_brief && biz.design_brief.palette);
  const v3Brief = v3 ? biz.design_brief : null;
  const v3Price = v3Brief?.primary_action?.price_anchor
    ? money(v3Brief.primary_action.price_anchor, v3Brief.primary_action.currency || 'ILS') : null;
  const v3Area = [
    ...(biz.areas || []).slice(0, 2).map((a) => prettyArea(a, t)),
    biz.serves_nationwide ? t('serviceArea.chipNationwide', 'All of Israel') : null,
  ].filter(Boolean).join(' · ');
  // Rule 4, "say it once": on a v3 page the hero carries "New on
  // MyIsraelRental" (kept, Tzvi 25 Sep) and the fact strip carries kosher,
  // so the proof lines further down do not repeat them.
  const proofBelow = v3 ? { ...proof, memberSince: null, kosher: null } : proof;
  const v3Photo = v3Brief?.hero?.tier === 1 ? resolvePhoto(biz, v3Brief.hero.media_id) : null;
  const v3Flyers = v3 ? photosOfKind(biz, v3Brief, 'flyer') : [];

  // The composed body under a v3 hero, with "say it once" applied (no second
  // hero, no fourth chat button, each block type once: v3/ledger.js). Read
  // through readComposition so a business with no composition of its own is
  // filtered too. Nothing left means no body: NOT the default body, which
  // would bring back the facts band the offer block already says.
  const v3Blocks = v3 ? v3BodyBlocks(readComposition(biz).blocks, { listings: (biz.listings || []).length }) : null;
  const v3Body = v3 ? { ...biz, page: { ...(biz.page || {}), theme: readComposition(biz).theme, blocks: v3Blocks } } : biz;
  // Phase 4. The offer block's rows: every one a field on the record.
  const v3Lang = (i18n.language || '').startsWith('he') ? 'he' : 'en';
  const v3Second = v3 ? photosOfKind(biz, v3Brief, 'photo').find((u) => u !== v3Photo) || null : null;
  const v3First = (biz.listings || [])[0];
  const v3Items = v3First ? [...(v3First.tiers || []), ...(v3First.products || [])].filter((x) => x && Number(x.price) > 0) : [];
  const v3Rows = !v3 ? [] : [
    ...v3Items.slice(0, 6).map((x, n) => ({
      key: `item-${n}`,
      label: [localizedTitle(x, i18n) || x.name, x.description].filter(Boolean).join(' · '),
      value: money(x.price, x.currency || 'ILS'),
      ltr: true,
      plain: true,
    })),
    biz.kosher_certification?.body && { key: 'kosher', label: t('pageV3.supervision', 'Kosher supervision'), value: biz.kosher_certification.body },
    (biz.areas || []).length > 0 && { key: 'area', label: t('pageV3.basedIn', 'Based in'), value: biz.areas.map((a) => prettyArea(a, t)).join(', ') },
    biz.serves_nationwide && { key: 'serving', label: t('pageV3.serving', 'Serving'), value: t('serviceArea.chipNationwide', 'All of Israel') },
    biz.by_appointment ? { key: 'hours', label: t('businessPage.hours', 'Hours'), value: t('businessPage.byAppointment', 'By appointment only') }
      : biz.hours && { key: 'hours', label: t('businessPage.hours', 'Hours'), value: biz.hours },
    biz.address && { key: 'address', label: t('wizard.address', 'Address'), value: biz.address },
    biz.lead_time && { key: 'notice', label: t('businessPage.leadTime', 'Notice needed'), value: biz.lead_time },
    biz.delivery_note && { key: 'delivery', label: t('businessPage.delivery', 'Delivery'), value: biz.delivery_note },
  ].filter(Boolean);
  const v3Links = v3 ? (biz.listings || []).filter(Boolean).slice(0, 6).map((g) => ({
    to: `/businesses/${g.id}`,
    label: t('pageV3.seeListing', { defaultValue: 'See {{name}}', name: localizedTitle(g, i18n) || g.title }),
  })) : [];

  // Real data only: fall back through what the business actually has
  // rather than inventing a line for it.
  /* Cover first, for the same reason the short-link card prefers it: a
     share image is a wide rectangle, and a logo centred in one is a
     small mark on a lot of empty space. */
  const shareImage = biz.cover_url || biz.logo_url
    || (primaryListing ? getGigCover(primaryListing) : null) || undefined;
  // Where they work, as a human would say it. Two things this must not
  // do, both of which it did:
  //   * omit nationwide. A business that only ticked "all of Israel" has
  //     an EMPTY `areas`, so the card said nothing about the one fact
  //     that sells them.
  //   * print raw slugs. `areas` stores canonical slugs now, and
  //     `.join(', ')` on them put "jerusalem, bet-shemesh" into a share
  //     card. prettyArea is what turns those back into place names.
  const areaSummary = [
    biz.serves_nationwide ? t('serviceArea.chipNationwide', 'All of Israel') : null,
    ...(biz.areas || []).map((a) => prettyArea(a, t)),
  ].filter(Boolean).join(', ');
  // Their name and description in the reader's language when they wrote
  // one, everywhere the page says them: header, <title>, share card
  // (site audit 27 Sep: the first fix covered the body text only).
  const isHe = (i18n.language || '').startsWith('he');
  const displayName = (isHe && biz.name_he) || biz.name;
  const about = (isHe && biz.description_he) || biz.description;
  const shareDescription =
    about?.slice(0, 155)
    || [ (biz.categories || [])[0], areaSummary ].filter(Boolean).join(' · ')
    || `${displayName} on MyIsraelRental.`;

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)', paddingTop: 'var(--nav-h, 68px)' }}
      data-testid="business-page"
      // Every button pressed, for the owner's taps (utils/tapKind.js). Not the owner, an admin or the editor.
      onClickCapture={preview || user?.role === 'admin' || (user?.id && user.id === biz.owner_user_id)
        ? undefined : (e) => countBusinessTap(API, biz.slug || biz.id, e)}>
      {/* B2 — the picture a share card shows. Logo first, else the first
          listing's cover, else PageMeta's branded default.

          Caveat worth knowing: react-helmet writes these tags in the
          BROWSER, and WhatsApp's crawler does not run JavaScript. It is
          served the static index.html, so a link pasted into a chat still
          previews with the generic site title and logo no matter what is
          passed here. Fixing that needs the tags present in the HTML
          before any JS runs. This still helps in-app browsers and any
          scraper that executes scripts. */}
      {/* Not in the editor. PageMeta writes into the HOST document's head
          via react-helmet — a portal does not change that — so a preview
          would retitle the dashboard the owner is standing in and rewrite
          the share tags of a page nobody is on. */}
      {!preview && (
        <PageMeta
          noindex={!!biz.draft_preview}
          title={`${displayName} | MyIsraelRental`}
          description={shareDescription}
          image={shareImage}
          path={`/business/${biz.slug || biz.id}`}
          // The page is served at two addresses, so it names one. Path
          // by default - see utils/businessHost.js.
          canonicalUrl={businessCanonicalUrl(biz.slug, biz.id)}
        />
      )}

      {/* Back to the list the visitor came from (Tzvi, 12 Nov 2026). Not in the editor, and not on the
          business's own address, where the page is their site, not one of ours. */}
      {!preview && !currentBusinessHostSlug() && (
        <div className="px-4 pt-4">
          <button type="button" onClick={() => navigate(backTo, { state: { restoreScroll: true } })}
            className={`${columnWidth} mx-auto text-sm text-gray-600 flex items-center gap-1 hover:text-[var(--brand-primary)]`}
            data-testid="business-back">
            <ArrowLeft size={14} className="rtl:rotate-180" /> {t('gigDetail.backToServices', 'Back to businesses')}
          </button>
        </div>
      )}

      {/* A draft preview link: say so, so nobody takes it for the live page. */}
      {biz.draft_preview && !preview && (
        <div className="px-4 pt-3" data-testid="draft-preview-banner">
          <p className={`${columnWidth} mx-auto rounded-xl px-4 py-2.5 text-sm font-semibold text-center`}
             style={{ background: '#111827', color: '#FFFFFF' }}>
            {t('pageDesign.previewBanner', 'Preview of unpublished changes. Customers still see the live page.')}
          </p>
        </div>
      )}

      {/* The notice bar, first thing on the page. The editor's preview shows
          it whatever its dates, so the owner can see one they scheduled. */}
      {(preview ? biz.notice?.text : liveNotice(biz)) && (
        <div className={`${columnWidth} mx-auto px-4 pt-4`} style={brandFontStyle}>
          <NoticeBar business={biz} always={preview} />
        </div>
      )}
      {/* A holiday within three weeks, food, gift and flower businesses only (occasion_reminders.holiday_soon). */}
      {!preview && biz.holiday_soon && (biz.listings || []).some((g) => g?.gig_type === 'store') && (
        <div className={`${columnWidth} mx-auto px-4 pt-4`}>
          <HolidaySoonBar holiday={biz.holiday_soon} gigId={(biz.listings || []).find((g) => g?.gig_type === 'store').id} />
        </div>
      )}
      {/* Closed for Shabbat or a holiday right now (backend shabbat.py). */}
      {biz.shabbat_closing?.closed_now && (
        <div className={`${columnWidth} mx-auto px-4 pt-4`}>
          <ShabbatClosedBar closedNow={biz.shabbat_closing.closed_now} />
        </div>
      )}

      {v3 && (
        <V3Hero
          brief={v3Brief}
          name={displayName}
          logoUrl={biz.logo_url}
          photoUrl={v3Photo}
          film={biz.brand_film}
          priceText={v3Price}
          areaText={v3Area}
          kosherBody={biz.kosher_certification?.body || null}
          proof={proof}
          onPrimary={messageBusiness}
        >
          {!preview && user?.id && user.id === biz.owner_user_id && (
            <button
              type="button"
              onClick={() => navigate(`/dashboard?tab=my-businesses&details=${biz.id}`)}
              className="mt-6 text-xs font-semibold underline"
              style={{ color: 'var(--muted)' }}
              data-testid="business-owner-edit"
            >
              {t('businesses.editOnPage', 'Edit hours, areas & logo')}
            </button>
          )}
        </V3Hero>
      )}
      {/* The food recipe's order (rules, part 7): occasions (quiet), how it
          works (set piece), from the business, a palate cleanser, the offer. */}
      {v3 && <V3BigList brief={v3Brief} lang={v3Lang} />}
      {v3 && <V3Steps brief={v3Brief} lang={v3Lang} />}
      {v3 && <V3Rail brief={v3Brief} urls={photosOfKind(biz, v3Brief, 'photo')} />}
      {v3 && <V3Flyers brief={v3Brief} urls={v3Flyers} name={displayName} />}
      {/* Proof, then the worries answered, then the offer (rules §3): each
          hidden until the business has the real thing. */}
      {v3 && <V3Reviews brief={v3Brief} businessId={biz.id} testimonials={biz.testimonials}
        schemaItem={{ '@type': 'LocalBusiness', name: biz.name }} />}
      {v3 && <V3Palate brief={v3Brief} url={v3Second} />}
      {v3 && <V3Faq brief={v3Brief} listings={biz.listings} />}
      {v3 && (
        <V3Offer
          brief={v3Brief}
          rows={v3Rows}
          priceText={v3Price}
          priceIsFrom={v3Items.length > 1 || (biz.listings || []).length > 1}
          title={v3First ? (localizedTitle(v3First, i18n) || v3First.title) : null}
          label={primaryLabel(v3Brief, t)}
          onPrimary={messageBusiness}
          pageUrl={preview ? null : businessCanonicalUrl(biz.slug, biz.id)}
          listingLinks={v3Links}
          offerRef={v3OfferRef}
        />
      )}

      <div className={`${columnWidth} mx-auto px-4 py-8`} style={brandFontStyle} data-testid="business-content">
        {!v3 && (
        <div className="rounded-2xl border bg-white overflow-hidden mb-6"
          style={{ borderColor: 'var(--brand-border)' }}>
          {/* Cover band. Short enough not to push the name below the
              fold on a phone, tall enough to read as a header. */}
          <div className="relative h-28 sm:h-40" data-testid="business-cover-band">
            {bandImage ? (
              <>
                <SafeImage
                  src={bandImage}
                  name={displayName}
                  category={(biz.categories || [])[0]}
                  className="w-full h-full object-cover"
                />
                {/* K2 — a scrim confined to the band's lower edge, where the
                    logo tile and the business name sit. Not a wash over the
                    whole picture: the owner uploaded a photo to be looked at.

                    Light-on-dark is the safe direction. White text with a
                    scrim is readable over almost anything, whereas guessing
                    "this photo is bright, use dark text" and being wrong
                    gives you unreadable text on somebody's storefront. */}
                <div
                  className="absolute inset-x-0 bottom-0 pointer-events-none transition-opacity duration-500"
                  style={{
                    height: '58%',
                    // K2 — strength derived from the photo's own lower band.
                    // A night shot needs barely any; a white-tiled kitchen
                    // needs a lot. `scrim` falls back to the fixed value on
                    // any sampling failure, so this can only improve on the
                    // previous behaviour, never break it.
                    background: `linear-gradient(to top, rgba(0,0,0,${scrim}) 0%, rgba(0,0,0,${scrim * 0.33}) 55%, rgba(0,0,0,0) 100%)`,
                  }}
                  data-testid="business-cover-scrim"
                  data-scrim={scrim.toFixed(2)}
                />
              </>
            ) : (
              <BusinessCoverBand
                name={displayName}
                accent={accentFor(biz)}
                brand={brandColors(biz.brand_color)}
                className="w-full h-full"
              />
            )}
          </div>

          {/* K1 — the accent, always visible.
              The fallback band alone was not enough: `bandImage` falls back
              to the first listing's photo, so any business with a single
              photo anywhere never showed its accent at all, and the choice
              would have looked broken to the owner who made it.
              A hairline under the cover is the storefront's brand line. It
              reads with or without a photo, and it is deliberately thin —
              the accent should feel like the business signed the page, not
              like the site painted it. */}
          <div
            aria-hidden="true"
            style={{ height: 3, background: accentColors(biz).rule }}
            data-testid="business-accent-rule"
            data-accent={accentFor(biz)}
          />

          {/* The logo overlaps the band's lower edge - the storefront
              pattern - so it needs the negative margin and the padding
              below to make room for it. */}
          <div className="px-5 pb-5">
            <div className="flex items-start gap-4 -mt-10 sm:-mt-12">
              {/* `relative` + z-10 so the tile sits ABOVE the band rather
                  than being clipped by the card's rounded corner, which
                  is what sliced its edge off at phone width. The ring
                  replaces a 4px border: a border eats into the 80px box
                  and shrank the artwork inside it. */}
              <div
                className="relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 bg-white ring-4 shadow-sm"
                style={{ '--tw-ring-color': 'var(--surface)' }}
                data-testid="business-logo"
              >
                {biz.logo_url
                  ? <SafeImage
                      src={biz.logo_url}
                      name={displayName}
                      category={(biz.categories || [])[0]}
                      className="w-full h-full object-cover"
                    />
                  : <BusinessLogoMark name={displayName} className="w-full h-full" />}
              </div>
              <div className="min-w-0 flex-1 pt-10 sm:pt-14">
              <h1 className="text-2xl font-bold flex items-center gap-2 flex-wrap"
                style={{ fontFamily: 'var(--font-head)', color: 'var(--ink)' }}>
                {displayName}
                {/* M5 — verification belongs to the BUSINESS. Someone
                    verified as a property owner is not thereby a verified
                    plumber, so this badge is never borrowed from the
                    person's own identity check. */}
                {biz.verified && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                    style={{ background: '#E3F3EA', color: '#1F8A50' }}
                    data-testid="business-verified">
                    <BadgeCheck size={13} /> {t('businessPage.verified', 'Verified')}
                  </span>
                )}
              </h1>

              {/* The owner, on their own public page. This is where an
                  owner goes to check how the page looks, and where one
                  went looking for a way to change his hours and found
                  none - the facts on this page are edited on the
                  dashboard, two screens away. Not shown inside the page
                  editor's preview, which has its own controls. */}
              {/* Business to business (docs/business-network-spec.md). Renders
                  nothing for customers, for someone with no business, and
                  for the owner on their own page. */}
              {!preview && token && user?.id !== biz.owner_user_id && (
                <div className="mt-3">
                  <ConnectButton target={biz} token={token} />
                </div>
              )}

              {!preview && user?.id && user.id === biz.owner_user_id && (
                <button
                  type="button"
                  onClick={() => navigate(`/dashboard?tab=my-businesses&details=${biz.id}`)}
                  className="mt-1 inline-flex items-center gap-1 px-3 py-2 -ms-3 text-xs font-semibold hover:underline"
                  style={{ color: 'var(--brand-primary)' }}
                  data-testid="business-owner-edit"
                >
                  {t('businesses.editOnPage', 'Edit hours, areas & logo')}
                </button>
              )}

              <div className="flex items-center gap-3 mt-1 flex-wrap text-sm"
                style={{ color: 'var(--brand-muted)' }}>
                {/* Stars for THIS business only. A five-star landlord must
                    not read as a five-star plumber. */}
                {/* An average only from three reviews up (the server sends
                    none below that), so two reviews can't swing a headline. */}
                {biz.rating_avg != null ? (
                  <span className="inline-flex items-center gap-1" data-testid="business-rating">
                    <Star size={14} style={{ color: 'var(--gold)' }} fill="currentColor" />
                    <strong style={{ color: 'var(--ink)' }}>{biz.rating_avg}</strong>
                    {t('businessPage.reviews', '({{n}} reviews)', { n: biz.rating_count })}
                  </span>
                ) : isNewHere ? (
                  /* B3 — the second line a visitor read used to be "No
                     reviews yet": the first fact learned about the
                     business was an absence, which is a poor opening and
                     is not information anyone needed. A business that
                     joined this year gets a neutral statement of fact
                     instead; one that joined earlier gets nothing, because
                     calling a year-old business "new" would be false. */
                  <span data-testid="business-new-here">
                    {t('businessPage.newHere', 'New on MyIsraelRental')}
                  </span>
                ) : null}
                {/* B5 — response time, from the same rolling average that
                    feeds the badge on their cards, so the two cannot
                    disagree. Absent until there are enough replies to mean
                    anything; a claim we cannot stand behind is worse than
                    none. */}
                {biz.response_bucket && (
                  <span className="inline-flex items-center gap-1 font-semibold" style={{ color: '#1F8A50' }}
                    data-testid="business-response">
                    <Zap size={13} />
                    {biz.response_bucket === '1h'
                      ? t('businessPage.replies1h', 'Usually replies within an hour')
                      : t('businessPage.replies24h', 'Usually replies within a day')}
                  </span>
                )}
              </div>

              {/* B5 — the description had been a single small line. It is
                  the only thing on the page in the business's own voice,
                  so it gets room to be read. */}
              {about && (
                <p className="mt-3 text-[15px] leading-relaxed max-w-2xl" style={{ color: 'var(--ink)' }}
                  data-testid="business-about">
                  {about}
                </p>
              )}

              {/* P1 — the owner's own payment links.
                  Secondary by construction: outline, not filled. Messaging
                  the business is still the one filled action on this
                  region, and a payment button competing with it would push
                  people to pay before they have agreed what for.
                  Each is labelled with the provider it goes to, so nobody
                  presses a generic "Pay" and lands somewhere unexpected. */}
              {/* Memberships open for sign-up: a gym or studio's Join
                  button. Outline, so messaging stays the one solid action. */}
              {biz.has_memberships && !preview && (
                <button
                  type="button"
                  onClick={() => navigate(`/memberships/${biz.slug || biz.id}`)}
                  className="mt-3 inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold border"
                  style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}
                  data-testid="business-join"
                >
                  <Users size={15} aria-hidden="true" /> {t('members.joinButton', 'Join, see membership plans')}
                </button>
              )}
              {/* Gift cards on sale (backend gift_cards.py). Outline too. */}
              {biz.gift_cards_on && !preview && (
                <button
                  type="button"
                  onClick={() => setGiftOpen((v) => !v)}
                  aria-expanded={giftOpen}
                  className="mt-3 ms-2 inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold border"
                  style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}
                  data-testid="business-gift-cards"
                >
                  <Gift size={15} aria-hidden="true" /> {t('gift.button', 'Gift cards')}
                </button>
              )}
              {/* Bought right here, not on a separate page (Tzvi, 5 Nov 2026). */}
              {giftOpen && biz.gift_cards_on && !preview && <GiftCardPanel slug={biz.slug || biz.id} bizName={(i18n.language?.startsWith('he') && biz.name_he) || biz.name} />}

              {Array.isArray(biz.payment_links) && biz.payment_links.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="business-payment-links">
                  <span className="text-xs" style={{ color: 'var(--brand-muted)' }}>
                    {t('businessPage.payVia', 'Pay this business via')}
                  </span>
                  {biz.payment_links.map((p) => (
                    <a
                      key={p.url}
                      href={p.url}
                      target="_blank"
                      // `noopener` because the destination is owner-supplied:
                      // without it the payment page can reach back through
                      // window.opener and navigate this tab.
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors hover:bg-black/[0.03]"
                      style={{ borderColor: 'var(--brand-border)', color: 'var(--brand-primary)' }}
                      data-testid={`business-payment-link-${p.label}`}
                    >
                      <CreditCard size={13} aria-hidden="true" />
                      {p.label}
                    </a>
                  ))}
                </div>
              )}

              {/* Areas as chips rather than a comma list: a business
                  covering six neighbourhoods reads as a paragraph
                  otherwise, and the one a visitor is scanning for is
                  buried in it. */}
              {((biz.areas || []).length > 0 || biz.serves_nationwide) && (
                <div className="mt-3 flex flex-wrap gap-1.5" data-testid="business-areas">
                  {/* Nationwide leads, because it is the larger claim and
                      the cities after it are then read as "and they are
                      based here" rather than as the limit. Gold: the two
                      are different kinds of fact, and a visitor scanning
                      for "do they come to me" should find this first. */}
                  {biz.serves_nationwide && (
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold"
                      style={{ background: 'var(--gold)', color: 'var(--action-ink)' }}
                      data-testid="business-nationwide"
                    >
                      <Globe size={11} /> {t('serviceArea.chipNationwide', 'All of Israel')}
                    </span>
                  )}
                  {(biz.areas || []).map((a) => (
                    <span key={a}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{ background: 'rgb(var(--brand-primary-rgb) / 0.08)', color: 'var(--brand-primary-deep)' }}>
                      <MapPin size={11} /> {prettyArea(a, t)}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Sits in the header so it is on screen the moment the page
                opens, without scrolling. Hidden on mobile, where the
                sticky bar below carries it instead of stacking two
                copies into the first screenful. */}
            {canMessage && (
              /* Same top offset as the text column. Without it the flex
                 row's negative margin lifts the button onto the cover
                 photo, where gold on a dark image is invisible. */
              <div className="hidden sm:block shrink-0 pt-10 sm:pt-14">
                <button
                    type="button"
                    onClick={messageBusiness}
                    className="btn-gold inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm"
                    data-testid="business-message-header" style={brandButton}
                  >
                    <MessageCircle size={16} aria-hidden="true" /> {messageLabel}
                  </button>
                <ProofLine {...proof} className="mt-2 max-w-[18rem]" testid="business-proof-header" />
              </div>
            )}
            </div>
          </div>
        </div>
        )}

        <BusinessMenu business={biz} current={extraSlug} preview={preview} onPick={onPagePick} />
        {extra && (
          <h2 className="text-2xl sm:text-3xl font-bold mb-4" dir="auto" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }} data-testid="business-extra-title">
            {extra.title}
          </h2>
        )}

        {/* The paid page upgrade (backend utils/page_upgrade): the four
            questions answered above the body. Absent on every standard
            page; nothing else on the page changes for it. */}
        {!extra && biz.page_upgrade && (() => {
          const view = biz.upgrade_view || {};
          const listings = biz.listings || [];
          const what = [...new Set([...(biz.categories || []), ...listings.map((g) => g.category)].filter(Boolean))]
            .slice(0, 2).map((c) => t(`categoryLabels.${c}`, CATEGORY_LABELS[c] || c)).join(', ');
          const where = biz.serves_nationwide
            ? t('upgrade.nationwide', 'All of Israel')
            : (biz.areas || []).slice(0, 2).map((a) => areaLabel(prettyArea(a, t), t)).join(', ');
          const name = displayName;
          // Cheapest first, priced before "Ask for a quote": the first price
          // a visitor reads anchors the rest, so it is chosen, not left to
          // the order things were added (UI audit 24 Sep, Tzvi's go).
          const offers = cheapestFirst(listings, (g) => g.cheapest_price).map((g) => ({
            name: localizedTitle(g, i18n),
            price: g.cheapest_price ? t('upgrade.from', { defaultValue: 'from {{price}}', price: money(g.cheapest_price, g.currency || (g.tiers || g.products || [])[0]?.currency || 'ILS') }) : null,
          }));
          const firstOf = (type) => listings.find((g) => (type === 'store' ? g.gig_type === 'store' : g.gig_type !== 'store'));
          const act = view.action || 'message';
          const primary = act === 'order' && firstOf('store')
            ? { label: t('upgrade.order', 'Order now'), onClick: () => navigate(`/order/${firstOf('store').id}`) }
            : act === 'book' && firstOf('service')
              ? { label: t('upgrade.book', 'Book'), onClick: () => navigate(`/services/gig/${firstOf('service').id}`) }
              : canMessage ? { label: messageLabel, onClick: messageBusiness } : null;
          const scrollToBody = () => document.getElementById('business-body')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return (
            <ClarityPanel
              className="my-6"
              testid="business-clarity"
              where={[name, what, where].filter(Boolean)}
              offers={offers}
              why={(view.strengths || []).length || proof.ratingCount || proof.verified || proof.foundedYear ? (
                <div className="flex flex-wrap items-center gap-y-1">
                  <StrengthChips strengths={view.strengths} />
                  <ProofLine {...proof} testid="business-clarity-proof" />
                </div>
              ) : (
                <p className="text-sm" style={{ color: 'var(--brand-muted)' }}>{t('upgrade.whyAsk', 'Ask anything before you decide. Replies come in the chat.')}</p>
              )}
              primary={primary}
              secondary={[
                ...(primary && act !== 'message' && canMessage ? [{ label: messageLabel, onClick: messageBusiness }] : []),
                { label: t('upgrade.seeAll', 'See everything they offer'), onClick: scrollToBody },
              ]}
            />
          );
        })()}

        {/* THE COMPOSED BODY.
            Everything between the header above and the recruitment band
            below is now drawn from this business's composition document
            (utils/pageComposition.js), through one renderer, from a closed
            vocabulary. A business that has never opened the designer gets
            `composeDefault`, which describes the page it already had - the
            facts band, then the catalogue with its featured row, its
            groups and its tools.

            Nothing here is a second renderer. The blocks call the same
            GoodToKnow and the same ServiceCard the page always called; the
            document decides which of them appear, in what order, and under
            which six theme dials. Live state - the reader's grid-or-rows
            choice, their search, how far down the catalogue they are -
            travels in `ctx` and stays the reader's, because a document
            that could hold someone's search box open would be a document
            fighting the person reading it. */}
        {!extra && biz.page_upgrade && <div id="business-body" className="scroll-mt-24" />}
        {/* The owner's first featured item, large. Nothing featured: nothing. */}
        {!extra && <FeaturedHero business={biz} t={t} i18n={i18n} onOpen={(g) => navigate(`/businesses/${g.id}`)} />}
        {(!v3 || v3Blocks.length > 0) && <BlockList
          business={extra ? { ...biz, page: { theme: (biz.page || {}).theme, blocks: extra.blocks } } : v3Body}
          ctx={{
            t,
            i18n,
            layout,
            chooseLayout,
            query,
            setQuery,
            shown,
            setShown,
            expanded,
            setExpanded,
            canMessage,
            messageBusiness,
            openService: (g) => navigate(`/businesses/${g.id}`),
            cardAction,
            cardHeart,
            apiBase: API,
          }}
        />}

        {/* Verified reviews across this business's listings, plus its
            own Google reviews (routes/reviews.py). Nothing while off. */}
        {/* On a v3 page the reviews are V3Reviews, above the offer. */}
        {/* When it is usually busy, from its own visits (busy_times.py). */}
        {!extra && <BusyTimes businessId={biz.id} />}

        {/* An instant answer from the page, or the question goes to them (ask.py). */}
        {!v3 && !extra && !preview && <AskBusiness biz={biz} className="mt-10" />}

        {!v3 && !extra && <ReviewsSection
          businessId={biz.id}
          kind="business"
          className="mt-10"
          schemaItem={{ '@type': 'LocalBusiness', name: biz.name }}
        />}

        {/* B7 — the highest-intent placement on the site for this CTA.
            The people who read a competitor's business page to the end
            are overwhelmingly other local business owners, which is
            exactly the audience we want and nowhere else reaches them at
            that moment. Quiet on purpose: it sits under someone else's
            storefront and must not compete with it. */}
        {/* That band now lives ONCE, below: the attribution band at the foot
            of the page. There used to be two asks about 200px apart, this
            one sending people to /signup and that one to /join, which is
            the role picker where someone says what they are. One ask, one
            destination (UI audit 2026-09-15, finding 10). The attribution
            band is the one kept because it says who hosts the page before
            it asks for anything, which matters now that owners share this
            page at their own subdomain. */}

        {/* Repeated for anyone who has read to the end — asking them to
            scroll back up to act is how intent gets lost. */}
        {canMessage && !v3 && (
          <div className="mt-10 mb-24 sm:mb-10 flex flex-col items-center gap-2">
            <button
                    type="button"
                    onClick={messageBusiness}
                    className="btn-gold inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm"
                    data-testid="business-message-bottom" style={brandButton}
                  >
                    <MessageCircle size={16} aria-hidden="true" /> {messageLabel}
                  </button>
            <ProofLine {...proofBelow} className="justify-center" testid="business-proof-bottom" />
          </div>
        )}
      </div>

      {/* The attribution, and the reason this page is worth building.

          An owner sends this link to their own customers, and every one of
          those people meets MyIsraelRental here for the first time. This
          quiet line is what turns that visit into a business of their own —
          it is the whole distribution argument in one sentence.

          Placed BELOW the business's content and above the site footer, so
          it never competes with what the owner is showing. Calm, small, and
          plainly ours: a visitor should be able to tell who hosts this page
          without the host shouting over the business on it. */}
      <div className="px-4 pb-6">
        <div
          className="mx-auto max-w-5xl rounded-2xl border px-5 py-4 flex items-center justify-between gap-4 flex-wrap"
          style={{ borderColor: 'var(--brand-border)', background: 'var(--surface)' }}
          data-testid="business-attribution"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/brand-logo.png"
              alt=""
              aria-hidden="true"
              width={28}
              height={28}
              className="w-7 h-7 rounded-lg shrink-0"
              loading="lazy"
            />
            <span className="text-sm font-semibold truncate" style={{ color: 'var(--ink)' }}>
              {t('businessPage.hostedOn', 'This page is on MyIsraelRental')}
            </span>
          </div>
          {/* Outline, never filled: the filled action on this page belongs
              to the business, not to us. */}
          <Link
            to="/join"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold border transition-colors hover:bg-black/[0.03] shrink-0"
            // Text in the deep accent: the accent itself is 3.61:1 on white,
            // under the 4.5:1 small text needs (caught by scripts/check-page.mjs).
            style={{ borderColor: 'var(--brand-primary)', color: 'var(--brand-primary-deep)' }}
            data-testid="business-attribution-cta"
          >
            {t('businessPage.listYours', 'List your business, free')}
          </Link>
        </div>
      </div>

      {v3 ? <V3Footer filmMadeWith={v3Brief.hero?.tier === 2 && biz.brand_film?.url ? biz.brand_film.made_with : null} /> : <SiteFooter />}
      {canMessage && !v3 && <div className="sm:hidden" style={{ height: stickyH }} aria-hidden="true" data-testid="business-sticky-room" />}

      {/* The basket, floating, wherever the sticky bar is not carrying it. */}
      <BasketBar business={biz} basket={basket} t={t} className={canMessage && !v3 ? 'hidden sm:block' : ''} />

      {/* Mobile only: the header button is off screen for most of the
          page on a phone, so the action rides along instead. Padding for
          the home indicator on iOS, or it sits under the gesture bar. */}
      {v3 && <V3GateNotice check={biz.page_check} slug={biz.slug || biz.id} />}
      {/* How far down the page you are, as a 2px accent line (effect
          progress-hairline); the scroll engine draws it. */}
      {v3 && hasFx(v3Brief, 'progress-hairline') && (
        <div data-sc-progress="" data-page-v3="" style={themeVars(v3Brief)} aria-hidden="true" data-testid="pv3-progress" />
      )}
      {v3 && canMessage && (
        <V3StickyBar
          brief={v3Brief}
          label={primaryLabel(v3Brief, t)}
          priceText={v3Price}
          onPrimary={messageBusiness}
          heroSelector='[data-testid="pv3-primary"]'
          offerRef={v3OfferRef}
        />
      )}
      {canMessage && !v3 && (
        <div
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t px-4 py-3"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--brand-border)',
            paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))',
          }}
          data-testid="business-message-bar"
          ref={stickyRef}
        >
          <BasketBar business={biz} basket={basket} t={t} inline />
          {!basket.count && <ProofLine {...proofBelow} compact className="justify-center mb-2" testid="business-proof-sticky" />}
          <button
            type="button"
            onClick={messageBusiness}
            className="btn-gold w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm"
            data-testid="business-message-sticky" style={brandButton}
          >
            <MessageCircle size={16} aria-hidden="true" /> {messageLabel}
          </button>
        </div>
      )}
    </div>
  );
};

export default BusinessPage;
