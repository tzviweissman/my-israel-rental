/**
 * Dashboard → Orders (docs/orders-and-delivery-spec.md, phase 1: O1 + O2).
 *
 * The Google Sheet a shop passes around, replaced by something faster to
 * type into. Everything here is built around one sentence from the spec:
 *
 *   "A purpose-built tool only wins if it is at least as fast to enter one
 *    order into as typing a row in Sheets, on day one, with zero setup."
 *
 * So: no catalogue, no menu, no configuration. The first order can be
 * entered ninety seconds after opening the tab. Three ways in, fastest
 * first — paste the customer's WhatsApp message and let the form fill
 * itself; type three letters of a returning customer's name; or a blank
 * form with big targets and a needed-by that defaults to something
 * sensible.
 *
 * Designed for 375px first. A baker enters an order one-handed, holding a
 * tray, on a phone. Everything the owner taps is at least 44px tall.
 *
 * The day board, the shared staff link and print (O3) are the next phase;
 * this list is deliberately just "today / this week / all open / done",
 * grouped by day, soonest first, with the status pills that double as
 * counters (the BookingsTab pattern).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { PageLoading, LoadFailed } from '../common/LoadState';
import { apiErrorMessage } from '../../utils/apiError';
import { toast } from 'sonner';
import {
  Plus, Loader2, ClipboardPaste, Store as StoreIcon, Bike, X, Sparkles, ClipboardList,
  LayoutList, Table2, Printer, Download, Upload, Link2, Copy, Check, RotateCcw, Pencil, Trash2, Repeat, Pause, Play, ListPlus, ChevronDown, ChevronUp, Search,
} from 'lucide-react';
import { phoneError } from '../../utils/phoneValidation';
import { money } from '../../utils/currency';
import { pastCutoff } from '../../utils/orderCutoffs';
import OrderCard, { STATUS_ORDER, OPEN, NEXT, pillStyle, notesWithoutCode } from './OrderCard';
import SendToSupplierDialog from './SendToSupplierDialog';
import { uploadOneFile } from '../../utils/fastUpload';
import MoreMenu from './MoreMenu';
import CustomFieldsEditor from './CustomFieldsEditor';
// Walk-in sales (backend counter_sales.py).
import CounterSale from './CounterSale';
// The kitchen's prep list and the delivery route (backend prep_route.py).
import { DeliveryRoute, PrepList } from './PrepAndRoute';
import BasketReminderSwitch from './BasketReminderSwitch';
import PauseOrders from './PauseOrders';
import RestockWaiting from './RestockWaiting';
import TableOrdering from './TableOrdering';


const pad = (n) => String(n).padStart(2, '0');
const localDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Next sensible slot: tomorrow at 10:00, skipping Shabbat. Not "now" —
 * the spec is explicit that food businesses live by this field and
 * "now" is never the answer. If today is Friday the default lands on
 * Sunday, which is what the customer meant.
 */
const defaultNeededBy = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 6) d.setDate(d.getDate() + 1);
  return { date: localDate(d), time: '10:00' };
};

const splitNeededBy = (s) => {
  if (!s) return { date: '', time: '' };
  const [date, time] = s.split('T');
  return { date, time: time || '' };
};
const joinNeededBy = (date, time) => (time ? `${date}T${time}` : date);

/** The query for each range tab; also what Print and Export use, so
 * what you print is what you were looking at. */
/** The coming Friday (today, if it is Friday). Spec O8: "a Shabbat
 * view - everything due Friday, in delivery order, one screen". */
const nextFriday = () => {
  const d = new Date();
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  return localDate(d);
};

export { pastCutoff };

const rangeParams = (range) => {
  const today = localDate(new Date());
  if (range === 'today') return { from: today, to: today };
  if (range === 'friday') { const f = nextFriday(); return { from: f, to: f }; }
  if (range === 'week') {
    const end = new Date(); end.setDate(end.getDate() + 6);
    return { from: today, to: localDate(end) };
  }
  if (range === 'open') return { status: 'open' };
  return { status: 'done' };
};

const EMPTY_FORM = () => ({
  customer_name: '',
  customer_phone: '',
  items: '',
  total: '',
  ...defaultNeededBy(),
  fulfilment: 'pickup',
  address: '',
  notes: '',
  source: 'manual',
});

const fromOrder = (o) => ({
  customer_name: o.customer_name || '',
  customer_phone: o.customer_phone || '',
  items: o.items || '',
  total: o.total == null ? '' : String(o.total),
  ...splitNeededBy(o.needed_by),
  fulfilment: o.fulfilment || 'pickup',
  address: o.address || '',
  notes: o.notes || '',
  source: o.source || 'manual',
});

