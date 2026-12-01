/**
 * /order/:gigId — a customer orders from a store (Tzvi, 2026-09-08).
 *
 * Products with quantities from what the store lists, a free line for
 * anything else, pickup or delivery, a date the cutoffs allow and one of
 * the store's windows for that weekday, a city the store serves plus the
 * street, name and phone. Email optional: it is what the confirmation
 * and the delivery photo go to. No account needed; a signed-in visitor
 * gets the form pre-filled and the order in their My orders tab.
 *
 * No payment here, ever. The confirmation says how the store takes it.
 *
 * Every rule the server enforces is also applied here, so the customer
 * never meets a refusal they could not see coming: closed days are not
 * pickable, delivery is offered only for served cities and above the
 * minimum, the fee is shown before the button.
 */
import React, { useContext, useEffect, useMemo, useState } from 'react';
import ShabbatClosedBar from '../components/marketplace/ShabbatClosedBar';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { parseItems } from '../utils/storeBasket';
import BirthdayInput, { birthdayOrNull } from '../components/forms/BirthdayInput';
import RemindNextYear from '../components/forms/RemindNextYear';
import RestockNotify from '../components/forms/RestockNotify';
import GoesWith from '../components/forms/GoesWith';

// One id per store listing in this browser, for the left-behind basket
// reminder (backend basket_reminders.py). A new one after each order.
const basketKey = (gigId) => `orderBasketId:${gigId}`;
function basketId(gigId, fresh = false) {
  try {
    let id = fresh ? null : window.localStorage.getItem(basketKey(gigId));
    if (!id) {
      id = (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '');
      window.localStorage.setItem(basketKey(gigId), id);
    }
    return id;
  } catch { return null; }
}
const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { priceText, kindOf } from '../components/forms/PriceKind';
import { PageLoading, LoadFailed, FormConsent } from '../components/common/LoadState';
import { apiErrorMessage } from '../utils/apiError';
import { toast } from 'sonner';
import { Loader2, Minus, Plus, Store as StoreIcon, Bike, Check, ExternalLink, ArrowLeft } from 'lucide-react';
import { API, AuthContext } from '../App';
import PageMeta from '../components/PageMeta';
import { phoneError } from '../utils/phoneValidation';
import { pastCutoff } from '../utils/orderCutoffs';
import { money } from '../utils/currency';
import KeepExploring from '../components/orders/KeepExploring';
import DateField, { toISODate } from '../components/common/DateField';
import CustomFieldInputs from '../components/forms/CustomFieldInputs';
import DiscountCodeInput, { discountOn } from '../components/forms/DiscountCodeInput';
import FreeDeliveryBar from '../components/forms/FreeDeliveryBar';
import NoticeBar from '../components/marketplace/NoticeBar';
import { countStep } from '../utils/tapKind';
import WhatsAppAboutThis, { whatsAppHref, orderMessage, reserveWhatsAppTab } from '../components/marketplace/WhatsAppAboutThis';

