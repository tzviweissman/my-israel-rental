/**
 * T1 — the setup checklist. The backbone of onboarding.
 *
 * From `docs/onboarding-tutorial-spec.md`:
 *
 *   A tour is not the goal. A complete page and a first message are.
 *
 * So every row is an OUTCOME with a link to the field that satisfies it,
 * never an explanation. The state comes from `/onboarding/state`, which
 * computes each row from records — never from "the user saw this screen".
 *
 * ENDOWED PROGRESS
 * ----------------
 * The first row of each list is already ticked, because it is genuinely
 * already done: naming the business is required to create one, and a
 * listing cannot exist without a title, an area and a price. Nobody opens
 * this at zero, and nothing is invented to achieve that — see the long note
 * in `backend/routes/onboarding.py` about where the spec's version of this
 * did not survive contact with the code.
 *
 * NO INVENTED STATISTICS
 * ----------------------
 * Not "listings with photos get 3x more views" — nobody here has measured
 * that. The honest line does the same work: *"Visitors decide in about a
 * second — give them something to look at."*
 *
 * NEVER A PERCENTAGE WITHOUT THE NEXT ACTION BESIDE IT. The heading carries
 * the count and the first unfinished row is directly beneath it, styled as
 * the one thing to do next.
 */
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, ChevronRight } from 'lucide-react';
import { useOnboarding, localeKeyFor } from './OnboardingProvider';
import ShowMeAroundOffer from './ShowMeAroundOffer';

// Green here is FUNCTIONAL — "this is done" — which is exactly what the
// palette reserves it for. It is never used as decoration on this panel.
const DONE_GREEN = '#1F8A50';

