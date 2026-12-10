import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ServiceAreaPicker from '../common/ServiceAreaPicker';
import axios from 'axios';
import { toast } from 'sonner';
import { X, Loader2, ImagePlus, Trash2 } from 'lucide-react';
import { isFoodBusiness } from '../marketplace/GoodToKnow';
import { needsDirectoryDisclaimer, showsLicence } from '../../lib/categories';
import { uploadOneFile } from '../../utils/fastUpload';
import CoverPlaceholder from '../common/CoverPlaceholder';
import { apiErrorMessage } from '../../utils/apiError';
import WebAddressField from './WebAddressField';
import OwnDomainField from './OwnDomainField';
import ShareLinkRow from './ShareLinkRow';
import WebsiteButton from './WebsiteButton';
import { logoReads, liftWordmark } from '../../utils/logoWordmark';

/**
 * Edit the facts behind a business's "Good to know" band (spec C6).
 *
 * Built because the band had nowhere to get its content from. Before
 * this the only editable thing about a business was its NAME — the model
 * and the API accepted hours, languages, delivery and a hechsher, but no
 * owner could reach any of it, so the band would only ever have rendered
 * for records seeded by hand.
 *
 * Everything here is optional and everything is plain text. A structured
 * weekly-hours grid is the "right" answer and it is also the reason
 * nobody fills hours in: a business that opens 7:00–13:00 on Friday and
 * closes for chagim cannot say so in a grid, and will abandon the form
 * rather than approximate. One line they write themselves is worse data
 * and far better information.
 *
 * Kosher certification only appears for food categories. Asking a
 * plumber for a hechsher is noise, and a form that asks irrelevant
 * questions teaches people to skip the whole thing.
 */
// Who gets asked about a vehicle and about Shabbat. Movers and tour
// operators drive people and their things too, so the questions are not
// scoped to taxis alone.
const DRIVING_CATEGORIES = new Set(['transportation', 'travel-tourism', 'moving-relocation']);
// The four kinds backend/utils/social_links.py accepts, with the wizard's placeholders.
const SOCIAL_KINDS = [
  ['website', 'Website', 'yourbusiness.co.il'],
  ['instagram', 'Instagram', '@yourbusiness'],
  ['facebook', 'Facebook', 'facebook.com/yourbusiness'],
  ['tiktok', 'TikTok', '@yourbusiness'],
];

