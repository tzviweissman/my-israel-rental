/**
 * CreateGig — dynamic multi-step wizard for provider gig creation.
 *
 * The wizard adapts to the provider's `gig_type` choice on step 1 so we
 * only ask what's actually needed:
 *   - `store`       → showcase products (no calendar, no tiers)
 *   - `deliverable` → tiers with turnaround days + optional date picker
 *   - `appointment` → services with duration + weekly hours calendar
 *
 * Step map (idx → label, may vary by type):
 *   1. Listing type (all)
 *   2. Overview: title + category (all)
 *   3. Description (all)
 *   4. Products / Tiers / Services (dynamic per type)
 *   5. Weekly availability (appointment only) — else skipped
 *   6. Gallery (all)
 *   7. Contact + booking mode + area (all) — the last step.
 *
 * There used to be an eighth step: which commitment tier starts after the
 * free month, required before publishing and followed by a PayPal handoff.
 * Listing is free now, so a provider never sees a price and the wizard
 * ends at Contact.
 *
 * All state is local; we POST once on the final "Publish" click.
 *
 * NO ACCOUNT NEEDED TO START (Tzvi, 9 Nov 2026, the new sign-up funnel).
 * A visitor builds the page first. The account is asked for only when
 * something has to be stored for them (a photo, reading their ad, Publish),
 * in a sheet on this page; after signing in the same action carries on.
 * "Find your business" fills the form from Google before any of that.
 *
 * SAVED ON OUR SERVER TOO. The email asked on the first screen is required
 * for a visitor: their progress is saved under a random draft id
 * (routes/marketplace/signup_drafts.py), so a crashed tab, a new phone or
 * stopping halfway loses nothing, and one "finish your page" email with a
 * link back (?draft=<id>) goes out if they stop.
 */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import QuickProductAdd from '../components/marketplace/QuickProductAdd';
import { cleanFaqs } from '../components/marketplace/FaqEditor';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Loader2, Plus, Trash2, ArrowLeft, ArrowRight, X,
  Store, CalendarClock, MessageSquareQuote, ImagePlus, Copy, Sparkles, Camera, Search, MapPin, Check, PartyPopper, ChevronDown,
} from 'lucide-react';
import QrShareCard from '../components/common/QrShareCard';
import AdMaker from '../components/dashboard/AdMaker';
import GoogleSignInButton from '../components/auth/GoogleSignInButton';
import { compressImage as shrinkPhoto } from '../utils/fastUpload';
import { API, AuthContext } from '../App';
import PageMeta from '../components/PageMeta';
import { CategoryDropdowns } from '../components/marketplace/CategoryPicker';
import ServiceCard from '../components/marketplace/ServiceCard';
import AvailabilityStep, { DAYS } from '../components/marketplace/AvailabilityStep';
import { SUBCATEGORIES, subcategoryLabel } from '../lib/categories';
import { uploadFilesFast, reportUploadFailure, uploadOneFile } from '../utils/fastUpload';
import { useFormDraft, readDraft, clearDraft } from '../hooks/useFormDraft';
import { normalizeWhatsAppNumber, hasValidWhatsApp } from '../utils/whatsappLink';
import { productPhotos } from '../utils/productPhotos';
import SizeFields, { sizeValue } from '../components/marketplace/SizeFields';
import ProductExtras, { cleanExtras } from '../components/dashboard/ProductExtras';
import PhoneInput from '../components/common/PhoneInput';
import { apiErrorMessage } from '../utils/apiError';
import { FILL_HANDOFF, kindOf, findOnGoogle, googleDetails, readLinks } from '../components/onboarding/FillForMe';
import { useTranslation } from 'react-i18next';
import { PriceKindPicker } from '../components/forms/PriceKind';
import { countStep } from '../utils/tapKind';
import { isFoodBusiness } from '../utils/businessProof';

// "What can customers do with you?" (Tzvi, 24 Nov 2026: one kind of business, the features it needs;
// docs/plans/one-business-type-signup.md, phase 1). Several can be ticked. Each maps onto today's listing type;
// the first ticked in this order is the listing made now, the others are offered right after publishing.
const OFFERS = [
  { id: 'order', type: 'store', icon: Store, label: 'Order items', noun: 'ordering', hint: 'A menu, products, trays, boxes' },
  { id: 'book', type: 'appointment', icon: CalendarClock, label: 'Book a time', noun: 'booking', hint: 'A haircut, lesson, class or visit' },
  { id: 'quote', type: 'deliverable', icon: MessageSquareQuote, label: 'Ask for a quote or a job', noun: 'quotes', hint: 'A move, a clean, an event, a design' },
];
const offerOf = (type) => OFFERS.find((o) => o.type === type)?.id;
// Ticked for them from the category, never silently: a shop orders, personal care and lessons book.
const OFFER_BY_CATEGORY = { 'shops-products': 'order', 'personal-care': 'book', 'health-fitness': 'book', 'education-tutoring': 'book' };
// Where the category is mixed, the subcategory knows: caterers and cake makers take orders (events-catering also holds DJs).
const OFFER_BY_SUBCATEGORY = { catering: 'order', 'cakes-desserts': 'order' };

const emptyWeekly = () => DAYS.reduce((acc, d) => ({ ...acc, [d.k]: [] }), {});

// Per-type initial row values so a barber doesn't have to clear a "delivery
// days" field they'll never use.
const emptyTierFor = (type, prevCurrency = 'ILS') => ({
  name: '', price: '', currency: prevCurrency,
  description: '', features: [],
  images: [],
  ...(type === 'appointment'
    ? { duration_minutes: 30, delivery_days: '' }
    : { delivery_days: '', duration_minutes: '' }),
});

