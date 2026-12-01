/**
 * One product's stock count and its sizes/flavours (backend shared.py
 * ProductItem.stock / options, stock.py). Folded behind one link so the
 * product row stays as short as it was for the many businesses that use
 * neither; opens by itself when the product already has either.
 */
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

const box = 'px-3 py-2 min-h-[44px] rounded-lg border bg-white text-sm';
const boxStyle = { borderColor: 'var(--brand-border)' };

/** Tidy for saving: numbers as numbers, empty rows dropped. */
export function cleanExtras(o) {
  const stock = o.stock === '' || o.stock === null || o.stock === undefined ? null : Math.max(0, parseInt(o.stock, 10) || 0);
  const low = o.low_stock_at === '' || o.low_stock_at === null || o.low_stock_at === undefined ? null : Math.max(1, parseInt(o.low_stock_at, 10) || 1);
  const options = (o.options || [])
    .map((x) => {
      const p = x.price === '' || x.price === null || x.price === undefined ? null : parseFloat(x.price);
      return { ...(x.id ? { id: x.id } : {}), name: String(x.name || '').trim().slice(0, 40), price: Number.isFinite(p) ? p : null, in_stock: x.in_stock !== false };
    })
    .filter((x) => x.name);
  const goesWith = (o.goes_with || []).filter(Boolean).slice(0, 4);
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : null);
  // "Choose up to N" (backend ProductItem.picks): only with 2+ choices; 1 or empty is the usual pick-one.
  const n = parseInt(o.picks, 10);
  const picks = options.length >= 2 && n >= 2 ? Math.min(n, 10, options.length) : null;
  // The price covers `picks_included`; more cost `more_price` once. Free sides from one group (backend choice_line).
  const num = (v, lo, hi) => { const x = parseInt(v, 10); return Number.isFinite(x) && x >= lo && x <= hi ? x : null; };
  const incl = picks ? num(o.picks_included, 1, picks - 1) : null;
  const more = incl ? parseFloat(o.more_price) : NaN;
  const sidesFrom = String(o.sides_from || '').trim() || null;
  const sides = sidesFrom ? num(o.sides, 1, 10) : null;
  const sidesMore = sides && incl ? num(o.sides_more, sides + 1, 10) : null;
  return { stock, low_stock_at: stock === null ? null : low, options, picks, goes_with: goesWith,
    picks_included: incl, more_price: incl && Number.isFinite(more) && more >= 0 ? more : null,
    sides_from: sides ? sidesFrom : null, sides, sides_more: sidesMore,
    available_from: date(o.available_from), available_until: date(o.available_until),
    // only sent once set, so an untouched product still compares equal to its original
    pickup_only: o.pickup_only ? true : ('pickup_only' in o ? false : null) };
}