export default function OrdersTab({ API, token, newOrders = 0, newByBusiness = null }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const auth = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  const [businesses, setBusinesses] = useState(null);
  const [supplyOrder, setSupplyOrder] = useState(null);
  // `?business=<id>` (the website help card's Pause orders, WebsiteHelp.jsx) opens that business,
  // not the one last picked here (dead-ends audit 29 Nov 2026: it paused the wrong shop).
  const askedBiz = useRef(new URLSearchParams(window.location.search).get('business') || '');
  const [bizId, setBizId] = useState(() => {
    if (askedBiz.current) return askedBiz.current;
    try { return localStorage.getItem('orders.business') || ''; } catch { return ''; }
  });
  const [range, setRange] = useState('today');        // today | week | open | done
  const [statusFilter, setStatusFilter] = useState('');
  const [bizRetry, setBizRetry] = useState(0);
  const [bizFailed, setBizFailed] = useState(false);
  const [ordersFailed, setOrdersFailed] = useState(false);
  // Search every order the store has (number, name, phone, email), any
  // date: replaces the range while there is something typed.
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const loadSeq = useRef(0);
  // New orders wait for an answer whatever day they are for, so with any
  // waiting the page opens on All open, on the business that has the most:
  // "Today" showed nothing while the Overview said 15 (6 Nov 2026). Only on
  // arrival; once someone picks a view or a business it stays theirs.
  const landed = useRef(false);
  useEffect(() => {
    const id = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);
  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(false);
  const [entryOpen, setEntryOpen] = useState(false);
  const [counterOpen, setCounterOpen] = useState(false);
  const [editing, setEditing] = useState(null);       // order being edited, or null
  const [busyId, setBusyId] = useState(null);
  // Cards are the board; the table is for the owner who wants the sheet
  // feel (spec O3). Remembered per browser.
  const [view, setView] = useState(() => {
    try { return localStorage.getItem('orders.view') === 'table' ? 'table' : 'cards'; } catch { return 'cards'; }
  });
  // `?panel=pause` opens Pause orders straight away (the website help card, WebsiteHelp.jsx, 29 Nov 2026)
  const [panel, setPanel] = useState(() => (new URLSearchParams(window.location.search).get('panel') === 'pause' ? 'pause' : null));   // 'staff' | 'import' | 'couriers' | null
  const [couriers, setCouriers] = useState([]);
  const [settings, setSettings] = useState({ cutoffs: [], pickup_windows: [], delivery_windows: [], delivery_fee: null, min_order: null, default_courier_user_id: null });
  const cutoffs = settings.cutoffs;
  const [standing, setStanding] = useState([]);

  const loadSettings = useCallback(async () => {
    if (!bizId) return;
    try {
      const [{ data: st }, { data: so }] = await Promise.all([
        axios.get(`${API}/marketplace/businesses/${bizId}/orders/settings`, auth),
        axios.get(`${API}/marketplace/businesses/${bizId}/standing-orders`, auth),
      ]);
      setSettings(st);
      setStanding(so || []);
    } catch { /* the board works without them */ }
  }, [API, auth, bizId]);
  useEffect(() => { if (businesses && businesses.some((b) => b.id === bizId)) loadSettings(); }, [loadSettings, businesses, bizId]);

  const loadCouriers = useCallback(async () => {
    if (!bizId) return;
    try {
      const { data } = await axios.get(`${API}/marketplace/businesses/${bizId}/couriers`, auth);
      setCouriers(data || []);
    } catch { setCouriers([]); }
  }, [API, auth, bizId]);
  useEffect(() => { if (businesses && businesses.some((b) => b.id === bizId)) loadCouriers(); }, [loadCouriers, businesses, bizId]);

  useEffect(() => {
    try { localStorage.setItem('orders.view', view); } catch { /* private mode */ }
  }, [view]);

  useEffect(() => {
    if (landed.current || !businesses || !newOrders) return;
    landed.current = true;
    setRange('open');
    const counts = newByBusiness || {};
    if (!counts[bizId] && !askedBiz.current) {
      const most = [...businesses].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0))[0];
      if (most && counts[most.id]) setBizId(most.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businesses, newOrders]);

  // ---- businesses -------------------------------------------------------
  useEffect(() => {
    let alive = true;
    axios.get(`${API}/marketplace/my-workplaces`, { ...auth, params: { perm: 'orders' } })
      .then(({ data }) => {
        if (!alive) return;
        const active = (data || []).filter((b) => b.active);
        setBusinesses(active);
        if (!active.find((b) => b.id === bizId) && active[0]) setBizId(active[0].id);
      })
      .catch(() => alive && setBizFailed(true));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API, token, bizRetry]);

  useEffect(() => {
    try { if (bizId) localStorage.setItem('orders.business', bizId); } catch { /* private mode */ }
  }, [bizId]);

  // ---- orders ------------------------------------------------------------
  const load = useCallback(async () => {
    // Only for a business in THIS account's list. The remembered id can
    // belong to whoever was signed in last on this browser, and asking
    // for their orders is a 403 (and a wrong "could not load" toast)
    // until the list arrives and the id is corrected.
    if (!bizId || !Array.isArray(businesses) || !businesses.some((b) => b.id === bizId)) return;
    setLoading(true);
    // A slow answer for what was on screen before must not replace the
    // answer for what is typed now.
    const seq = ++loadSeq.current;
    try {
      const params = query ? { q: query } : rangeParams(range);
      const { data } = await axios.get(`${API}/marketplace/businesses/${bizId}/orders`, { ...auth, params });
      if (seq !== loadSeq.current) return;
      setOrders(data.orders || []);
      setCounts(data.status_counts || {});
      setOrdersFailed(false);
    } catch (err) {
      if (seq === loadSeq.current) setOrdersFailed(true);
      toast.error(apiErrorMessage(err, t('orders.loadFailed', 'Could not load orders'), t));
    } finally {
      setLoading(false);
    }
  }, [API, auth, bizId, businesses, range, query, t]);

  useEffect(() => { load(); }, [load]);

  const visible = useMemo(
    () => (statusFilter ? orders.filter((o) => o.status === statusFilter) : orders),
    [orders, statusFilter],
  );

  // Grouped by day, in the order the server returned (soonest first).
  const groups = useMemo(() => {
    const map = new Map();
    for (const o of visible) {
      const day = (o.needed_by || '').slice(0, 10);
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(o);
    }
    return [...map.entries()];
  }, [visible]);

  const setStatus = async (order, status) => {
    setBusyId(order.id);
    try {
      const { data } = await axios.patch(`${API}/marketplace/orders/${order.id}/status`, { status }, auth);
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
      setCounts((c) => ({ ...c, [order.status]: Math.max(0, (c[order.status] || 0) - 1), [status]: (c[status] || 0) + 1 }));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
      if (err?.response?.status === 409) load();
    } finally {
      setBusyId(null);
    }
  };

  const assign = async (order, courierUserId) => {
    setBusyId(order.id);
    try {
      const { data } = await axios.patch(`${API}/marketplace/orders/${order.id}/assign`, { courier_user_id: courierUserId }, auth);
      setOrders((prev) => prev.map((o) => (o.id === data.order.id ? data.order : o)));
      if (courierUserId) toast.success(t('orders.assigned', 'Assigned - it is on their Deliveries tab'));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
    } finally {
      setBusyId(null);
    }
  };

  const setPayment = async (order, method) => {
    setBusyId(order.id);
    try {
      const { data } = await axios.patch(`${API}/marketplace/orders/${order.id}/payment`, { method, amount: method ? order.total : null }, auth);
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
    } finally {
      setBusyId(null);
    }
  };

  // A counter sale recorded by mistake (counter_sales.py puts stock back).
  const cancelSale = async (order) => {
    if (!window.confirm(t('counter.confirmCancel', 'Cancel this sale of {{total}}?', { total: money(order.total, order.currency) }))) return;
    setBusyId(order.id);
    try {
      const { data } = await axios.post(`${API}/marketplace/orders/${order.id}/cancel-sale`, null, auth);
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
    } finally {
      setBusyId(null);
    }
  };

  // A photo of the order being made, to the customer (orders.py send_making_photo).
  const sendMakingPhoto = async (order, file, note = '') => {
    setBusyId(order.id);
    try {
      const url = await uploadOneFile(file, API, token);
      const { data } = await axios.post(`${API}/marketplace/orders/${order.id}/making-photo`, { photo_url: url, note }, auth);
      setOrders((prev) => prev.map((o) => (o.id === data.id ? data : o)));
      toast.success(t('orders.makingPhotoSent', 'Photo added to the customer\'s order page'));
      return true;
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.courier.photoFailed', 'Could not upload the photo'), t));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const repeatWeekly = async (order) => {
    setBusyId(order.id);
    try {
      await axios.post(`${API}/marketplace/orders/${order.id}/repeat-weekly`, null, auth);
      toast.success(t('orders.repeatDone', 'Set to repeat every week - next week\'s is on the board'));
      await Promise.all([load(), loadSettings()]);
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
    } finally {
      setBusyId(null);
    }
  };

  const onSaved = (order, wasEdit) => {
    setEntryOpen(false);
    setEditing(null);
    if (wasEdit) {
      setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
    } else {
      // Reload rather than splice: the new order may fall outside the
      // range on screen, and the counters come from the server.
      load();
    }
    toast.success(wasEdit ? t('orders.updated', 'Order updated') : t('orders.saved', 'Order saved'));
  };

  // Spec O9: the export is always one tap away, because owners keep the
  // sheet open out of fear and this is what lets them close it.
  const exportCsv = async () => {
    try {
      const res = await axios.get(`${API}/marketplace/businesses/${bizId}/orders/export.csv`, {
        ...auth, params: rangeParams(range), responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      const p = rangeParams(range);
      a.href = url;
      a.download = `orders-${p.from || range}-${p.to || ''}.csv`.replace(/-$/, '');
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.exportFailed', 'Could not export'), t));
    }
  };

  const printOrders = () => {
    const p = rangeParams(range);
    const today = localDate(new Date());
    // The print page shows OPEN orders in a date window; "All open" and
    // "Done" have no window, so print the month ahead.
    const end = new Date(); end.setDate(end.getDate() + 30);
    const q = new URLSearchParams({ business: bizId, from: p.from || today, to: p.to || localDate(end) });
    // Same tab, not window.open: the session lives in sessionStorage,
    // which a new tab does not inherit, so a new tab lands on the login
    // page. The print page has a Back button.
    navigate(`/orders/print?${q.toString()}`);
  };

  const lang = String(i18n.language || 'en').split('-')[0];
  const dayLabel = (day) => {
    if (!day) return t('orders.noDate', 'No date');
    const today = localDate(new Date());
    const tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
    if (day === today) return t('orders.today', 'Today');
    if (day === localDate(tmr)) return t('orders.tomorrow', 'Tomorrow');
    const d = new Date(`${day}T00:00`);
    return new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' }).format(d);
  };

  if (bizFailed && businesses === null) return <LoadFailed onRetry={() => { setBizFailed(false); setBizRetry((n) => n + 1); }} />;
  if (businesses === null) {
    return (
      <div className="py-16 text-center" style={{ color: 'var(--brand-muted)' }}>
        <Loader2 className="animate-spin inline" size={18} />
      </div>
    );
  }

  if (businesses.length === 0) {
    return (
      <div className="rounded-2xl border p-8 text-center" style={{ borderColor: 'var(--brand-border)', color: 'var(--brand-muted)' }} data-testid="orders-no-business">
        <ClipboardList size={22} className="inline mb-2" />
        <p className="text-sm">{t('orders.needBusiness', 'Add a business first. Orders belong to a business.')}</p>
        <a href="/dashboard?tab=my-businesses" className="inline-block mt-3 text-sm font-semibold underline" style={{ color: 'var(--ink)' }}>{t('loadState.addBusiness', 'Add a business')}</a>
      </div>
    );
  }

  const biz = businesses.find((b) => b.id === bizId) || businesses[0];
  const statusLabel = (s) => t(`orders.status.${s}`, s);

  return (
    <div data-testid="orders-tab" data-tour="orders-board">
      {/* Header: title, business picker (only when there is a choice), new-order button */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
        <h2 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>{t('orders.title', 'Orders')}</h2>
        {/* Wraps on a phone: the picker on its own line, the two buttons
            under it. Without wrap the counter button was squeezed to three
            lines and New order was pushed off the screen (19 Oct 2026). */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {businesses.length > 1 && (
            <select
              value={biz.id}
              onChange={(e) => { landed.current = true; setBizId(e.target.value); }}
              className="w-full sm:w-auto px-3 py-2 rounded-lg border text-sm bg-white min-h-[44px]"
              style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
              aria-label={t('orders.pickBusiness', 'Business')}
              data-testid="orders-business-select"
            >
              {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}{newByBusiness?.[b.id] ? ` (${t('orders.newCount', '{{n}} new', { n: newByBusiness[b.id] })})` : ''}</option>)}
            </select>
          )}
          {!entryOpen && !editing && !counterOpen && (
            <button
              type="button"
              onClick={() => setCounterOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold border whitespace-nowrap"
              style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
              data-testid="orders-counter"
              data-tour="orders-counter"
            >
              <StoreIcon size={15} /> {t('counter.open', 'Sale at the counter')}
            </button>
          )}
          {!entryOpen && !editing && !counterOpen && (
            <button
              type="button"
              onClick={() => setEntryOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold whitespace-nowrap"
              style={{ background: 'var(--action)', color: 'var(--action-ink)' }}
              data-testid="orders-new"
              data-tour="orders-new"
            >
              <Plus size={15} /> {t('orders.new', 'New order')}
            </button>
          )}
        </div>
      </div>
      <p className="text-sm mb-4" style={{ color: 'var(--brand-muted)' }}>
        {t('orders.body', 'Type what the customer asked for, or paste their message. No setup, no catalogue.')}
      </p>

      {counterOpen && (
        <CounterSale API={API} auth={auth} businessId={biz.id} onSaved={load} onClose={() => setCounterOpen(false)} />
      )}

      {(entryOpen || editing) && (
        <OrderForm
          API={API}
          auth={auth}
          businessId={biz.id}
          initial={editing ? fromOrder(editing) : EMPTY_FORM()}
          orderId={editing?.id}
          cutoffs={cutoffs}
          onCancel={() => { setEntryOpen(false); setEditing(null); }}
          onSaved={onSaved}
        />
      )}

      {/* Toolbar: the view, Print, and everything else under More (the
          way Shopify's Orders page does it). Small and quiet - the black
          button on this screen is New order. The order statistics that
          were here ("How it's going") are in the sales summary on
          Overview. */}
      <div className="flex flex-wrap items-center gap-1.5 mb-3" data-testid="orders-toolbar">
        <div className="inline-flex rounded-full border p-0.5 me-1" style={{ borderColor: 'var(--brand-border)' }} role="group" aria-label={t('orders.view', 'View')}>
          {[['cards', LayoutList, t('orders.viewCards', 'Cards')], ['table', Table2, t('orders.viewTable', 'Table')]].map(([v, Icon, lbl]) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-full text-xs font-semibold"
              style={view === v ? { background: 'var(--ink)', color: 'var(--action-ink)' } : { color: 'var(--brand-muted)' }}
              data-testid={`orders-view-${v}`}
            >
              <Icon size={13} /> {lbl}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={printOrders}
          className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-full text-xs font-semibold border"
          style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
          data-testid="orders-tool-print"
        >
          <Printer size={13} /> {t('orders.print.button', 'Print')}
        </button>
        <MoreMenu
          testid="orders-more"
          items={[
            ['prep', ClipboardList, t('prep.title', 'Prep list'), () => setPanel('prep')],
            ['route', Bike, t('route.title', 'Delivery route'), () => setPanel('route')],
            ['standing', Repeat, t('orders.standingMenu', 'Weekly orders'), () => setPanel('standing')],
            ['pause', Pause, t('pauseOrders.title', 'Pause orders'), () => setPanel(panel === 'pause' ? null : 'pause')],
            ['couriers', Bike, t('orders.couriers', 'Couriers'), () => setPanel('couriers')],
            ['staff', Link2, t('orders.staffLink', 'Staff link'), () => setPanel('staff')],
            ['questions', ListPlus, t('fields.ordersMenu', 'Questions on the order form'), () => setPanel('questions')],
            ['export', Download, t('orders.export', 'Export CSV'), exportCsv],
          ].filter(([key]) => biz.role !== 'staff' || !['staff', 'couriers', 'pause'].includes(key))
            .map(([key, Icon, label, onClick]) => ({ key, Icon, label, onClick, active: panel === key }))}
        />
      </div>

      {settings.pause?.active && panel !== 'pause' && (
        <button type="button" onClick={() => setPanel('pause')} className="w-full text-start rounded-xl px-4 py-3 mb-3 text-sm font-semibold" style={{ background: 'var(--ink)', color: 'var(--action-ink)' }} data-testid="orders-paused-strip">
          {t('pauseOrders.strip', 'Orders are paused: customers cannot order. Tap to change.')}
        </button>
      )}
      <RestockWaiting API={API} auth={auth} businessId={biz.id} />

      {panel === 'questions' && (
        <div className="mb-4">
          <CustomFieldsEditor API={API} auth={auth} businessId={biz.id} form="order" />
          <button type="button" onClick={() => setPanel(null)} className="mt-1 text-xs underline min-h-[36px]" style={{ color: 'var(--brand-muted)' }}>
            {t('orders.close', 'Close')}
          </button>
        </div>
      )}
      {panel === 'prep' && <PrepList API={API} auth={auth} businessId={biz.id} businessName={biz.name} onClose={() => setPanel(null)} />}
      {panel === 'route' && <DeliveryRoute API={API} auth={auth} businessId={biz.id} onClose={() => setPanel(null)} />}
      {panel === 'staff' && <StaffLinkPanel API={API} auth={auth} businessId={biz.id} onClose={() => setPanel(null)} />}
      {panel === 'pause' && <PauseOrders API={API} auth={auth} businessId={biz.id} onChanged={loadSettings} />}
      {panel === 'couriers' && <CouriersPanel API={API} auth={auth} businessId={biz.id} couriers={couriers} settings={settings} onChanged={() => Promise.all([loadCouriers(), loadSettings(), load()])} onClose={() => setPanel(null)} />}
      {panel === 'standing' && <StandingPanel API={API} auth={auth} standing={standing} onChanged={() => Promise.all([loadSettings(), load()])} onClose={() => setPanel(null)} />}

      <label className="relative block mb-3">
        <span className="sr-only">{t('orders.searchLabel', 'Search orders')}</span>
        <Search size={16} className="absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" style={{ color: 'var(--brand-muted)' }} aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setStatusFilter(''); }}
          placeholder={t('orders.searchPlaceholder', 'Order number, name or phone')}
          className="w-full min-h-[44px] rounded-xl border ps-9 pe-3 text-sm"
          style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)', background: 'white' }}
          data-testid="orders-search"
        />
      </label>

      {/* Range tabs */}
      {!query && (
      <div className="flex gap-1 mb-3 overflow-x-auto" data-testid="orders-range">
        {[
          ['today', t('orders.rangeToday', 'Today')],
          ['friday', t('orders.rangeFriday', 'Friday')],
          ['week', t('orders.rangeWeek', 'This week')],
          ['open', t('orders.rangeOpen', 'All open')],
          ['done', t('orders.rangeDone', 'Done')],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={range === key}
            onClick={() => { landed.current = true; setRange(key); setStatusFilter(''); }}
            className="px-3 min-h-[40px] rounded-lg text-sm font-semibold whitespace-nowrap"
            style={range === key
              ? { background: 'var(--ink)', color: 'var(--action-ink)' }
              : { color: 'var(--brand-muted)' }}
          >
            {label}
          </button>
        ))}
      </div>
      )}

      {/* Status pills = filters + counters */}
      {!query && range !== 'done' && (
        <div className="flex flex-wrap gap-1.5 mb-4" data-testid="orders-status-pills">
          {STATUS_ORDER.filter((s) => range === 'open' ? OPEN.has(s) : true).map((s) => {
            const n = counts[s] || 0;
            if (!n && !['new', 'preparing', 'ready'].includes(s)) return null;
            const on = statusFilter === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(on ? '' : s)}
                className="inline-flex items-center gap-1 px-2.5 min-h-[32px] rounded-full text-xs font-semibold border"
                style={pillStyle(s, on)}
                aria-pressed={on}
              >
                {statusLabel(s)} <span className="opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {!query && range === 'today' && <MoneyStrip orders={orders} t={t} />}

      {loading && orders.length === 0 ? (
        <PageLoading className="py-10" />
      ) : ordersFailed && orders.length === 0 ? (
        <LoadFailed onRetry={load} />
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border p-8 text-center" style={{ borderColor: 'var(--brand-border)', color: 'var(--brand-muted)' }} data-testid="orders-empty">
          <ClipboardList size={22} className="inline mb-2" />
          <p className="text-sm">
            {query
              ? t('orders.searchNone', 'No orders match "{{q}}".', { q: query })
              : range === 'today'
              ? t('orders.emptyToday', 'Nothing due today.')
              : t('orders.empty', 'No orders here yet.')}
          </p>
          {statusFilter && (
            <button type="button" onClick={() => setStatusFilter('')} className="mt-3 me-4 text-sm font-semibold underline" style={{ color: 'var(--ink)' }} data-testid="orders-show-all">
              {t('loadState.showAll', 'Show all orders')}
            </button>
          )}
          {!entryOpen && !query && (
            <button type="button" onClick={() => setEntryOpen(true)} className="mt-3 text-sm font-semibold underline" style={{ color: 'var(--ink)' }}>
              {t('orders.enterFirst', 'Enter the first one')}
            </button>
          )}
        </div>
      ) : view === 'table' ? (
        <OrdersTable
          orders={visible}
          busyId={busyId}
          onStatus={setStatus}
          onEdit={(o) => { setEntryOpen(false); setEditing(o); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          t={t}
        />
      ) : (
        <div className="space-y-5">
          {groups.map(([day, list]) => (
            <section key={day || 'none'} data-testid={`orders-day-${day}`}>
              <h3 className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: 'var(--brand-muted)' }}>
                {dayLabel(day)} <span className="font-normal">· {list.length}</span>
              </h3>
              <div className="space-y-2">
                {list.map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    busy={busyId === o.id}
                    onStatus={(s) => setStatus(o, s)}
                    onEdit={() => { setEntryOpen(false); setEditing(o); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    onAssign={assign}
                    onPayment={setPayment}
                    onRepeat={repeatWeekly}
                    onSendToSupplier={setSupplyOrder}
                    onCancelSale={cancelSale}
                    onMakingPhoto={sendMakingPhoto}
                    couriers={couriers}
                    t={t}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {supplyOrder && (
        <SendToSupplierDialog API={API} token={token} businessId={bizId} order={supplyOrder} onClose={() => setSupplyOrder(null)} onSent={() => load()} />
      )}
    </div>
  );
}

/**
 * The entry form. Target from the spec: an order in under 20 seconds on
 * a phone. The paste box is first because it is the fastest way in; the
 * name field autocompletes returning customers; everything else is a
 * large target with a sensible default.
 */
function OrderForm({ API, auth, businessId, initial, orderId, cutoffs, onCancel, onSaved }) {
  const { t } = useTranslation();
  const [f, setF] = useState(initial);
  const [paste, setPaste] = useState('');
  const [pasteOpen, setPasteOpen] = useState(!orderId);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [suggest, setSuggest] = useState([]);
  const [showNotes, setShowNotes] = useState(Boolean(initial.notes));
  const nameRef = useRef(null);
  const debounce = useRef(null);

  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }));

  // Returning customers: three letters of a name, or the phone's digits.
  const lookup = (q) => {
    clearTimeout(debounce.current);
    if (!q || q.trim().length < 2) { setSuggest([]); return; }
    debounce.current = setTimeout(async () => {
      try {
        const { data } = await axios.get(`${API}/marketplace/businesses/${businessId}/customers`, { ...auth, params: { q: q.trim(), limit: 6 } });
        setSuggest(data || []);
      } catch { setSuggest([]); }
    }, 180);
  };

  const pick = (c) => {
    setF((prev) => ({
      ...prev,
      customer_name: c.customer_name || prev.customer_name,
      customer_phone: c.customer_phone || prev.customer_phone,
      address: c.address || prev.address,
      fulfilment: c.address && !prev.address ? 'delivery' : prev.fulfilment,
      // "Same as last time" — only into an empty items box.
      items: prev.items || c.last_items || '',
    }));
    setSuggest([]);
  };

  const extract = async () => {
    const text = paste.trim();
    if (!text) return;
    setExtracting(true);
    try {
      const { data } = await axios.post(`${API}/marketplace/businesses/${businessId}/orders/extract`, { text }, auth);
      const d = data.draft || {};
      setF((prev) => ({
        ...prev,
        customer_name: d.customer_name ?? prev.customer_name,
        customer_phone: d.customer_phone ?? prev.customer_phone,
        items: d.items ?? prev.items,
        total: d.total != null ? String(d.total) : prev.total,
        ...(d.needed_by ? splitNeededBy(d.needed_by) : {}),
        fulfilment: d.fulfilment ?? prev.fulfilment,
        address: d.address ?? prev.address,
        notes: d.notes ?? prev.notes,
        source: 'whatsapp_paste',
      }));
      if (d.notes) setShowNotes(true);
      setPasteOpen(false);
      toast.success(t('orders.extracted', 'Filled in. Check it, then save'));
      nameRef.current?.focus();
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.extractFailed', 'Could not read that message. Fill the form by hand'), t));
    } finally {
      setExtracting(false);
    }
  };

  const phoneErr = phoneError(f.customer_phone, t);
  const needPhone = f.fulfilment === 'delivery';
  // Warns, never refuses: the owner on the phone with a regular decides.
  const missed = pastCutoff(f.date, cutoffs);
  const canSave = f.customer_name.trim().length > 0
    && f.items.trim().length > 0
    && f.date
    && !phoneErr
    && (!needPhone || (f.customer_phone.trim() && f.address.trim()));

  const save = async (e) => {
    e.preventDefault();
    if (!canSave || saving) return;
    setSaving(true);
    const body = {
      customer_name: f.customer_name.trim(),
      customer_phone: f.customer_phone.trim() || null,
      items: f.items.trim(),
      total: f.total === '' ? null : Number(f.total),
      needed_by: joinNeededBy(f.date, f.time),
      fulfilment: f.fulfilment,
      address: f.fulfilment === 'delivery' ? f.address.trim() : null,
      notes: f.notes.trim(),
    };
    try {
      let data;
      if (orderId) {
        ({ data } = await axios.patch(`${API}/marketplace/orders/${orderId}`, { ...body, clear_total: body.total == null }, auth));
      } else {
        ({ data } = await axios.post(`${API}/marketplace/businesses/${businessId}/orders`, { ...body, source: f.source }, auth));
      }
      onSaved(data, Boolean(orderId));
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : t('orders.saveFailed', 'Could not save'));
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full px-3 min-h-[44px] rounded-lg border text-base bg-white';
  const inputStyle = { borderColor: 'var(--brand-border)', color: 'var(--ink)' };
  const label = 'block text-xs font-semibold mb-1';
  const labelStyle = { color: 'var(--brand-muted)' };

  return (
    <form onSubmit={save} className="rounded-2xl border p-3 sm:p-4 mb-5 bg-white space-y-3" style={{ borderColor: 'var(--brand-border)' }} data-testid="order-form">
      <div className="flex items-center justify-between">
        <h3 className="font-bold" style={{ color: 'var(--ink)' }}>{orderId ? t('orders.editTitle', 'Edit order') : t('orders.newTitle', 'New order')}</h3>
        <button type="button" onClick={onCancel} className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.close', 'Close')}>
          <X size={18} />
        </button>
      </div>

      {/* 1. Paste the message */}
      {!orderId && (
        <div className="rounded-xl p-3" style={{ background: 'var(--surface-muted)' }} data-testid="order-paste">
          {pasteOpen ? (
            <>
              <label className={label} style={labelStyle} htmlFor="order-paste-text">
                <ClipboardPaste size={12} className="inline me-1" />
                {t('orders.pasteLabel', 'Paste the customer\'s WhatsApp message')}
              </label>
              <textarea
                id="order-paste-text"
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                rows={3}
                placeholder={t('orders.pastePh', '"Hi, can I get 2 challahs and a babka for Friday, deliver to Hapalmach 14, Idan 054-1234567"')}
                className="w-full px-3 py-2 rounded-lg border text-sm bg-white"
                style={inputStyle}
              />
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={extract}
                  disabled={extracting || !paste.trim()}
                  className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50"
                  style={{ background: 'var(--action)', color: 'var(--action-ink)' }}
                  data-testid="order-extract"
                >
                  {extracting ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  {t('orders.fillFromMessage', 'Fill the form')}
                </button>
                <button type="button" onClick={() => setPasteOpen(false)} className="text-sm min-h-[44px] px-2" style={{ color: 'var(--brand-muted)' }}>
                  {t('orders.typeInstead', 'Type it instead')}
                </button>
              </div>
            </>
          ) : (
            <button type="button" onClick={() => setPasteOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold min-h-[32px]" style={{ color: 'var(--ink)' }}>
              <ClipboardPaste size={14} /> {t('orders.pasteOpen', 'Paste a message instead')}
            </button>
          )}
        </div>
      )}

      {/* 2. Who */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <label className={label} style={labelStyle} htmlFor="order-name">{t('orders.name', 'Customer')}</label>
          <input
            id="order-name"
            ref={nameRef}
            value={f.customer_name}
            onChange={(e) => { set('customer_name')(e); lookup(e.target.value); }}
            onBlur={() => setTimeout(() => setSuggest([]), 150)}
            className={input}
            style={inputStyle}
            autoComplete="off"
            dir="auto"
            placeholder={t('orders.namePh', 'Name')}
            required
            data-testid="order-name"
          />
          {suggest.length > 0 && (
            <ul className="absolute z-20 start-0 end-0 mt-1 rounded-xl border bg-white overflow-hidden" style={{ borderColor: 'var(--brand-border)', boxShadow: 'var(--shadow-md)' }} data-testid="order-suggest">
              {suggest.map((c, i) => (
                <li key={i}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)} className="w-full text-start px-3 py-2 min-h-[44px] text-sm hover:bg-[var(--surface-muted)]">
                    <span className="font-semibold" style={{ color: 'var(--ink)' }}>{c.customer_name}</span>
                    {c.customer_phone && <span className="ms-2 text-xs" style={{ color: 'var(--brand-muted)' }}>{c.customer_phone}</span>}
                    <span className="block text-[11px] truncate" style={{ color: 'var(--brand-muted)' }}>
                      {t('orders.orderedBefore', '{{n}} order(s)', { n: c.orders })}{c.last_items ? ` · ${c.last_items.split('\n')[0]}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <label className={label} style={labelStyle} htmlFor="order-phone">
            {t('orders.phone', 'Phone')}{needPhone ? '' : ` · ${t('orders.optional', 'optional')}`}
          </label>
          <input
            id="order-phone"
            type="tel"
            inputMode="tel"
            value={f.customer_phone}
            onChange={set('customer_phone')}
            className={input}
            style={{ ...inputStyle, borderColor: phoneErr ? 'var(--ink)' : 'var(--brand-border)' }}
            placeholder="050-123-4567"
            data-testid="order-phone"
          />
          {phoneErr && <p className="text-[11px] mt-1" style={{ color: 'var(--ink)' }}>{phoneErr}</p>}
        </div>
      </div>

      {/* 3. What */}
      <div>
        <label className={label} style={labelStyle} htmlFor="order-items">{t('orders.items', 'Items')}</label>
        <textarea
          id="order-items"
          value={f.items}
          onChange={set('items')}
          rows={2}
          dir="auto"
          className="w-full px-3 py-2 rounded-lg border text-base bg-white"
          style={inputStyle}
          placeholder={t('orders.itemsPh', '2 challahs, 1 chocolate babka')}
          required
          data-testid="order-items"
        />
      </div>

      {/* 4. When + how */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label className={label} style={labelStyle} htmlFor="order-date">{t('orders.neededBy', 'Needed by')}</label>
          <input id="order-date" type="date" value={f.date} onChange={set('date')} className={input} style={inputStyle} required data-testid="order-date" />
        </div>
        <div>
          <label className={label} style={labelStyle} htmlFor="order-time">{t('orders.time', 'Time')}</label>
          <input id="order-time" type="time" value={f.time} onChange={set('time')} className={input} style={inputStyle} data-testid="order-time" />
        </div>
        <div className="col-span-2">
          <span className={label} style={labelStyle}>{t('orders.fulfilment', 'Pickup or delivery')}</span>
          <div className="grid grid-cols-2 gap-1 rounded-lg p-1" style={{ background: 'var(--surface-muted)' }} role="radiogroup">
            {[['pickup', StoreIcon, t('orders.pickup', 'Pickup')], ['delivery', Bike, t('orders.delivery', 'Delivery')]].map(([v, Icon, lbl]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={f.fulfilment === v}
                onClick={() => setF((p) => ({ ...p, fulfilment: v }))}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-md text-sm font-semibold"
                style={f.fulfilment === v ? { background: 'var(--ink)', color: 'var(--action-ink)' } : { color: 'var(--ink)' }}
                data-testid={`order-fulfilment-${v}`}
              >
                <Icon size={14} /> {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {missed && (
        <p className="text-xs rounded-lg px-3 py-2" style={{ background: 'var(--accent-soft)', color: 'var(--accent-soft-ink)' }} data-testid="order-cutoff-warning">
          {t('orders.cutoffWarning', 'Past your cutoff for {{day}} orders (closed {{closes}} {{time}}). You can still save it.', {
            day: t(`weekday.${missed.for_day}`, String(missed.for_day)),
            closes: t(`weekday.${missed.closes_day}`, String(missed.closes_day)),
            time: missed.closes_time,
          })}
        </p>
      )}

      {f.fulfilment === 'delivery' && (
        <div>
          <label className={label} style={labelStyle} htmlFor="order-address">{t('orders.address', 'Delivery address')}</label>
          <input
            id="order-address"
            dir="auto"
            value={f.address}
            onChange={set('address')}
            className={input}
            style={inputStyle}
            placeholder={t('orders.addressPh', 'Street, number, city, plus floor or entrance if it matters')}
            required
            data-testid="order-address"
          />
        </div>
      )}

      {/* 5. Money + notes, both optional and quiet */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} style={labelStyle} htmlFor="order-total">{t('orders.total', 'Total (₪)')} · {t('orders.optional', 'optional')}</label>
          <input id="order-total" type="number" inputMode="decimal" min="0" step="0.5" value={f.total} onChange={set('total')} className={input} style={inputStyle} placeholder="0" data-testid="order-total" />
        </div>
        <div className="flex items-end">
          {!showNotes && (
            <button type="button" onClick={() => setShowNotes(true)} className="text-sm font-semibold min-h-[44px]" style={{ color: 'var(--ink)' }}>
              + {t('orders.addNote', 'Add a note')}
            </button>
          )}
        </div>
      </div>
      {showNotes && (
        <div>
          <label className={label} style={labelStyle} htmlFor="order-notes">{t('orders.notes', 'Notes')}</label>
          <input id="order-notes" dir="auto" value={f.notes} onChange={set('notes')} className={input} style={inputStyle} placeholder={t('orders.notesPh', '"No nuts", "leave with the neighbour"')} data-testid="order-notes" />
        </div>
      )}

      <p className="text-[11px]" style={{ color: 'var(--brand-muted)' }}>
        {t('orders.moneyNote', 'The total is your own record. Payment happens between you and the customer. MyIsraelRental never handles it.')}
      </p>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={!canSave || saving}
          className="px-5 min-h-[48px] rounded-full text-sm font-semibold disabled:opacity-50"
          style={{ background: 'var(--action)', color: 'var(--action-ink)' }}
          data-testid="order-save"
        >
          {saving ? <Loader2 size={14} className="animate-spin inline" /> : (orderId ? t('orders.saveChanges', 'Save changes') : t('orders.save', 'Save order'))}
        </button>
        <button type="button" onClick={onCancel} className="px-3 min-h-[48px] text-sm font-semibold" style={{ color: 'var(--brand-muted)' }}>
          {t('orders.cancel', 'Cancel')}
        </button>
      </div>
    </form>
  );
}

/**
 * The sheet feel (spec O3): one row per order, the columns the sheet
 * had, sortable by clicking a header. The next step is still one tap.
 */
function OrdersTable({ orders, busyId, onStatus, onEdit, t }) {
  const [sort, setSort] = useState({ key: 'needed_by', dir: 1 });
  const rows = useMemo(() => {
    const list = [...orders];
    const val = (o) => {
      if (sort.key === 'total') return o.total == null ? -1 : Number(o.total);
      if (sort.key === 'status') return STATUS_ORDER.indexOf(o.status);
      if (sort.key === 'customer_name') return (o.customer_name || '').toLowerCase();
      return o.needed_by || '';
    };
    list.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
    return list;
  }, [orders, sort]);
  const th = (key, label, extra = '') => (
    <th className={`text-start font-semibold py-2 px-2 whitespace-nowrap ${extra}`} style={{ color: 'var(--brand-muted)' }}>
      <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }))} className="inline-flex items-center gap-1 min-h-[44px]">
        {label}{sort.key === key && <span aria-hidden="true">{sort.dir === 1 ? '\u2191' : '\u2193'}</span>}
      </button>
    </th>
  );
  return (
    <div className="overflow-x-auto rounded-2xl border bg-white" style={{ borderColor: 'var(--brand-border)' }} data-testid="orders-table">
      <table className="w-full text-sm min-w-[720px]">
        <thead>
          <tr className="border-b" style={{ borderColor: 'var(--brand-border)' }}>
            {th('needed_by', t('orders.neededBy', 'Needed by'))}
            {th('customer_name', t('orders.name', 'Customer'))}
            <th className="text-start font-semibold py-2 px-2" style={{ color: 'var(--brand-muted)' }}>{t('orders.items', 'Items')}</th>
            <th className="text-start font-semibold py-2 px-2" style={{ color: 'var(--brand-muted)' }}>{t('orders.fulfilment', 'Pickup or delivery')}</th>
            {th('total', t('orders.total', 'Total (\u20aa)'), 'text-end')}
            {th('status', t('orders.statusCol', 'Status'))}
            <th className="py-2 px-2" />
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => {
            const next = NEXT[o.status];
            const nextLabel = next && {
              preparing: t('orders.action.start', 'Start'),
              ready: t('orders.action.ready', 'Ready'),
              done: o.fulfilment === 'delivery' ? t('orders.action.delivered', 'Delivered') : t('orders.action.collected', 'Collected'),
            }[next];
            const nb = o.needed_by || '';
            return (
              <tr key={o.id} className="border-b align-top" style={{ borderColor: 'var(--brand-border)', opacity: OPEN.has(o.status) ? 1 : 0.65 }} data-testid={`orders-row-${o.id}`}>
                <td className="py-2 px-2 whitespace-nowrap tabular-nums" style={{ color: 'var(--ink)' }}>
                  <div className="font-semibold">{nb.includes('T') ? nb.slice(11, 16) : '\u2014'}</div>
                  <div className="text-[11px]" style={{ color: 'var(--brand-muted)' }}>{nb.slice(0, 10)}</div>
                </td>
                <td className="py-2 px-2" style={{ color: 'var(--ink)' }}>
                  <div className="font-semibold" dir="auto">{o.customer_name}</div>
                  {o.customer_phone && (
                    <a href={o.customer_phone_e164 ? `tel:+${o.customer_phone_e164}` : undefined} className="text-[11px]" dir="ltr" style={{ color: 'var(--brand-muted)' }}>{o.customer_phone}</a>
                  )}
                </td>
                <td className="py-2 px-2 whitespace-pre-line" dir="auto" style={{ color: 'var(--ink)' }}>
                  {o.items}
                  {notesWithoutCode(o) && <div className="text-[11px] italic" style={{ color: 'var(--brand-muted)' }}>{notesWithoutCode(o)}</div>}
                </td>
                <td className="py-2 px-2" style={{ color: 'var(--ink)' }}>
                  {o.table ? t('tableOrder.table', 'Table {{n}}', { n: o.table }) : o.fulfilment === 'delivery' ? t('orders.delivery', 'Delivery') : t('orders.pickup', 'Pickup')}
                  {o.address && <div className="text-[11px]" dir="auto" style={{ color: 'var(--brand-muted)' }}>{o.address}</div>}
                </td>
                <td className="py-2 px-2 text-end tabular-nums whitespace-nowrap" style={{ color: 'var(--ink)' }}>{o.total != null ? money(o.total, o.currency) : ''}
                  {o.discount && <div className="text-[11px] font-semibold" dir="ltr" style={{ color: '#2E7D4F' }} data-testid="order-code-used">{o.discount.free_delivery ? t('discounts.orderLineFree', '{{code}}: free delivery', { code: o.discount.code }) : t('discounts.orderLine', '{{code}}: -{{v}}', { code: o.discount.code, v: money(o.discount.amount, o.currency) })}</div>}
                </td>
                <td className="py-2 px-2 whitespace-nowrap">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border" style={pillStyle(o.status, false)}>{t(`orders.status.${o.status}`, o.status)}</span>
                </td>
                <td className="py-2 px-2 whitespace-nowrap text-end">
                  {next && (
                    <button type="button" disabled={busyId === o.id} onClick={() => onStatus(o, next)} className="px-3 min-h-[44px] rounded-full text-xs font-semibold me-1 disabled:opacity-60" style={{ background: 'var(--action)', color: 'var(--action-ink)' }}>
                      {busyId === o.id ? <Loader2 size={12} className="animate-spin inline" /> : nextLabel}
                    </button>
                  )}
                  {OPEN.has(o.status) && (
                    <button type="button" onClick={() => onEdit(o)} className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.edit', 'Edit')}>
                      <Pencil size={13} />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The shared staff link (spec O3). One per business; anyone holding it
 * sees the board and moves orders, with no login. The panel says so in
 * plain words, because "share" undersells what the link can do.
 */
function StaffLinkPanel({ API, auth, businessId, onClose }) {
  const { t } = useTranslation();
  const [token, setToken] = useState(undefined);   // undefined = loading
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    axios.get(`${API}/marketplace/businesses/${businessId}/orders/staff-link`, auth)
      .then(({ data }) => alive && setToken(data.token || null))
      .catch(() => alive && setToken(null));
    return () => { alive = false; };
  }, [API, auth, businessId]);

  const url = token ? `${window.location.origin}/orders/staff/${token}` : '';

  const create = async (rotate) => {
    if (rotate) {
      // eslint-disable-next-line no-alert
      if (!window.confirm(t('orders.staff.confirmReset', 'Reset the link? Everyone with the old one loses access right away.'))) return;
    }
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/marketplace/businesses/${businessId}/orders/staff-link`, null, { ...auth, params: rotate ? { rotate: true } : {} });
      setToken(data.token);
      setCopied(false);
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async () => {
    // eslint-disable-next-line no-alert
    if (!window.confirm(t('orders.staff.confirmOff', 'Turn the link off? The board stops working for everyone who has it.'))) return;
    setBusy(true);
    try {
      await axios.delete(`${API}/marketplace/businesses/${businessId}/orders/staff-link`, auth);
      setToken(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t('orders.staff.copyFailed', 'Could not copy - select the link and copy it by hand'));
    }
  };

  const btn = 'inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-full text-xs font-semibold border disabled:opacity-60';
  const btnStyle = { borderColor: 'var(--brand-border)', color: 'var(--ink)' };

  return (
    <div className="rounded-2xl border p-4 mb-4 bg-white" style={{ borderColor: 'var(--brand-border)' }} data-testid="staff-link-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold" style={{ color: 'var(--ink)' }}>{t('orders.staff.title', 'The board for your staff')}</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--brand-muted)' }}>
            {t('orders.staff.body', 'One link for the counter. Anyone who has it sees the day\'s orders and can mark them started, ready and done - no login, no account. They cannot add or change orders, and customer phone numbers and addresses stay hidden until someone taps to show one.')}
          </p>
        </div>
        <button type="button" onClick={onClose} className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full shrink-0" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.close', 'Close')}>
          <X size={18} />
        </button>
      </div>

      {token === undefined ? (
        <div className="py-4" style={{ color: 'var(--brand-muted)' }}><Loader2 className="animate-spin inline" size={16} /></div>
      ) : token ? (
        <div className="mt-3 space-y-2">
          <input readOnly value={url} onFocus={(e) => e.target.select()} className="w-full px-3 min-h-[44px] rounded-lg border text-sm bg-white" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} dir="ltr" data-testid="staff-link-url" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copy} className={btn} style={{ background: 'var(--action)', color: 'var(--action-ink)', borderColor: 'transparent' }} data-testid="staff-link-copy">
              {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? t('orders.staff.copied', 'Copied') : t('orders.staff.copy', 'Copy link')}
            </button>
            {/* There was a "Send on WhatsApp" button here until 9 Sep 2026.
                This link is a standing credential with no expiry, and that
                button made forwarding it the default gesture - into a chat
                history where it stays readable long after the person who
                needed it has left. Copy still does everything it did; it
                just makes the owner choose where the link goes. */}
            <a href={url} target="_blank" rel="noopener noreferrer" className={btn} style={btnStyle}>
              <Link2 size={13} /> {t('orders.staff.open', 'Open')}
            </a>
            <button type="button" disabled={busy} onClick={() => create(true)} className={btn} style={btnStyle}>
              <RotateCcw size={13} /> {t('orders.staff.reset', 'Reset link')}
            </button>
            <button type="button" disabled={busy} onClick={revoke} className="px-3 min-h-[40px] text-xs font-semibold ms-auto" style={{ color: 'var(--brand-muted)' }}>
              {t('orders.staff.off', 'Turn off')}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <button type="button" disabled={busy} onClick={() => create(false)} className={btn} style={{ background: 'var(--action)', color: 'var(--action-ink)', borderColor: 'transparent' }} data-testid="staff-link-create">
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />} {t('orders.staff.create', 'Create the link')}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Import customers from the sheet (spec O9): paste it, or pick the
 * exported file. Name, phone and address are found by their headers in
 * either language; nothing else is read. Day one with forty names in
 * the autocomplete, not zero.
 */
// Lives on the Customers page (Tzvi, 15 Oct 2026: "import customers should be
// under the customers tab"); kept here beside the order code it shares.
export function ImportCustomersPanel({ API, auth, businessId, onClose, onDone }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result || ''));
    reader.readAsText(f);
  };

  const run = async () => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/marketplace/businesses/${businessId}/customers/import`, { text }, auth);
      setResult(data);
      onDone && onDone();
      toast.success(t('orders.importDone', '{{n}} customers imported', { n: data.imported }));
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.importFailed', 'Could not import'), t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border p-4 mb-4 bg-white" style={{ borderColor: 'var(--brand-border)' }} data-testid="import-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold" style={{ color: 'var(--ink)' }}>{t('orders.importTitle', 'Bring your customers over')}</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--brand-muted)' }}>
            {t('orders.importBody', 'Paste your customer list from the sheet, or choose the file. We read the name, phone and address columns and nothing else. Names then fill in as you type.')}
          </p>
        </div>
        <button type="button" onClick={onClose} className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full shrink-0" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.close', 'Close')}>
          <X size={18} />
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        dir="auto"
        placeholder={t('orders.importPh', 'Name, Phone, Address\nRivka Levi, 052-9998877, Herzl 3')}
        className="w-full mt-3 px-3 py-2 rounded-lg border text-sm bg-white font-mono"
        style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
        data-testid="import-text"
      />
      <div className="flex flex-wrap items-center gap-2 mt-2">
        <button type="button" disabled={busy || !text.trim()} onClick={run} className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="import-run">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} {t('orders.importRun', 'Import')}
        </button>
        <label className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-full text-sm font-semibold border cursor-pointer" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}>
          <input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" onChange={onFile} className="sr-only" />
          {t('orders.importFile', 'Choose a file')}
        </label>
        {result && (
          <span className="text-xs" style={{ color: 'var(--brand-muted)' }} data-testid="import-result">
            {t('orders.importResult', '{{n}} of {{rows}} rows imported', { n: result.imported, rows: result.rows })}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Collected vs expected, for today (spec O6). Real numbers or nothing:
 * the strip renders only when at least one order today carries a total.
 * Expected excludes cancelled and failed; collected is what has been
 * recorded, by the courier at the door or the owner at the counter.
 */
function MoneyStrip({ orders, t }) {
  const live = orders.filter((o) => !['cancelled', 'failed'].includes(o.status));
  const withTotal = live.filter((o) => o.total != null);
  if (withTotal.length === 0) return null;
  const sum = (list, f) => list.reduce((a, o) => a + (Number(f(o)) || 0), 0);
  const expected = sum(withTotal, (o) => o.total);
  const paid = live.filter((o) => o.payment?.method);
  const cash = sum(paid.filter((o) => o.payment.method === 'cash'), (o) => o.payment.amount ?? o.total);
  const bit = sum(paid.filter((o) => o.payment.method !== 'cash'), (o) => o.payment.amount ?? o.total);
  const unpaidDone = live.filter((o) => o.status === 'done' && !o.payment?.method).length;
  // Manual orders are always ILS (the server writes it); website orders
  // carry the store's currency. The strip shows the currency the day's
  // orders share, or the one most of them use on a mixed day.
  const strip = (() => { const n = {}; live.forEach((o) => { const c = o.currency || 'ILS'; n[c] = (n[c] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'ILS'; })();
  const cell = (label, value, testid) => (
    <div className="min-w-0" data-testid={testid}>
      <div className="text-[11px]" style={{ color: 'var(--brand-muted)' }}>{label}</div>
      <div className="text-base font-bold tabular-nums" style={{ color: 'var(--ink)' }}>{value}</div>
    </div>
  );
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl border p-3 mb-4" style={{ borderColor: 'var(--brand-border)', background: 'var(--surface-muted)' }} data-testid="money-strip">
      {cell(t('orders.money.expected', 'Expected today'), money(expected, strip), 'money-expected')}
      {cell(t('orders.money.cash', 'Cash collected'), money(cash, strip), 'money-cash')}
      {cell(t('orders.money.store', 'Paid to the store'), money(bit, strip), 'money-store')}
      {cell(t('orders.money.unpaid', 'Done, not marked paid'), String(unpaidDone), 'money-unpaid')}
    </div>
  );
}

/**
 * Couriers (spec O5, revised): people with accounts. Invite by email;
 * they accept in their dashboard; their deliveries land there. The
 * first courier to accept becomes the default automatically.
 */
function CouriersPanel({ API, auth, businessId, couriers, settings, onChanged, onClose }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const invite = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await axios.post(`${API}/marketplace/businesses/${businessId}/couriers/invite`, { email: email.trim() }, auth);
      setEmail('');
      toast.success(t('orders.invited', 'Invite sent'));
      await onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c) => {
    // eslint-disable-next-line no-alert
    if (!window.confirm(t('orders.courierRemoveConfirm', 'Remove {{name}}? Their open deliveries go back to unassigned.', { name: c.name || c.email }))) return;
    setBusy(true);
    try {
      await axios.delete(`${API}/marketplace/businesses/${businessId}/couriers/${encodeURIComponent(c.user_id || c.email)}`, auth);
      await onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border p-4 mb-4 bg-white" style={{ borderColor: 'var(--brand-border)' }} data-testid="couriers-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold" style={{ color: 'var(--ink)' }}>{t('orders.couriersTitle', 'Your couriers')}</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--brand-muted)' }}>
            {t('orders.couriersBody', 'Invite the people who deliver for you by the email they use on MyIsraelRental. When they accept, every delivery goes straight to their Deliveries tab.')}
          </p>
        </div>
        <button type="button" onClick={onClose} className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full shrink-0" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.close', 'Close')}>
          <X size={18} />
        </button>
      </div>

      {couriers.length > 0 && (
        <ul className="mt-3 divide-y" style={{ borderColor: 'var(--brand-border)' }}>
          {couriers.map((c) => (
            <li key={c.user_id || c.email} className="py-2 flex flex-wrap items-center gap-2" data-testid={`courier-${c.user_id || c.email}`}>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold" dir="auto" style={{ color: 'var(--ink)' }}>
                  {c.name || c.email}
                  {settings?.default_courier_user_id && c.user_id === settings.default_courier_user_id && <span className="ms-2 text-[10px] px-1.5 py-0.5 rounded font-semibold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-soft-ink)' }}>{t('orders.defaultBadge', 'default')}</span>}
                </div>
                <div className="text-xs" dir="ltr" style={{ color: 'var(--brand-muted)' }}>{c.email}{c.status !== 'active' ? ` · ${t('orders.courierInvited', 'invited, not accepted yet')}` : ''}</div>
              </div>
              <button type="button" disabled={busy} onClick={() => remove(c)} className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.courierRemove', 'Remove')} data-testid="courier-remove">
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={invite} className="flex flex-wrap gap-2 mt-3" data-testid="courier-invite-form">
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" placeholder={t('orders.courierEmailPh', 'courier@example.com')} className="px-3 min-h-[44px] rounded-lg border text-base bg-white flex-1 min-w-[200px]" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid="courier-email" />
        <button type="submit" disabled={busy || !email.trim()} className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="courier-invite">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} {t('orders.courierInviteBtn', 'Invite')}
        </button>
      </form>
    </div>
  );
}

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

/**
 * Hours & fees (spec O8, revised): cutoffs per weekday, pickup and
 * delivery windows per weekday, delivery fee, minimum order, and the
 * default courier every delivery goes to automatically.
 */
/**
 * Hours, delivery and fees for one business, loaded on its own. These are
 * decisions about the BUSINESS, so they live on its card in Businesses
 * rather than among the day's orders (Tzvi, 22 Sep 2026: "Hours and fees
 * are business decisions, nothing to do with future orders").
 */
export function BusinessHoursPanel({ API, token, businessId, onClose }) {
  const auth = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);
  const [loaded, setLoaded] = useState(null);   // {settings, couriers}
  const load = useCallback(async () => {
    const [{ data: settings }, couriers] = await Promise.all([
      axios.get(`${API}/marketplace/businesses/${businessId}/orders/settings`, auth),
      axios.get(`${API}/marketplace/businesses/${businessId}/couriers`, auth).then((r) => r.data || []).catch(() => []),
    ]);
    setLoaded({ settings, couriers });
  }, [API, auth, businessId]);
  useEffect(() => { load().catch(() => setLoaded(false)); }, [load]);
  if (loaded === false) return <LoadFailed className="py-6" onRetry={() => { setLoaded(null); load().catch(() => setLoaded(false)); }} />;
  if (!loaded) return <div className="py-4 text-center" style={{ color: 'var(--brand-muted)' }}><Loader2 size={16} className="animate-spin inline" /></div>;
  return <SettingsPanel API={API} auth={auth} businessId={businessId} settings={loaded.settings} couriers={loaded.couriers} onSaved={load} onClose={onClose} />;
}

function SettingsPanel({ API, auth, businessId, settings, couriers, onSaved, onClose }) {
  const { t } = useTranslation();
  const [rows, setRows] = useState(settings.cutoffs.length ? settings.cutoffs : []);
  const [pickup, setPickup] = useState(settings.pickup_windows || []);
  const [delivery, setDelivery] = useState(settings.delivery_windows || []);
  // Customers see Delivery on the order page only when this is on (22 Sep
  // 2026). Off, the page offers pickup alone.
  const [deliveryOn, setDeliveryOn] = useState(!!settings.delivery_on);
  const [fee, setFee] = useState(settings.delivery_fee == null ? '' : String(settings.delivery_fee));
  const [minOrder, setMinOrder] = useState(settings.min_order == null ? '' : String(settings.min_order));
  const [freeOver, setFreeOver] = useState(settings.free_over == null ? '' : String(settings.free_over));
  // Order limits (backend OrderSettingsIn): website orders only.
  const [maxDay, setMaxDay] = useState(settings.max_per_day == null ? '' : String(settings.max_per_day));
  const [maxWindow, setMaxWindow] = useState(settings.max_per_window == null ? '' : String(settings.max_per_window));
  const [areaFees, setAreaFees] = useState(() => Object.fromEntries(Object.entries(settings.area_fees || {}).map(([k, v]) => [k, String(v)])));
  const [areasOpen, setAreasOpen] = useState(Object.keys(settings.area_fees || {}).length > 0);
  const areas = settings.serves_nationwide ? [] : (settings.areas || []);
  const [courier, setCourier] = useState(settings.default_courier_user_id || '');
  const [busy, setBusy] = useState(false);
  const dayName = (d) => t(`weekday.${d}`, String(d));
  const active = (couriers || []).filter((c) => c.status === 'active');

  const save = async () => {
    setBusy(true);
    try {
      await axios.put(`${API}/marketplace/businesses/${businessId}/orders/settings`, {
        delivery_on: deliveryOn, cutoffs: rows, pickup_windows: pickup, delivery_windows: delivery,
        delivery_fee: fee === '' ? null : Number(fee), min_order: minOrder === '' ? null : Number(minOrder),
        free_over: freeOver === '' ? null : Number(freeOver),
        max_per_day: maxDay === '' ? null : Math.max(1, Math.round(Number(maxDay))),
        max_per_window: maxWindow === '' ? null : Math.max(1, Math.round(Number(maxWindow))),
        area_fees: Object.fromEntries(Object.entries(areaFees).filter(([, v]) => v !== '' && v !== null).map(([k, v]) => [k, Number(v)])),
        default_courier_user_id: courier || null,
      }, auth);
      await onSaved();
      toast.success(t('orders.settingsSaved', 'Saved - customers see this on your page'));
    } catch (err) {
      const d = err?.response?.data?.detail;
      toast.error(typeof d === 'string' ? d : t('orders.saveFailed', 'Could not save'));
    } finally {
      setBusy(false);
    }
  };

  const sel = 'px-2 min-h-[40px] rounded-lg border text-sm bg-white';
  const selStyle = { borderColor: 'var(--brand-border)', color: 'var(--ink)' };
  const h = (txt) => <h4 className="text-xs font-bold uppercase tracking-wide mt-4 mb-2" style={{ color: 'var(--brand-muted)' }}>{txt}</h4>;
  const windowsEditor = (list, setList, testid) => (
    <div className="space-y-2" data-testid={testid}>
      {list.map((w, i) => (
        <div key={i} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_auto_auto_auto_auto] items-center gap-2 text-sm" style={{ color: 'var(--ink)' }}>
          <select value={w.weekday} onChange={(e) => setList((l) => l.map((x, j) => (j === i ? { ...x, weekday: Number(e.target.value) } : x)))} className={`${sel} min-w-0`} style={selStyle}>
            {WEEKDAYS.map((d) => <option key={d} value={d}>{dayName(d)}</option>)}
          </select>
          <button type="button" onClick={() => setList((l) => l.filter((_, j) => j !== i))} className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full sm:order-last" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.courierRemove', 'Remove')}><Trash2 size={14} /></button>
          <input type="time" value={w.start} onChange={(e) => setList((l) => l.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} className={`${sel} min-w-0`} style={selStyle} />
          <span className="hidden sm:inline">–</span>
          <input type="time" value={w.end} onChange={(e) => setList((l) => l.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} className={`${sel} min-w-0`} style={selStyle} />
        </div>
      ))}
      <button type="button" onClick={() => setList((l) => [...l, { weekday: 5, start: '08:00', end: '12:00' }])} className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-full text-xs font-semibold border" style={selStyle}>
        <Plus size={13} /> {t('orders.windowAdd', 'Add a window')}
      </button>
    </div>
  );

  return (
    <div className="rounded-2xl border p-4 mb-4 bg-white" style={{ borderColor: 'var(--brand-border)' }} data-testid="settings-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold" style={{ color: 'var(--ink)' }}>{t('orders.settingsTitle', 'Hours, fees and your courier')}</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--brand-muted)' }}>{t('orders.settingsBody', 'What customers can pick when they order on your page, and who your deliveries go to.')}</p>
        </div>
        <button type="button" onClick={onClose} className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full shrink-0" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.close', 'Close')}><X size={18} /></button>
      </div>


      <PauseOrders API={API} auth={auth} businessId={businessId} />

      {h(t('orders.defaultCourier', 'Default courier'))}
      <select value={courier} onChange={(e) => setCourier(e.target.value)} className={sel} style={selStyle} data-testid="settings-courier">
        <option value="">{t('orders.noDefaultCourier', 'None - deliveries wait for me to assign them')}</option>
        {active.map((c) => <option key={c.user_id} value={c.user_id}>{c.name || c.email}</option>)}
      </select>
      <p className="text-[11px] mt-1" style={{ color: 'var(--brand-muted)' }}>{t('orders.defaultCourierHint', 'Every delivery goes to them the moment it exists. You can move any order to someone else on its card.')}</p>

      {h(t('orders.pickupWindows', 'Pickup times'))}
      {windowsEditor(pickup, setPickup, 'settings-pickup-windows')}
      <p className="text-[11px] mt-1" style={{ color: 'var(--brand-muted)' }}>{t('orders.windowsHint', 'No windows on a day means customers pick the day and you confirm the time.')}</p>

      {h(t('orders.deliveryTitle', 'Delivery'))}
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p id="settings-delivery-on-label" className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{t('orders.deliveryOn', 'I deliver')}</p>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--brand-muted)' }}>{t('orders.deliveryOnHint', 'Off: customers can only choose pickup. On: they can choose delivery too.')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={deliveryOn}
          aria-labelledby="settings-delivery-on-label"
          onClick={() => setDeliveryOn((v) => !v)}
          // Same switch as Settings' email switches: 44px to tap, muted-ink OFF track.
          className="shrink-0 -my-2.5 inline-flex min-h-[44px] min-w-[52px] items-center justify-center"
          data-testid="settings-delivery-on"
        >
          <span className={`inline-flex h-6 w-11 items-center rounded-full px-1 ${deliveryOn ? 'justify-end' : 'justify-start'}`}
            style={{ background: deliveryOn ? 'var(--brand-primary)' : 'var(--brand-muted)' }}>
            <span className="h-4 w-4 rounded-full bg-white shadow-sm" />
          </span>
        </button>
      </div>
      {deliveryOn && (<>
      {h(t('orders.deliveryWindows', 'Delivery times'))}
      {windowsEditor(delivery, setDelivery, 'settings-delivery-windows')}

      {h(t('orders.feesTitle', 'Delivery fee and minimum'))}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--brand-muted)' }} htmlFor="settings-fee">{t('orders.deliveryFee', 'Delivery fee (₪)')}</label>
          <input id="settings-fee" type="number" inputMode="decimal" min="0" step="0.5" value={fee} onChange={(e) => setFee(e.target.value)} className={`${sel} w-full`} style={selStyle} placeholder="0" data-testid="settings-fee" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--brand-muted)' }} htmlFor="settings-min">{t('orders.minOrder', 'Minimum for delivery (₪)')}</label>
          <input id="settings-min" type="number" inputMode="decimal" min="0" step="1" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} className={`${sel} w-full`} style={selStyle} placeholder="" data-testid="settings-min" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--brand-muted)' }} htmlFor="settings-free-over">{t('orders.freeOver', 'Free delivery from (₪, optional)')}</label>
          <input id="settings-free-over" type="number" inputMode="decimal" min="0" step="1" value={freeOver} onChange={(e) => setFreeOver(e.target.value)} className={`${sel} w-full`} style={selStyle} data-testid="settings-free-over" />
        </div>
      </div>
      {areas.length > 1 && (
        <div className="mt-2" data-testid="settings-area-fees">
          <button type="button" onClick={() => setAreasOpen((v) => !v)} aria-expanded={areasOpen} className="inline-flex items-center gap-1 min-h-[40px] text-sm font-semibold" style={{ color: 'var(--ink)' }}>
            {areasOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {t('orders.areaFees', 'A different fee for some cities')}
          </button>
          {areasOpen && (
            <div className="grid grid-cols-2 gap-2 mt-1">
              {areas.map((a) => (
                <label key={a.slug} className="flex items-center justify-between gap-2 text-sm" style={{ color: 'var(--ink)' }}>
                  <span className="truncate">{(document.documentElement.dir === 'rtl' && a.label_he) || a.label}</span>
                  <input type="number" inputMode="decimal" min="0" step="0.5" value={areaFees[a.slug] ?? ''} placeholder={fee || '0'}
                         onChange={(e) => setAreaFees((m) => ({ ...m, [a.slug]: e.target.value }))} className={`${sel} w-20`} style={selStyle}
                         aria-label={t('orders.areaFeeFor', 'Delivery fee to {{city}}', { city: a.label })} data-testid={`settings-area-fee-${a.slug}`} />
                </label>
              ))}
            </div>
          )}
        </div>
      )}
      </>)}

      {h(t('orderLimits.title', 'Order limits'))}
      {/* So a small kitchen cannot be overbooked: when a day or a time fills,
          the order page stops offering it. Orders you type in yourself are
          never refused. */}
      <div className="grid grid-cols-2 gap-3 mb-4" data-testid="settings-limits">
        <div>
          <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--brand-muted)' }} htmlFor="settings-max-day">{t('orderLimits.perDay', 'Most orders for one day')}</label>
          <input id="settings-max-day" type="number" inputMode="numeric" min="1" step="1" value={maxDay} onChange={(e) => setMaxDay(e.target.value)} className={`${sel} w-full`} style={selStyle} placeholder={t('orderLimits.none', 'No limit')} data-testid="settings-max-day" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--brand-muted)' }} htmlFor="settings-max-window">{t('orderLimits.perWindow', 'Most orders for one pickup or delivery time')}</label>
          <input id="settings-max-window" type="number" inputMode="numeric" min="1" step="1" value={maxWindow} onChange={(e) => setMaxWindow(e.target.value)} className={`${sel} w-full`} style={selStyle} placeholder={t('orderLimits.none', 'No limit')} data-testid="settings-max-window" />
        </div>
        <p className="col-span-2 text-[12px]" style={{ color: 'var(--brand-muted)' }}>{t('orderLimits.hint', 'When a day or a time is full, your order page stops offering it. Orders you enter yourself are always accepted.')}</p>
      </div>
      {h(t('orders.cutoffsTitle', 'Order cutoffs'))}
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-sm" style={{ color: 'var(--ink)' }} data-testid={`cutoff-row-${i}`}>
            <select value={r.for_day} onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, for_day: Number(e.target.value) } : x)))} className={sel} style={selStyle} aria-label={t('orders.cutoffFor', 'Orders for')}>
              {WEEKDAYS.map((d) => <option key={d} value={d} disabled={d !== r.for_day && rows.some((x) => x.for_day === d)}>{dayName(d)}</option>)}
            </select>
            <span>{t('orders.cutoffClose', 'close')}</span>
            <select value={r.closes_day} onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, closes_day: Number(e.target.value) } : x)))} className={sel} style={selStyle} aria-label={t('orders.cutoffOn', 'on')}>
              {WEEKDAYS.map((d) => <option key={d} value={d}>{dayName(d)}</option>)}
            </select>
            <input type="time" value={r.closes_time} onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, closes_time: e.target.value } : x)))} className={sel} style={selStyle} aria-label={t('orders.cutoffAt', 'at')} />
            <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.courierRemove', 'Remove')}><Trash2 size={14} /></button>
          </div>
        ))}
        {rows.length < 7 && (
          <button type="button" onClick={() => setRows((rs) => [...rs, { for_day: WEEKDAYS.find((d) => !rs.some((x) => x.for_day === d)), closes_day: 4, closes_time: '14:00' }])} className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-full text-xs font-semibold border" style={selStyle}>
            <Plus size={13} /> {t('orders.cutoffAdd', 'Another day')}
          </button>
        )}
      </div>

      <div className="mt-4">
        <button type="button" disabled={busy} onClick={save} className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-50" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="settings-save">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {t('orders.saveSettings', 'Save')}
        </button>
      </div>

      <BasketReminderSwitch API={API} auth={auth} businessId={businessId} />
      <TableOrdering API={API} auth={auth} businessId={businessId} />
    </div>
  );
}

/**
 * Standing orders (spec O8): challah every Friday. Made from a card's
 * "Repeat every week"; here they are paused, resumed or stopped. Next
 * week's copy appears on the board by itself.
 */
function StandingPanel({ API, auth, standing, onChanged, onClose }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(null);
  const dayName = (d) => t(`weekday.${d}`, String(d));

  const toggle = async (sd) => {
    setBusy(sd.id);
    try {
      await axios.patch(`${API}/marketplace/standing-orders/${sd.id}`, { active: !sd.active }, auth);
      await onChanged();
    } catch (err) { toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t)); } finally { setBusy(null); }
  };
  const remove = async (sd) => {
    // eslint-disable-next-line no-alert
    if (!window.confirm(t('orders.standingRemoveConfirm', 'Stop the weekly order for {{name}}? Orders already on the board stay.', { name: sd.customer_name }))) return;
    setBusy(sd.id);
    try {
      await axios.delete(`${API}/marketplace/standing-orders/${sd.id}`, auth);
      await onChanged();
    } catch (err) { toast.error(apiErrorMessage(err, t('orders.saveFailed', 'Could not save'), t)); } finally { setBusy(null); }
  };

  return (
    <div className="rounded-2xl border p-4 mb-4 bg-white" style={{ borderColor: 'var(--brand-border)' }} data-testid="standing-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold" style={{ color: 'var(--ink)' }}>{t('orders.standingTitle', 'Weekly orders')}</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--brand-muted)' }}>{t('orders.standingBody', 'Challah every Friday, a box every Sunday. Open any order and tap "Repeat every week" - next week\'s copy appears on the board by itself.')}</p>
        </div>
        <button type="button" onClick={onClose} className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full shrink-0" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.close', 'Close')}><X size={18} /></button>
      </div>
      {standing.length === 0 ? (
        <p className="text-sm mt-3" style={{ color: 'var(--brand-muted)' }}>{t('orders.standingEmpty', 'No weekly orders yet.')}</p>
      ) : (
        <ul className="mt-3 divide-y" style={{ borderColor: 'var(--brand-border)' }}>
          {standing.map((sd) => (
            <li key={sd.id} className="py-2 flex flex-wrap items-center gap-2" style={{ opacity: sd.active ? 1 : 0.6 }} data-testid={`standing-${sd.id}`}>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold" dir="auto" style={{ color: 'var(--ink)' }}>{sd.customer_name} <span className="font-normal" style={{ color: 'var(--brand-muted)' }}>· {dayName(sd.weekday)}{sd.time ? ` ${sd.time}` : ''}</span></div>
                <div className="text-xs whitespace-pre-line" dir="auto" style={{ color: 'var(--brand-muted)' }}>{sd.items}{sd.total != null ? ` · ${money(sd.total, sd.currency)}` : ''}{!sd.active ? ` · ${t('orders.standingPaused', 'paused')}` : ''}</div>
              </div>
              <button type="button" disabled={busy === sd.id} onClick={() => toggle(sd)} className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-full text-xs font-semibold border" style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }} data-testid="standing-toggle">
                {sd.active ? <><Pause size={12} /> {t('orders.standingPause', 'Pause')}</> : <><Play size={12} /> {t('orders.standingResume', 'Resume')}</>}
              </button>
              <button type="button" disabled={busy === sd.id} onClick={() => remove(sd)} className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full" style={{ color: 'var(--brand-muted)' }} aria-label={t('orders.standingStop', 'Stop')} data-testid="standing-remove"><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