// How far ahead a customer can order. The server sets no limit; this keeps
// the calendar to a sensible reach.
const ORDER_AHEAD_DAYS = 90;
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function OrderPage() {
  const { gigId } = useParams();
  const [params] = useSearchParams();
  const { t, i18n } = useTranslation();
  const { user, token } = useContext(AuthContext);
  const [retry, setRetry] = useState(0);
  const [loadErr, setLoadErr] = useState(false);
  const lang = String(i18n.language || 'en').split('-')[0];

  const [data, setData] = useState(null);       // null loading, false not available
  const [qty, setQty] = useState({});           // product id -> qty
  const [picked, setPicked] = useState({});     // product id -> option ids, for "choose up to N" (backend picks)
  const [sided, setSided] = useState({});       // product id -> free side product ids (backend sides_from)
  const [extra, setExtra] = useState('');
  const [notes, setNotes] = useState('');
  // The store's own questions (backend custom_fields.py).
  const [answers, setAnswers] = useState({});
  const [code, setCode] = useState(null);         // a checked discount code
  const [shown, setShown] = useState(null);       // the codes the business shows (FreeDeliveryBar loads them)
  const promo = shown && shown.promo;
  const [fulfilment, setFulfilment] = useState('pickup');
  const [date, setDate] = useState('');
  const [windowKey, setWindowKey] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.whatsapp_number || user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [birthday, setBirthday] = useState('');
  const [remind, setRemind] = useState(null);
  // ?table=5 from a table's QR code (backend tables.py): an order for now,
  // served at the table, no phone or date asked.
  const tableParam = parseInt(params.get('table') || '', 10);
  const tableCode = params.get('k') || '';
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);       // {track_url, total}
  // How far people get (admin overview, "Where people stop").
  useEffect(() => { countStep('order', 'open'); }, []);
  const anyChosen = Object.values(qty).some((n) => n > 0);
  useEffect(() => { if (anyChosen) countStep('order', 'basket'); }, [anyChosen]);

  useEffect(() => {
    document.body.classList.add('orders-bare');
    return () => document.body.classList.remove('orders-bare');
  }, []);

  useEffect(() => {
    axios.get(`${API}/marketplace/order-form/${gigId}`)
      .then(({ data: d }) => {
        setData(d);
        const add = params.get('add');
        if (add && d.products.some((p) => p.id === add)) setQty({ [add]: 1 });
        // From the storefront's basket: ?items=productId:qty,...
        const fromBasket = parseItems(params.get('items'), d.products.flatMap((p) => [p.id, ...(p.options || []).map((o) => `${p.id}::${o.id}`)]));
        if (Object.keys(fromBasket).length) setQty(fromBasket);
        if (d.business.areas.length === 1) setCity(d.business.areas[0].slug);
      })
      .catch((err) => { if (err?.response?.status === 404) setData(false); else setLoadErr(true); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gigId, retry]);

  useEffect(() => {
    if (user) {
      setName((n) => n || user.name || '');
      setPhone((p) => p || user.whatsapp_number || user.phone || '');
      setEmail((e) => e || user.email || '');
    }
  }, [user]);

  // The next 14 days, for explaining WHY a near day is closed (a cutoff
  // only ever bites in the coming week). The calendar itself reaches
  // ORDER_AHEAD_DAYS out: a row of 14 day buttons was the whole choice
  // until 22 Sep 2026 ("it only allows me to choose 2 weeks").
  const days = useMemo(() => {
    if (!data) return [];
    const out = [];
    const start = new Date(`${data.today}T00:00`);
    for (let i = 0; i < 14; i += 1) {
      const d = new Date(start); d.setDate(d.getDate() + i);
      const key = iso(d);
      out.push({ key, dow: d.getDay(), closed: !!pastCutoff(key, data.settings.cutoffs), date: d });
    }
    return out;
  }, [data]);

  // Closed for Shabbat and holidays (backend shabbat.py). Each closure
  // arrives in Israel time with its offset; its first 16 characters are the
  // Israel clock, which is what a pickup time is, wherever the phone is.
  const closures = useMemo(() => (data?.business?.shabbat_closing?.closures || [])
    .map((c) => [String(c.start).slice(0, 16), String(c.end).slice(0, 16)]), [data]);
  const windowsForDay = useMemo(() => {
    if (!data || !date) return [];
    const dow = new Date(`${date}T00:00`).getDay();
    const list = fulfilment === 'delivery' ? data.settings.delivery_windows : data.settings.pickup_windows;
    // A window that touches a closure is not offered at all.
    return (list || []).filter((w) => w.weekday === dow
      && !closures.some(([a, b]) => a < `${date}T${w.end}` && `${date}T${w.start}` < b));
  }, [data, date, fulfilment, closures]);

  // The left-behind basket reminder (backend basket_reminders.py): saved a
  // moment after typing stops, once there is an email and something chosen.
  useEffect(() => {
    if (!data || done) return undefined;
    const chosen = Object.entries(qty).filter(([, n]) => n > 0).map(([key, n]) => ({ key, qty: n }));
    const mail = email.trim();
    if (!chosen.length || !EMAIL_OK.test(mail)) return undefined;
    const id = basketId(gigId);
    if (!id) return undefined;
    const h = setTimeout(() => {
      axios.post(`${API}/marketplace/order-form/${gigId}/basket`, {
        basket_id: id, email: mail, name: name.trim() || null, lines: chosen.slice(0, 60), lang: lang === 'he' ? 'he' : 'en',
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(h);
  }, [data, done, qty, email, name, gigId, lang]);

  useEffect(() => {
    // Keep the chosen window valid for the chosen day.
    if (!windowsForDay.some((w) => `${w.start}-${w.end}` === windowKey)) setWindowKey(windowsForDay[0] ? `${windowsForDay[0].start}-${windowsForDay[0].end}` : '');
  }, [windowsForDay, windowKey]);

  if (loadErr) return <LoadFailed className="py-24" onRetry={() => { setLoadErr(false); setRetry((n) => n + 1); }} />;
  if (data === null) return <PageLoading words={t('loadState.loadingOrder', 'Loading the order form…')} />;
  if (data === false) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center" data-testid="order-unavailable">
        <StoreIcon size={26} className="inline mb-3" style={{ color: 'var(--brand-muted)' }} />
        <h1 className="text-lg font-bold" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{t('order.unavailableTitle', 'This store is not taking orders right now')}</h1>
      </div>
    );
  }

  const bizName = (lang === 'he' && data.business.name_he) || data.business.name;
  const table = data.business.tables_on && tableParam > 0 ? tableParam : null;
  // Counted down to 0 is sold out too (backend restock.available).
  const onSale = (p) => p.in_stock && (p.stock === null || p.stock === undefined || p.stock > 0);
  const products = data.products.filter(onSale);
  const soldOut = data.products.filter((p) => !onSale(p));
  // One currency per store, the server refuses a mixed basket; the fee and
  // the minimum are in that currency too.
  const currency = (products[0] || data.products[0] || {}).currency || 'ILS';
  // One row per thing a customer can pick: the product, or each of its
  // sizes/flavours (backend ProductOption), keyed "product::option".
  const rowsOf = (p) => ((p.options || []).length && !p.picks
    ? p.options.filter((o) => o.in_stock !== false).map((o) => ({
      key: `${p.id}::${o.id}`, product: p, option: o, name: `${p.name} (${o.name})`,
      price: o.price === null || o.price === undefined ? p.price : o.price,
    }))
    : [{ key: p.id, product: p, option: null, name: p.name, price: p.price }]);
  const pickNames = (p) => p.options.filter((o) => (picked[p.id] || []).includes(o.id)).map((o) => o.name).join(', ');
  // The same price as backend orders.choice_line: each chosen option's extra, and more_price past picks_included.
  const isMore = (p) => !!p.picks_included && (picked[p.id] || []).length > p.picks_included;
  const pickPrice = (p) => Number(p.price || 0) + p.options.filter((o) => (picked[p.id] || []).includes(o.id)).reduce((s, o) => s + Number(o.price || 0), 0)
    + (isMore(p) ? Number(p.more_price || 0) : 0);
  const sideList = (p) => (p.sides_from ? data.products.filter((x) => x.group === p.sides_from && onSale(x)) : []);
  const sideMax = (p) => (isMore(p) && p.sides_more) || p.sides || 0;
  const sideNames = (p) => sideList(p).filter((x) => (sided[p.id] || []).includes(x.id)).map((x) => x.name);
  const lines = products.flatMap(rowsOf).filter((r) => (qty[r.key] || 0) > 0).map((r) => {
    const sides = sideNames(r.product);
    const base = r.product.picks && (picked[r.product.id] || []).length ? `${r.product.name} (${pickNames(r.product)})` : r.name;
    return { ...r, qty: qty[r.key], ...(r.product.picks ? { price: pickPrice(r.product) } : {}),
      name: sides.length ? `${base} + ${sides.join(', ')}` : base };
  });
  const togglePick = (p, id) => setPicked((m) => {
    const cur = m[p.id] || [];
    if (cur.includes(id)) {
      const next = cur.filter((x) => x !== id);
      // back to the included picks: the sides go back to the smaller count
      if (p.picks_included && next.length <= p.picks_included) setSided((sm) => ({ ...sm, [p.id]: (sm[p.id] || []).slice(0, p.sides || 0) }));
      return { ...m, [p.id]: next };
    }
    return cur.length >= p.picks ? m : { ...m, [p.id]: [...cur, id] };
  });
  const toggleSide = (p, id) => setSided((m) => {
    const cur = m[p.id] || [];
    if (cur.includes(id)) return { ...m, [p.id]: cur.filter((x) => x !== id) };
    return cur.length >= sideMax(p) ? m : { ...m, [p.id]: [...cur, id] };
  });
  // The menu's own sections ("Platters", "Sauces"), in the order they first appear (backend product group).
  const sections = [...new Set(products.map((p) => p.group || ''))];
  const shownProducts = sections.length > 1 ? sections.flatMap((g) => products.filter((p) => (p.group || '') === g)) : products;
  // A product the business sells for pickup only (a pickup bundle) makes the order a pickup; the server refuses a delivery.
  const pickupOnlyBasket = lines.some((l) => l.product.pickup_only);
  if (pickupOnlyBasket && fulfilment !== 'pickup') setFulfilment('pickup');
  const fromLines = lines.filter((l) => kindOf(l.product) === 'from');
  const subtotal = lines.reduce((s, l) => s + Number(l.price || 0) * l.qty, 0);
  // A counted product (backend stock.py) caps the quantity across its options.
  const maxFor = (p, key) => (p.stock === null || p.stock === undefined ? 99
    : Math.max(0, p.stock - rowsOf(p).filter((r) => r.key !== key).reduce((s, r) => s + (qty[r.key] || 0), 0)));
  // A code comes off the goods, never the delivery (backend discounts.py).
  const discount = lines.length ? discountOn(code, subtotal) : 0;
  // The same rule as backend orders.delivery_fee_for: free from free_over
  // (after the discount), else the city's own fee, else the store's.
  const freeOver = Number(data.settings.free_over || 0);
  const feeFor = (c) => {
    if (freeOver > 0 && subtotal - discount >= freeOver) return 0;
    const area = (data.settings.area_fees || {})[c];
    return Number(area === undefined || area === null ? data.settings.delivery_fee || 0 : area);
  };
  // A free-delivery code (backend discounts.py, 22 Nov 2026) takes the fee off; it only works on a delivery.
  const freeCode = code && code.kind === 'free_delivery';
  const fee = fulfilment === 'delivery' && !freeCode ? feeFor(city) : 0;
  // "Add ₪20 more for free delivery" (Tzvi, 22 Nov 2026): the nearest way to free delivery still ahead, the store's own
  // free-from amount or an advertised free-delivery code's minimum (which then names the code).
  const goods = subtotal - discount;
  const nudge = (() => {
    if (fulfilment !== 'delivery' || fee <= 0 || !lines.length) return null;
    const ways = [];
    if (freeOver > goods) ways.push({ need: freeOver - goods });
    if (promo && Number(promo.min_order) > subtotal && !promo.first_order_only) ways.push({ need: Number(promo.min_order) - subtotal, code: promo.code });
    return ways.sort((a, b) => a.need - b.need)[0] || null;
  })();
  const total = lines.length ? subtotal - discount + fee : null;
  const minOrder = Number(data.settings.min_order || 0);
  const belowMin = fulfilment === 'delivery' && minOrder > 0 && subtotal < minOrder;
  // Delivery only when the store has said it delivers (its own switch in
  // Orders settings) and there is somewhere to deliver to.
  const deliveryPossible = !pickupOnlyBasket && !!data.settings.delivery_on && (data.business.serves_nationwide || data.business.areas.length > 0);
  const phoneErr = phoneError(phone, t);
  // Days and times already at the store's order limits (orders._full).
  const full = data.full || { days: [], windows: [] };
  const windowFull = (day, w) => full.windows.includes(`${day}T${w.start}`);
  const closedNow = data.business.shabbat_closing?.closed_now || null;
  const closedAt = (day, hhmm) => closures.some(([a, b]) => a <= `${day}T${hhmm}` && `${day}T${hhmm}` < b);
  // A day is closed by its cutoff, by being full, or by Shabbat: every
  // window gone, or (a store without windows) closed through the working day.
  const shutDay = (key) => {
    const dow = new Date(`${key}T00:00`).getDay();
    const all = ((fulfilment === 'delivery' ? data.settings.delivery_windows : data.settings.pickup_windows) || []).filter((w) => w.weekday === dow);
    if (all.length) return all.every((w) => windowFull(key, w) || closures.some(([a, b]) => a < `${key}T${w.end}` && `${key}T${w.start}` < b));
    return closedAt(key, '09:00') && closedAt(key, '16:59');
  };
  const closedDay = (d) => { const k = toISODate(d); return !!pastCutoff(k, data.settings.cutoffs) || full.days.includes(k) || shutDay(k); };
  const lastDay = (() => { const d = new Date(`${data.today}T00:00`); d.setDate(d.getDate() + ORDER_AHEAD_DAYS); return toISODate(d); })();
  const chosenFull = !!date && windowsForDay.some((w) => `${w.start}-${w.end}` === windowKey && windowFull(date, w));
  // The first thing still needed, said under the greyed button rather than left to guess.
  const missing = (!lines.length && !extra.trim()) ? t('loadState.needItem', 'Choose something to order.')
    : table ? ''
    : !date ? t('loadState.needDay', 'Choose a day to send your order.')
    : (windowsForDay.length > 0 && !windowKey) ? t('loadState.needTime', 'Choose a time to send your order.')
    : !name.trim() ? t('loadState.needName', 'Add your name to send your order.')
    : !phone.trim() ? t('loadState.needPhone', 'Add a phone number to send your order.')
    : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) ? t('loadState.needEmail', 'Add your email to send your order.')
    : '';
  const canSubmit = !closedNow && !chosenFull && (lines.length > 0 || extra.trim())
    && lines.every((l) => !l.product.picks || (picked[l.product.id] || []).length > 0)
    && (table || (date && !pastCutoff(date, data.settings.cutoffs) && (windowsForDay.length === 0 || windowKey) && name.trim() && phone.trim()))
    && !(phone.trim() && phoneErr)
    && (table || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()))
    && (data.custom_fields || []).every((f) => !f.required || (f.type === 'checkbox' ? answers[f.id] === true : String(answers[f.id] || '').trim()))
    && (table || fulfilment === 'pickup' || (address.trim() && city.trim() && !belowMin));

  const setQ = (id, n, max = 99) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(max, 99, n)) }));

  const submit = async (e) => {
    e.preventDefault();
    if (!canSubmit || busy) return;
    setBusy(true);
    // Opened inside the tap, before the save, or the browser blocks it
    // (WhatsAppAboutThis.jsx). Only when the business has WhatsApp.
    const handoff = data.gig?.whatsapp ? reserveWhatsAppTab() : null;
    try {
      const w = windowsForDay.find((x) => `${x.start}-${x.end}` === windowKey);
      const body = {
        lines: lines.map((l) => ({ product_id: l.product.id, qty: l.qty, option_id: l.option ? l.option.id : null,
          ...(l.product.picks ? { option_ids: picked[l.product.id] || [] } : {}),
          ...((sided[l.product.id] || []).length ? { side_ids: sided[l.product.id] } : {}) })),
        extra_items: extra.trim(), notes: notes.trim(), fulfilment: table ? 'pickup' : fulfilment, date: table ? data.today : date,
        window: !table && w ? { weekday: w.weekday, start: w.start, end: w.end } : null,
        table,
        table_code: table ? tableCode : null,
        city: !table && fulfilment === 'delivery' ? (city.trim() || null) : null,
        address: !table && fulfilment === 'delivery' ? address.trim() : null,
        customer_name: name.trim(), customer_phone: phone.trim(), customer_email: email.trim() || null,
        answers,
        discount_code: code && !(freeCode && fulfilment !== 'delivery') ? code.code : null,
        birthday: data.business.birthday_on ? birthdayOrNull(birthday) : null,
        remind: table ? null : remind,
        lang: lang === 'he' ? 'he' : 'en',
      };
      const { data: res } = await axios.post(`${API}/marketplace/order-form/${gigId}/orders`, body, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
      // Then straight to WhatsApp with the order written in, exactly as the
      // site saved it (Tzvi, 22 Oct 2026). The order already exists here;
      // this is the conversation about it, and the business sees it even
      // if they never open their dashboard.
      let waText = '';
      if (handoff) {
        const link = `${window.location.origin}/orders/track/${res.track_token}`;
        try {
          const { data: tr } = await axios.get(`${API}/marketplace/orders/track/${encodeURIComponent(res.track_token)}`);
          waText = orderMessage(t, tr.items, link);
        } catch {
          waText = orderMessage(t, '', link);
        }
        handoff.go(whatsAppHref(gigId, 'order', waText));
      }
      setDone({ ...res, waText });
      countStep('order', 'done');
      window.scrollTo({ top: 0 });
      // Ordered: nothing to remind about, and the next basket is a new one.
      const bid = basketId(gigId);
      if (bid) axios.post(`${API}/marketplace/order-form/${gigId}/basket/${bid}/ordered`).catch(() => {});
      basketId(gigId, true);
    } catch (err) {
      if (handoff) handoff.close();
      toast.error(apiErrorMessage(err, t('loadState.orderNotSent', 'Your order was not sent. Check your connection and try again.'), t));
    } finally {
      setBusy(false);
    }
  };

  // Why a struck-through day is struck through, said once per weekday: the
  // title tooltip never shows on a phone, which is where this form lives.
  const weekdayName = (wd) => new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'long' }).format(new Date(2024, 0, 7 + wd));
  const closedWhy = (() => {
    const seen = new Set(); const out = [];
    days.filter((d) => d.closed).forEach((d) => {
      const c = pastCutoff(d.key, data.settings.cutoffs);
      if (!c || seen.has(d.dow)) return;
      seen.add(d.dow);
      out.push({ day: weekdayName(d.dow), closesDay: weekdayName(c.closes_day), time: c.closes_time || '00:00' });
    });
    return out;
  })();
  const input = 'w-full px-3 min-h-[44px] rounded-lg border text-base bg-white';
  const inputStyle = { borderColor: 'var(--brand-border)', color: 'var(--ink)' };
  const label = 'block text-xs font-semibold mb-1';
  const labelStyle = { color: 'var(--brand-muted)' };

  if (done) {
    return (
      <div className="max-w-md mx-auto px-4 py-10" data-testid="order-done">
        <PageMeta title={t('order.doneTitle', 'Order sent')} />
        <div className="rounded-2xl border bg-white p-5 text-center" style={{ borderColor: 'var(--brand-border)' }}>
          <span className="inline-grid place-content-center w-12 h-12 rounded-full mb-3" style={{ background: 'var(--status-open-bg)', color: 'var(--status-open)' }}><Check size={22} /></span>
          <h1 className="text-xl font-bold" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{t('order.doneTitle', 'Order sent')}</h1>
          <p className="text-sm mt-2" style={{ color: 'var(--brand-muted)' }}>{t('order.doneBody', '{{name}} has your order. Follow it here:', { name: bizName })}</p>
          <a href={`/orders/track/${done.track_token}`} className="inline-flex items-center gap-1.5 mt-3 px-4 min-h-[44px] rounded-full text-sm font-semibold" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="order-track-link">
            {t('order.follow', 'Follow my order')} <ExternalLink size={14} />
          </a>
          {/* The same message again, for when the automatic one was
              blocked or they came back from WhatsApp without sending. */}
          {data.gig?.whatsapp && done.waText && (
            <WhatsAppAboutThis gigId={gigId} after="order" text={done.waText} testid="order-done-whatsapp"
              label={t('afterOrder.orderWhatsapp', 'Message them on WhatsApp about this order')} />
          )}
          {done.total != null && <p className="text-sm mt-4" style={{ color: 'var(--ink)' }}>{t('order.totalDue', 'Total: {{n}}', { n: money(done.total, done.currency || currency) })}</p>}
          <p className="text-xs mt-2" style={{ color: 'var(--brand-muted)' }}>
            {t('order.payNote', 'Payment goes to the store directly, not through MyIsraelRental.')}
            {data.business.payment_note ? ` ${data.business.payment_note}` : ''}
          </p>
          {(data.business.payment_links || []).length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5 mt-2">
              {data.business.payment_links.map((l, i) => <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="px-3 min-h-[44px] inline-flex items-center rounded-full border text-xs font-semibold" style={inputStyle}>{l.label || l.url}</a>)}
            </div>
          )}
          {email.trim() && <p className="text-xs mt-3" style={{ color: 'var(--brand-muted)' }}>{t('order.emailSent', 'We emailed the details to {{email}}.', { email: email.trim() })}</p>}
        </div>
        <KeepExploring token={done.track_token} businessName={bizName} currency={done.currency || currency} />
      </div>
    );
  }

  if (data.paused?.active) {
    const back = data.paused.back_on && new Date(`${data.paused.back_on}T12:00:00`).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long' });
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center" data-testid="order-paused">
        <PageMeta title={t('order.title', 'Order from {{name}}', { name: bizName })} />
        <StoreIcon size={26} className="inline mb-3" style={{ color: 'var(--brand-muted)' }} />
        <h1 className="text-lg font-bold" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{bizName}</h1>
        <p className="text-sm mt-2" dir="auto" style={{ color: 'var(--ink)' }}>
          {data.paused.note || (back ? t('pauseOrders.closedUntil', 'We are not taking orders until {{date}}.', { date: back }) : t('pauseOrders.closed', 'We are not taking orders right now.'))}
        </p>
        <Link to={`/businesses/${gigId}`} className="inline-block text-sm underline mt-4" style={{ color: 'var(--brand-muted)' }}>{t('pauseOrders.seePage', 'See our page')}</Link>
      </div>
    );
  }
  return (
    <div className="max-w-md mx-auto px-4 py-6" data-testid="order-page">
      <PageMeta title={t('order.title', 'Order from {{name}}', { name: bizName })} />
      <Link to={`/businesses/${gigId}`} className="inline-flex items-center gap-1 text-sm mb-4" style={{ color: 'var(--brand-muted)' }}><ArrowLeft size={14} className="rtl:rotate-180" /> {bizName}</Link>
      <div className="flex items-center gap-3 mb-5">
        {data.business.logo_url && <img src={data.business.logo_url} alt="" className="w-11 h-11 rounded-xl object-cover" />}
        <h1 className="text-xl font-bold" style={{ color: 'var(--ink)', fontFamily: 'var(--font-head)' }}>{t('order.title', 'Order from {{name}}', { name: bizName })}</h1>
      </div>
      {!table && <FreeDeliveryBar gigId={gigId} currency={currency} className="mb-4" onPromo={setShown} />}
      {table && (
        <p className="mb-4 rounded-2xl px-4 py-3 text-sm font-semibold" style={{ background: 'var(--ink)', color: 'var(--action-ink)' }} data-testid="order-table">
          {t('tableOrder.banner', 'Table {{n}}: order here and it is brought to your table.', { n: table })}
        </p>
      )}

      <NoticeBar business={data.business} className="mb-4" />
      {closedNow && <ShabbatClosedBar closedNow={closedNow} className="mb-4" />}
      <form onSubmit={submit} className="space-y-5">
        {/* 1. What */}
        <section className="rounded-2xl border bg-white p-3" style={{ borderColor: 'var(--brand-border)' }}>
          <h2 className="text-sm font-bold mb-2" style={{ color: 'var(--ink)' }}>{t('order.what', 'What would you like?')}</h2>
          {products.length === 0 && <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>{t('order.noProducts', 'This store has not listed products yet - write what you want below.')}</p>}
          {sections.length > 2 && (
            // Tabs that jump to each section, like a delivery app's menu (Bawk Bawk's 34 items, 24 Nov 2026).
            <nav className="sticky top-0 z-10 -mx-3 px-3 py-2 bg-white flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }} data-testid="order-tabs">
              {sections.map((g, k) => (
                <button key={g || '-'} type="button" dir="auto"
                  onClick={() => document.getElementById(`order-sec-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="shrink-0 rounded-full border px-3 h-11 text-xs font-semibold whitespace-nowrap"
                  style={{ borderColor: 'var(--brand-border)', color: 'var(--ink)' }}>
                  {g || t('order.moreItems', 'More')}
                </button>
              ))}
            </nav>
          )}
          <ul className="divide-y" style={{ borderColor: 'var(--brand-border)' }}>
            {shownProducts.map((p, i) => {
              const rows = rowsOf(p);
              const heading = sections.length > 1 && (i === 0 || (shownProducts[i - 1].group || '') !== (p.group || ''));
              const stepper = (r) => {
                const max = maxFor(p, r.key);
                return (
                  <div className="inline-flex items-center rounded-full border shrink-0" style={{ borderColor: 'var(--brand-border)' }}>
                    <button type="button" onClick={() => setQ(r.key, (qty[r.key] || 0) - 1, max)} className="w-11 h-11 grid place-content-center rounded-full" aria-label={t('order.less', 'Less')} style={{ color: 'var(--ink)' }}><Minus size={14} /></button>
                    <span className="w-6 text-center text-sm font-semibold tabular-nums" style={{ color: 'var(--ink)' }} data-testid={`order-qty-${r.key}`}>{qty[r.key] || 0}</span>
                    <button type="button" disabled={(qty[r.key] || 0) >= max} onClick={() => setQ(r.key, (qty[r.key] || 0) + 1, max)} className="w-11 h-11 grid place-content-center rounded-full disabled:opacity-30" aria-label={t('order.more', 'More')} style={{ color: 'var(--ink)' }} data-testid={`order-add-${r.key}`}><Plus size={14} /></button>
                  </div>
                );
              };
              const few = p.stock !== null && p.stock !== undefined && p.stock <= 5;
              return (
                <React.Fragment key={p.id}>
                {heading && (
                  <li id={`order-sec-${sections.indexOf(p.group || '')}`} className="pt-4 pb-1 text-xs font-bold uppercase tracking-wide scroll-mt-16" dir="auto" style={{ color: 'var(--brand-muted)' }} data-testid="order-section">
                    {p.group || t('order.moreItems', 'More')}
                  </li>
                )}
                <li className="py-2" data-testid={`order-product-${p.id}`}>
                  <div className="flex items-center gap-3">
                    {p.image && <img src={p.image} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold" dir="auto" style={{ color: 'var(--ink)' }}>{p.name}</div>
                      <div className="text-xs" style={{ color: 'var(--brand-muted)' }}>
                        {rows[0].option ? '' : priceText(t, p, p.currency || currency)}{p.description ? `${rows[0].option ? '' : ' · '}${p.description}` : ''}
                        {few && <span data-testid={`order-left-${p.id}`}> · {t('order.left', '{{count}} left', { count: p.stock })}</span>}
                        {p.available_until && <span data-testid={`order-until-${p.id}`}> · {t('season.until', 'Order by {{d}}', { d: new Date(`${p.available_until}T12:00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' }) })}</span>}
                      </div>
                    </div>
                    {kindOf(p) === 'quote' ? (
                      <Link to={`/services/gig/${gigId}?ask=${encodeURIComponent(p.id)}`} className="shrink-0 px-3 min-h-[44px] inline-flex items-center rounded-full border text-xs font-semibold" style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }} data-testid={`order-ask-${p.id}`}>{t('priceKind.ask', 'Ask for a price')}</Link>
                    ) : !rows[0].option && stepper(rows[0])}
                  </div>
                  {rows[0].option && kindOf(p) !== 'quote' && (
                    <ul className="mt-1 ps-3 space-y-1">
                      {rows.map((r) => (
                        <li key={r.key} className="flex items-center gap-3" data-testid={`order-option-${r.key}`}>
                          <span className="flex-1 min-w-0 text-sm" dir="auto" style={{ color: 'var(--ink)' }}>{r.option.name}</span>
                          <span className="text-xs tabular-nums" style={{ color: 'var(--brand-muted)' }}>{kindOf(p) === 'from' ? t('priceKind.fromPrice', 'from {{price}}', { price: money(r.price, p.currency || currency) }) : money(r.price, p.currency || currency)}</span>
                          {stepper(r)}
                        </li>
                      ))}
                    </ul>
                  )}
                  {p.picks && (p.options || []).length > 0 && kindOf(p) !== 'quote' && (
                    <fieldset className="mt-1 ps-3" data-testid={`order-picks-${p.id}`}>
                      <legend className="text-xs" style={{ color: 'var(--brand-muted)' }}>
                        {t('order.pickUpTo', 'Choose up to {{n}}', { n: p.picks })} · {(picked[p.id] || []).length}/{p.picks}
                        {!!p.picks_included && !!p.more_price && <> · {t('order.pickMore', '{{n}} included, more for {{price}}', { n: p.picks_included, price: money(p.more_price, p.currency || currency) })}</>}
                      </legend>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {p.options.filter((o) => o.in_stock !== false).map((o) => {
                          const on = (picked[p.id] || []).includes(o.id);
                          return (
                            <button key={o.id} type="button" aria-pressed={on} onClick={() => togglePick(p, o.id)}
                              className="px-3 min-h-[44px] rounded-full border text-sm" dir="auto"
                              style={on ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' } : { borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
                              data-testid={`order-pick-${p.id}-${o.id}`}>
                              {o.name}{Number(o.price) > 0 ? ` +${money(o.price, p.currency || currency)}` : ''}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}
                  {sideList(p).length > 0 && kindOf(p) !== 'quote' && (
                    <fieldset className="mt-1 ps-3" data-testid={`order-sides-${p.id}`}>
                      <legend className="text-xs" style={{ color: 'var(--brand-muted)' }}>
                        {t('order.sidesIncluded', '{{group}}: {{n}} included', { n: sideMax(p), group: p.sides_from })} · {(sided[p.id] || []).length}/{sideMax(p)}
                      </legend>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {sideList(p).map((x) => {
                          const on = (sided[p.id] || []).includes(x.id);
                          return (
                            <button key={x.id} type="button" aria-pressed={on} onClick={() => toggleSide(p, x.id)}
                              className="px-3 min-h-[44px] rounded-full border text-sm" dir="auto"
                              style={on ? { background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' } : { borderColor: 'var(--brand-border)', color: 'var(--ink)' }}
                              data-testid={`order-side-${p.id}-${x.id}`}>
                              {x.name}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}
                </li>
                </React.Fragment>
              );
            })}
          </ul>
          <GoesWith gigId={gigId} products={products} qty={qty} onAdd={(key) => setQ(key, (qty[key] || 0) + 1)} currency={currency} />
          {/* Sold out right now, with "Tell me when it's back" (backend restock.py). */}
          {soldOut.length > 0 && (
            <div className="mt-3 pt-3 border-t" style={{ borderColor: 'var(--brand-border)' }} data-testid="order-sold-out">
              <p className="text-xs font-semibold mb-1" style={{ color: 'var(--brand-muted)' }}>{t('restock.title', 'Sold out right now')}</p>
              <ul className="space-y-2">
                {soldOut.map((p) => (
                  <li key={p.id} className="flex items-start gap-3" data-testid={`order-soldout-${p.id}`}>
                    {p.image && <img src={p.image} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0 opacity-60" />}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm" dir="auto" style={{ color: 'var(--brand-muted)' }}>{p.name}</div>
                      <RestockNotify gigId={gigId} productId={p.id} initialEmail={email.trim()} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* Items the list does not have. The store gets them with the
              items; "Notes" further down is for instructions. */}
          <label className={`${label} mt-3`} style={labelStyle} htmlFor="order-extra">{t('order.extraLabel', 'Something not on the list?')} · {t('orders.optional', 'optional')}</label>
          <input id="order-extra" value={extra} onChange={(e) => setExtra(e.target.value)} dir="auto" placeholder={t('order.extraPh', 'e.g. 1 gluten-free challah')} className={input} style={inputStyle} data-testid="order-extra" />
        </section>

        {/* 2. How (not for a table: it is now, at the table) */}
        {!table && (
        <section className="rounded-2xl border bg-white p-3 space-y-3" style={{ borderColor: 'var(--brand-border)' }}>
          {!deliveryPossible && (
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--ink)' }} data-testid="order-pickup-only">
              <StoreIcon size={14} aria-hidden="true" /> {t('order.pickupOnly', 'Pickup only')}
            </p>
          )}
          {/* The store delivers, but something in the basket is pickup only: say which, so the vanished choice makes sense (UI audit 18 Nov 2026). */}
          {pickupOnlyBasket && !!data.settings.delivery_on && (
            <p className="text-sm" style={{ color: 'var(--brand-muted)' }} data-testid="order-pickup-only-why">
              {t('order.pickupOnlyBecause', '{{name}} is pickup only, so this order is a pickup.', { name: lines.find((l) => l.product.pickup_only).product.name })}
            </p>
          )}
          {deliveryPossible && (
          <div className="grid grid-cols-2 gap-1 rounded-lg p-1" style={{ background: 'var(--surface-muted)' }} role="radiogroup">
            {[['pickup', StoreIcon, t('orders.pickup', 'Pickup')], ['delivery', Bike, t('orders.delivery', 'Delivery')]].map(([v, Icon, lbl]) => (
              <button key={v} type="button" role="radio" aria-checked={fulfilment === v} onClick={() => setFulfilment(v)} className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-md text-sm font-semibold disabled:opacity-40" style={fulfilment === v ? { background: 'var(--ink)', color: 'var(--action-ink)' } : { color: 'var(--ink)' }} data-testid={`order-fulfilment-${v}`}>
                <Icon size={14} /> {lbl}{v === 'delivery' && fee > 0 ? ` · ${money(fee, currency)}` : ''}
              </button>
            ))}
          </div>
          )}
          {fulfilment === 'delivery' && (
            <div className="space-y-2">
              <div>
                <label className={label} style={labelStyle} htmlFor="order-address">{t('order.street', 'Street address')}</label>
                <input id="order-address" value={address} onChange={(e) => setAddress(e.target.value)} dir="auto" autoComplete="street-address" className={input} style={inputStyle} placeholder={t('order.streetPh', 'Street, number, floor')} required data-testid="order-address" />
              </div>
              <div>
                <label className={label} style={labelStyle} htmlFor="order-city">{t('order.city', 'City')}</label>
                {data.business.serves_nationwide ? (
                  <input id="order-city" value={city} onChange={(e) => setCity(e.target.value)} dir="auto" autoComplete="address-level2" maxLength={80} className={input} style={inputStyle} required data-testid="order-city" />
                ) : (
                  <select id="order-city" value={city} onChange={(e) => setCity(e.target.value)} className={input} style={inputStyle} required data-testid="order-city">
                    <option value="">{t('order.cityPick', 'Where the store delivers')}</option>
                    {data.business.areas.map((a) => <option key={a.slug} value={a.slug}>{(lang === 'he' && a.label_he) || a.label}</option>)}
                  </select>
                )}
              </div>
              {freeOver > 0 && (
                <p className="text-xs" style={{ color: 'var(--brand-muted)' }} data-testid="order-free-over">
                  {fee === 0 && subtotal - discount >= freeOver
                    ? t('order.freeDelivery', 'Free delivery on this order')
                    : t('order.freeOver', 'Free delivery from {{n}}', { n: money(freeOver, currency) })}
                </p>
              )}
              {minOrder > 0 && (
                <p className="text-xs" style={{ color: belowMin ? 'var(--ink)' : 'var(--brand-muted)' }} data-testid="order-min">
                  {t('order.minOrder', 'Delivery from {{n}}', { n: money(minOrder, currency) })}{belowMin ? ` · ${t('order.belowMin', 'add a little more, or choose pickup')}` : ''}
                </p>
              )}
            </div>
          )}

          <div>
            <span className={label} style={labelStyle}>{t('order.when', 'When?')}</span>
            <DateField
              value={date}
              onChange={setDate}
              min={data.today}
              max={lastDay}
              isDisabled={closedDay}
              clearable={false}
              placeholder={t('order.pickDay', 'Pick a day')}
              className={input}
              style={inputStyle}
              testid="order-date"
            />
            {closedWhy.length > 0 && (
              <p id="order-closed-why" className="text-[11px] mt-1" style={{ color: 'var(--brand-muted)' }} data-testid="order-closed-why">
                {closedWhy.map((c) => t('order.closedWhy', '{{day}} orders close {{closesDay}} at {{time}}', c)).join('. ')}.
              </p>
            )}
            {windowsForDay.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2" role="radiogroup" data-testid="order-windows">
                {windowsForDay.map((w) => {
                  const k = `${w.start}-${w.end}`;
                  const isFull = windowFull(date, w);
                  return (
                    <button key={k} type="button" role="radio" aria-checked={windowKey === k} disabled={isFull} onClick={() => setWindowKey(k)} className="px-3 min-h-[44px] rounded-full text-xs font-semibold border tabular-nums disabled:opacity-50" style={windowKey === k && !isFull ? { background: 'var(--ink)', color: 'var(--action-ink)', borderColor: 'var(--ink)' } : inputStyle}>
                      {w.start}–{w.end}{isFull ? ` · ${t('orderLimits.full', 'Full')}` : ''}
                    </button>
                  );
                })}
              </div>
            )}
            {date && windowsForDay.length === 0 && <p className="text-xs mt-1" style={{ color: 'var(--brand-muted)' }}>{t('order.noWindows', 'The store will confirm the time with you.')}</p>}
            {data.business.shabbat_closing && (
              <p className="text-[11px] mt-1" style={{ color: 'var(--brand-muted)' }} data-testid="order-shabbat-note">
                {t('shabbatClosing.formNote', 'Closed on Shabbat and holidays, so those times are not offered.')}
              </p>
            )}
          </div>
        </section>
        )}

        {/* 3. Who */}
        <section className="rounded-2xl border bg-white p-3 space-y-3" style={{ borderColor: 'var(--brand-border)' }}>
          <div>
            <label className={label} style={labelStyle} htmlFor="order-name">{t('order.name', 'Your name')}{table ? ` · ${t('orders.optional', 'optional')}` : ''}</label>
            <input id="order-name" value={name} onChange={(e) => setName(e.target.value)} dir="auto" className={input} style={inputStyle} required={!table} data-testid="order-name" />
          </div>
          {!table && (
          <div>
            <label className={label} style={labelStyle} htmlFor="order-phone">{t('order.phone', 'Mobile')}</label>
            <input id="order-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={input} style={{ ...inputStyle, borderColor: phoneErr ? 'var(--ink)' : 'var(--brand-border)' }} placeholder="050-123-4567" required data-testid="order-phone" />
            {phoneErr && <p className="text-[11px] mt-1" style={{ color: 'var(--ink)' }}>{phoneErr}</p>}
            <p className="text-[11px] mt-1" style={{ color: 'var(--brand-muted)' }} data-testid="order-phone-why">{t('order.phoneWhy', 'Use a number that can get text messages, so you get updates about your order.')}</p>
            {fulfilment === 'delivery' && <p className="text-[11px] mt-1" style={{ color: 'var(--brand-muted)' }}>{t('orders.track.phoneNotice', 'The delivery person will see your number to reach you.')}</p>}
          </div>
          )}
          <div>
            <label className={label} style={labelStyle} htmlFor="order-email">{t('order.email', 'Email')}{table ? ` · ${t('orders.optional', 'optional')}` : ''}</label>
            <input id="order-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} style={inputStyle} placeholder="name@example.com" required={!table} data-testid="order-email" />
            <p className="text-[11px] mt-1" style={{ color: 'var(--brand-muted)' }}>{t('order.emailWhy', 'We email your order confirmation and updates here, and the delivery photo when it arrives.')} {t('order.emailBasket', 'If you leave without ordering, we send one reminder of what you chose.')}</p>
          </div>
          {data.business.birthday_on && (
            <BirthdayInput value={birthday} onChange={setBirthday} businessName={bizName} testid="order-birthday" />
          )}
          {!table && <RemindNextYear onChange={setRemind} />}
          <div>
            <label className={label} style={labelStyle} htmlFor="order-notes">{t('orders.notes', 'Notes')} · {t('orders.optional', 'optional')}</label>
            <input id="order-notes" value={notes} onChange={(e) => setNotes(e.target.value)} dir="auto" className={input} style={inputStyle} placeholder={t('orders.notesPh', '"No nuts", "leave with the neighbour"')} aria-describedby="order-notes-hint" data-testid="order-notes" />
            <p id="order-notes-hint" className="text-[11px] mt-1" style={{ color: 'var(--brand-muted)' }}>{t('loadState.storeSees', 'The store reads this with your order.')}</p>
          </div>
          <CustomFieldInputs fields={data.custom_fields} values={answers} onChange={setAnswers} testid="order-custom-fields" />
          {!user && (
            <p className="text-[11px]" style={{ color: 'var(--brand-muted)' }}>
              {t('order.signInHint', 'Have an account?')} <Link to={`/auth/login?redirect=${encodeURIComponent(`/order/${gigId}`)}`} className="underline" style={{ color: 'var(--ink)' }}>{t('order.signIn', 'Sign in')}</Link> {t('order.signInWhy', 'to fill this in and keep your orders in one place.')}
            </p>
          )}
        </section>

        {/* 4. Total + send */}
        <div className="rounded-2xl border bg-white p-3" style={{ borderColor: 'var(--brand-border)' }}>
          {lines.length > 0 && (
            <div className="mb-2">
              <DiscountCodeInput businessId={data.business.id} form="orders" amount={subtotal} phone={phone} currency={currency} applied={code} onApplied={setCode} initialCode={params.get('ref')} offers={(shown && shown.offers) || []} />
            </div>
          )}
          {lines.length > 0 && (
            <ul className="text-sm mb-2" style={{ color: 'var(--ink)' }} data-testid="order-summary">
              {lines.map((l) => <li key={l.key} className="flex justify-between"><span dir="auto">{l.qty} × {l.name}</span><span className="tabular-nums">{money(Number(l.price) * l.qty, currency)}</span></li>)}
              {discount > 0 && <li className="flex justify-between" style={{ color: '#1F5F3A' }} data-testid="order-discount"><span>{t('discounts.line', 'Discount {{code}}', { code: code.code })}</span><span className="tabular-nums">−{money(discount, currency)}</span></li>}
              {freeCode && fulfilment === 'delivery' && <li className="flex justify-between" style={{ color: '#1F5F3A' }} data-testid="order-free-delivery-code"><span>{t('order.deliveryFee', 'Delivery')}</span><span>{t('discounts.freeWithCode', 'Free with {{code}}', { code: code.code })}</span></li>}
              {freeCode && fulfilment !== 'delivery' && <li className="text-xs" style={{ color: 'var(--brand-muted)' }} data-testid="order-free-delivery-pickup">{t('discounts.freeNeedsDelivery', 'Code {{code}} gives free delivery: choose delivery to use it.', { code: code.code })}</li>}
              {nudge && <li className="text-xs font-semibold" style={{ color: 'var(--ink)' }} data-testid="order-free-nudge">{nudge.code
                ? t('order.addForFreeCode', 'Add {{n}} more for free delivery with code {{code}}', { n: money(Math.ceil(nudge.need * 100) / 100, currency), code: nudge.code })
                : t('order.addForFree', 'Add {{n}} more for free delivery', { n: money(Math.ceil(nudge.need * 100) / 100, currency) })}</li>}
              {fee > 0 && <li className="flex justify-between"><span>{t('order.deliveryFee', 'Delivery')}</span><span className="tabular-nums">{money(fee, currency)}</span></li>}
              <li className="flex justify-between font-bold border-t mt-1 pt-1" style={{ borderColor: 'var(--brand-border)' }}><span>{fromLines.length ? t('priceKind.totalFrom', 'Total, starting at') : t('order.total', 'Total')}</span><span className="tabular-nums" data-testid="order-total">{money(total, currency)}</span></li>
            </ul>
          )}
          <button type="submit" disabled={!canSubmit || busy} className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] rounded-full text-base font-semibold disabled:opacity-50" style={{ background: 'var(--action)', color: 'var(--action-ink)' }} data-testid="order-submit">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {t('order.submit', 'Send my order')}
          </button>
          {fromLines.length > 0 && <p className="text-xs text-center mt-2" style={{ color: 'var(--ink)' }} data-testid="order-from-note">{t('priceKind.confirmNote', 'The store confirms the final price of {{names}} before making it. You will see it on your order page.', { names: fromLines.map((l) => l.product.name).join(', ') })}</p>}
          {!canSubmit && !busy && missing && <p className="text-xs text-center mt-2" style={{ color: 'var(--ink)' }} data-testid="order-missing">{missing}</p>}
          <p className="text-[11px] text-center mt-2" style={{ color: 'var(--brand-muted)' }}>{t('order.payNote', 'Payment goes to the store directly, not through MyIsraelRental.')}</p>
          <FormConsent className="text-[11px] text-center mt-1" />
        </div>
      </form>
    </div>
  );
}