export default function SetupChecklist() {
  const { t } = useTranslation();
  const ctx = useOnboarding();
  const [showAll, setShowAll] = useState(false);
  if (!ctx?.ready) return null;

  const lists = ctx.state?.checklists || [];
  if (lists.length === 0) return null;

  const allDone = lists.every((l) => l.done === l.total);

  // Complete: gone. It used to stay as a one-line "Your setup is
  // complete" until dismissed. The owner of a finished business asked
  // for it to leave on its own - a panel about setup has nothing to say
  // once setup is done, and the space is the dashboard's.
  if (allDone) return null;

  return (
    <div
      className="rounded-2xl border p-4 sm:p-5 mb-6"
      style={{ background: 'var(--surface)', borderColor: 'var(--brand-border)' }}
      data-testid="setup-checklist"
      data-tour="setup-checklist"
    >
      {/* Side by side on a wide screen, and finished rows folded away
          (20 Sep 2026): two full lists stacked filled the whole first
          screen of the dashboard with things already done. What is left to
          do is what shows. */}
      <div className={lists.length > 1 ? 'grid gap-6 lg:grid-cols-2' : ''}>
      {lists.map((list, listIndex) => {
        const pct = list.total ? Math.round((list.done / list.total) * 100) : 0;
        // The next thing to do. Named separately because the spec's rule is
        // that a percentage never appears without it.
        const next = list.items.find((i) => !i.done);
        return (
          <section
            key={list.role}
            className={listIndex > 0 ? 'pt-5 border-t lg:pt-0 lg:border-t-0' : ''}
            style={listIndex > 0 ? { borderColor: 'var(--brand-border)' } : undefined}
            data-testid={`setup-checklist-${list.role}`}
          >
            {/* Heading with a progress ring beside it, and the one next step as a large card under it; the
                rest stay small (10 Dec 2026, after the Stripe and Linear setup lists). */}
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2
                className="text-base font-bold"
                // Never the literal face: Playfair has no Hebrew glyphs and an
                // inline literal beats the RTL variable swap.
                style={{ fontFamily: 'var(--font-head)', color: 'var(--ink)' }}
              >
                {list.role === 'business'
                  ? t('setup.businessTitle', 'Finish setting up your business')
                  : t('setup.propertyTitle', 'Finish setting up your listing')}
              </h2>
              <div
                className="relative shrink-0 w-11 h-11"
                role="progressbar"
                aria-valuenow={list.done}
                aria-valuemin={0}
                aria-valuemax={list.total}
                aria-label={t('setup.count', '{{done}} of {{total}}', { done: list.done, total: list.total })}
                data-testid="setup-ring"
              >
                <svg viewBox="0 0 36 36" className="w-11 h-11 -rotate-90" aria-hidden="true">
                  <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" style={{ stroke: 'var(--brand-border)' }} />
                  <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" strokeLinecap="round"
                    pathLength="100" strokeDasharray={`${pct} 100`} className="transition-all"
                    style={{ stroke: 'var(--brand-primary)' }} />
                </svg>
                <span className="absolute inset-0 grid place-items-center text-[11px] font-bold" style={{ color: 'var(--ink)' }} dir="ltr">
                  {list.done}/{list.total}
                </span>
              </div>
            </div>

            {next && (() => {
              const lk = localeKeyFor(next.id);
              const why = t(`setup.why.${lk}`, '');
              return (
                <div data-testid={`setup-item-${next.id}`} data-done="false" data-next="true">
                  <Link
                    to={next.href}
                    className="flex items-center gap-3 rounded-xl border p-3 min-h-[56px] transition-shadow hover:shadow-md"
                    style={{ background: '#FFFFFF', borderColor: 'var(--brand-border)' }}
                    data-testid={`setup-action-${next.id}`}
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-bold" style={{ color: 'var(--ink)' }}>
                        {t(`setup.item.${lk}`, next.id)}
                      </span>
                      {/* The reason, only on the step asked for next; honest, never an unmeasured statistic. */}
                      {why ? <span className="block text-xs mt-0.5" style={{ color: 'var(--brand-muted)' }}>{why}</span> : null}
                    </span>
                    <span className="shrink-0 grid place-items-center w-9 h-9 rounded-full" style={{ background: '#000000', color: '#FFFFFF' }}>
                      <ChevronRight size={18} aria-hidden="true" className="rtl:rotate-180" />
                    </span>
                  </Link>
                </div>
              );
            })()}

            <ul className="space-y-0.5 mt-2">
              {/* Four more under the next step (five in all), the rest one tap away: twelve open rows read as
                  homework (10 Dec 2026). */}
              {list.items.filter((i) => !i.done && i !== next).map((item, n) => n >= 4 && !showAll ? null : (
                <li key={item.id} data-testid={`setup-item-${item.id}`} data-done="false">
                  <Link
                    to={item.href}
                    className="inline-flex items-center gap-2 min-h-[36px] text-sm font-medium hover:underline"
                    style={{ color: 'var(--ink)' }}
                    data-testid={`setup-action-${item.id}`}
                  >
                    <Circle size={14} aria-hidden="true" style={{ color: 'var(--brand-muted)' }} />
                    {t(`setup.item.${localeKeyFor(item.id)}`, item.id)}
                  </Link>
                </li>
              ))}
            </ul>
            {!showAll && list.total - list.done > 5 && (
              <button type="button" onClick={() => setShowAll(true)} className="mt-1 min-h-[44px] text-xs font-semibold"
                style={{ color: 'var(--brand-muted)' }} data-testid="setup-show-more">
                {t('setup.showMore', '+{{n}} more', { n: list.total - list.done - 5 })}
              </button>
            )}
            {list.done > 0 && (
              <details className="mt-2">
                <summary className="text-xs cursor-pointer select-none" style={{ color: 'var(--brand-muted)' }}>
                  {t('setup.showDone', '{{count}} done', { count: list.done })}
                </summary>
                <ul className="space-y-1.5 mt-2">
                  {list.items.filter((i) => i.done).map((item) => (
                    <li key={item.id} data-testid={`setup-item-${item.id}`} data-done="true">
                      <span className="inline-flex items-center gap-2 text-sm" style={{ color: 'var(--brand-muted)' }}>
                        <CheckCircle2 size={15} style={{ color: DONE_GREEN }} aria-hidden="true" />
                        <s>{t(`setup.item.${localeKeyFor(item.id)}`, item.id)}</s>
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        );
      })}
      </div>

      {/* T7 — someone staring at a checklist is already in a learning frame
          of mind. Beneath it, never instead of it. */}
      <ShowMeAroundOffer moment="checklist" />
    </div>
  );
}