const emptyProduct = (prevCurrency = 'ILS') => ({
  name: '', price: '', price_kind: 'fixed', price_to: '', currency: prevCurrency, description: '', image: '', images: [], in_stock: true,
});
// A product priced on request has no price to check (components/forms/PriceKind.jsx).
const hasPrice = (p) => p.price_kind === 'quote' || parseFloat(p.price) > 0;
// "Small Platter 80" or "Fries ₪15" typed in the name box, with no price yet, is a name and a price,
// as it is written in a WhatsApp message (23 Nov 2026). Only a number at the very end is taken.
// ponytail: a number that belongs to the name ("iPhone 15") is still read as a price; the owner sees it move
// into the price box and can put it back. Names ending "of 6", "x 4", "size 10", "pack 12" are left alone.
const splitNamePrice = (row) => {
  if (String(row.price ?? '').trim()) return null;
  const m = String(row.name || '').trim().match(/^(.*?\S)\s*[-:–]?\s*[₪$]?\s?(\d{1,6}(?:[.,]\d{1,2})?)\s*(₪|\$|nis|ils|shekel|שח|ש"ח)?$/i);
  if (!m || !/\D/.test(m[1]) || /\d\s*$/.test(m[1])) return null;
  if (/(^|\s)(of|x|×|for|size|pack|set|no\.?|#|של|גודל|מס'?)$/i.test(m[1].trim())) return null;
  return { name: m[1].trim(), price: m[2].replace(',', '.') };
};

// The screen layout a saved draft's step number refers to (see `step` below).
const DRAFT_LAYOUT = 2;

const CreateGig = () => {
  const { t, i18n } = useTranslation();
  const { token, user, login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Restored together with the answers: bringing someone back to step 1
  // with their text still in the boxes reads as "it lost my work" even
  // though nothing was lost.
  //
  // Only when the draft was saved under THIS screen layout. The wizard went
  // from five or six screens to three on 23 Sep 2026 and a step number means
  // a different screen now: an old draft at step 3 ("Description") landed on
  // the new step 3 (Contact, with Publish) and skipped pricing entirely (site
  // audit 23 Sep, finding 1). An older draft keeps its answers and restarts
  // at screen 1. Bump DRAFT_LAYOUT whenever the screens are renumbered.
  const [step, setStep] = useState(() => {
    // Local testing only: ?step=3 opens that screen with whatever is filled in.
    const jump = process.env.NODE_ENV === 'development' && parseInt(searchParams.get('step'), 10);
    if (jump > 0) return jump;
    const d = readDraft('create-gig');
    return (d?.layout === DRAFT_LAYOUT && d?.step) || 1;
  });
  // How far people get (admin overview, "Where people stop"): 'open' is screen 1.
  useEffect(() => { countStep('add_business', step === 1 ? 'open' : step); }, [step]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // Set on publish: the "your page is live" screen shows before the dashboard.
  const [published, setPublished] = useState(null);
  const [liveBiz, setLiveBiz] = useState(null);
  // The checklist line being filled in on the published screen, and what is typed.
  const [todoOpen, setTodoOpen] = useState(null);
  const [todoVal, setTodoVal] = useState('');
  const [todoSaving, setTodoSaving] = useState(false);
  // The first ad's AI product photo: null (not asked), 'making', 'ready' or 'none'.
  const [shot, setShot] = useState(null);
  const [showPaste, setShowPaste] = useState(false);
  const productImageInputRef = useRef({});
  // Which business this listing is being added to, from ?business= on the
  // URL. Absent when someone starts from a generic "list your service"
  // link, in which case the server picks their first business exactly as
  // it always has. Read from the URL rather than the draft so that adding
  // to business #2 is never resumed against business #1.
  const targetBusinessId = searchParams.get('business') || null;

  /* The business itself, asked for on step 2 beside the listing's name
     (Tzvi, 22 Sep 2026: the logo should come earlier). Until now a first
     business was created silently, named after the person, with no logo,
     and the logo was only ever asked for later on the checklist.

     `existing` is null while loading, [] for someone with no business yet.
     The name box shows only then; the logo box shows whenever the business
     this listing goes to has no logo. Both optional: a blank name falls
     back to the person's name, exactly as before, and a business without a
     logo keeps showing its first letter. */
  const [existing, setExisting] = useState(null);
  const existingRef = useRef(null);
  existingRef.current = existing;
  // Kept in the draft too: signing up by email leaves this page and comes
  // back, and the name typed before it was lost, so the business was named
  // after the person (click-through test, 9 Nov 2026).
  const [bizName, setBizName] = useState(() => readDraft('create-gig')?.bizName || '');
  const [bizLogo, setBizLogo] = useState(() => readDraft('create-gig')?.bizLogo || '');
  const [logoUploading, setLogoUploading] = useState(false);
  // The two slow-path spinners in the products step.
  const [bulkPhotos, setBulkPhotos] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [adText, setAdText] = useState('');
  const [adReading, setAdReading] = useState(false);
  useEffect(() => {
    let alive = true;
    if (!token) { setExisting([]); return undefined; }
    axios.get(`${API}/marketplace/businesses`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => { if (alive) setExisting((data || []).filter((b) => b.active)); })
      .catch(() => { if (alive) setExisting([]); });
    return () => { alive = false; };
  }, [token]);
  const firstBusiness = existing !== null && existing.length === 0;
  const destination = existing && (existing.find((b) => b.id === targetBusinessId) || existing[0]);
  const askLogo = existing !== null && (firstBusiness || (destination && !destination.logo_url));

  const logoFromFlyer = async (file, [l, tp, r, b]) => {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const W = img.naturalWidth;
      const H = img.naturalHeight;
      const pad = 0.08 * Math.max((r - l) * W, (b - tp) * H);
      const x0 = Math.max(0, l * W - pad);
      const y0 = Math.max(0, tp * H - pad);
      const w = Math.min(W, r * W + pad) - x0;
      const h = Math.min(H, b * H + pad) - y0;
      const side = Math.round(Math.max(w, h));
      const c = document.createElement('canvas');
      c.width = side;
      c.height = side;
      const ctx = c.getContext('2d');
      // The ground just outside the logo, so the square reads as one piece.
      ctx.drawImage(img, x0, y0, 1, 1, 0, 0, side, side);
      ctx.drawImage(img, x0, y0, w, h, (side - w) / 2, (side - h) / 2, w, h);
      const blob = await new Promise((res) => { c.toBlob(res, 'image/png'); });
      return blob ? new File([blob], 'logo.png', { type: 'image/png' }) : null;
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const pickLogo = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) uploadLogo(file);
  };
  const uploadLogo = async (file) => {
    setLogoUploading(true);
    try {
      setBizLogo(token ? await uploadOneFile(file, API, token) : (await sendPhotos([file]))[0].url);
    } catch (err) {
      toast.error(err?.message || t('businesses.logoFailed', 'Could not upload that image'));
    } finally {
      setLogoUploading(false);
    }
  };

  // Post-signup onboarding hook — when a provider lands here fresh from
  // the Google sign-in flow (?welcome=1), strip the flag from the URL so
  // refreshes stay clean. (The welcome banner it showed went 17 Nov 2026.)
  useEffect(() => {
    if (searchParams.get('welcome') === '1') {
      const url = new URL(window.location.href);
      url.searchParams.delete('welcome');
      navigate(url.pathname + (url.search ? url.search : '') + url.hash, { replace: true });
    }
    // Runs once on mount — no deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* A draft survives a reload — a deploy, a crashed tab, a phone killing
     a backgrounded browser. Restored silently: asking "recover your
     draft?" makes someone decide about work they never chose to lose,
     and the answer is always yes. */
  const [form, setForm] = useState(() => readDraft('create-gig')?.form || {
    // No type until they answer: 'deliverable' was the silent default, and food sellers landed in it.
    // ?offer=book comes from "Add booking too" after publishing.
    gig_type: OFFERS.find((o) => o.id === searchParams.get('offer'))?.type || '',
    offers: OFFERS.some((o) => o.id === searchParams.get('offer')) ? [searchParams.get('offer')] : [],
    title: '',
    category: '',
    subcategory: '',
    description: '',
    faqs: [],
    tiers: [emptyTierFor('deliverable')],
    products: [emptyProduct()],
    weekly_availability: emptyWeekly(),
    slot_duration_minutes: 30,
    enable_date_booking: false,
    gallery: [],
    booking_mode: 'whatsapp',
    whatsapp: '',
    contact_email: '',
    area: '',
  });

  // A blob: address (a photo kept on the phone) is dead after a reload, so drafts never keep one.
  const noBlobs = (v) => JSON.parse(JSON.stringify(v, (k, x) => {
    if (Array.isArray(x)) return x.filter((u) => !String(u).startsWith('blob:'));
    return typeof x === 'string' && x.startsWith('blob:') ? '' : x;
  }));
  useFormDraft('create-gig', noBlobs({ form, step, layout: DRAFT_LAYOUT, bizName, bizLogo }), !submitted);

  // "Find your business" first (plan phase 1): a new sign-up sees only the finders (Google, their accounts,
  // an ad) until one fills the form in or they skip. Not when the form already has a start: a restored draft,
  // a business they are adding to, an answer picked after publishing, the dashboard's fill, or a dev ?step.
  const [findFirst, setFindFirst] = useState(() => !form.title.trim() && !targetBusinessId
    && !['step', 'fill', 'offer', 'draft'].some((k) => searchParams.get(k)));
  useEffect(() => { if (findFirst && form.title.trim()) setFindFirst(false); }, [findFirst, form.title]);

  const [email, setEmail] = useState(() => readDraft('create-gig-email') || '');
  useFormDraft('create-gig-email', email, !submitted);
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.trim());
  const saveTo = token ? (email.trim() || user?.email || '') : email.trim();
  const draftId = useRef(null);
  if (draftId.current === null) {
    try {
      draftId.current = localStorage.getItem('signup-draft-id') || '';
      if (!draftId.current && window.crypto?.randomUUID) {
        draftId.current = window.crypto.randomUUID();
        localStorage.setItem('signup-draft-id', draftId.current);
      }
    } catch { draftId.current = ''; }
  }

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  // ?draft=<id> from the "finish your page" email: the saved answers come back on any device.
  useEffect(() => {
    const id = searchParams.get('draft');
    if (!id) return;
    axios.get(`${API}/marketplace/signup-draft/${id}`).then(({ data }) => {
      const d = data.data || {};
      if (d.form) setForm(d.form);
      if (d.layout === DRAFT_LAYOUT && d.step) setStep(d.step);
      if (d.bizName) setBizName(d.bizName);
      if (d.bizLogo) setBizLogo(d.bizLogo);
      setEmail(data.email || '');
      draftId.current = id;
      try { localStorage.setItem('signup-draft-id', id); } catch { /* private mode */ }
      toast.success(t('wizard.draftBack', 'Welcome back. Everything you filled in is here.'));
    }).catch((err) => toast.error(apiErrorMessage(err, t('wizard.draftGone', 'That link has expired. Start again, it only takes a minute.'), t)));
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const id = draftId.current;
    if (submitted || !id || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(saveTo)) return undefined;
    const timer = setTimeout(() => {
      axios.put(`${API}/marketplace/signup-draft/${id}`, {
        email: saveTo, lang: (document.documentElement.lang || '').startsWith('he') ? 'he' : 'en',
        data: noBlobs({ form, step, layout: DRAFT_LAYOUT, bizName, bizLogo }),
      }).catch(() => { /* the copy on this device still has it */ });
    }, 1500);
    return () => clearTimeout(timer);
  }, [form, step, bizName, bizLogo, saveTo, submitted]);

  /* The account, asked for only when it is needed. The action waiting on it
     is kept by NAME and re-run from the render that has the new token, so it
     is not a stale copy still holding no token. */
  const [askAccount, setAskAccount] = useState(false);
  const pending = useRef(null);

  /* PHOTOS WAIT ON THE PHONE (Tzvi, 1 Dec 2026: the account sheet popped up
     at the first photo, after the person had already given their email).
     Signed out, a picked photo becomes a local blob: address shown in the
     form, its File kept here; Publish asks for the password once, then
     sendKeptPhotos uploads them all. Drafts never save a blob: address
     (noBlobs), since it is dead after a reload: those photos are picked
     again. */
  /* The account from the email already given: only a password is asked.
     An email that already has an account signs in with the same password. */
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [making, setMaking] = useState(false);
  const makeAccount = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error(t('auth.passwordTooShort', 'Password must be at least 6 characters.'));
      return;
    }
    if (password2 !== password) {
      toast.error(t('auth.passwordMismatch', 'Passwords do not match'));
      return;
    }
    setMaking(true);
    const creds = { email: email.trim(), password };
    try {
      let res;
      try {
        res = await axios.post(`${API}/auth/register`, {
          ...creds, role: 'provider', name: (bizName.trim() || form.title.trim() || creds.email.split('@')[0]).slice(0, 80),
        });
      } catch (err) {
        if (err?.response?.data?.detail !== 'Email already registered') throw err;
        res = await axios.post(`${API}/auth/login`, creds);
      }
      login(res.data.token, res.data.user);
    } catch (err) {
      toast.error(err?.response?.status === 401
        ? t('wizard.passwordWrong', 'This email already has an account, and that is not its password.')
        : apiErrorMessage(err, t('wizard.accountFailed', 'Could not make the account. Try again.'), t));
    } finally {
      setMaking(false);
    }
  };
  const keptFiles = useRef(new Map());
  const sendPhotos = async (files) => {
    if (token) return uploadFilesFast(files, API, token, () => {});
    if (!keptFiles.current.size) toast(t('wizard.photosKept', 'Your photos wait on this device until you publish, so keep this page open.'));
    return files.map((f) => {
      const url = URL.createObjectURL(f);
      keptFiles.current.set(url, f);
      return { url };
    });
  };
  const sendKeptPhotos = async (data) => {
    const json = JSON.stringify(data);
    const urls = [...keptFiles.current.keys()].filter((u) => json.includes(u));
    if (!urls.length) return data;
    const results = await uploadFilesFast(urls.map((u) => keptFiles.current.get(u)), API, token, () => {});
    const failed = results.filter((r) => !r?.url).length;
    if (failed) toast.error(t('wizard.someFailed', { count: failed, defaultValue: '{{count}} photos did not upload' }));
    const GONE = '~gone~';
    const swap = Object.fromEntries(urls.map((u, i) => [u, results[i]?.url || GONE]));
    return JSON.parse(json, (k, v) => {
      if (Array.isArray(v)) return v.filter((x) => x !== GONE);
      if (v === GONE) return '';
      return typeof v === 'string' && v in swap ? swap[v] : v;
    });
  };
  const needAccount = (name, ...args) => {
    if (token) return false;
    // Copy picked photos NOW. A FileList is live: every photo input resets
    // itself (`e.target.value = ''`) right after handing it over, which
    // empties the kept list in Chrome and Safari, so after sign-in the
    // upload ran with zero photos and did nothing, silently (DOMINA, 30 Nov
    // 2026: "can't add photos").
    pending.current = [name, args.map((a) => (a instanceof FileList ? Array.from(a) : a))];
    setAskAccount(true);
    return true;
  };

  // Reset the per-type primary list when the user changes their gig type
  // mid-wizard so we never publish stale rows (e.g. a "haircut" row on a
  // furniture store).
  const setGigType = (id) => {
    setForm((f) => {
      const prevCurrency = f.tiers[0]?.currency || f.products[0]?.currency || 'ILS';
      // A type set by a reader or a lookup ticks its answer too.
      const off = offerOf(id);
      const offers = f.offers || (offerOf(f.gig_type) ? [offerOf(f.gig_type)] : []);
      const next = { ...f, gig_type: id, offers: !off || offers.includes(off) ? offers : [off, ...offers] };
      if (!id) return next;
      if (id === 'store') {
        next.products = f.products.length ? f.products : [emptyProduct(prevCurrency)];
        next.tiers = [];
      } else if (id === 'appointment') {
        next.tiers = f.tiers.length
          ? f.tiers.map((t) => ({ ...t, duration_minutes: t.duration_minutes || 30, delivery_days: '' }))
          : [emptyTierFor('appointment', prevCurrency)];
        next.products = [];
      } else {
        next.tiers = f.tiers.length
          ? f.tiers.map((t) => ({ ...t, delivery_days: t.delivery_days || '', duration_minutes: '' }))
          : [emptyTierFor('deliverable', prevCurrency)];
        next.products = [];
      }
      return next;
    });
  };

  // Tick or untick an answer; the listing made now is the first ticked in OFFERS order.
  const toggleOffer = (id) => {
    const cur = form.offers || (offerOf(form.gig_type) ? [offerOf(form.gig_type)] : []);
    const offers = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    const main = OFFERS.find((o) => offers.includes(o.id));
    if ((main?.type || '') !== form.gig_type) setGigType(main?.type || '');
    setForm((f) => ({ ...f, offers }));
  };

  // ---- Tier helpers (deliverable + appointment) -----------------------------
  // One limit for products and services (tiers). Services were capped at 15 by hand and 20 from the
  // menu reader while products allowed 30, and the add button stopped silently: Bawk Bawk Chicken
  // (a "deliverable" listing) got 20 of its menu and could add no more (23 Nov 2026).
  const MAX_PRODUCTS = 60;
  const addTier = () => {
    if (form.tiers.length >= MAX_PRODUCTS) {
      toast.error(t('wizard.productLimit', { defaultValue: 'Up to {{n}} products', n: MAX_PRODUCTS }));
      return;
    }
    const prev = form.tiers[form.tiers.length - 1]?.currency || 'ILS';
    set({ tiers: [...form.tiers, emptyTierFor(form.gig_type, prev)] });
  };
  const updateTier = (i, patch) => set({
    tiers: form.tiers.map((t, idx) => (idx === i ? { ...t, ...patch } : t)),
  });
  const removeTier = (i) => set({ tiers: form.tiers.filter((_, idx) => idx !== i) });

  // Upload one or more images to a specific tier's local `images` array.
  // Reuses the same Cloudinary fast-upload path as the gig-wide gallery.
  const uploadTierImages = async (i, files) => {
    const arr = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
    if (!arr.length) return;
    const current = form.tiers[i]?.images || [];
    if (current.length + arr.length > 6) {
      toast.error(t('wizard.maxPhotos', 'Up to 6 photos per option'));
      return;
    }
    try {
      const results = await sendPhotos(arr);
      const good = results.filter((r) => r.url && !r.error);
      const failed = results.filter((r) => !r.url || r.error);
      if (failed.length) {
        // Say WHY. The reason sits right there on the result and was being
        // discarded in favour of "1 upload(s) failed", which tells the
        // person nothing — and tells us less, because these uploads go
        // from the browser straight to Cloudinary and never touch our
        // server, so the reason appeared in no log anywhere.
        //
        // This matters more since a photo became required to continue: a
        // failure here is no longer an annoyance, it is a wall.
        const why = failed.find((r) => r.error)?.error;
        toast.error(why
          ? t('sweep.uploadFailedWhy', { defaultValue: 'Photo upload failed - {{reason}}', reason: why })
          : t('sweep.uploadFailed', 'Photo upload failed. Please try a different photo.'));
        reportUploadFailure({ where: 'gig-wizard-tier', count: failed.length, reason: why, API, token });
      }
      if (good.length > 0) updateTier(i, { images: [...current, ...good.map((r) => r.url)] });
    } catch (err) {
      toast.error(err.message || t('wizard.uploadFailed', 'Upload failed'));
    }
  };
  const removeTierImage = (i, url) => {
    const current = form.tiers[i]?.images || [];
    updateTier(i, { images: current.filter((u) => u !== url) });
  };

  // ---- Product helpers (store) ---------------------------------------------
  const addProduct = () => {
    if (form.products.length >= MAX_PRODUCTS) {
      toast.error(t('wizard.productLimit', { defaultValue: 'Up to {{n}} products', n: MAX_PRODUCTS }));
      return;
    }
    const prev = form.products[form.products.length - 1]?.currency || 'ILS';
    set({ products: [...form.products, emptyProduct(prev)] });
  };
  const updateProduct = (i, patch) => set({
    products: form.products.map((p, idx) => (idx === i ? { ...p, ...patch } : p)),
  });
  const removeProduct = (i) => set({ products: form.products.filter((_, idx) => idx !== i) });

  // Appends rather than replaces, and takes a multi-select in one go.
  // One slot per product is what pushed a seller into listing the same
  // item twice just to show a second photo of it.
  const MAX_PRODUCT_PHOTOS = 6;
  const uploadProductImage = async (i, files) => {
    const chosen = Array.from(files || []).filter(Boolean);
    if (!chosen.length) return;
    const existing = productPhotos(form.products[i]);
    const room = MAX_PRODUCT_PHOTOS - existing.length;
    if (room <= 0) {
      toast.error(t('services.productPhotoLimit', { defaultValue: 'Up to {{n}} photos per product', n: MAX_PRODUCT_PHOTOS }));
      return;
    }
    try {
      const results = await sendPhotos(chosen.slice(0, room));
      const urls = results.map((r) => r?.url).filter(Boolean);
      if (!urls.length) {
        // Say WHY. Cloudinary's own message ("File size too large",
        // "Invalid image file") tells someone what to do next; a bare
        // "Upload failed" tells them to retry something that will fail
        // again the same way.
        toast.error(results.find((r) => r?.error)?.error || t('wizard.uploadFailed', 'Upload failed'));
        return;
      }
      const failed = results.length - urls.length;
      if (failed > 0) toast.error(t('wizard.someFailed', { count: failed, defaultValue: '{{count}} photos did not upload' }));
      // Write the whole set to `images` and clear the legacy single
      // field, so a product is described by exactly one of the two.
      updateProduct(i, { images: [...existing, ...urls], image: '' });
    } catch (err) {
      toast.error(err.message || t('wizard.uploadFailed', 'Upload failed'));
    }
  };

  const removeProductImage = (i, url) => {
    updateProduct(i, { images: productPhotos(form.products[i]).filter((u) => u !== url), image: '' });
  };

  // A row nobody has touched yet. The wizard opens with one, and dropping
  // in photos should fill it rather than leave a blank above the pictures.
  const productIsBlank = (p) => !p.name.trim() && !String(p.price).trim() && productPhotos(p).length === 0;

  // ONE PHOTO, ONE PRODUCT. The slowest part of listing ten things was
  // never the typing, it was ten separate trips to the camera roll. A
  // business already has these pictures in one album; this takes the lot
  // and gives back a row per picture, with the photo already on it.
  const addProductsFromPhotos = async (files) => {
    const chosen = Array.from(files || []).filter(Boolean);
    if (!chosen.length) return;
    const blanks = form.products.filter(productIsBlank).length;
    const room = MAX_PRODUCTS - form.products.length + blanks;
    if (room <= 0) {
      toast.error(t('wizard.productLimit', { defaultValue: 'Up to {{n}} products', n: MAX_PRODUCTS }));
      return;
    }
    setBulkPhotos(true);
    try {
      const results = await sendPhotos(chosen.slice(0, room));
      const urls = results.map((r) => r?.url).filter(Boolean);
      if (!urls.length) {
        toast.error(results.find((r) => r?.error)?.error || t('wizard.uploadFailed', 'Upload failed'));
        return;
      }
      const failed = results.length - urls.length;
      if (failed > 0) toast.error(t('wizard.someFailed', { count: failed, defaultValue: '{{count}} photos did not upload' }));
      const prev = form.products[form.products.length - 1]?.currency || 'ILS';
      const queue = [...urls];
      // Fill the untouched rows first, then add one row per photo left.
      const filled = form.products.map((p) => (
        queue.length && productIsBlank(p) ? { ...p, images: [queue.shift()], image: '' } : p
      ));
      const added = queue.map((u) => ({ ...emptyProduct(prev), images: [u] }));
      set({ products: [...filled, ...added] });
      toast.success(t('wizard.photosBecameProducts', { count: urls.length, defaultValue: '{{count}} products added. Now name them and set a price.' }));
    } catch (err) {
      toast.error(err.message || t('wizard.uploadFailed', 'Upload failed'));
    } finally { setBulkPhotos(false); }
  };

  // Ten meat boards differ by two fields. Copying the one above and
  // changing the size and the price is the whole job.
  const duplicateProduct = (i) => {
    if (form.products.length >= MAX_PRODUCTS) {
      toast.error(t('wizard.productLimit', { defaultValue: 'Up to {{n}} products', n: MAX_PRODUCTS }));
      return;
    }
    const src = form.products[i];
    // Right below the original, which is where a copy is expected, and
    // with its own copy of the photo list so editing one never touches
    // the other.
    const copy = { ...src, images: [...productPhotos(src)], image: '' };
    set({ products: [...form.products.slice(0, i + 1), copy, ...form.products.slice(i + 1)] });
  };

  // Pasted list or a photographed price list -> rows the owner then checks.
  // Nothing is saved: these land in the form exactly as a typed row would.
  const extractProducts = async ({ text, files = [] }) => {
    if (needAccount('extractProducts', { text, files })) return false;
    setExtracting(true);
    try {
      const body = new FormData();
      if (text) body.append('text', text);
      // Shrunk first, like every other upload: up to 15 full-size phone photos went raw over mobile data, and
      // the reader refuses a picture over 5 MB. Never throws; a picture it cannot shrink goes as it is.
      (await Promise.all(files.map(shrinkPhoto))).forEach((f) => body.append('files', f));
      const { data } = await axios.post(`${API}/marketplace/products/extract`, body, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // A service's price list becomes its services (tiers), with the same cut-out pictures.
      if (form.gig_type !== 'store') {
        const kept = form.tiers.filter((x) => x.name.trim() || String(x.price).trim() || (x.images || []).length);
        const rowsT = (data.products || []).slice(0, Math.max(0, MAX_PRODUCTS - kept.length));
        const leftOut = (data.products || []).length - rowsT.length;
        if (leftOut > 0) toast.error(t('wizard.productLimit', { defaultValue: 'Up to {{n}} products', n: MAX_PRODUCTS }));
        if (!rowsT.length) {
          toast.error(t('wizard.extractNone', 'Nothing came back. Try a clearer picture, or type the list.'));
          return false;
        }
        const cur = form.tiers[form.tiers.length - 1]?.currency || 'ILS';
        const madeT = rowsT.map((r) => ({
          ...emptyTierFor(form.gig_type, r.currency || cur),
          name: r.name || '', price: r.price == null ? '' : String(r.price), description: r.description || '',
          images: r.image ? [r.image] : [],
        }));
        set({ tiers: [...kept, ...madeT] });
        const withPhotoT = madeT.filter((m) => m.images.length).length;
        toast.success(t('wizard.extractDoneServices', { count: madeT.length, photos: withPhotoT, defaultValue: '{{count}} services read, {{photos}} with their picture. Check them.' }));
        // A long priced menu on a "service you deliver" listing is almost always a shop (Bawk Bawk
        // Chicken, 23 Nov 2026: a takeout menu filled the services list). Offer the move, rows kept.
        if (form.gig_type === 'deliverable' && madeT.filter((m) => m.name && m.price).length >= 8) {
          toast(t('wizard.menuLooksLikeShop', 'This looks like a menu. A shop lets customers order several items at once.'), {
            duration: 15000,
            action: {
              label: t('wizard.makeItShop', 'Make it a shop'),
              onClick: () => setForm((f) => ({
                ...f,
                gig_type: 'store',
                offers: ['order', ...(f.offers || []).filter((x) => x !== 'quote' && x !== 'order')],
                products: f.tiers.map((x) => ({
                  ...emptyProduct(x.currency || 'ILS'),
                  name: x.name || '', price: x.price || '', description: x.description || '', images: x.images || [],
                  // The menu's own sections ("Platters", "Sauces"), from what was just read.
                  group: (data.products || []).find((r) => r.name === x.name)?.group || null,
                })),
                tiers: [],
              })),
            },
          });
        }
        return true;
      }
      const rows = (data.products || []).slice(0, MAX_PRODUCTS - form.products.filter((p) => !productIsBlank(p)).length);
      if (!rows.length) {
        toast.error(t('wizard.extractNone', 'Nothing came back. Try a clearer picture, or type the list.'));
        return false;
      }
      const prev = form.products[form.products.length - 1]?.currency || 'ILS';
      const made = rows.map((r) => ({
        ...emptyProduct(r.currency || prev),
        name: r.name || '',
        price: r.price == null ? '' : String(r.price),
        description: r.description || '',
        images: r.image ? [r.image] : [],
        group: r.group || null,
      }));
      // Replaces the untouched rows, keeps everything already filled in.
      set({ products: [...form.products.filter((p) => !productIsBlank(p)), ...made] });
      const withPhoto = made.filter((m) => m.images.length).length;
      toast.success(withPhoto
        ? t('wizard.extractDonePhotos', { count: made.length, photos: withPhoto, defaultValue: '{{count}} products read, {{photos}} with their picture. Check them, then add any photo that is missing.' })
        : t('wizard.extractDone', { count: made.length, defaultValue: '{{count}} products read. Check them, then add a photo to each.' }));
      return true;
    } catch (err) {
      toast.error(apiErrorMessage(err, t('wizard.extractFailed', 'Could not read that.'), t), { duration: 8000 });
      return false;
    } finally { setExtracting(false); }
  };

  // The ad the business already runs -> the whole form, which the owner
  // then checks. Nothing is saved (29 Oct 2026).
  // A photo of their flyer works too (Tzvi, 7 Nov 2026), shrunk first: a phone photo is often too big to send.
  const fillFromAd = async (flyer = null) => {
    if (!flyer && !adText.trim()) { toast.error(t('wizard.pasteAdEmpty', 'Paste your ad first')); return; }
    if (needAccount('fillFromAd', flyer)) return;
    setAdReading(true);
    try {
      const body = new FormData();
      if (adText.trim()) body.append('text', adText);
      const sent = flyer ? await shrinkPhoto(flyer) : null;
      if (sent) body.append('file', sent, 'flyer.jpg');
      const { data } = await axios.post(`${API}/marketplace/ad/extract`, body, {
        headers: { Authorization: `Bearer ${token}` },
      });
      applyRead(data);
      // Read now, not when the button was pressed: the businesses may have loaded while the flyer was read.
      const ex = existingRef.current;
      const first = ex !== null && ex.length === 0;
      const dest = ex && (ex.find((x) => x.id === targetBusinessId) || ex[0]);
      // The logo on the flyer goes in the logo spot: cut out with a margin, on a square of the flyer's own colour.
      if (sent && data.logo_box && ex !== null && (first || (dest && !dest.logo_url))) {
        setLogoUploading(true);
        logoFromFlyer(sent, data.logo_box)
          .then((logo) => (logo ? uploadOneFile(logo, API, token).then((url) => setBizLogo((cur) => cur || url)) : null))
          .catch(() => {})
          .finally(() => setLogoUploading(false));
      }
      setAdText('');
      toast.success(t('wizard.pasteAdDone', 'Filled in. Check each step and add your photos.'));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('wizard.pasteAdFailed', 'Could not read that ad. Try again, or fill in the form yourself.'), t), { duration: 8000 });
    } finally { setAdReading(false); }
  };

  // What the reader found (an advert, a flyer or their own accounts) goes into the form.
  const applyRead = (data) => {
    const type = data.gig_type || form.gig_type;
    const items = data.items || [];
    const price = (r) => (r.price == null ? '' : String(r.price));
    setForm((f) => {
      const next = {
        ...f,
        gig_type: type,
        offers: [...new Set([offerOf(type), ...(f.offers || [])].filter(Boolean))],
        title: data.title || f.title,
        category: data.category || f.category,
        subcategory: data.category ? (data.subcategory || '') : f.subcategory,
        description: data.description || f.description,
        area: data.area || f.area,
        whatsapp: data.whatsapp || f.whatsapp,
        contact_email: data.contact_email || f.contact_email,
        // For the business, not the listing: shown on screen 1 to check, saved with the business.
        biz_hours: (f.biz_hours || '').trim() ? f.biz_hours : (data.hours || ''),
        biz_address: (f.biz_address || '').trim() ? f.biz_address : (data.address || ''),
        // From the site's own pages (16 Nov 2026): its FAQ, delivery terms, kashrut and the cities it delivers to.
        biz_delivery_note: (f.biz_delivery_note || '').trim() ? f.biz_delivery_note : (data.delivery_note || ''),
        biz_kosher: (f.biz_kosher || '').trim() ? f.biz_kosher : (data.kosher || ''),
        biz_areas: (data.delivery_areas || []).length ? data.delivery_areas.map((d) => d.city) : (f.biz_areas || []),
        // Each city's fee, filed with the business's order settings, where checkout reads it.
        biz_area_fees: Object.fromEntries((data.delivery_areas || []).filter((d) => d.fee != null).map((d) => [d.city, d.fee])),
        faqs: cleanFaqs(f.faqs).length ? f.faqs : (data.faqs || []).map((x, i) => ({ q: x.q, a: x.a, _k: `read-${i}` })),
      };
      if (type === 'store') {
        next.tiers = [];
        next.products = items.length
          // Each product's own photos, all of them, as the site reader matched them (Tzvi, 15 Nov 2026).
          ? items.map((r) => ({ ...emptyProduct(r.currency), name: r.name, price: price(r), description: r.description || '', images: r.images || [],
            // The shop's own add-ons section ("Add-ons", "Drinks"), so the card's "from" price is a main product.
            ...(r.group ? { group: r.group } : {}),
            // Every size the shop sells, each with its own price and stock (16 Nov 2026).
            ...((r.options || []).length ? { options: r.options } : {}), in_stock: r.in_stock !== false }))
          : (f.products.length ? f.products : [emptyProduct()]);
      } else {
        next.products = [];
        next.tiers = items.length
          ? items.map((r) => ({
            ...emptyTierFor(type, r.currency), name: r.name, price: price(r), description: r.description || '',
            ...((r.images || []).length ? { images: r.images } : {}),
            ...(type === 'appointment' && r.duration_minutes ? { duration_minutes: r.duration_minutes } : {}),
          }))
          : (f.tiers.length ? f.tiers : [emptyTierFor(type)]);
      }
      return next;
    });
    const ex = existingRef.current;
    if (data.business_name && ex !== null && ex.length === 0) setBizName((n) => (n.trim() ? n : data.business_name));
  };

  // Their Instagram, Facebook, TikTok and website (Tzvi, 11 Nov 2026): kept with the business for its
  // custom site later, and read now to fill in what they say publicly.
  const [socialsReading, setSocialsReading] = useState(false);
  const [peekPic, setPeekPic] = useState(''); // their own picture, shown in the preview while the read goes on
  const socials = form.socials || {};
  const setSocial = (k, v) => set({ socials: { ...socials, [k]: v } });
  // `links`: the first screen's one field passes the link just typed, before the form state has it.
  const readSocials = async (links = socials) => {
    if (needAccount('readSocials')) return;
    setSocialsReading(true);
    try {
      // Parts as they arrive: their picture into the preview, then the details (before the products' photos are copied).
      const data = await readLinks(links, token, (part) => {
        if (part.pictures) setPeekPic(part.pictures.cover || part.pictures.logo || '');
        if (part.fields) applyRead(part.fields);
      });
      set({ socials: { ...links, ...data.links }, site_pictures: data.pictures || null,
        // Their logo and main picture are picked to start with, the photos are theirs to tap.
        picked: [...(data.pictures?.logo && !bizLogo ? [data.pictures.logo] : []), ...(data.pictures?.cover ? [data.pictures.cover] : [])] });
      if (data.fields && Object.keys(data.fields).length > 1) {
        applyRead(data.fields);
        toast.success(t('wizard.socialsDone', 'Filled in from your accounts. Check each step and add your photos.'));
      } else if (data.fields?.business_name) {
        applyRead(data.fields);
        toast(t('wizard.socialsNameOnly', 'Saved, and we added your business name. Instagram and Facebook keep the rest private, so fill it in below.'), { duration: 8000 });
      } else {
        toast(t('wizard.socialsNone', 'Saved. Instagram and Facebook keep most of a page private, so fill in the rest below.'), { duration: 8000 });
      }
    } catch (err) {
      toast.error(apiErrorMessage(err, t('wizard.socialsFailed', 'Could not read those. They are saved, so fill in the rest below.'), t), { duration: 8000 });
    } finally { setSocialsReading(false); setFindFirst(false); setPeekPic(''); }
  };

  // From the dashboard's "Fill it in for me" box (?fill=1): what it read, already checked there, fills the form.
  useEffect(() => {
    if (searchParams.get('fill') !== '1') return;
    let got = null;
    try { got = JSON.parse(sessionStorage.getItem(FILL_HANDOFF) || 'null'); sessionStorage.removeItem(FILL_HANDOFF); } catch { /* private mode */ }
    if (!got) return;
    applyRead(got);
    if (got.socials && Object.keys(got.socials).length) setForm((f) => ({ ...f, socials: { ...(f.socials || {}), ...got.socials } }));
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [picturesSaving, setPicturesSaving] = useState(false);
  const togglePicked = (url) => set({ picked: (form.picked || []).includes(url) ? form.picked.filter((u) => u !== url) : [...(form.picked || []), url] });
  const savePictures = async () => {
    const pics = form.site_pictures || {};
    const chosen = (form.picked || []).slice(0, 13);
    if (!chosen.length) return;
    setPicturesSaving(true);
    try {
      const { data } = await axios.post(`${API}/marketplace/socials/pictures`, { urls: chosen }, { headers: { Authorization: `Bearer ${token}` } });
      const ours = Object.fromEntries(chosen.map((u, i) => [u, (data.urls || [])[i]]).filter(([, v]) => v));
      if (pics.logo && ours[pics.logo]) setBizLogo((cur) => cur || ours[pics.logo]);
      const photos = chosen.filter((u) => u !== pics.logo && ours[u]).map((u) => ours[u]);
      setForm((f) => ({
        ...f,
        biz_cover: pics.cover && ours[pics.cover] ? ours[pics.cover] : f.biz_cover,
        gallery: [...(f.gallery || []), ...photos.filter((u) => !(f.gallery || []).includes(u))],
        site_pictures: null,
        picked: [],
      }));
      const n = Object.keys(ours).length;
      if (n) toast.success(t('wizard.picturesDone', { defaultValue: 'Added {{n}} pictures from your site.', n }));
      else toast.error(t('wizard.picturesFailed', 'Could not copy those pictures. Add your own photos below.'));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('wizard.picturesFailed', 'Could not copy those pictures. Add your own photos below.'), t));
    } finally { setPicturesSaving(false); }
  };

  // ---- Find your business on Google ------------------------------------------
  // Typed name -> up to five matches -> the chosen one fills the form. Works
  // before any account. Fills only what is still empty, so it never undoes
  // what the owner typed; Google's photos are not ours to keep, so none come.
  const [findText, setFindText] = useState('');
  const [found, setFound] = useState([]);
  const [finding, setFinding] = useState(false);
  useEffect(() => {
    const q = findText.trim();
    // A link in the first screen's field is read, not looked up on Google.
    if (q.length < 3 || kindOf(q) !== 'name') { setFound([]); return undefined; }
    const id = setTimeout(() => {
      findOnGoogle(q).then(setFound).catch(() => setFound([]));
    }, 450);
    return () => clearTimeout(id);
  }, [findText, i18n.language]);
  const pickFound = async (place) => {
    setFinding(true);
    try {
      const g = await googleDetails(place.id);
      const known = categories.some((c) => c.slug === g.category);
      if (known && g.category === 'shops-products') setGigType('store');
      else if (g.weekly_availability && ['personal-care', 'health-fitness'].includes(g.category)) setGigType('appointment');
      setForm((f) => ({
        ...f,
        title: f.title.trim() ? f.title : g.name,
        category: f.category || (known ? g.category : ''),
        subcategory: f.category ? f.subcategory : (known ? (g.subcategory || '') : ''),
        description: f.description.trim() ? f.description : (g.description || ''),
        area: (f.area || '').trim() ? f.area : (g.area || ''),
        whatsapp: f.whatsapp || g.whatsapp || '',
        ...(g.weekly_availability && !DAYS.some((d) => (f.weekly_availability[d.k] || []).length)
          ? { weekly_availability: g.weekly_availability } : {}),
      }));
      if (firstBusiness) setBizName((n) => (n.trim() ? n : g.name));
      setFindText('');
      setFound([]);
      // Google knows their website: read it too, as the dashboard's Fill box does. It has the products and photos.
      if (g.website && token) { set({ socials: { ...socials, website: socials.website || g.website } }); readSocials({ ...socials, website: g.website }); }
      else toast.success(t('wizard.findDone', 'Filled in from Google. Check it and add a few photos.'));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('wizard.findFailed', 'Could not load that business. Fill in the form yourself.'), t));
    } finally { setFinding(false); }
  };

  // ---- Availability helpers (appointment) -----------------------------------
  const toggleDayOpen = (d) => {
    const wins = form.weekly_availability[d];
    const next = wins.length
      ? []
      : [{ start: '09:00', end: '17:00' }];
    set({ weekly_availability: { ...form.weekly_availability, [d]: next } });
  };
  const updateWindow = (d, patch) => {
    const wins = form.weekly_availability[d];
    const merged = wins.length ? [{ ...wins[0], ...patch }] : [{ start: '09:00', end: '17:00', ...patch }];
    set({ weekly_availability: { ...form.weekly_availability, [d]: merged } });
  };

  // ---- Gallery uploads live inside each tier / product now (per-tier
  // photos + per-product photos), so the gig-wide gallery step has been
  // removed from the wizard. `form.gallery` still exists as an empty
  // array so the payload shape is unchanged.

  useEffect(() => {
    axios.get(`${API}/marketplace/categories`).then((r) => setCategories(r.data));
    axios.get(`${API}/marketplace/locations`).then((r) => setLocations(r.data)).catch(() => {});
  }, []);

  // The appointment type inserts one extra step for weekly hours.
  const isAppointment = form.gig_type === 'appointment';
  // 'Plan' was the last step. Listing is free, so the wizard now ends at
  // Contact — dropping the label is what shortens the whole wizard, since
  // `totalSteps` (and therefore the progress dots and the Publish button)
  // are derived from this array.
  // THREE SCREENS (Tzvi, 23 Sep 2026: "make it quicker for people to sign
  // up and add their listing"). Type and overview share the first screen,
  // the description sits with the services or products on the second, and
  // contact is the last; appointments add their opening hours before it.
  // It was five or six screens for what is one short job.
  const stepLabels = useMemo(() => (
    isAppointment
      ? ['', t('wizard.screenBusiness', 'Your business'), t('wizard.screenOffer', 'What you offer'), t('wizard.screenHours', 'Opening hours'), t('wizard.screenContact', 'How customers reach you')]
      : ['', t('wizard.screenBusiness', 'Your business'), t('wizard.screenOffer', 'What you offer'), t('wizard.screenContact', 'How customers reach you')]
  ), [isAppointment, t]);
  const totalSteps = stepLabels.length - 1;
  useEffect(() => { if (step > totalSteps) setStep(totalSteps); }, [step, totalSteps]);
  // Each step starts at its top. Next is pressed at the bottom of a long
  // step, and the new one opened where the old one ended, mid "What you
  // offer" (Tzvi, 7 Oct 2026). Not on first render: a saved draft opens
  // where the browser puts it.
  const stepShown = useRef(step);
  useEffect(() => {
    if (stepShown.current === step) return;
    stepShown.current = step;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step]);
  // The phone given at sign-up fills the WhatsApp box, so it is not typed
  // twice. Only when the box is empty; still editable.
  useEffect(() => {
    const n = user?.whatsapp_number || user?.phone;
    if (n && !form.whatsapp) set({ whatsapp: n });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const canNext = () => {
    // screen 1: type, title, category
    // A first business needs its name: left blank it used to be named after the person (Tzvi, 7 Nov 2026,
    // M and N Jewelry's address read "mordechai-weissman").
    if (step === 1) return (!!token || emailOk) && !!form.gig_type && !!form.title.trim() && !!form.category && !(firstBusiness && bizName.trim().length < 2);
    // screen 2: description, then the primary list (products or tiers)
    if (step === 2) {
      if (form.description.trim().length <= 10) return false;
      // One photo per item is no longer required to go on (Tzvi, 9 Nov 2026:
      // a store with twenty items stopped at the first one without a
      // picture). The listing still needs one photo somewhere, checked
      // here and again at Publish (hasAnyPhoto) and on the server.
      if (form.gig_type === 'store') {
        return form.products.length > 0
          && form.products.every((p) => p.name.trim() && hasPrice(p))
          && hasAnyPhoto();
      }
      return form.tiers.length > 0
        && form.tiers.every((t) => t.name.trim() && parseFloat(t.price) > 0)
        && hasAnyPhoto();
    }
    // Appointment inserts hours as screen 3
    if (isAppointment && step === 3) {
      const anyOpen = DAYS.some((d) => (form.weekly_availability[d.k] || []).length > 0);
      return anyOpen;
    }
    // Plan selection is the final step now; contact is the one before it.
    const contactStep = isAppointment ? 4 : 3;
    if (step === contactStep) {
      if (!(form.area || '').trim()) return false;
      // Gate on the same normalizer the gig detail page uses to build the
      // wa.me link, so the wizard can never publish a gig whose WhatsApp
      // CTA would silently fall back to the in-platform flow.
      if (form.booking_mode === 'whatsapp') return hasValidWhatsApp(form.whatsapp);
      return true;
    }
    // Gallery step
    return true;
  };

  // Human-readable reason Next is blocked. Rendered under the disabled
  // Next button so users don't have to hunt around the form to find the
  // missing field.
  const nextBlockReason = () => {
    if (canNext()) return '';
    if (step === 1) {
      if (!token && !emailOk) return t('wizard.reasonEmail', 'Add your email at the top, so your progress is saved.');
      if (!form.gig_type) return t('wizard.reasonType', 'Tick what customers can do with you.');
      if (!form.title.trim()) return t('wizard.reasonTitle', 'Add a title above.');
      if (!form.category) return t('wizard.reasonCategory', 'Pick a category above.');
      if (firstBusiness && bizName.trim().length < 2) return t('wizard.reasonBizName', 'Add your business name above.');
    }
    if (step === 2) {
      if (form.description.trim().length <= 10) return t('wizard.reasonDescription', 'Write at least 10 characters describing what you offer.');
      if (form.gig_type === 'store') {
        const bad = form.products.find((p) => !p.name.trim() || !hasPrice(p));
        if (bad && !bad.name.trim()) return t('wizard.reasonProductName', 'Give every product a name.');
        if (bad) return t('priceKind.needPrice', 'Every product needs a price greater than 0, or choose Price on request.');
      } else {
        const bad = form.tiers.find((t) => !t.name.trim() || !(parseFloat(t.price) > 0));
        if (bad && !bad.name.trim()) return t('wizard.reasonTierName', 'Give every service a name (see the highlighted field).');
        if (bad) return t('wizard.reasonTierPrice', 'Every service needs a price greater than 0.');
      }
      // Named last so the earlier, cheaper problems are reported first —
      // being sent to find a photo while the price is still empty would
      // mean two trips.
      if (!hasAnyPhoto()) {
        return t('wizard.reasonOnePhoto', 'Add at least one photo. You can add the rest later.');
      }
    }
    if (isAppointment && step === 3) return t('wizard.reasonHours', 'Turn on at least one open day so customers can book you.');
    const contactStep = isAppointment ? 4 : 3;
    if (step === contactStep) {
      if (!(form.area || '').trim()) return t('wizard.reasonArea', 'Pick a service area (city).');
      if (form.booking_mode === 'whatsapp' && !hasValidWhatsApp(form.whatsapp)) {
        return t('services.whatsappInvalid', 'Enter a valid WhatsApp number - e.g. 050-123-4567 or +972 50 123 4567.');
      }
    }
    return '';
  };

  // A listing must show something. Checked across all three places a
  // photo can live — the gig gallery, a product, a tier — because the
  // wizard dropped its gallery step and photos now hang off tiers and
  // products, so looking only at form.gallery would reject everybody.
  const hasAnyPhoto = () =>
    (form.gallery || []).length > 0
    || (form.products || []).some((pr) => pr.image || (pr.images || []).length)
    || (form.tiers || []).some((tr) => (tr.images || []).length);

  const submit = async () => {
    const formNow = form;
    const bizLogoNow = bizLogo;
    if (!hasAnyPhoto()) {
      // Stopped here as well as on the server so the reason arrives
      // before the save, not as a failure after it.
      toast.error(t('services.photoRequired',
        'Add at least one photo - a listing without one is very hard to book.'));
      return;
    }
    if (needAccount('submit')) return;
    setSaving(true);
    try {
      // Photos picked before the account existed upload now (the outer form and logo are shadowed on purpose).
      const { form, bizLogo } = await sendKeptPhotos({ form: formNow, bizLogo: bizLogoNow });
      if (keptFiles.current.size) {
        setForm(form);
        setBizLogo(bizLogo);
        keptFiles.current.clear();
      }
      const payload = {
        gig_type: form.gig_type,
        title: form.title,
        category: form.category,
        // Optional narrowing tag. The buyer-side filter on /businesses has
        // read this since the merged categories shipped and no provider
        // could ever set it, so it could never match anything
        // (dead-ends audit 2026-09-08, #5). Only sent when it belongs to
        // the chosen category — a stale value from a category the person
        // changed their mind about would be a wrong tag, not a missing one.
        subcategory: (SUBCATEGORIES[form.category] || []).some((x) => x.slug === form.subcategory)
          ? form.subcategory
          : null,
        description: form.description,
        faqs: cleanFaqs(form.faqs),
        gallery: form.gallery,
        booking_mode: form.booking_mode,
        whatsapp: form.whatsapp,
        whatsapp_confirmed: hasValidWhatsApp(form.whatsapp),
        contact_email: (form.contact_email || '').trim() || null,
        area: form.area,
        // Only send the arrays relevant to this gig type so we don't
        // pollute the doc with empty structures the type will never use.
        tiers: form.gig_type === 'store' ? [] : form.tiers.map((t) => ({
          name: t.name.trim(),
          price: parseFloat(t.price),
          currency: t.currency,
          description: t.description,
          features: t.features || [],
          images: t.images || [],
          delivery_days: form.gig_type === 'deliverable' && t.delivery_days
            ? parseInt(t.delivery_days, 10) : null,
          duration_minutes: form.gig_type === 'appointment' && t.duration_minutes
            ? parseInt(t.duration_minutes, 10) : null,
        })),
        products: form.gig_type === 'store' ? form.products.map((p) => ({
          name: p.name.trim(),
          price_kind: p.price_kind || 'fixed',
          price: p.price_kind === 'quote' ? 0 : parseFloat(p.price),
          price_to: p.price_kind === 'from' && parseFloat(p.price_to) > parseFloat(p.price) ? parseFloat(p.price_to) : null,
          currency: p.currency,
          description: p.description,
          // BOTH fields. The uploader writes the gallery to `images` and
          // deliberately CLEARS `image` (see uploadProductImage), so
          // sending only `image` sent null every time — every product
          // photo a store uploaded was discarded at publish, silently,
          // because the thumbnails on screen were reading `images`.
          //
          // Harmless until a photo became required server-side, at which
          // point the payload arrived with no photo anywhere and was
          // rejected with "Add at least one photo" — to someone who had
          // just watched six of them upload. Reported as trouble
          // uploading photos; the uploads were never the problem.
          images: p.images || [],
          image: p.image || null,
          in_stock: !!p.in_stock,
          width_cm: sizeValue(p.width_cm),
          length_cm: sizeValue(p.length_cm),
          group: (p.group || '').trim() || null,
          ...cleanExtras(p),
        })) : [],
        weekly_availability: form.gig_type === 'appointment' ? form.weekly_availability : null,
        slot_duration_minutes: form.gig_type === 'appointment' ? form.slot_duration_minutes : null,
        enable_date_booking: form.gig_type === 'deliverable' ? !!form.enable_date_booking : false,
        // Null is meaningful: it tells the server to fall back to the
        // caller's first business, which is the pre-multi-business
        // behaviour and the right answer for a generic entry point.
        business_id: targetBusinessId,
      };
      const auth = { headers: { Authorization: `Bearer ${token}` } };
      // The business first, with the name and logo from step 2, so the
      // listing is published under it rather than under a silent default.
      const socialsOut = Object.fromEntries(Object.entries(form.socials || {}).filter(([, v]) => String(v || '').trim()));
      if (firstBusiness && (bizName.trim().length >= 2 || bizLogo || Object.keys(socialsOut).length)) {
        // A blank name falls back to the person's name, as the silent
        // default always did. The API needs two characters.
        const name = [bizName.trim(), (user?.name || '').trim(), 'My business'].find((n) => n.length >= 2);
        const { data: biz } = await axios.post(`${API}/marketplace/businesses`, {
          name, logo_url: bizLogo || null, socials: socialsOut,
          hours: (form.biz_hours || '').trim() || null, address: (form.biz_address || '').trim() || null,
          cover_url: form.biz_cover || null,
          delivery_note: (form.biz_delivery_note || '').trim().slice(0, 300) || null,
          kosher_certification: (form.biz_kosher || '').trim().length >= 2 ? { body: form.biz_kosher.trim().slice(0, 120) } : null,
          // City names; the server keeps the ones it knows (normalize_service_areas).
          areas: form.biz_areas || [],
          area_fees: form.biz_area_fees || {},
        }, auth).catch(() => ({ data: null }));
        if (biz?.id) payload.business_id = biz.id;
      } else if (destination && ((bizLogo && !destination.logo_url) || Object.keys(socialsOut).length
        || (form.biz_hours && !destination.hours) || (form.biz_address && !destination.address) || (form.biz_cover && !destination.cover_url)
        || (form.biz_delivery_note && !destination.delivery_note) || (form.biz_kosher && !destination.kosher_certification))) {
        await axios.patch(`${API}/marketplace/businesses/${destination.id}`, {
          ...(bizLogo && !destination.logo_url ? { logo_url: bizLogo } : {}),
          ...((form.biz_hours || '').trim() && !destination.hours ? { hours: form.biz_hours.trim() } : {}),
          ...((form.biz_address || '').trim() && !destination.address ? { address: form.biz_address.trim() } : {}),
          ...(form.biz_cover && !destination.cover_url ? { cover_url: form.biz_cover } : {}),
          ...((form.biz_delivery_note || '').trim() && !destination.delivery_note ? { delivery_note: form.biz_delivery_note.trim().slice(0, 300) } : {}),
          ...((form.biz_kosher || '').trim().length >= 2 && !destination.kosher_certification
            ? { kosher_certification: { body: form.biz_kosher.trim().slice(0, 120) } } : {}),
          ...(Object.keys(socialsOut).length ? { socials: { ...(destination.socials || {}), ...socialsOut } } : {}),
        }, auth).catch(() => {});
      }
      const { data } = await axios.post(`${API}/marketplace/gigs`, payload, auth);
      countStep('add_business', 'done');
      // The translation now runs in the background (it used to hold the
      // publish for 3-6 s so this toast could say "also translated"). Say
      // what is true instead: it is coming.
      toast.success(t('services.publishedTranslating', 'Published! The translation appears in a moment.'));

      // Publishing used to be followed by /subscription/select-plan and a
      // PayPal handoff for the plan starting after the free month. Listing
      // is free, so publishing now ends at the gig itself.
      // Published: the draft has served its purpose and must not
      // reappear the next time they open the wizard.
      setSubmitted(true);
      clearDraft('create-gig');
      clearDraft('create-gig-email');
      if (draftId.current) axios.delete(`${API}/marketplace/signup-draft/${draftId.current}`).catch(() => {});
      try { localStorage.removeItem('signup-draft-id'); } catch { /* private mode */ }
      // Someone who just added their FIRST business goes straight into the
      // walk (components/tour), which starts on their page. `tour=first`
      // starts it only if this account has never taken it, on any device.
      if ((form.goals || []).length) {
        axios.post(`${API}/onboarding/goals`, { goals: form.goals }, auth).catch(() => {});
      }
      setPublished({
        id: data.id,
        bizId: data.business_id || payload.business_id || '',
        name: bizName.trim() || form.title,
        next: firstBusiness ? '/dashboard?tour=first' : `/businesses/${data.id}`,
        // The other ticked answers, each its own listing under the same business (plan phase 1).
        more: OFFERS.filter((o) => (form.offers || []).includes(o.id) && o.type !== form.gig_type).map((o) => o.id),
        offers: form.offers || [],
      });
    } catch (err) {
      // apiErrorMessage: a refused field comes back as a list, which a toast cannot show (salon, 25 Oct 2026).
      toast.error(apiErrorMessage(err, t('wizard.publishFailed', 'Could not publish. Please try again.'), t), { duration: 10000 });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!published?.bizId || !token) return;
    axios.get(`${API}/marketplace/businesses`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        const b = (data || []).find((x) => String(x.id) === String(published.bizId));
        if (b) setLiveBiz({ ...b, type: 'business', name: b.name });
      }).catch(() => {});
  }, [published, token]);

  // Their first ad is a professional AI photo of their own product (Tzvi, 10 Nov 2026),
  // made while they watch. Any failure falls back to the ad maker's own layouts.
  useEffect(() => {
    if (!liveBiz) return undefined;
    const auth = { headers: { Authorization: `Bearer ${token}` } };
    let alive = true;
    let timer;
    const started = Date.now();
    const poll = (id, item) => {
      axios.get(`${API}/ads/shots`, { params: { target_type: 'business', target_id: liveBiz.id }, ...auth }).then(({ data }) => {
        if (!alive) return;
        const row = (data.shots || []).find((x) => x.id === id);
        if (!row) setShot({ status: 'none' });
        else if (row.status === 'ready') setShot({ status: 'ready', item });
        else if (Date.now() - started > 4 * 60 * 1000) setShot({ status: 'none' });
        else timer = setTimeout(() => poll(id, item), 5000);
      }).catch(() => alive && setShot({ status: 'none' }));
    };
    axios.post(`${API}/marketplace/first-ad-shot`, { business_id: liveBiz.id }, auth).then(({ data }) => {
      if (!alive) return;
      if (data.status === 'ready') setShot({ status: 'ready', item: data.item });
      else if (data.status === 'making') { setShot({ status: 'making', item: data.item }); poll(data.id, data.item); }
      else setShot({ status: 'none' });
    }).catch(() => alive && setShot({ status: 'none' }));
    return () => { alive = false; clearTimeout(timer); };
  }, [liveBiz, token]);

  // Which real step index maps to contact given the optional hours step.
  const contactStep = isAppointment ? 4 : 3;

  // "Your page is 60% ready" (Tzvi, 10 Nov 2026: make the sign-up feel like
  // progress). Only things customers really see on the page count.
  const priced = form.gig_type === 'store'
    ? (form.products || []).some((x) => x.price_kind === 'quote' || parseFloat(x.price) > 0)
    : (form.tiers || []).some((x) => parseFloat(x.price) > 0);
  // The first two are done on arrival (endowed progress: a bar that starts
  // above 0% gets finished more often; Tzvi, 16 Nov 2026). Both are true: the
  // page is started and a listing type is picked by default.
  const readiness = [
    { k: 'started', ok: true, step: 1, label: t('wizard.todoStarted', 'Start your page') },
    { k: 'type', ok: !!form.gig_type, step: 1, label: t('wizard.todoType', 'Say what customers can do with you') },
    { k: 'name', ok: !!form.title.trim(), step: 1, label: t('wizard.todoName', 'Name what you offer') },
    { k: 'category', ok: !!form.category, step: 1, label: t('wizard.todoCategory', 'Pick a category') },
    { k: 'description', ok: (form.description || '').trim().length >= 20, step: 2, label: t('wizard.todoDescription', 'Describe what you offer') },
    { k: 'price', ok: priced, step: 2, label: t('wizard.todoPrice', 'Add a price') },
    { k: 'photo', ok: hasAnyPhoto(), step: 2, label: t('wizard.todoPhoto', 'Add a photo') },
    { k: 'area', ok: !!(form.area || '').trim(), step: contactStep, label: t('wizard.todoArea', 'Add your area') },
    { k: 'contact', ok: form.booking_mode !== 'whatsapp' || hasValidWhatsApp(form.whatsapp), step: contactStep, label: t('wizard.todoContact', 'Add your WhatsApp') },
  ];
  const missing = readiness.filter((x) => !x.ok);
  const readyPct = Math.round(((readiness.length - missing.length) / readiness.length) * 100);


  const waiting = {
    uploadLogo, uploadTierImages, uploadProductImage, addProductsFromPhotos, extractProducts, fillFromAd, readSocials, submit,
  };
  useEffect(() => {
    if (!token) return;
    setAskAccount(false);
    const p = pending.current;
    pending.current = null;
    if (p && waiting[p[0]]) waiting[p[0]](...p[1]);
    // Only when the token arrives; `waiting` is this render's copy on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (published) {
    const pageUrl = `${window.location.origin}/businesses/${published.id}`;
    // What makes the page stronger now it is live, for this kind of business (plan phase 1: the ready bar becomes
    // a checklist driven by the category and the answers). Each line opens the business details to fill it in.
    const b = liveBiz || {};
    const food = isFoodBusiness([form.category]) || (published.offers || []).includes('order');
    const todo = [
      { k: 'logo', ok: !!b.logo_url, label: t('wizard.next_logo', 'Your logo') },
      { k: 'hours', ok: !!b.hours, label: t('wizard.next_hours', 'Opening hours'), ph: 'Sun to Thu 9:00 to 18:00, Fri 9:00 to 13:00', save: (v) => ({ hours: v }) },
      ...(food ? [
        { k: 'kosher', ok: !!b.kosher_certification?.body, label: t('wizard.next_kosher', 'Kashrut supervision'), ph: t('wizard.kosherHint', 'Who certifies it, for example Badatz'), save: (v) => ({ kosher_certification: { body: v.slice(0, 120) } }) },
        { k: 'delivery', ok: !!b.delivery_note, label: t('wizard.next_delivery', 'Delivery days, minimum and fee'), ph: t('wizard.deliveryNoteHint', 'Which days, by when to order, where to and the fee'), save: (v) => ({ delivery_note: v.slice(0, 300) }) },
        { k: 'lead', ok: !!b.lead_time, label: t('wizard.next_lead', 'How early to order'), ph: t('wizard.next_lead_ph', 'e.g. 2 days before'), save: (v) => ({ lead_time: v.slice(0, 120) }) },
      ] : []),
      ...((published.offers || []).includes('quote') ? [
        { k: 'areas', ok: !!(b.areas || []).length, label: t('wizard.next_areas', 'The areas you work in') },
        { k: 'licence', ok: !!b.license_number, label: t('wizard.next_licence', 'Your licence number, if your trade has one'), save: (v) => ({ license_number: v.slice(0, 60) }) },
      ] : []),
      { k: 'languages', ok: !!(b.languages || []).length, label: t('wizard.next_languages', 'Languages you speak'), ph: t('wizard.next_languages_ph', 'English, Hebrew'), save: (v) => ({ languages: v.split(',').map((x) => x.trim()).filter(Boolean) }) },
      { k: 'founded', ok: !!b.founded_year, label: t('wizard.next_founded', 'The year you started'), ph: '2015', numeric: true,
        save: (v) => (/^\d{4}$/.test(v) && +v >= 1800 && +v <= new Date().getFullYear() ? { founded_year: +v } : null) },
    ];
    const detailsUrl = `/dashboard?tab=my-businesses&details=${encodeURIComponent(published.bizId)}`;
    // Filled in right here (Shopify's setup guide does this): saved to the business, ticked at once.
    const saveTodo = async (x) => {
      const body = x.save(todoVal.trim());
      if (!todoVal.trim() || !body) return;
      setTodoSaving(true);
      try {
        const { data } = await axios.patch(`${API}/marketplace/businesses/${published.bizId}`, body, { headers: { Authorization: `Bearer ${token}` } });
        setLiveBiz((cur) => ({ ...cur, ...body, ...(data && typeof data === 'object' ? data : {}) }));
        setTodoOpen(null); setTodoVal('');
      } catch (err) {
        toast.error(apiErrorMessage(err, t('wizard.nextSaveFailed', 'Could not save that. Try again.'), t));
      } finally { setTodoSaving(false); }
    };
    return (
      <div className="min-h-screen bg-white relative overflow-hidden" style={{ paddingTop: 'var(--nav-h, 68px)' }} data-testid="wizard-published">
        <style>{`
          @keyframes wz-fall { from { transform: translateY(-10vh) rotate(0deg); opacity: 1; } to { transform: translateY(105vh) rotate(540deg); opacity: .9; } }
          .wz-bit { position: absolute; top: 0; width: 8px; height: 14px; border-radius: 2px; animation: wz-fall 2.6s ease-in forwards; pointer-events: none; }
          @media (prefers-reduced-motion: reduce) { .wz-bit { display: none; } }
        `}</style>
        {Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="wz-bit"
            style={{
              insetInlineStart: `${(i * 37) % 100}%`,
              background: ['var(--gold)', '#111827', 'rgba(36,175,235,.55)'][i % 3],
              animationDelay: `${(i % 7) * 0.12}s`,
            }}
          />
        ))}
        <div className="max-w-md mx-auto px-4 py-10 text-center relative">
          <div className="mx-auto mb-4 w-14 h-14 rounded-full flex items-center justify-center" style={{ background: 'rgba(36,175,235,.33)' }}>
            <PartyPopper size={28} style={{ color: '#111827' }} aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'var(--font-head)' }}>
            {t('wizard.liveTitle', 'Your page is live')}
          </h1>
          <p className="text-base text-gray-600 mb-6">
            {t('wizard.liveBody', { name: published.name, defaultValue: 'Customers can find {{name}} now. Share it today to get your first customers.' })}
          </p>
        </div>
        {/* Their first ad, already made from what they just filled in
            (Tzvi, 10 Nov 2026: show the finished ad, not a button to one). */}
        {liveBiz && (
          <div className="max-w-4xl mx-auto px-4 pb-6 relative" data-testid="wizard-live-first-ad">
            <h2 className="text-xl font-bold mb-1 text-center" style={{ fontFamily: 'var(--font-head)' }}>
              {t('wizard.liveAdTitle', 'Your first ad is ready')}
            </h2>
            <p className="text-sm text-gray-600 mb-4 text-center">
              {t('wizard.liveAdBody', 'A professional photo of your own product, with your price. Change anything you like, then share it on WhatsApp or your status.')}
            </p>
            {(!shot || shot.status === 'making') ? (
              <div className="rounded-2xl border bg-white px-5 py-10 text-center" style={{ borderColor: 'var(--brand-border)' }} data-testid="wizard-live-shooting">
                <style>{`
                  @keyframes wz-flash { 0%, 86%, 100% { opacity: 0; } 90% { opacity: .9; } }
                  @keyframes wz-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
                  .wz-cam { animation: wz-bob 2.4s ease-in-out infinite; }
                  .wz-flash { animation: wz-flash 2.4s linear infinite; }
                  @media (prefers-reduced-motion: reduce) { .wz-cam, .wz-flash { animation: none; } }
                `}</style>
                <div className="relative mx-auto mb-4 w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'rgba(36,175,235,.33)' }}>
                  <span className="wz-flash absolute inset-0 rounded-full bg-white" aria-hidden="true" />
                  <Camera size={34} className="wz-cam relative" style={{ color: '#111827' }} aria-hidden="true" />
                </div>
                <p className="text-base font-semibold" role="status">
                  {t('wizard.shooting', 'Our AI photographer is turning your photo into a professional shot.')}
                </p>
                <p className="text-sm text-gray-600 mt-1">{t('wizard.shootingTime', 'About a minute. Your ad opens here when it is done.')}</p>
              </div>
            ) : (
              <div className="rounded-2xl border bg-white p-3 sm:p-5 text-start" style={{ borderColor: 'var(--brand-border)' }}>
                <AdMaker inline API={API} token={token} targetType="business" target={liveBiz}
                  start={shot.status === 'ready' ? { design: 'shoot', item: shot.item } : null} />
              </div>
            )}
          </div>
        )}
        <div className="max-w-md mx-auto px-4 pb-10 text-center relative">
          <button
            type="button"
            onClick={() => { navigator.clipboard?.writeText(pageUrl).then(() => toast.success(t('wizard.liveCopied', 'Link copied'))).catch(() => {}); }}
            className="w-full mb-6 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-gray-300 font-semibold"
            data-testid="wizard-live-copy"
          >
            <Copy size={18} aria-hidden="true" /> {t('wizard.liveCopy', 'Copy your page link')}
          </button>
          {liveBiz && todo.some((x) => !x.ok) && (
            <div className="text-start mb-6 rounded-2xl border p-4" style={{ borderColor: 'var(--brand-border)' }} data-testid="wizard-live-todo">
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <h2 className="text-sm font-bold" style={{ color: 'var(--ink)' }}>{t('wizard.nextTitle', 'Make your page stronger')}</h2>
                <span className="text-xs tabular-nums" style={{ color: 'var(--brand-muted)' }}>
                  {t('wizard.nextCount', { done: todo.filter((x) => x.ok).length, all: todo.length, defaultValue: '{{done}} of {{all}} done' })}
                </span>
              </div>
              <ul>
                {todo.map((x) => (
                  <li key={x.k}>
                    {todoOpen === x.k ? (
                      <form className="flex gap-2 py-1" onSubmit={(e) => { e.preventDefault(); saveTodo(x); }} data-testid={`wizard-live-todo-form-${x.k}`}>
                        <input autoFocus value={todoVal} onChange={(e) => setTodoVal(e.target.value)} dir="auto"
                          inputMode={x.numeric ? 'numeric' : undefined} placeholder={x.ph || ''} aria-label={x.label}
                          className="flex-1 min-w-0 h-11 px-3 rounded-lg border text-base" style={{ borderColor: 'var(--brand-border)' }}
                          data-testid={`wizard-live-todo-input-${x.k}`} />
                        <button type="submit" disabled={todoSaving || !todoVal.trim()}
                          className="h-11 px-4 rounded-lg text-sm font-semibold disabled:opacity-40" style={{ background: 'var(--action, #000)', color: 'var(--action-ink, #fff)' }}
                          data-testid={`wizard-live-todo-save-${x.k}`}>
                          {todoSaving ? <Loader2 size={14} className="animate-spin" /> : t('wizard.nextSave', 'Save')}
                        </button>
                      </form>
                    ) : (
                    <button type="button" disabled={x.ok} onClick={() => (x.save ? (setTodoOpen(x.k), setTodoVal('')) : navigate(detailsUrl))}
                      className="w-full min-h-[44px] flex items-center gap-3 text-sm text-start disabled:cursor-default"
                      style={{ color: x.ok ? 'var(--brand-muted)' : 'var(--ink)' }} data-testid={`wizard-live-todo-${x.k}`}>
                      <span className={`w-5 h-5 rounded-full grid place-content-center shrink-0 ${x.ok ? 'bg-[var(--brand-primary)] text-white' : 'border-2 border-gray-300'}`} aria-hidden="true">
                        {x.ok && <Check size={12} />}
                      </span>
                      <span className={`flex-1 ${x.ok ? 'line-through' : ''}`}>{x.label}</span>
                      {!x.ok && <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />}
                    </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="text-start mb-6">
            <QrShareCard url={pageUrl} filename="my-page-qr" testidPrefix="wizard-live-qr" />
          </div>
          {(published.more || []).map((id) => {
            const o = OFFERS.find((x) => x.id === id);
            const Icon = o.icon;
            return (
              <button key={id} type="button"
                // A full load: the form starts clean for the next listing, with its answer ticked.
                onClick={() => window.location.assign(`/businesses/add?business=${encodeURIComponent(published.bizId)}&offer=${id}`)}
                className="w-full mb-3 h-12 rounded-full font-semibold inline-flex items-center justify-center gap-2 border-2"
                style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
                data-testid={`wizard-live-add-${id}`}>
                <Icon size={18} aria-hidden="true" />
                {t('wizard.liveAddOffer', { what: t(`wizard.offer_${id}_noun`, o.noun), defaultValue: 'Now add {{what}}' })}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate(published.next)}
            className="text-sm font-semibold underline"
            data-testid="wizard-live-continue"
          >
            {t('wizard.liveContinue', 'Continue to your dashboard')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF7]" style={{ paddingTop: 'var(--nav-h, 68px)' }} data-testid="create-gig-page">
      <PageMeta title={t('wizard.metaTitle', 'Add your business | MyIsraelRental')} description={t('wizard.metaDescription', 'List your business on MyIsraelRental, free.')} path="/services/create" />
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* No welcome banner, no to-do chips and no goals any more (Tzvi, 17 Nov
            2026: "i like how clean wix looks, ours is very busy"): one thin bar. */}
        <div className="mb-6" data-testid="wizard-progress">
          <div className="flex items-baseline justify-between gap-3 mb-2 text-sm">
            <span id="wizard-progress-label" className="font-semibold" data-testid="wizard-progress-pct">
              {missing.length
                ? t('wizard.progressPct', { pct: readyPct, defaultValue: 'Your page is {{pct}}% ready' })
                : t('wizard.progressDone', 'Your page is ready to publish')}
            </span>
            {/* Everything is kept as they go, even across devices; this is the way back to a blank form
                (Tzvi, 10 Nov 2026: a deleted test account still opened halfway through). */}
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(t('wizard.startOverAsk', 'Start over? Everything you filled in here is cleared.'))) return;
                setSubmitted(true); // stops the saving while it is cleared
                clearDraft('create-gig');
                clearDraft('create-gig-email');
                if (draftId.current) axios.delete(`${API}/marketplace/signup-draft/${draftId.current}`).catch(() => {});
                try { localStorage.removeItem('signup-draft-id'); } catch { /* private mode */ }
                window.location.assign(window.location.pathname);
              }}
              className="inline-flex items-center min-h-[44px] px-2 -my-3 -me-2 text-xs text-gray-600 underline"
              data-testid="wizard-start-over"
            >
              {t('wizard.startOver', 'Start over')}
            </button>
          </div>
          {/* The bar shows the same readiness as the words above it. It filled by step number, so
              step 1 showed a third full under "0% ready" (11 Nov UI audit). */}
          <div className="h-1 rounded-full bg-gray-200 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100}
               aria-valuenow={missing.length ? readyPct : 100} aria-labelledby="wizard-progress-label">
            <div className="h-full rounded-full bg-[var(--brand-primary)] transition-[width] duration-300"
                 style={{ width: `${missing.length ? readyPct : 100}%` }} />
          </div>
        </div>
        <h1 className="text-2xl font-bold mb-6" style={{ fontFamily: 'var(--font-head)' }}>
          {step === 1 && findFirst ? t('wizard.findFirstTitle', 'Find your business') : stepLabels[step]}
        </h1>

        <p className="text-sm text-gray-600 -mt-4 mb-5" data-testid="wizard-reassure">
          {step === 1 && findFirst
            ? t('wizard.findReassure', 'We fill in what we can find, so there is less to type. Free to list, no commission.')
            : step === 1
            ? t('wizard.reassure1', 'Free to list, no commission, no card needed. You can stop anytime, we save it as you go.')
            : step === contactStep
              ? t('wizard.reassureLast', 'Last screen. Then your page goes live.')
              : t('wizard.reassureMid', 'Nice, you are halfway there. Photos and prices are what customers look at first.')}
        </p>

        {/* Their listing as customers will see it, filling in as they type
            (Tzvi, 10 Nov 2026: show the result straight away, not only at the end). It appears as soon as a
            read starts, so the owner watches their page fill in instead of waiting on a spinner. */}
        {(form.title.trim() || socialsReading || finding) && (
          <div className="mb-5" data-testid="wizard-live-preview" aria-busy={socialsReading || finding}>
            <div className="text-xs font-semibold mb-1.5 flex items-center gap-1.5" style={{ color: 'var(--brand-muted)' }}>
              {t('wizard.previewLabel', 'How customers will see you')}
              {(socialsReading || finding) && (
                <span className="inline-flex items-center gap-1 font-normal" data-testid="wizard-preview-reading">
                  <Loader2 size={12} className="animate-spin" />{t('wizard.previewReading', 'filling in…')}
                </span>
              )}
            </div>
            <div className={(socialsReading || finding) && !form.description.trim() ? 'motion-safe:animate-pulse' : ''}>
            <ServiceCard
              variant="list"
              i18n={i18n}
              t={t}
              onClick={() => {}}
              gig={{
                id: 'preview', gig_type: form.gig_type, title: form.title.trim() || bizName || t('wizard.previewName', 'Your business'), category: form.category,
                description: form.description, area: form.area,
                // After the read, their site's main picture while it is still picked to keep.
                gallery: form.gallery.length ? form.gallery
                  : [peekPic || (form.picked || []).find((u) => u && u === form.site_pictures?.cover)].filter(Boolean),
                provider: { name: bizName || form.title },
                tiers: form.gig_type === 'store' ? [] : form.tiers.filter((x) => x.price !== '').map((x) => ({ ...x, price: parseFloat(x.price) })),
                products: form.gig_type === 'store' ? form.products.filter((x) => x.price !== '' || x.price_kind === 'quote').map((x) => ({ ...x, price: parseFloat(x.price) || 0 })) : [],
              }}
            />
            </div>
          </div>
        )}

        {step === 1 && !token && (
          <div className="mb-4 p-4 rounded-xl bg-white border border-[var(--brand-border)]" data-testid="wizard-email">
            <label htmlFor="wizard-email-input" className="flex items-center gap-1.5 text-base font-semibold">
              {t('wizard.emailTitle', 'Your email')}
              {emailOk && <Check size={16} style={{ color: '#1F8A50' }} aria-label={t('wizard.looksGood', 'Looks good')} data-testid="wizard-email-ok" />}
            </label>
            <p className="text-sm text-gray-600 mb-2">{t('wizard.emailBody', 'We save your progress as you go, so nothing is lost if you stop. We never show it on your page.')}</p>
            <input
              id="wizard-email-input"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              dir="ltr"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:border-[var(--brand-primary)]"
              data-testid="wizard-email-input"
            />
          </div>
        )}

        {/* First of all: most businesses are already on Google. */}
        {step === 1 && (
          <div className="mb-4 p-4 rounded-xl bg-white border border-[var(--brand-border)]" data-testid="wizard-find-business">
            <div className="flex items-start gap-2 mb-2">
              <Search size={18} className="text-[var(--gold)] mt-0.5 shrink-0" />
              <div>
                {/* First screen after signing up (10 Dec 2026): the dashboard's Fill box, one field for a link or a
                    name. The four link fields wait until it is used or skipped. */}
                <h2 className="text-base font-semibold">{findFirst ? t('fillForMe.title', 'Let us fill in your page for you') : t('wizard.findTitle', 'Find your business on Google')}</h2>
                <p className="text-sm text-gray-600">{findFirst ? t('fillForMe.lead', 'Give us your website, Instagram or Facebook, or just your business name. We read what you already show customers, and you check it before anything is saved.') : t('wizard.findBody', 'Type its name and pick it. We fill in your details, so you only check them.')}</p>
              </div>
            </div>
            <input
              type="search"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder={findFirst ? t('fillForMe.placeholder', 'Website, @instagram or business name') : t('wizard.findPlaceholder', 'e.g. Cohen Cleaning Jerusalem')}
              dir="auto"
              aria-label={t('wizard.findTitle', 'Find your business on Google')}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:border-[var(--brand-primary)]"
              data-testid="wizard-find-input"
            />
            {findFirst && !['name', null].includes(kindOf(findText)) && (
              <div className="flex justify-end mt-3">
                <button type="button" disabled={socialsReading}
                  onClick={() => { const links = { ...socials, [kindOf(findText)]: findText.trim() }; set({ socials: links }); readSocials(links); }}
                  className="btn-primary px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold disabled:opacity-50 inline-flex items-center gap-1.5"
                  data-testid="wizard-fill-go">
                  {socialsReading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  {socialsReading ? t('fillForMe.reading', 'Reading, about a minute…') : t('fillForMe.go', 'Fill it in for me')}
                </button>
              </div>
            )}
            {found.length > 0 && (
              <ul className="mt-2 divide-y divide-gray-100 rounded-lg border border-gray-200" data-testid="wizard-find-results">
                {found.map((p) => (
                  <li key={p.id}>
                    <button type="button" disabled={finding} onClick={() => pickFound(p)}
                      className="w-full text-start px-3 py-2.5 hover:bg-[var(--surface-muted)] flex items-start gap-2 disabled:opacity-50">
                      <MapPin size={15} className="text-[var(--gold)] mt-0.5 shrink-0" />
                      <span>
                        <span className="block text-sm font-semibold" dir="auto">{p.name}</span>
                        <span className="block text-xs text-gray-600" dir="auto">{p.address}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {finding && <p className="mt-2 text-sm text-gray-600 inline-flex items-center gap-1.5"><Loader2 size={14} className="animate-spin" />{t('wizard.findLoading', 'Filling in your details…')}</p>}
          </div>
        )}

        {/* Their own accounts: kept for their site, and read to fill this in. */}
        {step === 1 && !findFirst && (
          <div className="mb-4 p-4 rounded-xl bg-white border border-[var(--brand-border)]" data-testid="wizard-socials">
            <h2 className="text-base font-semibold">{t('wizard.socialsTitle', 'Your Instagram, Facebook or website')}</h2>
            <p className="text-sm text-gray-600 mb-3">{t('wizard.socialsBody', 'Add any you have. We can read them to fill this in for you, and we keep them for your page.')}</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                ['instagram', 'Instagram', '@yourbusiness'],
                ['facebook', 'Facebook', 'facebook.com/yourbusiness'],
                ['tiktok', 'TikTok', '@yourbusiness'],
                ['website', t('wizard.socialsWebsite', 'Website'), 'yourbusiness.co.il'],
              ].map(([k, label, ph]) => (
                <label key={k} className="block text-xs font-semibold text-gray-700">
                  {label}
                  <input
                    value={socials[k] || ''}
                    onChange={(e) => setSocial(k, e.target.value)}
                    placeholder={ph}
                    dir="ltr"
                    inputMode="url"
                    autoCapitalize="none"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-normal focus:outline-none focus:border-[var(--brand-primary)]"
                    data-testid={`wizard-social-${k}`}
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end mt-3">
              <button
                type="button"
                onClick={() => readSocials()}
                disabled={socialsReading || !Object.values(socials).some((v) => String(v || '').trim())}
                className="btn-primary px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                data-testid="wizard-socials-read"
              >
                {socialsReading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {socialsReading ? t('wizard.socialsReading', 'Reading your accounts…') : t('wizard.socialsRead', 'Fill in from these')}
              </button>
            </div>
            {((form.biz_hours || form.biz_address || form.biz_delivery_note || form.biz_kosher) || (form.site_pictures && (form.site_pictures.logo || form.site_pictures.cover || (form.site_pictures.photos || []).length))) && (
              <div className="mt-4 pt-4 border-t border-[var(--brand-border)] space-y-3" data-testid="wizard-site-found">
                <p className="text-sm font-semibold text-[var(--ink)]">{t('wizard.siteFound', 'Also found. Check it, change anything:')}</p>
                {[['biz_hours', t('businessPage.hours', 'Hours'), 'Sun to Thu 9:00 to 18:00, Fri 9:00 to 13:00'],
                  ['biz_address', t('wizard.address', 'Address'), t('wizard.addressHint', 'Street, number, city')],
                  ['biz_delivery_note', t('wizard.deliveryNote', 'Delivery'), t('wizard.deliveryNoteHint', 'Which days, by when to order, where to and the fee'), 300],
                  ['biz_kosher', t('wizard.kosher', 'Kashrut supervision'), t('wizard.kosherHint', 'Who certifies it, for example Badatz'), 120]].map(([k, label, ph, max = 200]) => (
                  (form[k] || '').length > 0 || form[k] === '' ? (
                    <label key={k} className="block text-xs font-semibold text-gray-700">
                      {label}
                      <input value={form[k] || ''} onChange={(e) => set({ [k]: e.target.value })} placeholder={ph} dir="auto" maxLength={max}
                        className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-normal focus:outline-none focus:border-[var(--brand-primary)]"
                        data-testid={`wizard-${k}`} />
                    </label>
                  ) : null
                ))}
                {form.site_pictures && (() => {
                  const pics = form.site_pictures;
                  const all = [...(pics.logo ? [[pics.logo, t('wizard.picLogo', 'Logo')]] : []), ...(pics.cover ? [[pics.cover, t('wizard.picCover', 'Main picture')]] : []),
                    ...(pics.photos || []).map((u) => [u, ''])];
                  if (!all.length) return null;
                  const n = (form.picked || []).length;
                  return (
                    <div>
                      <p className="text-xs font-semibold text-gray-700 mb-1.5">{t('wizard.picPick', 'Pictures from your site: tap the ones to keep')}</p>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2" role="group" aria-label={t('wizard.picPick', 'Pictures from your site: tap the ones to keep')}>
                        {all.map(([u, label]) => {
                          const on = (form.picked || []).includes(u);
                          return (
                            <button key={u} type="button" onClick={() => togglePicked(u)} aria-pressed={on}
                              className="relative aspect-square rounded-lg overflow-hidden border-2 bg-gray-300"
                              style={{ borderColor: on ? 'var(--brand-primary, #167AB8)' : 'var(--brand-border, #E3E3E3)' }} data-testid="wizard-site-picture">
                              <img src={u} alt={label} loading="lazy" referrerPolicy="no-referrer" className={`w-full h-full ${label ? 'object-contain p-1' : 'object-cover'}`}
                                onError={(e) => { e.currentTarget.closest('button').style.display = 'none'; }} />
                              {label && <span className="absolute bottom-0 inset-x-0 bg-white/90 text-[10px] font-semibold text-center text-[var(--ink)]">{label}</span>}
                              {on && <span className="absolute top-1 end-1 h-5 w-5 rounded-full text-white text-xs flex items-center justify-center" style={{ background: 'var(--brand-primary, #167AB8)' }} aria-hidden="true">✓</span>}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex justify-end mt-2">
                        <button type="button" onClick={savePictures} disabled={!n || picturesSaving}
                          className="btn-primary px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 inline-flex items-center gap-1.5" data-testid="wizard-site-pictures-save">
                          {picturesSaving && <Loader2 size={14} className="animate-spin" />}
                          {t('wizard.picKeep', { defaultValue: 'Keep {{n}} pictures', n })}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* Then, because most businesses already run an ad somewhere. */}
        {step === 1 && !showPaste && !adText && (
          <button type="button" onClick={() => setShowPaste(true)}
            className="mb-6 w-full text-start px-4 py-3 rounded-xl border border-dashed border-[var(--brand-border)] bg-white text-sm font-semibold inline-flex items-center gap-2"
            data-testid="wizard-paste-ad-open">
            <Sparkles size={16} className="text-[var(--gold)] shrink-0" />
            <span className="flex-1">{t('wizard.pasteAdOpen', 'Already advertised somewhere? Paste it and we fill this in')}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        )}
        {step === 1 && (showPaste || !!adText) && (
          <div className="mb-6 p-4 rounded-xl bg-[var(--surface-muted)] border border-[var(--brand-border)]" data-testid="wizard-paste-ad">
            <div className="flex items-start gap-2 mb-2">
              <Sparkles size={18} className="text-[var(--gold)] mt-0.5 shrink-0" />
              <div>
                <h2 className="text-base font-semibold">{t('wizard.pasteAdTitle', 'Already advertised somewhere?')}</h2>
                <p className="text-sm text-gray-600">
                  {t('wizard.pasteAdBody', "Paste your post from Facebook, Instagram, WhatsApp or your website, or add a photo of your flyer, and we'll fill in the form for you. Check it, add photos, and you're done.")}
                </p>
              </div>
            </div>
            <textarea
              value={adText}
              onChange={(e) => setAdText(e.target.value)}
              placeholder={t('wizard.pasteAdPlaceholder', 'e.g. Cohen Cleaning - apartment cleaning in Jerusalem. Regular clean ₪250, deep clean ₪450. WhatsApp 050-000-0000')}
              rows={adText ? 5 : 3}
              maxLength={8000}
              dir="auto"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:border-[var(--brand-primary)]"
              data-testid="wizard-paste-ad-input"
            />
            <div className="flex flex-wrap items-center justify-end gap-2 mt-2">
              <label className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold border border-[var(--brand-border)] bg-white cursor-pointer ${adReading ? 'opacity-50 pointer-events-none' : ''}`} data-testid="wizard-flyer-btn">
                <Camera size={14} />
                {t('wizard.pasteAdFlyer', 'Add a photo of your flyer')}
                <input type="file" accept="image/*" className="sr-only" data-testid="wizard-flyer-input"
                  onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) fillFromAd(f); }} />
              </label>
              <button
                type="button"
                onClick={() => fillFromAd()}
                disabled={adReading || !adText.trim()}
                className="btn-primary px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                data-testid="wizard-paste-ad-btn"
              >
                {adReading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {adReading ? t('wizard.pasteAdReading', 'Reading your ad…') : t('wizard.pasteAdFill', 'Fill in the form')}
              </button>
            </div>
          </div>
        )}

        {askAccount && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4"
            role="dialog" aria-modal="true" aria-labelledby="wizard-account-title" data-testid="wizard-account-sheet"
            onClick={(e) => { if (e.target === e.currentTarget) { setAskAccount(false); pending.current = null; } }}>
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
              <h2 id="wizard-account-title" className="text-xl font-semibold mb-1" style={{ fontFamily: 'var(--font-head)' }}>
                {t('wizard.accountTitle', 'Save your page')}
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                {t('wizard.accountBody', 'Make a free account so we can keep your photos and publish your page. Everything you filled in stays.')}
              </p>
              {emailOk && (
                <form onSubmit={makeAccount} className="mb-4" data-testid="wizard-account-password">
                  <label htmlFor="wizard-password" className="block text-sm text-gray-800 mb-1">
                    {t('wizard.passwordFor', { defaultValue: 'Choose a password for {{email}}', email: email.trim() })}
                  </label>
                  <input id="wizard-password" type="password" autoComplete="new-password" minLength={6} required
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    className="w-full border border-[var(--brand-border)] rounded-lg px-3 py-2 min-h-[44px] text-base" data-testid="wizard-password-input" />
                  <label htmlFor="wizard-password2" className="block text-sm text-gray-800 mt-3 mb-1">
                    {t('wizard.passwordAgain', 'Type it again')}
                  </label>
                  <input id="wizard-password2" type="password" autoComplete="new-password" required
                    value={password2} onChange={(e) => setPassword2(e.target.value)}
                    className="w-full border border-[var(--brand-border)] rounded-lg px-3 py-2 min-h-[44px] text-base" data-testid="wizard-password2-input" />
                  <button type="submit" disabled={making} className="w-full mt-3 min-h-[44px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: 'var(--action, #000)', color: 'var(--action-ink, #fff)' }} data-testid="wizard-password-save">
                    {making && <Loader2 size={16} className="animate-spin" />}
                    {t('wizard.passwordSave', 'Save and continue')}
                  </button>
                  <p className="text-xs text-gray-500 mt-2">
                    {t('wizard.passwordTerms', 'By continuing you agree to our')}{' '}
                    <a href="/terms" target="_blank" rel="noreferrer" className="underline">{t('wizard.terms', 'terms')}</a>.
                  </p>
                </form>
              )}
              <GoogleSignInButton intentRole="provider" />
              {!emailOk && <a href={`/signup?role=provider&redirect=${encodeURIComponent('/businesses/add')}${emailOk ? `&email=${encodeURIComponent(email.trim())}` : ''}`}
                className="block mt-3 text-center text-sm font-semibold text-[var(--gold)] underline" data-testid="wizard-account-email">
                {t('wizard.accountEmail', 'Use my email instead')}
              </a>}
              <button type="button" onClick={() => { setAskAccount(false); pending.current = null; }}
                className="block w-full mt-3 text-center text-sm text-gray-600" data-testid="wizard-account-later">
                {t('wizard.accountLater', 'Not now, keep filling in')}
              </button>
            </div>
          </div>
        )}

        {/* --- Step 1: what customers can do (several answers; replaces the three type cards) --- */}
        {step === 1 && !findFirst && (
          <fieldset className="mb-6" data-testid="wizard-offers">
            <legend className="text-sm font-semibold text-gray-800 mb-1">{t('wizard.offersQ', 'What can customers do with you?')}</legend>
            <p className="text-xs text-gray-500 mb-3">{t('wizard.offersHelp', 'Tick all that fit. We only ask what you need.')}</p>
            <div className="grid gap-2">
              {OFFERS.map((o) => {
                const Icon = o.icon;
                const on = (form.offers || []).includes(o.id);
                return (
                  <button key={o.id} type="button" aria-pressed={on} onClick={() => toggleOffer(o.id)}
                    className={`w-full text-start rounded-2xl border-2 px-4 py-3 min-h-[56px] flex gap-3 items-center transition-colors ${
                      on ? 'border-[var(--brand-primary)] bg-[rgb(var(--brand-primary-rgb)/0.05)]' : 'border-gray-200 bg-white hover:border-[var(--gold)]'}`}
                    data-testid={`wizard-offer-${o.id}`}>
                    <span className={`w-10 h-10 rounded-xl grid place-content-center shrink-0 ${on ? 'bg-[var(--brand-primary)] text-white' : 'bg-gray-100 text-gray-700'}`}>
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold text-sm text-gray-900">{t(`wizard.offer_${o.id}`, o.label)}</span>
                      <span className="block text-xs text-gray-500 mt-0.5">{t(`wizard.offer_${o.id}_hint`, o.hint)}</span>
                    </span>
                    <span className={`w-6 h-6 rounded-md border-2 grid place-content-center shrink-0 ${on ? 'bg-[var(--brand-primary)] border-[var(--brand-primary)] text-white' : 'border-gray-300'}`} aria-hidden="true">
                      {on && <Check size={14} />}
                    </span>
                  </button>
                );
              })}
            </div>
            {(form.offers || []).length > 1 && (
              <p className="text-xs text-gray-600 mt-2" data-testid="wizard-offers-more">
                {(() => {
                  const ticked = OFFERS.filter((o) => form.offers.includes(o.id)).map((o) => t(`wizard.offer_${o.id}_noun`, o.noun));
                  return t('wizard.offersMore', { first: ticked[0], rest: ticked.slice(1).join(', '), defaultValue: 'We set up {{first}} first. After you publish, add {{rest}} in one tap.' });
                })()}
              </p>
            )}
          </fieldset>
        )}

        {/* --- Screen 1, continued: overview (title + category) --- */}
        {step === 1 && !findFirst && (
          <div className="space-y-4">
            {askLogo && (firstBusiness || bizLogo) && (
              <div className="rounded-xl border bg-white p-4 flex items-start gap-4" style={{ borderColor: 'var(--brand-border)' }} data-testid="wizard-business">
                {bizLogo && <label className="shrink-0 cursor-pointer" aria-label={t('wizard.logoPick', 'Choose a logo')}>
                  <input type="file" accept="image/*" className="hidden" onChange={pickLogo} data-testid="wizard-logo-input" />
                  <span className="h-20 w-20 rounded-xl border-2 border-dashed inline-flex items-center justify-center overflow-hidden"
                    style={{ borderColor: 'var(--brand-border)', background: 'var(--surface-muted, #f9fafb)' }}>
                    {bizLogo
                      ? <img src={bizLogo} alt="" className="h-full w-full object-cover" data-testid="wizard-logo-preview" />
                      : logoUploading
                        ? <Loader2 className="animate-spin" size={18} style={{ color: 'var(--brand-muted)' }} />
                        : <span className="text-xs text-center px-2" style={{ color: 'var(--brand-muted)' }}>{t('wizard.logoAdd', 'Add logo')}</span>}
                  </span>
                </label>}
                <div className="flex-1 min-w-0">
                  {firstBusiness && (
                    <>
                      <label className="text-sm font-semibold text-gray-700">{t('wizard.businessName', 'Business name')}</label>
                      <input value={bizName} onChange={(e) => setBizName(e.target.value)} dir="auto"
                        placeholder={t('wizard.businessNamePlaceholder', 'e.g. Cohen Cleaning')}
                        className="w-full mt-1 px-3 py-2 rounded-lg border bg-white border-gray-300 focus:outline-none focus:border-[var(--brand-primary)] text-sm"
                        data-testid="wizard-business-name" />
                    </>
                  )}
                </div>
              </div>
            )}
            <div>
              <label className="text-sm font-semibold text-gray-700">{t('wizard.title', 'Title')}</label>
              <input value={form.title} onChange={(e) => set({ title: e.target.value })}
                placeholder={form.gig_type === 'store'
                  ? t('wizard.titlePhStore', 'e.g. Modern furniture, Tel Aviv showroom')
                  : t('wizard.titlePh', 'e.g. Deep apartment cleaning')}
                className="w-full mt-1 px-3 py-2 rounded-lg border bg-white border-gray-300 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 text-sm" data-testid="wizard-title" />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700">{t('wizard.category', 'Category')}</label>
              {/* Grouped (spec N2). Same testids as the flat grid it
                  replaced — `wizard-cat-<slug>` — so nothing that
                  referenced them needs to change. */}
              {/* Two dropdowns (Tzvi, 20 Nov 2026): the category, then its subcategory, which is what
                  /businesses sorts its rows and chips by. Same SUBCATEGORIES list the filter reads. */}
              <CategoryDropdowns
                categories={categories}
                value={form.category}
                onChange={(slug) => {
                  set({ category: slug, subcategory: '' });
                  // Nothing ticked yet: tick what this category usually does, which they can change above.
                  if (!(form.offers || []).length && OFFER_BY_CATEGORY[slug]) toggleOffer(OFFER_BY_CATEGORY[slug]);
                }}
                sub={form.subcategory}
                subs={(SUBCATEGORIES[form.category] || []).map((s) => ({ slug: s.slug, label: subcategoryLabel(s, t) }))}
                onSubChange={(slug) => {
                  set({ subcategory: slug });
                  if (!(form.offers || []).length && OFFER_BY_SUBCATEGORY[slug]) toggleOffer(OFFER_BY_SUBCATEGORY[slug]);
                }}
                subLabel={t('services.specificType', 'Specific type')}
                testidPrefix="wizard-cat"
              />
            </div>
          </div>
        )}

        {/* --- Screen 2: description, then the services or products --- */}
        {step === 2 && (
          <div className="space-y-4">
            <textarea value={form.description} onChange={(e) => set({ description: e.target.value })} rows={8}
              placeholder={t('wizard.descriptionPh', 'Describe what you offer, who it is for, and what is included…')}
              className="w-full px-3 py-2 rounded-lg border bg-white border-gray-300 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 text-sm" data-testid="wizard-description" />
            <p className="text-xs text-gray-500">{t('wizard.descriptionHint', 'At least 10 characters. It is translated automatically, so write it once, in either language.')}</p>
          </div>
        )}

        {/* --- Screen 2, continued: products or services --- */}
        {step === 2 && form.gig_type === 'store' && (
          <StoreProductsStep
            products={form.products}
            onUpdate={updateProduct}
            onAdd={addProduct}
            onRemove={removeProduct}
            onDuplicate={duplicateProduct}
            onPhotosAsProducts={addProductsFromPhotos}
            onExtract={extractProducts}
            bulkPhotos={bulkPhotos}
            extracting={extracting}
            productImageInputRef={productImageInputRef}
            onUploadImage={uploadProductImage}
            onRemoveImage={removeProductImage}
          />
        )}
        {step === 2 && form.gig_type !== 'store' && (
          <div className="mb-4">
            <QuickProductAdd onPhotos={null} onExtract={extractProducts} bulkPhotos={false} extracting={extracting} testid="wizard-services" />
          </div>
        )}
        {step === 2 && form.gig_type !== 'store' && (
          <TiersStep
            gigType={form.gig_type}
            category={form.category}
            tiers={form.tiers}
            onUpdate={updateTier}
            onAdd={addTier}
            onRemove={removeTier}
            onUploadImages={uploadTierImages}
            onRemoveImage={removeTierImage}
            enableDateBooking={form.enable_date_booking}
            onToggleDateBooking={() => set({ enable_date_booking: !form.enable_date_booking })}
          />
        )}

        {/* --- Step 5 (appointment only): Weekly hours --- */}
        {/* Questions are no longer asked here (Tzvi, 10 Nov 2026: fewer things
            per screen); "Add common questions" waits on the dashboard checklist. */}

        {isAppointment && step === 3 && (
          <AvailabilityStep
            weekly={form.weekly_availability}
            slotDuration={form.slot_duration_minutes}
            onToggleDay={toggleDayOpen}
            onUpdateWindow={updateWindow}
            onSlotDurationChange={(v) => set({ slot_duration_minutes: v })}
          />
        )}

        {/* --- Contact step --- */}
        {step === contactStep && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-gray-700">
                {form.gig_type === 'store' ? t('wizard.reachStore', 'How should buyers reach you?') : t('wizard.reachService', 'How should clients book?')}
              </label>
              {/* Provider's contact preference. Both paths are fully
                  supported for services — unlike rentals, where WhatsApp is
                  currently the only primary CTA pending Meta approval. */}
              <div className="mt-2 flex gap-2">
                {[
                  {
                    v: 'whatsapp',
                    label: form.gig_type === 'store' ? t('wizard.modeWaStore', 'Message on WhatsApp') : t('wizard.modeWa', 'Book on WhatsApp'),
                    hint: t('services.contactHintWhatsApp', 'Customers open a WhatsApp chat with you directly.'),
                  },
                  {
                    v: 'in_platform',
                    label: form.gig_type === 'store' ? t('wizard.modeSiteStore', 'Message on MyIsraelRental') : t('wizard.modeSite', 'Book on MyIsraelRental'),
                    hint: t('services.contactHintInPlatform', 'Requests arrive in your MyIsraelRental inbox - no phone number shared.'),
                  },
                ].map((o) => (
                  <button key={o.v} type="button" onClick={() => set({ booking_mode: o.v })}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-semibold border text-start ${
                      form.booking_mode === o.v ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'bg-white text-gray-700 border-gray-200 hover:border-[var(--brand-primary)]'
                    }`} data-testid={`wizard-booking-${o.v}`}>
                    <span className="block">{o.label}</span>
                    <span className={`block text-[11px] font-normal mt-0.5 leading-snug ${
                      form.booking_mode === o.v ? 'text-[rgb(var(--gold-rgb)/<alpha-value>)]/80' : 'text-gray-500'
                    }`}>{o.hint}</span>
                  </button>
                ))}
              </div>
            </div>
            {form.booking_mode === 'whatsapp' && (
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  {t('services.whatsappNumberLabel', 'WhatsApp number')}
                </label>
                <div className="mt-1">
                  <PhoneInput
                    value={form.whatsapp}
                    onChange={(v) => set({ whatsapp: v })}
                    error={(form.whatsapp || '').trim() && !hasValidWhatsApp(form.whatsapp)
                      ? t('services.whatsappInvalid', 'Enter a valid WhatsApp number.')
                      : ''}
                    hint={hasValidWhatsApp(form.whatsapp)
                      ? t('services.whatsappResolved', {
                          defaultValue: 'Customers will message you at +{{number}}',
                          number: normalizeWhatsAppNumber(form.whatsapp),
                        })
                      : ''}
                    testid="wizard-whatsapp"
                  />
                </div>

                {/* Typing a number into a field labelled WhatsApp is the
                    confirmation. A separate "yes, it has WhatsApp" tick-box
                    asked the same thing twice (Tzvi, 22 Sep 2026); it is
                    set from the number on submit. */}
              </div>
            )}

            <div>
              <label className="text-sm font-semibold text-gray-700">
                {t('services.contactEmailLabel', 'Contact email (optional)')}
              </label>
              <input
                type="email"
                value={form.contact_email}
                onChange={(e) => set({ contact_email: e.target.value })}
                placeholder={t('services.contactEmailPh', 'you@example.com')}
                className="w-full mt-1 px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: 'var(--brand-border)' }}
                data-testid="wizard-contact-email"
              />
              <p className="mt-1 text-xs" style={{ color: 'var(--brand-muted)' }}>
                {t(
                  'services.contactEmailHint',
                  'Shown on your listing so customers can email you. Your account email is never shown.',
                )}
              </p>
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700">{t('wizard.area', 'Service area')} <span className="text-red-500">*</span></label>
              <input value={form.area} onChange={(e) => set({ area: e.target.value })}
                placeholder={t('wizard.areaPh', 'Tel Aviv, Jerusalem, Haifa…')} list="services-city-suggestions"
                className={`w-full mt-1 px-3 py-2 rounded-lg border text-sm focus:outline-none focus:border-[var(--brand-primary)] ${
                  (form.area || '').trim() ? 'border-gray-200' : 'border-gray-300'
                }`} data-testid="wizard-area" />
              <datalist id="services-city-suggestions">
                {locations.map((l) => (<option key={l.slug} value={l.label} />))}
              </datalist>
              <p className="text-[11px] text-gray-500 mt-1 leading-snug">
                {t('wizard.areaHint', 'Pick a city so people nearby can find you with')} <span className="font-semibold">{t('sweep.showNearby', 'Show nearby')}</span>.
              </p>
            </div>
          </div>
        )}

        {/* The plan step used to live here — "which plan starts after the
            free month", with a PlanPicker and a PayPal handoff. Listing is
            free now, so the wizard ends at the contact step. Removed rather
            than hidden: a disabled step still has to be walked past, and
            the whole point is that a provider never sees a price. */}

        {step === 1 && findFirst ? (
          <div className="mt-8 flex justify-end">
            <button type="button" onClick={() => setFindFirst(false)}
              className="px-6 py-2.5 min-h-[44px] rounded-full text-sm font-semibold flex items-center gap-1 border-2"
              style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }} data-testid="wizard-find-skip">
              {t('wizard.noSite', 'No website? Fill it in yourself')} <ArrowRight size={14} className="rtl:rotate-180" />
            </button>
          </div>
        ) : (
        <div className="flex flex-col items-end mt-8 gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button type="button" disabled={step === 1} onClick={() => setStep((s) => s - 1)}
            className="px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold text-gray-600 disabled:opacity-30 flex items-center gap-1 self-start sm:self-auto" data-testid="wizard-back">
            <ArrowLeft size={14} className="rtl:rotate-180" /> {t('wizard.back', 'Back')}
          </button>
          <div className="flex flex-col items-end gap-1">
            {step < totalSteps ? (
              <button type="button" disabled={!canNext()} onClick={() => setStep((s) => s + 1)}
                className="px-6 py-2.5 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-40 flex items-center gap-1" style={{ background: 'var(--action, #000)', color: 'var(--action-ink, #fff)' }} data-testid="wizard-next">
                {t('wizard.next', 'Next')} <ArrowRight size={14} className="rtl:rotate-180" />
              </button>
            ) : (
              <button type="button" disabled={!canNext() || saving} onClick={submit}
                className="px-6 py-2.5 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-40 flex items-center gap-1" style={{ background: 'var(--action, #000)', color: 'var(--action-ink, #fff)' }} data-testid="wizard-publish">
                {saving ? (
                  <>
                    <Loader2 className="animate-spin" size={14} />
                    <span>{t('wizard.publishing', 'Publishing…')}</span>
                  </>
                ) : (
                  <>{t('wizard.publish', 'Publish')} <ArrowRight size={14} className="rtl:rotate-180" /></>
                )}
              </button>
            )}
            {!canNext() && nextBlockReason() && (
              <p className="text-xs text-gray-500 max-w-xs text-end" data-testid="wizard-next-blocked-reason">
                {nextBlockReason()}
              </p>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

// ---------- Step 4A — Store products ----------
const StoreProductsStep = ({ products, onUpdate, onAdd, onRemove, onDuplicate, onPhotosAsProducts, onExtract, bulkPhotos, extracting, productImageInputRef, onUploadImage, onRemoveImage }) => {
  const { t } = useTranslation();

  return (
  <div className="space-y-4" data-testid="wizard-products-step">
    <div className="rounded-xl bg-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/8 border border-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 p-3 text-xs text-[var(--brand-primary)] leading-snug">
      {t('wizard.productsIntro', 'Add each product you sell as its own row, with photos, a price and a short description. Customers browse them and message you to buy.')}
    </div>

    {/* THE QUICK WAYS IN, above the rows because a business with ten
        things to sell gives up before it reaches the second row. */}
    <QuickProductAdd onPhotos={onPhotosAsProducts} onExtract={onExtract}
      bulkPhotos={bulkPhotos} extracting={extracting} />
    {products.map((p, i) => (
      <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3" data-testid={`wizard-product-${i}`}>
        <div className="flex gap-3">
          {/* Product photos — a strip, not a slot. The single slot this
              replaces is why a seller listed the same box twice just to
              show a second picture of it. */}
          <div className="flex-shrink-0">
            <input
              ref={(el) => { productImageInputRef.current[i] = el; }}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => { onUploadImage(i, e.target.files); e.target.value = ''; }}
              data-testid={`wizard-product-image-input-${i}`}
            />
            {/* One column of photos on a phone, two from sm up: two columns
                left the name and price boxes too narrow to type in at 375. */}
            <div className="flex flex-wrap gap-1.5 w-20 sm:w-[10.5rem]">
              {productPhotos(p).map((url) => (
                <div key={url} className="relative w-20 h-20 rounded-lg overflow-hidden group">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => onRemoveImage(i, url)}
                    className="absolute top-0.5 end-0.5 w-5 h-5 rounded-full bg-black/60 text-white text-xs leading-none flex items-center justify-center"
                    aria-label={t('wizard.removePhoto', 'Remove photo')}
                    data-testid={`wizard-product-image-remove-${i}`}
                  >
                    ×
                  </button>
                </div>
              ))}
              {productPhotos(p).length < 6 && (
                <button
                  type="button"
                  onClick={() => productImageInputRef.current[i]?.click()}
                  /* Red while empty: a photo is required to continue, and a
                     neutral grey tile reads as optional. */
                  className={`w-20 h-20 rounded-lg border-2 border-dashed flex items-center justify-center transition-colors ${
                    productPhotos(p).length === 0
                      ? 'border-red-300 bg-red-50/40 hover:bg-red-50'
                      : 'border-gray-300 hover:border-[var(--brand-primary)]'
                  }`}
                  title={productPhotos(p).length === 0 ? t('sweep.addAPhoto', 'Add a photo of this service') : undefined}
                  data-testid={`wizard-product-image-btn-${i}`}
                >
                  <ImagePlus size={20} className={productPhotos(p).length === 0 ? 'text-red-500' : 'text-gray-400'} />
                </button>
              )}
            </div>
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <input value={p.name} onChange={(e) => onUpdate(i, { name: e.target.value })}
              onBlur={() => { const sp = splitNamePrice(p); if (sp) onUpdate(i, sp); }}
              placeholder={t('wizard.productNamePh', 'Name, e.g. Oak table')}
              className="w-full px-3 py-2 rounded-lg border bg-white border-gray-300 text-sm font-semibold focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 placeholder:text-gray-400 placeholder:font-normal"
              data-testid={`wizard-product-name-${i}`} />
            <PriceKindPicker value={p.price_kind} onChange={(k) => onUpdate(i, { price_kind: k })} testid={`wizard-product-kind-${i}`} />
            <div className="flex gap-2 items-stretch">
              {p.price_kind !== 'quote' && (<>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 font-semibold text-sm">
                  {p.currency === 'USD' ? '$' : '₪'}
                </span>
                <select value={p.currency} onChange={(e) => onUpdate(i, { currency: e.target.value })}
                  className="appearance-none pl-7 pr-6 py-2 rounded-lg border border-gray-200 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/30"
                  data-testid={`wizard-product-currency-${i}`}>
                  <option value="ILS">ILS</option>
                  <option value="USD">USD</option>
                </select>
                <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-gray-400 text-xs">▾</span>
              </div>
              <input type="number" value={p.price} onChange={(e) => onUpdate(i, { price: e.target.value })}
                placeholder={p.price_kind === 'from' ? t('priceKind.startsAt', 'Starts at') : t("sweep.price", "Price")} className="flex-1 min-w-0 px-3 py-2 rounded-lg border bg-white border-gray-300 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 text-sm"
                data-testid={`wizard-product-price-${i}`} />
              {p.price_kind === 'from' && (
                <input type="number" value={p.price_to || ''} onChange={(e) => onUpdate(i, { price_to: e.target.value })}
                  placeholder={t('priceKind.upTo', 'Up to (optional)')} aria-label={t('priceKind.upTo', 'Up to (optional)')}
                  className="w-28 min-w-0 px-3 py-2 rounded-lg border bg-white border-gray-300 text-sm" data-testid={`wizard-product-price-to-${i}`} />
              )}
              </>)}
              {p.price_kind === 'quote' && <span className="flex-1" />}
              {/* Ten of these differ by two fields. */}
              <button type="button" onClick={() => onDuplicate(i)} className="px-2 text-gray-400 hover:text-[var(--brand-primary)]"
                title={t('wizard.duplicate', 'Make a copy of this one')}
                aria-label={t('wizard.duplicate', 'Make a copy of this one')}
                data-testid={`wizard-product-duplicate-${i}`}>
                <Copy size={14} />
              </button>
              {products.length > 1 && (
                <button type="button" onClick={() => onRemove(i)} className="px-2 text-red-500" data-testid={`wizard-product-remove-${i}`}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
        <textarea value={p.description} onChange={(e) => onUpdate(i, { description: e.target.value })} rows={2}
          placeholder={t('wizard.productDescPh', 'Short description (optional): size, materials, colours…')}
          className="w-full px-3 py-2 rounded-lg border bg-white border-gray-300 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 text-sm" />
        <SizeFields option={p} onChange={(patch) => onUpdate(i, patch)} testid={`wizard-product-size-${i}`} />
        {/* The sizes read from their shop, to check before saving (16 Nov 2026); the dashboard's same editor. */}
        <ProductExtras option={p} i={i} onChange={(patch) => onUpdate(i, patch)} />
      </div>
    ))}
    <button type="button" onClick={onAdd} className="text-sm font-semibold text-[var(--brand-primary)] flex items-center gap-1" data-testid="wizard-product-add">
      <Plus size={14} /> {t('wizard.addProduct', 'Add another product')}
    </button>
  </div>
  );
};

// ---------- Step 4B — Deliverable + Appointment tiers ----------
const TiersStep = ({ gigType, category, tiers, onUpdate, onAdd, onRemove, onUploadImages, onRemoveImage, enableDateBooking, onToggleDateBooking }) => {
  const { t } = useTranslation();
  const isAppt = gigType === 'appointment';
  // Trades whose "packages" are really named runs at a fixed price.
  const isDriving = category === 'transportation' || category === 'moving-relocation';
  const fileInputsRef = React.useRef({});
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/8 border border-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 p-3 text-xs text-[var(--brand-primary)] leading-snug">
        {isAppt
          ? t('wizard.tiersIntroAppt', 'List each service people can book. A barber might add Haircut (30 min · ₪60), Beard trim (15 min · ₪30) and Full grooming (45 min · ₪90). The length is what builds your booking times.')
          : isDriving
            // A driver reading "Basic / Premium" has to translate it into
            // their own trade before they can start. A fixed-price run is
            // already exactly what a tier is, so say so and they fill the
            // step in as fast as they would answer the phone.
            ? t('wizard.tiersIntroDriving', 'List each run at its fixed price. A driver might add Ben Gurion to Jerusalem (₪350), Jerusalem to the Dead Sea (₪600) and By the hour (₪180). These are what people search for.')
            : t('wizard.tiersIntro', 'List each service or package as its own option. A designer might add Basic (3 samples · 3 days · ₪250) and Premium (5 samples · 5 days · ₪450).')}
      </div>
      {/* Fares are quoted per vehicle here and per person elsewhere, and
          the gap is found at the kerb. Offered, never assumed: a minibus
          operator who really does price per seat just leaves it. */}
      {isDriving && (
        <p className="text-[11px] px-1" style={{ color: 'var(--brand-muted)' }}>
          {t('wizard.perVehicleHint', 'If a price is for the whole vehicle rather than per person, say so under “What is included”. It saves an argument at the kerb.')}
        </p>
      )}
      {tiers.map((tt, i) => {
        const missingName = !tt.name.trim();
        const missingPrice = !(parseFloat(tt.price) > 0);
        // A photo is now required to leave this step. It was optional, and
        // the prompt for it was grey italic text under a small text link —
        // easy to read as a note rather than something to act on.
        const missingPhoto = !(tt.images || []).length;
        return (
        <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-2" data-testid={`wizard-tier-${i}`}>
          <div className="flex items-end justify-between gap-2">
            <div className="flex-1">
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                {isAppt ? t('wizard.serviceName', 'Service name') : t('wizard.tierName', 'Service or package name')} <span className="text-red-500">*</span>
              </label>
              <input value={tt.name} onChange={(e) => onUpdate(i, { name: e.target.value })}
                onBlur={() => { const sp = splitNamePrice(tt); if (sp) onUpdate(i, sp); }}
                placeholder={i === 0
                  ? (isAppt
                    ? t('wizard.serviceNamePhAppt', 'e.g. Haircut')
                    : isDriving
                      ? t('wizard.serviceNamePhDriving', 'e.g. Ben Gurion to Jerusalem')
                      : t('wizard.serviceNamePh', 'e.g. Basic package'))
                  : t('wizard.serviceName', 'Service name')}
                className={`w-full px-3 py-2 rounded-lg border text-sm font-semibold placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/30 ${
                  missingName ? 'border-red-200 bg-red-50/30' : 'border-gray-200 bg-white'
                }`}
                data-testid={`wizard-tier-name-${i}`} />
            </div>
            {tiers.length > 1 && (
              <button type="button" onClick={() => onRemove(i)} className="text-red-500 p-2 mb-0.5" data-testid={`wizard-tier-remove-${i}`}>
                <Trash2 size={14} />
              </button>
            )}
          </div>
          {/* flex-wrap, and the price keeps a floor width: at 375px the
              currency select + price + "Days to complete" did not fit on one
              line and the days field was clipped off the right edge of the
              card. Wrapping puts it on its own line on a phone and leaves
              the desktop layout unchanged. */}
          <div className="flex flex-wrap gap-2 items-stretch">
            <div className="relative shrink-0">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 font-semibold text-sm">
                {tt.currency === 'USD' ? '$' : '₪'}
              </span>
              <select value={tt.currency} onChange={(e) => onUpdate(i, { currency: e.target.value })}
                className="appearance-none pl-7 pr-6 py-2 rounded-lg border border-gray-200 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/30"
                data-testid={`wizard-tier-currency-${i}`}>
                <option value="ILS">ILS</option>
                <option value="USD">USD</option>
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-gray-400 text-xs">▾</span>
            </div>
            <input type="number" value={tt.price} onChange={(e) => onUpdate(i, { price: e.target.value })}
              placeholder={t("sweep.price", "Price")}
              className={`flex-1 min-w-[5.5rem] px-3 py-2 rounded-lg border text-sm ${missingPrice ? 'border-red-200 bg-red-50/30' : 'border-gray-200'}`}
              data-testid={`wizard-tier-price-${i}`} />
            {isAppt ? (
              <div className="relative shrink-0">
                <input type="number" min="5" step="5" value={tt.duration_minutes}
                  onChange={(e) => onUpdate(i, { duration_minutes: e.target.value })}
                  placeholder={t("sweep.duration", "Duration")}
                  className="w-28 pl-3 pr-8 py-2 rounded-lg border bg-white border-gray-300 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 text-sm"
                  data-testid={`wizard-tier-duration-${i}`} />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-gray-500">{t('wizard.min', 'min')}</span>
              </div>
            ) : (
              <input type="number" min="0" value={tt.delivery_days}
                onChange={(e) => onUpdate(i, { delivery_days: e.target.value })}
                placeholder={t('sweep.daysToComplete', 'Days to complete')}
                title={t('wizard.daysTitle', 'Turnaround in days. Leave blank for on-the-spot services.')}
                className="w-44 shrink-0 px-3 py-2 rounded-lg border bg-white border-gray-300 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 text-sm"
                data-testid={`wizard-tier-days-${i}`} />
            )}
          </div>
          {i === 0 && (
            <p className="text-[11px] text-gray-500 leading-snug">
              {isAppt ? (
                <><span className="font-semibold">{t('sweep.duration', 'Duration')}</span> {t('wizard.durationHint', 'is how long this service takes. It builds your booking times.')}</>
              ) : (
                <><span className="font-semibold">{t('sweep.daysToComplete', 'Days to complete')}</span> {t('wizard.daysHint', 'is the turnaround time. Leave blank for on-the-spot services.')}</>
              )}
            </p>
          )}
          <textarea value={tt.description} onChange={(e) => onUpdate(i, { description: e.target.value })} rows={2}
            placeholder={t('wizard.includedPh', 'What is included (optional)')} className="w-full px-3 py-2 rounded-lg border bg-white border-gray-300 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[rgb(var(--brand-primary-rgb)/<alpha-value>)]/20 text-sm" />

          {/* Per-tier photo uploader — lets a provider give each option
              its own visual identity (e.g. "Jerusalem tour" vs. "Tel Aviv
              tour" photos). Max 6 per option; falls back to the gig-wide
              gallery on the public page when a tier has no images. */}
          <div className="pt-1">
            {/* The shape hint. Businesses upload flyers; a portrait flyer
                is shown whole (never cropped) but small, between two soft
                bars, and one owner asked why his did not fill the page.
                Say what fills it, once, where the file is chosen. */}
            <p className="text-[11px] mb-1" style={{ color: 'var(--brand-muted)' }}>
              {t('sweep.photoShapeHint', 'Landscape photos fill the page best (16:9, about 1600 × 900). A portrait flyer is shown whole, but smaller.')}
            </p>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[11px] font-semibold text-gray-600">
                {t('sweep.tierPhotos', 'Photos of this service')}{' '}
                <span className={missingPhoto ? 'text-red-600 font-semibold' : 'text-gray-400 font-normal'}>
                  {missingPhoto
                    ? t('sweep.photoRequiredTag', '(required)')
                    : t('sweep.photoMax', '(max 6)')}
                </span>
              </p>
              {(tt.images || []).length < 6 && (
                <>
                  <input
                    ref={(el) => { fileInputsRef.current[i] = el; }}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => { onUploadImages(i, e.target.files); e.target.value = ''; }}
                    data-testid={`wizard-tier-images-input-${i}`}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputsRef.current[i]?.click()}
                    className="text-[11px] font-semibold text-[var(--brand-primary)] flex items-center gap-0.5 hover:underline"
                    data-testid={`wizard-tier-images-add-${i}`}
                  >
                    <Plus size={11} /> {t('sweep.addPhotos', 'Add photos')}
                  </button>
                </>
              )}
            </div>
            {(tt.images || []).length > 0 ? (
              <div className="grid grid-cols-6 gap-1.5">
                {tt.images.map((u, k) => (
                  <div key={u} className="relative aspect-square rounded-md bg-gray-100 group overflow-hidden" data-testid={`wizard-tier-image-${i}-${k}`}>
                    <div className="absolute inset-0" style={{ backgroundImage: `url(${u})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                    <button
                      type="button"
                      onClick={() => onRemoveImage(i, u)}
                      className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      data-testid={`wizard-tier-image-remove-${i}-${k}`}
                    >
                      <X size={9} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              /* A dashed target the whole width of the card, rather than a
                 line of grey italic prose. The same tap it always was, but
                 it now looks like something to do. */
              <button
                type="button"
                onClick={() => fileInputsRef.current[i]?.click()}
                className="w-full rounded-lg border-2 border-dashed border-red-300 bg-red-50/40 py-3 px-3 flex flex-col items-center gap-0.5 text-center hover:bg-red-50 transition-colors"
                data-testid={`wizard-tier-images-empty-${i}`}
              >
                <ImagePlus size={16} className="text-red-500" />
                <span className="text-xs font-semibold text-red-700">
                  {t('sweep.addAPhoto', 'Add a photo of this service')}
                </span>
                <span className="text-[11px] text-red-600/80 leading-snug">
                  {t('sweep.photoWhy', 'Listings with a photo get far more enquiries.')}
                </span>
              </button>
            )}
          </div>
          {(missingName || missingPrice) && (
            <p className="text-[11px] text-red-600 leading-snug flex items-center gap-1" data-testid={`wizard-tier-hint-${i}`}>
              <span className="inline-block w-1 h-1 rounded-full bg-red-500" />
              {missingName && missingPrice
                ? t('wizard.tierNeedBoth', 'Add a service name and a price above to continue.')
                : missingName
                  ? t('wizard.tierNeedName', 'Give this service a name (e.g. Haircut, Deep clean).')
                  : t('wizard.tierNeedPrice', 'Add a price greater than 0.')}
            </p>
          )}
        </div>
      );})}
      <button type="button" onClick={onAdd} className="text-sm font-semibold text-[var(--brand-primary)] flex items-center gap-1" data-testid="wizard-tier-add">
        <Plus size={14} /> {t('wizard.addTier', 'Add another service')}
      </button>
      {gigType === 'deliverable' && (
        <label className="flex items-start gap-3 p-3 rounded-xl border border-gray-200 bg-white cursor-pointer" data-testid="wizard-date-booking-toggle">
          <input type="checkbox" checked={!!enableDateBooking} onChange={onToggleDateBooking} className="mt-1" />
          <div>
            <div className="text-sm font-semibold text-gray-900">{t('wizard.dateBooking', 'Let customers pick a service date')}</div>
            <div className="text-xs text-gray-600 mt-0.5">
              {t('wizard.dateBookingHint', 'Best for cleaners, movers, plumbers, or anyone whose customer needs to fix the day the work happens. If off, customers describe what they need in a message.')}
            </div>
          </div>
        </label>
      )}
    </div>
  );
};

export default CreateGig;