export default function ProductExtras({ option: o, onChange, i, others = [] }) {
  const { t } = useTranslation();
  const has = (o.stock !== null && o.stock !== undefined && o.stock !== '') || (o.options || []).length > 0 || !!o.picks || !!o.sides_from || (o.goes_with || []).length > 0 || !!o.available_from || !!o.available_until || !!o.pickup_only;
  const [open, setOpen] = useState(has);
  const opts = o.options || [];
  const setOpt = (k, patch) => onChange({ options: opts.map((x, j) => (j === k ? { ...x, ...patch } : x)) });
  // The listing's own sections ("Signature Sauces"), for "comes with" (backend sides_from).
  const groups = [...new Set(others.map((x) => String(x.group || '').trim()).filter(Boolean))];
  const many = o.picks > 1;

  return (
    <div className="text-sm" data-testid={`product-extras-${i}`}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
              className="inline-flex items-center gap-1 min-h-[44px] font-semibold text-gray-700" data-testid={`product-extras-toggle-${i}`}>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {t('editListing.extrasPairs2', 'Stock count, sizes, pickup only, and what goes with it')}
      </button>
      {open && (
        <div className="space-y-3 rounded-lg p-3" style={{ background: '#F9FAFB' }}>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2">
              {t('editListing.stock', 'How many you have')}
              <input type="number" min="0" inputMode="numeric" value={o.stock ?? ''} className={`${box} w-32`} style={boxStyle}
                     onChange={(e) => onChange({ stock: e.target.value, ...(Number(e.target.value) > 0 ? { in_stock: true } : {}) })}
                     placeholder={t('editListing.stockPh', 'Not counted')} data-testid={`product-stock-${i}`} />
            </label>
            {o.stock !== null && o.stock !== undefined && o.stock !== '' && (
              <label className="inline-flex items-center gap-2">
                {t('editListing.lowAt', 'Email me when it falls to')}
                <input type="number" min="1" inputMode="numeric" value={o.low_stock_at ?? ''} className={`${box} w-20`} style={boxStyle}
                       onChange={(e) => onChange({ low_stock_at: e.target.value })} data-testid={`product-low-${i}`} />
              </label>
            )}
          </div>
          <p className="text-xs text-gray-600">{t('editListing.stockHelp', 'Orders on your page take from the count. At 0 it shows as sold out. Leave empty if you do not count.')}</p>

          {/* Pickup only (backend orders.py refuses a delivery with it), e.g. a pickup bundle. */}
          <label className="inline-flex items-center gap-2 min-h-[44px]">
            <input type="checkbox" checked={!!o.pickup_only} onChange={(e) => onChange({ pickup_only: e.target.checked })} data-testid={`product-pickup-only-${i}`} />
            {t('editListing.pickupOnly', 'Pickup only (cannot be delivered)')}
          </label>

          {/* A holiday or seasonal item (backend seasonal.py). */}
          <div data-testid={`product-season-${i}`}>
            <p className="font-semibold text-gray-700">{t('editListing.season', 'Only on sale between')}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <input type="date" value={o.available_from || ''} onChange={(e) => onChange({ available_from: e.target.value })} className={box} style={boxStyle}
                     aria-label={t('editListing.seasonFrom', 'From')} data-testid={`product-from-${i}`} />
              <span className="text-gray-600">–</span>
              <input type="date" value={o.available_until || ''} min={o.available_from || undefined} onChange={(e) => onChange({ available_until: e.target.value })} className={box} style={boxStyle}
                     aria-label={t('editListing.seasonUntil', 'Last day to order')} data-testid={`product-until-${i}`} />
              {(o.available_from || o.available_until) && (
                <button type="button" onClick={() => onChange({ available_from: '', available_until: '' })} className="text-xs underline min-h-[36px] text-gray-600">{t('editListing.seasonClear', 'All year')}</button>
              )}
            </div>
            <p className="text-xs text-gray-600 mt-1">{t('editListing.seasonHelp', 'For holiday items: it appears on your page on the first day and disappears after the last day to order. Leave empty to sell it all year.')}</p>
          </div>

          <div>
            <p className="font-semibold text-gray-700">{t('editListing.choices', 'Sizes, flavours or colours')}</p>
            <p className="text-xs text-gray-600 mb-2">{many ? t('editListing.choicesHelpMany', 'A price on a choice is added to the product price when it is chosen, e.g. Grilled chicken 5.') : t('editListing.choicesHelp', 'The customer picks one. Leave the price empty to use the product price.')}</p>
            {opts.length >= 2 && (
              <label className="inline-flex items-center gap-2 mb-2">
                {t('editListing.picksLabel', 'The customer chooses')}
                <select value={o.picks || 1} onChange={(e) => onChange({ picks: Number(e.target.value) > 1 ? Number(e.target.value) : null })}
                        className={box} style={boxStyle} data-testid={`product-picks-${i}`}>
                  {Array.from({ length: Math.min(10, opts.length) }, (_, k) => k + 1).map((n) => (
                    <option key={n} value={n}>{n === 1 ? t('editListing.picksOne', 'one') : t('editListing.picksUpTo', 'up to {{n}}', { n })}</option>
                  ))}
                </select>
                {o.picks > 1 && <span className="text-xs text-gray-600">{t('editListing.picksHelp', 'at the product price, e.g. a platter of 3 flavours')}</span>}
              </label>
            )}
            {many && (
              <div className="flex flex-wrap items-center gap-2 mb-2" data-testid={`product-more-${i}`}>
                {t('editListing.picksIncluded', 'The price includes')}
                <select value={o.picks_included || ''} onChange={(e) => onChange({ picks_included: e.target.value ? Number(e.target.value) : null })}
                        className={box} style={boxStyle} data-testid={`product-picks-included-${i}`}>
                  <option value="">{t('editListing.picksAll', 'all {{n}}', { n: o.picks })}</option>
                  {Array.from({ length: o.picks - 1 }, (_, k) => k + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                {!!o.picks_included && (
                  <label className="inline-flex items-center gap-2">
                    {t('editListing.morePrice', 'More, up to {{n}}, for', { n: o.picks })}
                    <input type="number" min="0" value={o.more_price ?? ''} onChange={(e) => onChange({ more_price: e.target.value })}
                           className={`${box} w-24`} style={boxStyle} data-testid={`product-more-price-${i}`} />
                  </label>
                )}
              </div>
            )}
            <ul className="space-y-2">
              {opts.map((x, k) => (
                <li key={x.id || k} className="flex flex-wrap items-center gap-2">
                  <input value={x.name || ''} maxLength={40} onChange={(e) => setOpt(k, { name: e.target.value })} dir="auto"
                         placeholder={t('editListing.choicePh', 'e.g. Large')} className={`${box} flex-1 min-w-[8rem]`} style={boxStyle} data-testid={`product-choice-${i}-${k}`} />
                  <input type="number" min="0" value={x.price ?? ''} onChange={(e) => setOpt(k, { price: e.target.value })}
                         placeholder={many ? t('editListing.choiceExtra', 'Extra') : t('editListing.choicePrice', 'Price')} className={`${box} w-24`} style={boxStyle} aria-label={many ? t('editListing.choiceExtra', 'Extra') : t('editListing.choicePrice', 'Price')} />
                  <label className="inline-flex items-center gap-1 min-h-[44px]">
                    <input type="checkbox" checked={x.in_stock !== false} onChange={(e) => setOpt(k, { in_stock: e.target.checked })} /> {t('editListing.inStock', 'In stock')}
                  </label>
                  <button type="button" onClick={() => onChange({ options: opts.filter((_, j) => j !== k) })} className="grid place-content-center w-11 h-11 text-red-700"
                          aria-label={t('editListing.removeChoice', 'Remove this choice')}><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
            {opts.length < 20 && (
              <button type="button" onClick={() => onChange({ options: [...opts, { name: '', price: '', in_stock: true }] })}
                      className="inline-flex items-center gap-1 min-h-[44px] font-semibold" style={{ color: 'var(--ink)' }} data-testid={`product-add-choice-${i}`}>
                <Plus size={14} /> {t('editListing.addChoice', 'Add a choice')}
              </button>
            )}
          </div>
          {/* Free sides the customer chooses from one section, e.g. sauces (backend sides_from). */}
          {groups.length > 0 && (
            <div data-testid={`product-sides-${i}`}>
              <p className="font-semibold text-gray-700">{t('editListing.sides', 'Comes with, free')}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {t('editListing.sidesUpTo', 'up to')}
                <select value={o.sides || ''} onChange={(e) => onChange({ sides: e.target.value ? Number(e.target.value) : null, ...(e.target.value && !o.sides_from ? { sides_from: groups[0] } : {}) })}
                        className={box} style={boxStyle} data-testid={`product-sides-n-${i}`}>
                  <option value="">{t('editListing.sidesNone', 'nothing')}</option>
                  {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                {!!o.sides && (
                  <select value={o.sides_from || groups[0]} onChange={(e) => onChange({ sides_from: e.target.value })} dir="auto"
                          className={box} style={boxStyle} aria-label={t('editListing.sidesFrom', 'From the section')} data-testid={`product-sides-from-${i}`}>
                    {groups.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                )}
                {!!o.sides && !!o.picks_included && (
                  <label className="inline-flex items-center gap-2">
                    {t('editListing.sidesMore', 'with the extra, up to')}
                    <select value={o.sides_more || ''} onChange={(e) => onChange({ sides_more: e.target.value ? Number(e.target.value) : null })}
                            className={box} style={boxStyle} data-testid={`product-sides-more-${i}`}>
                      <option value="">{o.sides}</option>
                      {Array.from({ length: 10 - o.sides }, (_, k) => k + o.sides + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </label>
                )}
              </div>
              <p className="text-xs text-gray-600 mt-1">{t('editListing.sidesHelp', 'The customer picks them on the order form, e.g. 2 sauces with a platter.')}</p>
            </div>
          )}
          {/* "Add to your order" on the order form (backend pairings.py). */}
          {others.length > 0 && (
            <div data-testid={`product-goes-with-${i}`}>
              <p className="font-semibold text-gray-700">{t('editListing.goesWith', 'Goes well with')}</p>
              <p className="text-xs text-gray-600 mb-2">{t('editListing.goesWithHelp', 'Customers who choose this see up to two of these as "add to your order". Without a choice, it learns from what people order together.')}</p>
              <div className="flex flex-wrap gap-2">
                {others.map((x) => {
                  const on = (o.goes_with || []).includes(x.id);
                  const full = !on && (o.goes_with || []).length >= 4;
                  return (
                    <button key={x.id} type="button" disabled={full} aria-pressed={on}
                            onClick={() => onChange({ goes_with: on ? (o.goes_with || []).filter((y) => y !== x.id) : [...(o.goes_with || []), x.id] })}
                            className="px-3 min-h-[36px] rounded-full border text-xs font-semibold disabled:opacity-40" dir="auto"
                            style={on ? { background: 'var(--ink)', color: 'var(--action-ink)', borderColor: 'var(--ink)' } : { borderColor: 'var(--brand-border)', color: 'var(--ink)', background: '#fff' }}>
                      {x.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