export default function BusinessDetailsForm({ business, API, token, onClose, onSaved, focusField }) {
  const { t } = useTranslation();
  const b = business || {};
  const [saving, setSaving] = useState(false);
  // A setup-list row opens the form AT its field (`data-field`), not at the top of a long form.
  const formRef = useRef(null);
  useEffect(() => {
    if (!focusField) return;
    const el = formRef.current?.querySelector(`[data-field="${focusField}"]`);
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    el.querySelector('input:not([type=file]):not([type=checkbox]), textarea, button')?.focus({ preventScroll: true });
  }, [focusField]);
  // THE LOGO HAD NO HOME. The dashboard checklist's first item is "Add a
  // logo" and it opens THIS form — which, until now, had no logo field.
  // Nothing in the app could set `logo_url`: the API accepted it, the
  // checklist demanded it, the public page rendered it, and no form
  // offered it. So every business stalled at "75% complete" with an item
  // that could not be done, and owners kept re-saving this form looking
  // for it. Two of them sent videos. It lives here because this is where
  // the checklist sends people.
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef(null);
  const [form, setForm] = useState({
    logo_url: b.logo_url || '',
    // Their name lifted out of a badge logo, used on ads only (A4.6, 18 Nov 2026). See the logo field below.
    ad_logo_url: b.ad_logo_url || '',
    description: b.description || '',
    description_he: b.description_he || '',
    hours: b.hours || '',
    address: b.address || '',
    by_appointment: !!b.by_appointment,
    shabbat_closing: !!b.shabbat_closing,
    // Kept as text while editing; split on save. A chip editor here means
    // the owner cannot type "Hebrew, English" the way they think of it.
    languages: (b.languages || []).join(', '),
    shabbat: b.shabbat || '',
    vehicle_seats: b.vehicle?.seats || '',
    vehicle_luggage: b.vehicle?.luggage || '',
    vehicle_accessible: !!b.vehicle?.accessible,
    vehicle_child_seat: !!b.vehicle?.child_seat,
    founded_year: b.founded_year || '',
    delivery_note: b.delivery_note || '',
    lead_time: b.lead_time || '',
    payment_note: b.payment_note || '',
    kosher_body: b.kosher_certification?.body || '',
    kosher_certificate_url: b.kosher_certification?.certificate_url || '',
    license_number: b.license_number || '',
    // Canonical LOCATION slugs, and the nationwide flag. Both come back
    // from the API, so reopening the form shows what is actually stored
    // rather than a fresh empty picker.
    areas: b.areas || [],
    serves_nationwide: !!b.serves_nationwide,
    // Asked for at sign-up and filled by "Fill it in for me", but until
    // now there was no place to change them afterwards.
    socials: { ...(b.socials || {}) },
  });

  // The curated city list, fetched once. Failing quietly is right: the
  // rest of the form still saves, and a picker with no options is
  // better than a modal that will not open.
  const [locations, setLocations] = useState([]);
  useEffect(() => {
    axios.get(`${API}/marketplace/locations`)
      .then((r) => setLocations(Array.isArray(r.data) ? r.data : (r.data?.locations || [])))
      .catch(() => setLocations([]));
  }, [API]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  // Asked of businesses whose listings suggest food, and always of one
  // that already has a hechsher on file — otherwise the field that sets
  // it would be unreachable for the same business that needs it, which
  // is exactly the state this was in. `listing_categories` first for the
  // reason given on showLicence below.
  const known = [...(b.listing_categories || []), ...(b.categories || [])];
  const showKosher = isFoodBusiness(known) || !!b.kosher_certification?.body;
  // Asked only of businesses that drive. Same rule as the hechsher
  // above: a form that asks a bookkeeper how many passenger seats it has
  // teaches people to skip the whole thing. Shown anyway once answered,
  // so a business that changes category does not silently lose it.
  const showDriving = known.some((c) => DRIVING_CATEGORIES.has(c))
    || !!b.vehicle || !!b.shabbat;
  // Same principle as the hechsher: asked only where it means something.
  // Money exchange is licensed and supervised, so a licence number is
  // the fact a careful customer looks for — and asking a plumber for one
  // would be exactly the irrelevant question the note above warns about.
  //
  // `listing_categories` is what the business actually SELLS, served by
  // the API. `categories` is hand-entered and empty for most businesses
  // — keying off it alone meant an owner in a regulated category could
  // never reach this field at all.
  const showLicence = known.some(showsLicence);

  const pickLogo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';   // so choosing the same file twice still fires
    if (!file) return;
    setUploadingLogo(true);
    try {
      // Straight to Cloudinary, like the cover photo in the page editor;
      // the URL is stored on Save, so cancelling the form discards it.
      const url = await uploadOneFile(file, API, token);
      // a name lifted from the old logo belongs to the old logo
      set({ logo_url: url, ad_logo_url: '' });
    } catch (err) {
      toast.error(err?.message || t('businesses.logoFailed', 'Could not upload that image'));
    } finally {
      setUploadingLogo(false);
    }
  };

  // A logo whose letters cannot read on an ad (a round badge, a seal, a flyer: L.A. Cholent's letters are 5% of its
  // height) gets its name lifted out for ads, shown here for the owner to take or leave (A4.6, Tzvi 18 Nov 2026).
  // 'reads' | 'lifted' | 'unclear' (nothing clean came out) | null while measuring or with no logo.
  const [logoFit, setLogoFit] = useState(null);
  const [lifted, setLifted] = useState(null);   // { blob, url } of the name-only version on offer
  const [usingLift, setUsingLift] = useState(false);
  useEffect(() => {
    let gone = false;
    setLogoFit(null);
    setLifted(null);
    if (!form.logo_url || form.ad_logo_url) return undefined;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      if (gone) return;
      if (logoReads(img)) { setLogoFit('reads'); return; }
      const blob = await liftWordmark(img).catch(() => null);
      if (gone) return;
      if (blob) { setLifted({ blob, url: URL.createObjectURL(blob) }); setLogoFit('lifted'); } else setLogoFit('unclear');
    };
    img.src = form.logo_url;
    return () => { gone = true; };
  }, [form.logo_url, form.ad_logo_url]);
  const takeLifted = async () => {
    setUsingLift(true);
    try {
      const url = await uploadOneFile(new File([lifted.blob], 'logo-name.png', { type: 'image/png' }), API, token);
      set({ ad_logo_url: url });
    } catch (err) {
      toast.error(err?.message || t('businesses.logoFailed', 'Could not upload that image'));
    } finally {
      setUsingLift(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const languages = form.languages
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

      // Blank means "not set", not empty string: the page tests presence
      // to decide whether a row exists at all, and "" would render a
      // label with nothing after it.
      const orNull = (v) => (String(v || '').trim() ? String(v).trim() : null);
      const year = parseInt(form.founded_year, 10);
      const seats = parseInt(form.vehicle_seats, 10);

      const payload = {
        // Sent every save. The API treats null as "leave alone" for this
        // field, so an EMPTY STRING is how a removed logo is cleared —
        // the public page and the checklist both test truthiness.
        logo_url: form.logo_url || '',
        ad_logo_url: form.ad_logo_url || '',
        description: form.description.trim(),
        // Empty string clears it, so a removed Hebrew text stops showing.
        description_he: form.description_he.trim(),
        hours: orNull(form.hours),
        address: orNull(form.address),
        by_appointment: !!form.by_appointment,
        shabbat_closing: !!form.shabbat_closing,
        languages,
        // `undefined` leaves them alone for a business that is never
        // asked these questions; an answered one sends them every save,
        // null when cleared, the way `license_number` does.
        shabbat: showDriving ? (form.shabbat || null) : undefined,
        vehicle: showDriving ? {
          seats: Number.isFinite(seats) && seats > 0 ? seats : null,
          luggage: orNull(form.vehicle_luggage),
          accessible: !!form.vehicle_accessible,
          child_seat: !!form.vehicle_child_seat,
        } : undefined,
        founded_year: Number.isFinite(year) && year > 1800 ? year : null,
        delivery_note: orNull(form.delivery_note),
        lead_time: orNull(form.lead_time),
        payment_note: orNull(form.payment_note),
        // Sent every save, including when empty — [] is how an owner who
        // moved premises clears the old city. `undefined` would mean
        // "leave alone" and strand it.
        areas: form.areas,
        serves_nationwide: form.serves_nationwide,
        // Sent whole: the API replaces the set, so an emptied box removes
        // that link. It also drops anything it cannot read as a link.
        socials: form.socials,
        // Cleared to null when the field is emptied, so a business that
        // removes its licence number is not left showing a stale one.
        license_number: showLicence ? orNull(form.license_number) : undefined,
        kosher_certification: showKosher && form.kosher_body.trim()
          ? {
              body: form.kosher_body.trim(),
              logo_url: b.kosher_certification?.logo_url || null,
              certificate_url: orNull(form.kosher_certificate_url),
            }
          : null,
      };

      const { data: savedBiz } = await axios.patch(`${API}/marketplace/businesses/${b.id}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // A link the API could not read is dropped without an error; say so,
      // or the owner believes "facebook" saved when nothing did.
      const dropped = SOCIAL_KINDS.map(([k, label]) => (String(form.socials[k] || '').trim() && !savedBiz?.socials?.[k] ? label : null)).filter(Boolean);
      if (dropped.length) {
        toast.error(t('businesses.linksDropped', { kinds: dropped.join(', '), defaultValue: 'This link could not be used: {{kinds}}. Check it and save again.' }), { duration: 8000 });
        onSaved && onSaved();
        return;
      }
      toast.success(t('businesses.detailsSaved', 'Saved'));
      onSaved && onSaved();
      onClose && onClose();
    } catch (err) {
      // The reason, not a shrug. A 400 from the API names what it
      // refused (a payment link, a name clash); "try again" hides that
      // and sends the owner back into the same wall. Same lesson as the
      // signup screen that said "details wrong" for a dropped request.
      // 8s so a sentence can be read before it disappears.
      toast.error(
        apiErrorMessage(err, t('businesses.detailsSaveFailed', 'Could not save. Try again.'), t),
        { duration: 8000 },
      );
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label, placeholder, opts = {}) => (
    <label className="block">
      <span className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>{label}</span>
      {opts.textarea ? (
        <textarea
          rows={3}
          value={form[key]}
          onChange={(e) => set({ [key]: e.target.value })}
          placeholder={placeholder}
          className="mt-1 w-full px-3 py-2 rounded-lg border text-base sm:text-sm"
          style={{ borderColor: 'var(--brand-border)' }}
          dir={opts.dir}
          data-testid={`biz-details-${key}`}
        />
      ) : (
        <input
          value={form[key]}
          onChange={(e) => set({ [key]: e.target.value })}
          placeholder={placeholder}
          inputMode={opts.numeric ? 'numeric' : undefined}
          className="mt-1 w-full px-3 py-2 rounded-lg border text-base sm:text-sm"
          style={{ borderColor: 'var(--brand-border)' }}
          // Every input here can hold either language, and an owner
          // working in Hebrew types plenty of English into them. Without
          // this the field inherits the page's RTL and a line that
          // STARTS with a digit has the digit thrown to the far end:
          // "2 large cases and a stroller" rendered as "large cases and
          // a stroller 2" (seen 18 Oct 2026). `auto` takes the direction
          // from the text's own first strong character, which is the
          // only thing that can be right for a bilingual field.
          dir={opts.dir || 'auto'}
          data-testid={`biz-details-${key}`}
        />
      )}
    </label>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: 'rgba(0,0,0,.45)' }}
      role="dialog"
      aria-modal="true"
      data-testid="business-details-form"
      ref={formRef}
    >
      <div
        className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[90vh] overflow-y-auto"
        style={{ border: '1px solid var(--brand-border)' }}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b sticky top-0 bg-white"
          style={{ borderColor: 'var(--brand-border)' }}>
          <h2 className="text-base font-bold" style={{ fontFamily: 'var(--font-head)', color: 'var(--ink)' }}>
            {t('businesses.editDetails', 'Business details')}
            {/* Which one. An owner with two businesses had no way to tell
                from this header which record Save would write to. */}
            <span className="block text-xs font-normal" style={{ color: 'var(--brand-muted)' }} dir="auto" data-testid="biz-details-name">
              {b.name}
            </span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" data-testid="biz-details-close">
            <X size={18} style={{ color: 'var(--brand-muted)' }} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs" style={{ color: 'var(--brand-muted)' }}>
            {t('businesses.detailsHint', 'All optional. Anything you leave blank simply is not shown on your page.')}
          </p>

          {/* Saved on its own button, not with Save below: changing an
              address is a separate decision with its own consequence, and
              an owner fixing a typo in their hours should never change it
              by accident. */}
          <WebAddressField business={b} API={API} token={token} onChanged={onSaved} />
          {b.id && <OwnDomainField business={b} API={API} token={token} />}
          {/* The one-screen page for an Instagram or TikTok bio (pages/LinkPage.jsx). */}
          {b.id && b.slug && (
            <div data-testid="biz-details-bio-link" data-tour="bio-link">
              <ShareLinkRow link={`${window.location.origin}/link/${b.slug}`} label={t('linkPage.ownerLabel', 'Link for your Instagram or TikTok bio')} testidPrefix="bio-link" />
            </div>
          )}
          {/* A button for their own website, opening their page here (WebsiteButton.jsx). */}
          {b.id && b.slug && <WebsiteButton business={b} API={API} />}

          {/* Logo. First, because it is the first item on the checklist
              that sends people here, and the one they could not find. */}
          <div data-testid="biz-details-logo-field" data-field="logo">
            <span className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
              {t('businesses.logo', 'Logo')}
            </span>
            <div className="mt-1 flex items-center gap-3">
              <div
                className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border"
                style={{ borderColor: 'var(--brand-border)' }}
              >
                {form.logo_url ? (
                  <img src={form.logo_url} alt="" className="w-full h-full object-contain bg-white" data-testid="biz-details-logo-preview" />
                ) : (
                  <CoverPlaceholder name={b.name} category={(b.categories || [])[0]} className="w-full h-full" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {/* A real <button> with a display:none input, the house
                    pattern (AddPhotoNudge, BulkPhotosModal, QrShareCard):
                    a <label> is not focusable and an sr-only input draws its
                    focus ring inside a 1x1 clip, so a keyboard user had no
                    way to see they were on this control. */}
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={uploadingLogo || saving}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-60"
                  style={{ borderColor: 'var(--brand-border)', color: 'var(--brand-primary)' }}
                  data-testid="biz-details-logo-button"
                >
                  {uploadingLogo ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                  {form.logo_url
                    ? t('businesses.logoReplace', 'Replace')
                    : t('businesses.logoUpload', 'Upload a logo')}
                </button>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={pickLogo}
                  disabled={uploadingLogo || saving}
                  data-testid="biz-details-logo-input"
                />
                {form.logo_url && (
                  <button
                    type="button"
                    onClick={() => set({ logo_url: '' })}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold"
                    style={{ color: 'var(--brand-muted)' }}
                    data-testid="biz-details-logo-remove"
                  >
                    <Trash2 size={13} />
                    {t('businesses.logoRemove', 'Remove')}
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1 text-[11px]" style={{ color: 'var(--brand-muted)' }}>
              {t('businesses.logoHint', 'Square works best. Shown on your page, in search results and on your cards.')}
            </p>
            {/* Its name, lifted for ads (A4.6): only ads use it; the page and cards keep the logo above. */}
            {form.ad_logo_url ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs" data-testid="biz-details-ad-logo">
                <span style={{ color: 'var(--brand-muted)' }}>{t('businesses.adLogo', 'On your ads:')}</span>
                <img src={form.ad_logo_url} alt="" className="h-8 max-w-[180px] object-contain rounded bg-white px-1.5 py-1 border" style={{ borderColor: 'var(--brand-border)' }} />
                <button type="button" onClick={() => set({ ad_logo_url: '' })} className="font-semibold" style={{ color: 'var(--brand-muted)' }} data-testid="biz-details-ad-logo-remove">
                  {t('businesses.adLogoRemove', 'Use my full logo instead')}
                </button>
              </div>
            ) : logoFit === 'lifted' && lifted ? (
              <div className="mt-2 rounded-lg px-3 py-2.5 text-xs space-y-2" style={{ background: '#FFF4E5', color: '#7A4100' }} role="status" data-testid="biz-details-logo-lift">
                <p className="font-semibold">{t('businesses.logoLiftTitle', 'The letters in your logo are too small to read on an ad. Here is your name on its own, for your ads:')}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <img src={lifted.url} alt="" className="h-10 max-w-[220px] object-contain rounded bg-white px-2 py-1" />
                  <img src={lifted.url} alt="" className="h-10 max-w-[220px] object-contain rounded px-2 py-1" style={{ background: '#1d1915' }} />
                </div>
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={takeLifted} disabled={usingLift || saving} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-white disabled:opacity-60" style={{ background: '#000' }} data-testid="biz-details-logo-lift-use">
                    {usingLift && <Loader2 size={13} className="animate-spin" />}
                    {t('businesses.logoLiftUse', 'Use it on my ads')}
                  </button>
                  <button type="button" onClick={() => setLogoFit('reads')} className="font-semibold underline" data-testid="biz-details-logo-lift-no">
                    {t('businesses.logoLiftNo', 'No thanks')}
                  </button>
                </div>
              </div>
            ) : logoFit === 'unclear' ? (
              <p className="mt-2 rounded-lg px-3 py-2 text-xs" style={{ background: '#FFF4E5', color: '#7A4100' }} role="status" data-testid="biz-details-logo-unclear">
                {t('businesses.logoUnclear', 'The letters in your logo are too small to read on an ad. If you have a version that is just your name, wide and bold, upload it here.')}
              </p>
            ) : null}
          </div>

          <div data-testid="biz-details-links" data-field="links">
            <span className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
              {t('businesses.linksTitle', 'Website and social links')}
            </span>
            <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SOCIAL_KINDS.map(([k, label, ph]) => (
                <label key={k} className="block text-[11px] font-semibold" style={{ color: 'var(--ink)' }}>
                  {k === 'website' ? t('wizard.socialsWebsite', 'Website') : label}
                  <input
                    value={form.socials[k] || ''}
                    onChange={(e) => set({ socials: { ...form.socials, [k]: e.target.value } })}
                    placeholder={ph}
                    dir="ltr"
                    inputMode="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-base sm:text-sm font-normal"
                    style={{ borderColor: 'var(--brand-border)' }}
                    data-testid={`biz-details-social-${k}`}
                  />
                </label>
              ))}
            </div>
            <p className="mt-1 text-[11px]" style={{ color: 'var(--brand-muted)' }}>
              {t('businesses.linksHint', 'Add or change them any time. We use them to fill in your page and keep them for your site.')}
            </p>
          </div>

          <div data-field="about">
            {field('description', t('businesses.about', 'About your business'),
              t('businesses.aboutPh', 'What you do, and what makes you worth choosing.'), { textarea: true })}
          </div>
          {field('description_he', t('businesses.aboutHe', 'About your business, in Hebrew (optional)'),
            t('businesses.aboutHePh', 'Hebrew readers see this instead. Leave it empty and they see the text above.'), { textarea: true, dir: 'auto' })}
          {field('address', t('wizard.address', 'Address'), t('wizard.addressHint', 'Street, number, city'))}
          {/* "By appointment only" replaces opening hours on the page, in
              each visitor's language (Tzvi, 17 Oct 2026). */}
          <div data-field="hours">
            {!form.by_appointment && field('hours', t('businessPage.hours', 'Hours'), 'Sun to Thu 9:00 to 18:00, Fri 9:00 to 13:00')}
            <label className={`flex items-center gap-2 text-sm min-h-[40px] ${form.by_appointment ? '' : 'mt-1'}`} style={{ color: 'var(--ink)' }}>
              <input type="checkbox" checked={!!form.by_appointment} onChange={(e) => set({ by_appointment: e.target.checked })} data-testid="biz-details-by-appointment" />
              {t('businessPage.byAppointmentTick', 'By appointment only (no fixed opening hours)')}
            </label>
            {/* Ordering and booking close by themselves from candle lighting
                to havdalah (backend shabbat.py, 19 Oct 2026). */}
            <label className="flex items-start gap-2 text-sm min-h-[40px] pt-2" style={{ color: 'var(--ink)' }}>
              <input type="checkbox" className="mt-1" checked={!!form.shabbat_closing} onChange={(e) => set({ shabbat_closing: e.target.checked })} data-testid="biz-details-shabbat" />
              <span>
                {t('shabbatClosing.tick', 'Closed on Shabbat and holidays')}
                <span className="block text-[13px]" style={{ color: 'var(--brand-muted)' }}>
                  {t('shabbatClosing.tickHint', 'Orders and bookings close by themselves from candle lighting to havdalah, at your city’s times.')}
                </span>
              </span>
            </label>
          </div>
          {field('languages', t('businessPage.languages', 'Languages'), 'Hebrew, English')}
          {field('founded_year', t('businesses.foundedYear', 'Year started'), '2011', { numeric: true })}
          {field('delivery_note', t('businessPage.delivery', 'Delivery'), 'Jerusalem and Beit Shemesh, same day')}
          {field('lead_time', t('businessPage.leadTime', 'Notice needed'), '48 hours for large orders')}
          {field('payment_note', t('businessPage.payment', 'Payment'), 'Cash, Bit, bank transfer')}

          <div data-field="areas">
            <ServiceAreaPicker
              locations={locations}
              areas={form.areas}
              nationwide={form.serves_nationwide}
              onChange={({ areas, nationwide }) =>
                set({ areas, serves_nationwide: nationwide })}
              disabled={saving}
            />
          </div>

          {showDriving && (
            <div className="pt-2 border-t space-y-3" style={{ borderColor: 'var(--brand-border)' }}>
              <label className="block">
                <span className="text-xs font-semibold" style={{ color: 'var(--brand-muted)' }}>
                  {t('businessPage.shabbat', 'Shabbat')}
                </span>
                <select
                  value={form.shabbat}
                  onChange={(e) => set({ shabbat: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border text-base sm:text-sm"
                  style={{ borderColor: 'var(--brand-border)' }}
                  data-testid="biz-details-shabbat"
                >
                  <option value="">{t('businesses.shabbatUnset', 'Rather not say')}</option>
                  <option value="closed">{t('businessPage.shabbatClosed', 'Closed on Shabbat')}</option>
                  <option value="open">{t('businessPage.shabbatOpen', 'Available on Shabbat')}</option>
                  <option value="by_arrangement">{t('businessPage.shabbatArranged', 'Arranged in advance')}</option>
                </select>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {field('vehicle_seats', t('businesses.seatsLabel', 'Passenger seats'), '6', { numeric: true })}
                {field('vehicle_luggage', t('businesses.luggageLabel', 'Luggage'),
                  t('businesses.luggagePh', '2 large cases and a stroller'))}
              </div>
              <label className="flex items-center gap-2 text-sm min-h-[40px]" style={{ color: 'var(--ink)' }}>
                <input type="checkbox" checked={!!form.vehicle_accessible}
                  onChange={(e) => set({ vehicle_accessible: e.target.checked })}
                  data-testid="biz-details-vehicle-accessible" />
                {t('businessPage.accessible', 'Wheelchair accessible')}
              </label>
              <label className="flex items-center gap-2 text-sm min-h-[40px]" style={{ color: 'var(--ink)' }}>
                <input type="checkbox" checked={!!form.vehicle_child_seat}
                  onChange={(e) => set({ vehicle_child_seat: e.target.checked })}
                  data-testid="biz-details-vehicle-child-seat" />
                {t('businessPage.childSeat', 'Child seat available')}
              </label>
            </div>
          )}

          {showLicence && (
            <div className="pt-2 border-t space-y-2" style={{ borderColor: 'var(--brand-border)' }}>
              {field('license_number',
                t('directory.licence', 'Licence number'),
                t('directory.licencePh', 'Optional - shown on your page as supplied'))}
              <p className="text-[11px]" style={{ color: 'var(--brand-muted)' }}>
                {/* The reason a licence matters differs by trade, so the
                    line does too. Both end the same way, because the
                    thing we must never imply is that we checked it. */}
                {known.some(needsDirectoryDisclaimer)
                  ? t('directory.licenceHint',
                    'Currency services are licensed in Israel. Adding your number helps customers trust the listing - we show it as supplied by you and do not verify it.')
                  : t('directory.licenceHintTransport',
                    'Drivers and transport operators are licensed by the Ministry of Transport. Adding your number helps customers trust the listing - we show it as supplied by you and do not verify it.')}
              </p>
            </div>
          )}

          {showKosher && (
            <div className="pt-2 border-t space-y-4" style={{ borderColor: 'var(--brand-border)' }}>
              {field('kosher_body', t('businessPage.kosher', 'Kosher certification'), 'Badatz Beit Yosef')}
              {field('kosher_certificate_url', t('businesses.certificateLink', 'Link to certificate'), 'https://…')}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t sticky bottom-0 bg-white"
          style={{ borderColor: 'var(--brand-border)' }}>
          <button type="button" onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ color: 'var(--brand-muted)' }}>
            {t('common.cancel', 'Cancel')}
          </button>
          <button type="button" onClick={save} disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white inline-flex items-center gap-2 disabled:opacity-60"
            style={{ background: 'var(--brand-primary)' }}
            data-testid="biz-details-save">
            {saving && <Loader2 size={14} className="animate-spin" />}
            {t('common.save', 'Save')}
          </button>
        </div>
      </div>
    </div>
  );
}
