"""Managing your businesses (spec M8).

List, add, edit, deactivate. This is the surface that makes M1–M3 mean
something: until a person can create a SECOND business, the model change
is invisible.

Two rules carried over from the earlier steps, both deliberate:

  * `owner_user_id` is who owns a business, and `provider_user_id` is
    still what authorises a gig. Nothing here touches gig authorisation.
  * Deactivating is not deleting. A business that goes quiet hides its
    gigs and keeps its reviews, because reviews are the one thing a
    person cannot recreate and the one thing a rival would most like
    them to lose.
"""
from __future__ import annotations

import re
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, Response, UploadFile
from pymongo.errors import DuplicateKeyError
from pydantic import BaseModel, Field

from utils.page_upgrade import has_page_upgrade

from .shabbat import public_view as shabbat_public_view
from utils.rate_limit import check_rate
from routes.deps import db, logger, optional_user, verify_token
from routes.marketplace.occasion_reminders import holiday_soon
from utils.bg_tasks import spawn
from utils import highlights as hl
from utils.translate import detect_lang, translate_marketing
from utils import view_tracking
from utils.businesses import (
    MAX_BUSINESSES_PER_USER,
    address_problem,
    ensure_default_business,
    new_business_doc,
    slug_change,
    unique_slug,
)
from utils.page_composition import ExtraPage, PageBrief, PageComposition, check_pages, dial_catalog

from .shared import (
    FRONTEND_URL,
    HAS_ANY_PHOTO,
    normalize_service_areas,
    TOP_RATED_MIN_AVG,
    TOP_RATED_MIN_COUNT,
    _batch_rating_aggregate,
    _cheapest_tier_price,
    _clean_gig,
    _response_bucket,
)

router = APIRouter(prefix="/marketplace", tags=["marketplace"])


class Collection(BaseModel):
    """One owner-defined group of a business's own services (spec C1).

    Held on the business document rather than in its own collection: a
    group is meaningless away from the business that owns it, there are
    at most a handful, and this way reordering them is one write.

    `service_ids` is ORDERED and a service may appear in more than one
    group — a Shabbos package belongs under both "Shabbos" and "Packages"
    and forcing a single home would make the owner choose for no reason.
    Ids are not validated against the gig list here: a service deleted
    later would otherwise make the whole business un-saveable, so stale
    ids are simply ignored when the page is built.
    """
    id: str = Field(..., min_length=1, max_length=64)
    name: str = Field(..., min_length=1, max_length=80)
    name_he: Optional[str] = Field(None, max_length=80)
    description: Optional[str] = Field(None, max_length=200)
    service_ids: list[str] = Field(default_factory=list)


class KosherCert(BaseModel):
    """Certifying body, and optionally proof of it (spec C6).

    `body` is the only required part: a name with no scan still tells a
    customer more than nothing, and demanding a photo would stop most
    businesses filling it in at all.
    """
    body: str = Field(..., min_length=2, max_length=120)
    logo_url: Optional[str] = None
    certificate_url: Optional[str] = None


# What a business drives (Tzvi, 18 Oct 2026, before the taxi outreach).
# One field rather than four on the business, because a driver with three
# listings has the same car for all of them, and because the facts a
# customer actually chooses on — can we all fit, do the cases fit, can it
# take a wheelchair — are a single line on the page.
#
# `luggage` is free text for the reason `hours` is: "2 large cases and a
# stroller" is worse data and far better information than a number of
# litres nobody knows.
class Vehicle(BaseModel):
    seats: Optional[int] = Field(None, ge=1, le=60)
    luggage: Optional[str] = Field(None, max_length=60)
    accessible: bool = False
    child_seat: bool = False

    def is_empty(self) -> bool:
        """Nothing said. Stored as null rather than as a row of falses, so
        the page's "is there anything to show" test stays a presence test."""
        return not (self.seats or (self.luggage or "").strip()
                    or self.accessible or self.child_seat)


# Whether they work on Shabbat. Three answers rather than a boolean,
# because the third one is the real answer for most of this trade: a
# driver who does not drive on Shabbat himself will book a non-Jewish
# driver for you if you call before. That arrangement was in the first
# line of nearly every taxi listing surveyed on 18 Oct 2026, and until
# now it could only go in free text, where nothing can filter it.
#
# None means they have not said, which is NOT "closed" — showing a
# business as shut on a day it works would cost it the booking.
SHABBAT = ("closed", "open", "by_arrangement")


class Testimonial(BaseModel):
    """A testimonial the owner sent us (docs/page-generation-rules.md §3:
    social proof only if real). Shown on the page only with the person's
    name and their permission; one without permission is stored for the
    owner's record and never published."""
    name: str = Field(..., min_length=1, max_length=80)
    text: str = Field(..., min_length=1, max_length=800)
    permission: bool = False


def public_testimonials(items: Any) -> list[dict[str, str]]:
    """The testimonials a visitor may see: named, with permission, worded."""
    out = []
    for t in items if isinstance(items, list) else []:
        if not isinstance(t, dict) or t.get("permission") is not True:
            continue
        name, text = str(t.get("name") or "").strip(), str(t.get("text") or "").strip()
        if name and text:
            out.append({"name": name, "text": text})
    return out[:12]


def fees_by_area(fees: dict[str, float], areas: list[str]) -> dict[str, float]:
    """City (name or slug) -> fee, as order_settings.area_fees keeps it: slugs of the cities served, 0 to 10,000."""
    return {s[0]: float(v) for k, v in fees.items()
            if 0 <= float(v) <= 10_000 and (s := normalize_service_areas([k])) and s[0] in areas}


class BusinessIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    description: str = Field("", max_length=2000)
    categories: list[str] = Field(default_factory=list)
    # Where this business actually works. Slugs from shared.LOCATIONS;
    # anything else is dropped by `normalize_service_areas`.
    areas: list[str] = Field(default_factory=list)
    # "We cover the whole country" — a shipper, or someone who travels.
    # Kept SEPARATE from listing every city rather than being twelve
    # entries in `areas`, because the two mean different things to a
    # customer reading the page, and because a new city added to the
    # catalogue should widen a nationwide business automatically while
    # leaving a six-city business exactly as its owner set it.
    serves_nationwide: bool = False
    logo_url: Optional[str] = None
    # Cover photo behind the business name. Optional, and the page is
    # designed to look finished without one.
    cover_url: Optional[str] = None
    # One of ACCENTS. Anything else is coerced to the default rather than
    # rejected — an accent is decoration, and a stale client sending a
    # retired name should not cost the owner the rest of their save.
    accent: Optional[str] = None
    # P1 — the owner's own payment links. Validated against a closed
    # allowlist in utils/payment_links: an arbitrary URL rendered as a
    # button on a page carrying our name is an open redirect.
    payment_links: Optional[list[PaymentLink]] = None
    # Their Instagram, Facebook, TikTok and website (utils/social_links), from the sign-up on.
    socials: Optional[dict[str, str]] = None
    hours: Optional[str] = Field(None, max_length=200)
    # The street address as the business writes it, read from its website at sign-up (12 Nov 2026).
    address: Optional[str] = Field(None, max_length=200)
    # "By appointment only" instead of opening hours (Tzvi, 17 Oct 2026).
    by_appointment: Optional[bool] = None
    # Ordering and booking close from candle lighting to havdalah (shabbat.py).
    shabbat_closing: Optional[bool] = None
    languages: Optional[list[str]] = None
    # Businesses that drive people: transport, tours, movers. Null in
    # either of these means "has not said" - see Vehicle and SHABBAT.
    shabbat: Optional[Literal["closed", "open", "by_arrangement"]] = None
    vehicle: Optional[Vehicle] = None
    founded_year: Optional[int] = Field(None, ge=1800, le=2100)
    delivery_note: Optional[str] = Field(None, max_length=300)
    # Each city's delivery fee, read from their website at sign-up (16 Nov 2026): city (name or slug) -> fee.
    # Filed as order_settings.area_fees for the cities in `areas`, where checkout reads it.
    area_fees: dict[str, float] = Field(default_factory=dict, max_length=100)
    lead_time: Optional[str] = Field(None, max_length=120)
    payment_note: Optional[str] = Field(None, max_length=200)
    kosher_certification: Optional[KosherCert] = None
    # Regulated categories only (money-exchange today). Shown when
    # supplied and never demanded: we cannot verify it, so requiring it
    # would turn a fact the business volunteers into a badge we appear to
    # have checked. Free text because licence formats vary and a regex
    # that rejects a real licence is worse than none.
    license_number: Optional[str] = Field(None, max_length=60)
    collections: Optional[list[Collection]] = None
    # C5 — capped at three by the MODEL, not by the UI. A page where
    # everything is featured features nothing, and a cap enforced only in
    # a form is a cap that a second client ignores.
    pinned_service_ids: Optional[list[str]] = Field(None, max_length=3)


from utils.payment_links import (  # noqa: E402
    MAX_PAYMENT_LINKS,
    PaymentLinkError,
    allowed_payment_links,
    clean_payment_links,
    payment_providers,
)

# Brand fonts (Tzvi, 15 Oct 2026: "brand colours and fonts"). Keys only,
# mirrored by frontend/src/utils/brandFonts.js, which holds the families.
# Every one has Hebrew AND Latin letters, so a page never drops to a
# fallback face halfway through a sentence in either language.
BRAND_HEADING_FONTS = ("frank-ruhl", "david-libre", "suez-one", "secular-one", "rubik", "heebo",
                       "varela-round", "amatic-sc", "karantina")
BRAND_BODY_FONTS = ("assistant", "heebo", "rubik", "alef", "open-sans", "varela-round")
_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


class BrandFonts(BaseModel):
    heading: Optional[str] = None
    body: Optional[str] = None


class Notice(BaseModel):
    """The notice bar at the top of the business page and its order page
    (Tzvi, 15 Oct 2026: "Closed for Sukkot", "Free delivery this week").
    Plain text. Optional dates, Israel time, both inclusive: it shows from
    `starts_on` and disappears by itself after `ends_on`."""
    text: str = Field(..., min_length=1, max_length=140)
    starts_on: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    ends_on: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")


class SiteDeal(BaseModel):
    """A special deal shown on the business's designed site (Tzvi, 29 Nov 2026: "allow them to advertise a special
    deal on their site"). Words only, never a price of its own: the price a customer pays is the listing's, or one of
    the business's own discount codes, so the deal can never promise what the order will not charge. Optional last
    day, Israel time, inclusive; it disappears by itself after it (page_edits.py live_deal)."""
    title: str = Field(..., min_length=1, max_length=60)
    text: Optional[str] = Field(None, max_length=140)
    ends_on: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    # one of the business's products (the deal's button goes to it), or none for the shop
    product_id: Optional[str] = Field(None, max_length=64)
    # one of the business's discount codes, shown for the customer to use
    code: Optional[str] = Field(None, max_length=40)


# The four accents a business may choose (spec K1). NAMES only — the hex
# values live in frontend/src/utils/businessAccent.js and nowhere else, so a
# palette change is a code change and no business is left holding a colour
# the design system has retired.
ACCENTS = ("stone", "sea", "deep", "gold")


class PaymentLink(BaseModel):
    label: Optional[str] = Field(None, max_length=40)
    url: str


class BusinessPatch(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=80)
    description: Optional[str] = Field(None, max_length=2000)
    # Their description in Hebrew, shown to Hebrew readers. The public page
    # already read it, but nothing let an owner write it (site audit 24 Sep).
    description_he: Optional[str] = Field(None, max_length=2000)
    categories: Optional[list[str]] = None
    # None means "leave alone"; [] means "clear it". That distinction is
    # why these are Optional rather than defaulted — an owner who moves
    # premises must be able to REMOVE the old city, not only add.
    areas: Optional[list[str]] = None
    serves_nationwide: Optional[bool] = None
    logo_url: Optional[str] = None
    # Their name lifted out of a badge or flyer logo, for ads only (ad rule A4.6, 18 Nov 2026): a round badge's thin
    # letters cannot read in an ad's corner. The page, cards and search keep logo_url. "" clears it.
    ad_logo_url: Optional[str] = None
    # Cover photo behind the business name. Optional, and the page is
    # designed to look finished without one.
    cover_url: Optional[str] = None
    # One of ACCENTS. Anything else is coerced to the default rather than
    # rejected — an accent is decoration, and a stale client sending a
    # retired name should not cost the owner the rest of their save.
    accent: Optional[str] = None
    # The business's own colour, #RRGGBB, over the accent when set ("" or
    # null clears it). The page works out readable text on it itself
    # (utils/businessAccent.js), so no colour can make the page unreadable.
    brand_color: Optional[str] = None
    # Heading and body faces from BRAND_*_FONTS; null for the site's own.
    brand_fonts: Optional[BrandFonts] = None
    # The notice bar; null removes it.
    notice: Optional[Notice] = None
    # The designed site's special deal; null removes it.
    deal: Optional[SiteDeal] = None
    # P1 — the owner's own payment links. Validated against a closed
    # allowlist in utils/payment_links: an arbitrary URL rendered as a
    # button on a page carrying our name is an open redirect.
    payment_links: Optional[list[PaymentLink]] = None
    # Their Instagram, Facebook, TikTok and website (utils/social_links), from the sign-up on.
    socials: Optional[dict[str, str]] = None
    active: Optional[bool] = None
    hours: Optional[str] = Field(None, max_length=200)
    # The street address as the business writes it, read from its website at sign-up (12 Nov 2026).
    address: Optional[str] = Field(None, max_length=200)
    # "By appointment only" instead of opening hours (Tzvi, 17 Oct 2026).
    by_appointment: Optional[bool] = None
    # Ordering and booking close from candle lighting to havdalah (shabbat.py).
    shabbat_closing: Optional[bool] = None
    languages: Optional[list[str]] = None
    # Businesses that drive people: transport, tours, movers. Null in
    # either of these means "has not said" - see Vehicle and SHABBAT.
    shabbat: Optional[Literal["closed", "open", "by_arrangement"]] = None
    vehicle: Optional[Vehicle] = None
    founded_year: Optional[int] = Field(None, ge=1800, le=2100)
    delivery_note: Optional[str] = Field(None, max_length=300)
    lead_time: Optional[str] = Field(None, max_length=120)
    payment_note: Optional[str] = Field(None, max_length=200)
    kosher_certification: Optional[KosherCert] = None
    # Regulated categories only (money-exchange today). Shown when
    # supplied and never demanded: we cannot verify it, so requiring it
    # would turn a fact the business volunteers into a badge we appear to
    # have checked. Free text because licence formats vary and a regex
    # that rejects a real licence is worse than none.
    license_number: Optional[str] = Field(None, max_length=60)
    collections: Optional[list[Collection]] = None
    # C5 — capped at three by the MODEL, not by the UI. A page where
    # everything is featured features nothing, and a cap enforced only in
    # a form is a cap that a second client ignores.
    pinned_service_ids: Optional[list[str]] = Field(None, max_length=3)
    # The owner's line over the first featured item, shown large at the top
    # of the storefront. Translated in the background on save; shown as
    # typed if that fails. Null clears it.
    featured_headline: Optional[str] = Field(None, max_length=60)
    # The composition document: this business's page as data (phase 1 of
    # docs/ai-page-builder-spec.md). Validated against a CLOSED vocabulary
    # in utils/page_composition - an unknown block type, an unknown
    # variant, an unexpected prop key or anything URL-shaped in an image
    # slot is a 422 naming the field, never a quietly repaired document.
    #
    # Absent means "leave the page alone"; null means "go back to the
    # default composition". That distinction is why this is Optional and
    # why it is read off model_fields_set below, like every field added
    # since the ones at the top of this class.
    #
    # Patch-only, deliberately. A page is designed after a business
    # exists, so BusinessIn does not take one and there is one fewer
    # surface a composition can arrive through.
    page: Optional[PageComposition] = None
    # Extra pages with the menu that links them (utils/page_composition.py
    # ExtraPage). The whole list each time; [] removes them all.
    pages: Optional[list[ExtraPage]] = None
    # P7b - the six answers behind the page. Stored because "regenerating
    # never re-asks" and "editing the brief is free" are both promises the
    # spec makes, and neither is keepable if the answers are not kept.
    page_brief: Optional[PageBrief] = None
    # Testimonials the owner sent, each with the person's name and whether
    # they gave permission (only those with it reach the page). Null clears.
    testimonials: Optional[list[Testimonial]] = Field(None, max_length=12)



def _public(
    doc: dict[str, Any],
    gig_count: int = 0,
    has_listing_photo: bool = False,
    listing_categories: list[str] | None = None,
) -> dict[str, Any]:
    return {
        "id": doc["_id"],
        "name": doc.get("name") or "",
        "name_he": doc.get("name_he"),
        "slug": doc.get("slug"),
        # Their own address (custom_domains.py): set, and whether it opens their page yet. Links,
        # ads and QR codes show it once it does; the Pro screen offers one only to those without.
        "custom_domain_host": doc.get("custom_domain_host"),
        "own_host": doc.get("custom_domain_host") if (doc.get("custom_domain") or {}).get("status") == "live" else None,
        "domain_request": bool(doc.get("domain_request")),
        # Whether the owner picked the address. The editor uses it to say so,
        # and a rename leaves a chosen address alone (see update_business).
        "slug_chosen": bool(doc.get("slug_chosen_at")),
        "description": doc.get("description") or "",
        "description_he": doc.get("description_he") or "",
        "logo_url": doc.get("logo_url"),
        "ad_logo_url": doc.get("ad_logo_url"),
        "categories": doc.get("categories") or [],
        "areas": doc.get("areas") or [],
        "serves_nationwide": bool(doc.get("serves_nationwide")),
        # THE FACTS THE DETAILS FORM EDITS, so the form can open with what
        # is already saved. This shape is what the owner's dashboard list
        # returns, and BusinessDetailsForm initialises from it - and it
        # carried none of these, so the form opened BLANK for hours,
        # languages, payment and the rest every time. Worse than blank:
        # the form sends every field on save, null when empty, and the
        # API clears a null. An owner who reopened the form to fix a typo
        # in the description and pressed Save wiped his hours. kashermybnb
        # "could not find where to change his hours" - he had found it; it
        # was showing him nothing.
        "hours": doc.get("hours"),
        "address": doc.get("address"),
        "by_appointment": bool(doc.get("by_appointment")),
        "shabbat_closing": bool(doc.get("shabbat_closing")),
        "languages": doc.get("languages") or [],
        # Both carried here for the reason the whole block above exists:
        # the details form sends every field it knows on save, so a field
        # missing from this payload opens blank and is then cleared by an
        # owner who only came to fix a typo.
        "shabbat": doc.get("shabbat"),
        "vehicle": doc.get("vehicle"),
        "founded_year": doc.get("founded_year"),
        "delivery_note": doc.get("delivery_note"),
        "lead_time": doc.get("lead_time"),
        "payment_note": doc.get("payment_note"),
        "kosher_certification": doc.get("kosher_certification"),
        "license_number": doc.get("license_number"),
        "cover_url": doc.get("cover_url"),
        "accent": doc.get("accent"),
        "brand_color": doc.get("brand_color"),
        "brand_fonts": doc.get("brand_fonts") or {"heading": None, "body": None},
        "notice": doc.get("notice"),
        "deal": doc.get("deal"),
        "payment_links": doc.get("payment_links") or [],
        "socials": doc.get("socials") or {},
        # The composition, exactly as stored. Not re-validated on the way
        # out: a block type retired after this was saved would otherwise
        # 500 the owner's whole dashboard rather than costing them one
        # block. The renderer skips what it does not recognise, which is
        # the same tolerance `collections` already relies on.
        #
        # Every caller of _public is owner-scoped (the dashboard list,
        # create, patch), which is why the brief - the owner's answers
        # about who they sell to - is safe here and is NOT on the public
        # page payload.
        "page": doc.get("page"),
        "pages": doc.get("pages") or [],
        "page_brief": doc.get("page_brief"),
        # The owner's own view: every testimonial, permission flag included.
        "testimonials": doc.get("testimonials") or [],
        # What the owner features ("Feature this" in the dashboard).
        "pinned_service_ids": (doc.get("pinned_service_ids") or [])[:3],
        "featured_headline": doc.get("featured_headline"),
        "verified": bool(doc.get("verified")),
        "active": doc.get("active", True),
        "created_at": doc.get("created_at"),
        # Shown next to each business so "deactivate" is an informed
        # decision rather than a guess about what it will hide.
        "gig_count": gig_count,
        # B6 — the completeness prompt needs to know whether any listing
        # actually carries a photo. Counted on the server because the
        # dashboard list does not fetch the listings themselves.
        "has_listing_photo": bool(has_listing_photo),
        # What this business actually SELLS, from its listings.
        #
        # Distinct from `categories`, which is only ever written when an
        # owner edits the business and fills it in by hand — creating a
        # listing does not touch it, so it is empty for most businesses.
        # Anything that asks "is this a food business / a regulated one"
        # off `categories` therefore answers no almost always, which is
        # how the licence-number field would have become unreachable for
        # the businesses that need it.
        "listing_categories": sorted(listing_categories or []),
    }


async def _owned(business_id: str, user: dict[str, Any]) -> dict[str, Any]:
    biz = await db.businesses.find_one({"_id": business_id})
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    if biz.get("owner_user_id") != user["user_id"] and user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not your business")
    return biz


@router.get("/payment-providers")
async def list_payment_providers():
    """Which payment providers a link may point at, and what to call them.

    The owner's form needs this for two things it cannot do without: tell
    them *before* they save that a link will be refused, and pre-fill the
    label with the provider's own name so no visitor ever meets a button
    marked "Pay" with no destination on it.

    The alternative was a copy of the allowlist on the client, which is a
    security decision written down in two places — and the copy is the one
    that goes stale. This is derived from the tuple in `utils.payment_links`
    and cannot widen it: the API still validates every link on save, and a
    client that ignores this list gets a 400 naming what is accepted.

    Public and unauthenticated because it is a constant, and because the
    refusal message already names the same domains to anyone who asks.
    """
    return {"providers": payment_providers(), "max": MAX_PAYMENT_LINKS}


@router.get("/page-vocabulary")
async def page_vocabulary():
    """Everything a page may be made of: dials, blocks, variants, brief.

    Served rather than duplicated. The editor has to render these names,
    so a copy of them exists on the client either way; the difference is
    whether the copy can silently disagree with what the API accepts. A
    form offering a variant the server refuses is a save that fails for a
    reason the owner cannot see, and that is the failure this endpoint
    exists to make impossible - scripts/check-page-builder.mjs asserts the
    two agree rather than trusting them to.

    Public and unauthenticated, like the payment-provider list: it is a
    constant, and it describes what we accept, not anything a business
    has chosen.
    """
    return dial_catalog()


@router.get("/businesses")
async def my_businesses(user=Depends(verify_token)):
    """Every business this person owns, active or not.

    Deactivated ones are INCLUDED: they are hidden from the public, not
    from their owner, who needs to see them to switch them back on.
    """
    docs = [b async for b in db.businesses.find({"owner_user_id": user["user_id"]})]

    # Self-healing, and it matters more than it looks: listings are reached
    # THROUGH a business now, so someone who has listings but no business
    # record would find them unreachable — their own work, invisible to
    # them. That is the state of anyone whose listings predate the
    # businesses model.
    #
    # Rather than a bulk migration over the production database, each
    # person is repaired the moment they look, using the same idempotent
    # helper the gig-create path uses. No write happens for the vast
    # majority who already have one.
    if not docs:
        has_listings = await db.marketplace_gigs.count_documents(
            {"provider_user_id": user["user_id"]},
        )
        if has_listings:
            created = await ensure_default_business(user["user_id"])
            await db.marketplace_gigs.update_many(
                {
                    "provider_user_id": user["user_id"],
                    "$or": [{"business_id": {"$exists": False}}, {"business_id": None}],
                },
                {"$set": {"business_id": created["_id"]}},
            )
            docs = [created]
    counts = {}
    photos = {}
    cats: dict[str, set[str]] = {}
    for b in docs:
        counts[b["_id"]] = await db.marketplace_gigs.count_documents({"business_id": b["_id"]})
        cats[b["_id"]] = {
            g["category"]
            async for g in db.marketplace_gigs.find(
                {"business_id": b["_id"], "category": {"$nin": [None, ""]}},
                {"category": 1},
            )
        }
        # One matching document is enough — this is a yes/no, not a count.
        #
        # All THREE places a photo can live, not just the gig-level
        # gallery. The wizard sends an empty `gallery` for a store and
        # hangs the photos off each product, so a shop that had
        # photographed every item was told it still had none — and the
        # completeness checklist kept "add one photo to a service"
        # permanently unticked for exactly the businesses that had done it.
        photos[b["_id"]] = bool(await db.marketplace_gigs.find_one(
            {"business_id": b["_id"], "$or": HAS_ANY_PHOTO},
            {"_id": 1},
        ))
    docs.sort(key=lambda b: (not b.get("active", True), b.get("created_at") or ""))
    out = []
    for b in docs:
        row = _public(b, counts.get(b["_id"], 0), photos.get(b["_id"], False), sorted(cats.get(b["_id"], set())))
        # The free moving ad made at sign-up (utils/moving_ad.py), so the owner can share it from Advertising.
        if (b.get("moving_ad") or {}).get("status") == "ready":
            row["moving_ad"] = {"url": b["moving_ad"]["url"]}
        out.append(row)
    return out


@router.post("/businesses")
async def create_business(payload: BusinessIn, user=Depends(verify_token)):
    uid = user["user_id"]
    # The cap is per the spec: enough for a real person with several
    # trades, few enough that the categories cannot be papered with
    # near-identical shells. Counts ACTIVE ones only, so deactivating an
    # old business frees the slot rather than permanently spending it.
    active_count = await db.businesses.count_documents({"owner_user_id": uid, "active": True})
    if active_count >= MAX_BUSINESSES_PER_USER:
        raise HTTPException(
            status_code=400,
            detail=f"You can have up to {MAX_BUSINESSES_PER_USER} active businesses.",
        )

    name = payload.name.strip()
    # Same name twice is almost always a double-submit or a mistake, and
    # two identical entries in a switcher are indistinguishable.
    #
    # Checked across ALL of this person's businesses, hidden ones included:
    # scoping it to active let someone hide "Cohen Movers" and create a
    # second "Cohen Movers", which then appear as two identical rows in the
    # list with no way to tell which is which. Seen in a screenshot of this
    # very screen.
    if await db.businesses.find_one({"owner_user_id": uid, "name": name}):
        raise HTTPException(status_code=400, detail="You already have a business with that name.")

    doc = new_business_doc(
        uid,
        name,
        slug=await unique_slug(name),
        description=payload.description.strip(),
        categories=payload.categories,
        # Normalised on the way IN, so the database only ever holds
        # canonical slugs. Search compares against slugs; anything else
        # stored here would be a service area the owner can see on their
        # own page and no customer can ever match.
        areas=normalize_service_areas(payload.areas),
    )
    doc["serves_nationwide"] = bool(payload.serves_nationwide)
    from utils.social_links import clean as clean_socials
    if clean_socials(payload.socials):
        doc["socials"] = clean_socials(payload.socials)
    if payload.logo_url:
        doc["logo_url"] = payload.logo_url
    # Read from their website at sign-up (12 Nov 2026); the owner checks them on the form first.
    for key in ("hours", "address", "cover_url", "delivery_note"):
        if (getattr(payload, key, None) or "").strip():
            doc[key] = getattr(payload, key).strip()
    # The site's Kashrus page names who supervises it (16 Nov 2026).
    if payload.kosher_certification:
        doc["kosher_certification"] = payload.kosher_certification.model_dump()
    fees = fees_by_area(payload.area_fees, doc["areas"])
    if fees:
        doc["order_settings"] = {"area_fees": fees}
    try:
        await db.businesses.insert_one(doc)
    except DuplicateKeyError:
        # unique_slug() checked, then we inserted; another registration
        # with the same name landed in between. The unique index on
        # businesses.slug (server.py) refused the copy - a slug is a
        # hostname, and two businesses at one address is not recoverable.
        # A clean 409 instead of an unhandled 500; trying again mints the
        # next free slug.
        raise HTTPException(
            status_code=409,
            detail="That business name was just taken. Please try again.",
        )
    return _public(doc, 0)


# ---------------------------------------------------------------- drafts
#
# Design your page saves a draft without touching the live page (Tzvi,
# 15 Oct 2026: "draft and publish"). The draft is the same body the
# editor would PATCH, checked by the same model so a draft can always be
# published, and kept on the business, owner-only. Publishing is that
# PATCH, then deleting the draft: one path writes the live page.

DRAFT_KEYS = ("accent", "brand_color", "brand_fonts", "notice", "pages", "cover_url", "payment_links",
              "pinned_service_ids", "collections", "page", "page_brief")


@router.get("/businesses/{business_id}/page-draft")
async def get_page_draft(business_id: str, user=Depends(verify_token)):
    biz = await _owned(business_id, user)
    return biz.get("page_draft") or None


@router.put("/businesses/{business_id}/page-draft")
async def put_page_draft(business_id: str, payload: BusinessPatch, user=Depends(verify_token)):
    biz = await _owned(business_id, user)
    body = payload.model_dump(exclude_unset=True, mode="json")
    stray = set(body) - set(DRAFT_KEYS)
    if stray:
        raise HTTPException(status_code=422, detail=f"Not part of the page design: {', '.join(sorted(stray))}")
    if "pages" in body:
        try:
            check_pages(payload.pages or [])
        except ValueError as e:
            raise HTTPException(status_code=422, detail=str(e)) from e
    # The checks the save makes in its own body, so a draft can always be
    # published.
    if (payload.brand_color or "").strip() and not _HEX.match(payload.brand_color.strip()):
        raise HTTPException(status_code=422, detail="A colour is written like #1E5F8C")
    f = payload.brand_fonts
    if f and ((f.heading and f.heading not in BRAND_HEADING_FONTS) or (f.body and f.body not in BRAND_BODY_FONTS)):
        raise HTTPException(status_code=422, detail="Unknown font")
    n = payload.notice
    if n and n.starts_on and n.ends_on and n.ends_on < n.starts_on:
        raise HTTPException(status_code=422, detail="The notice ends before it starts")
    if payload.payment_links is not None:
        try:
            clean_payment_links(payload.payment_links)
        except PaymentLinkError as e:
            raise HTTPException(status_code=400, detail=str(e)) from e
    # The preview link's key (public_business ?draft=): kept for the life
    # of the draft, so a link already sent to a phone keeps working through
    # later saves, and gone with the draft when it is published or thrown
    # away.
    token = (biz.get("page_draft") or {}).get("preview_token") or secrets.token_urlsafe(16)
    draft = {"payload": body, "saved_at": datetime.now(UTC).isoformat(timespec="seconds"), "preview_token": token}
    await db.businesses.update_one({"_id": business_id}, {"$set": {"page_draft": draft}})
    return draft


@router.delete("/businesses/{business_id}/page-draft")
async def delete_page_draft(business_id: str, user=Depends(verify_token)):
    await _owned(business_id, user)
    await db.businesses.update_one({"_id": business_id}, {"$unset": {"page_draft": ""}})
    return {"ok": True}


@router.patch("/businesses/{business_id}")
async def update_business(business_id: str, payload: BusinessPatch, user=Depends(verify_token)):
    biz = await _owned(business_id, user)
    update: dict[str, Any] = {}

    for field in ("description", "description_he", "logo_url", "ad_logo_url", "categories"):
        value = getattr(payload, field)
        if value is not None:
            update[field] = value.strip() if isinstance(value, str) else value

    # Both are independently settable, and both are settable to "none".
    # An owner who moves premises clears the old city; one who stops
    # shipping turns nationwide off. Neither implies the other — a
    # Jerusalem shop that ships countrywide is both at once.
    if payload.areas is not None:
        update["areas"] = normalize_service_areas(payload.areas)
    if payload.socials is not None:
        from utils.social_links import clean as clean_socials
        update["socials"] = clean_socials(payload.socials)
    if payload.serves_nationwide is not None:
        update["serves_nationwide"] = bool(payload.serves_nationwide)

    if payload.name is not None:
        name = payload.name.strip()
        clash = await db.businesses.find_one(
            {"owner_user_id": biz["owner_user_id"], "name": name, "_id": {"$ne": business_id}},
        )
        if clash:
            raise HTTPException(status_code=400, detail="You already have a business with that name.")
        update["name"] = name

        # THE SLUG NOW FOLLOWS THE NAME, and the old one keeps working.
        #
        # It used to be frozen, for a good reason: /business/{slug} is
        # public and may already be shared or printed on a QR, and renaming
        # must not break a link that exists in the world.
        #
        # But freezing it left a worse problem. An owner who registered
        # under their own name — which plenty do, because it is the name on
        # the bank account — was stuck with it in the URL forever. They
        # could rename the business and still be handing customers
        # /business/tzodok-moerman. Renaming to remove your name from a
        # public page does not work if the address still says it, so the
        # privacy control was not one.
        #
        # Retiring the old slug into `previous_slugs` answers the original
        # concern completely: `_resolve` still finds the business by it, so
        # every printed QR and pasted link keeps resolving. `unique_slug`
        # refuses to hand a retired slug to anyone else, so those links
        # cannot later point at a stranger's business.
        #
        # UNLESS THE OWNER CHOSE THEIR ADDRESS. A slug is now also a web
        # address (<slug>.myisraelrental.com) that an owner can pick by hand
        # - which a Hebrew-named business has to, since its name yields no
        # ASCII slug at all. Correcting a typo in the name must not quietly
        # throw away the address they chose and printed on a van.
        # `slug_chosen_at` records that choice; it is a flag on the slug,
        # not a second identifier.
        old_slug = biz.get("slug")
        if not biz.get("slug_chosen_at"):
            fresh_slug = await unique_slug(name, exclude_id=business_id)
            if old_slug and fresh_slug != old_slug:
                # Capped, and oldest-first: renaming is rare, but the list is
                # driven by a field the owner controls and nothing unbounded
                # should be. Twenty renames of history is far more than any
                # real business needs and still cheap to index.
                update.update(slug_change(biz, fresh_slug))

        # The Hebrew name is cleared so the translation pipeline refills it
        # for the new name rather than leaving the old one, which would
        # show a Hebrew reader the previous business name indefinitely.
        update["name_he"] = None

    if payload.active is not None:
        update["active"] = bool(payload.active)
        if payload.active:
            active_count = await db.businesses.count_documents(
                {"owner_user_id": biz["owner_user_id"], "active": True, "_id": {"$ne": business_id}},
            )
            if active_count >= MAX_BUSINESSES_PER_USER:
                raise HTTPException(
                    status_code=400,
                    detail=f"You can have up to {MAX_BUSINESSES_PER_USER} active businesses.",
                )

    # C6 fields. Keyed off model_fields_set rather than `is not None`,
    # which every field above uses: with that test an owner can SET a
    # value but never CLEAR one, because null reads as "not supplied".
    # Fine for a name, which must always exist; wrong for optional facts,
    # where deleting the line is the whole point of an edit form.
    provided = payload.model_fields_set
    if "pinned_service_ids" in provided:
        update["pinned_service_ids"] = (payload.pinned_service_ids or [])[:3]
    headline = None
    if "featured_headline" in provided:
        headline = " ".join((payload.featured_headline or "").split())[:60] or None
        update["featured_headline"] = headline
        update["featured_headline_lang"] = detect_lang(headline) if headline else None
        # Cleared now and refilled by the translation below, so a reader of
        # the other language never sees the previous headline's translation.
        update["featured_headline_translated"] = None
    if "collections" in provided:
        update["collections"] = [c.model_dump() for c in (payload.collections or [])]
    if "pages" in provided:
        try:
            check_pages(payload.pages or [])
        except ValueError as e:
            raise HTTPException(status_code=422, detail=str(e)) from e
        update["pages"] = [p.model_dump() for p in (payload.pages or [])]
    if "page" in provided:
        # Already validated by PageComposition on the way in - a bad
        # document never reaches here, it is a 422 naming the block. Null
        # clears the design and the page falls back to the default
        # composition, which is a real thing an owner wants: "put it back
        # how it was" has to be one click and must not need us.
        update["page"] = payload.page.model_dump() if payload.page else None
    if "page_brief" in provided:
        update["page_brief"] = payload.page_brief.model_dump() if payload.page_brief else None
    if "payment_links" in provided:
        # Refused loudly, not dropped. An owner who pasted a link from an
        # unsupported provider needs to know that is the reason rather than
        # watching it vanish on save.
        try:
            update["payment_links"] = clean_payment_links(payload.payment_links)
        except PaymentLinkError as e:
            raise HTTPException(status_code=400, detail=str(e)) from e
    if "accent" in provided:
        # Coerced, not rejected. An accent is decoration: a stale client
        # sending a name we have since retired should not 422 and cost the
        # owner the description they were actually editing. Unknown or
        # cleared both land on the default, which is what the page renders
        # for a business that has never chosen.
        update["accent"] = payload.accent if payload.accent in ACCENTS else "stone"
    if "brand_color" in provided:
        c = (payload.brand_color or "").strip()
        if c and not _HEX.match(c):
            raise HTTPException(status_code=422, detail="A colour is written like #1E5F8C")
        update["brand_color"] = c.upper() or None
    if "brand_fonts" in provided:
        f = payload.brand_fonts or BrandFonts()
        if f.heading and f.heading not in BRAND_HEADING_FONTS:
            raise HTTPException(status_code=422, detail="Unknown heading font")
        if f.body and f.body not in BRAND_BODY_FONTS:
            raise HTTPException(status_code=422, detail="Unknown text font")
        update["brand_fonts"] = {"heading": f.heading or None, "body": f.body or None}
    if "notice" in provided:
        n = payload.notice
        if n and n.starts_on and n.ends_on and n.ends_on < n.starts_on:
            raise HTTPException(status_code=422, detail="The notice ends before it starts")
        update["notice"] = {"text": n.text.strip(), "starts_on": n.starts_on, "ends_on": n.ends_on} if n and n.text.strip() else None
    if "deal" in provided:
        dl = payload.deal
        if dl and dl.code:
            # only a code the business really has, so the deal never names one the order form refuses
            if not await db.discount_codes.find_one({"business_id": biz["_id"], "code": dl.code.strip().upper(), "deleted": {"$ne": True}, "active": {"$ne": False}}, {"_id": 1}):
                raise HTTPException(status_code=422, detail="That discount code is not one of yours")
        update["deal"] = ({"title": dl.title.strip(), "text": (dl.text or "").strip() or None, "ends_on": dl.ends_on,
                           "product_id": dl.product_id or None, "code": (dl.code or "").strip().upper() or None}
                          if dl and dl.title.strip() else None)
    if "by_appointment" in provided:
        update["by_appointment"] = bool(payload.by_appointment)
    if "shabbat_closing" in provided:
        update["shabbat_closing"] = bool(payload.shabbat_closing)
    for key in ("hours", "address", "delivery_note", "lead_time", "payment_note",
                "founded_year", "kosher_certification", "cover_url",
                "license_number"):
        if key in provided:
            value = getattr(payload, key)
            # Pydantic hands back a model for the nested cert; Mongo wants
            # a plain dict.
            if key == "kosher_certification" and value is not None:
                value = value.model_dump()
            update[key] = value
    if "languages" in provided:
        update["languages"] = payload.languages or []
    if "shabbat" in provided:
        # The model's Literal already refused anything else.
        update["shabbat"] = payload.shabbat or None
    if "vehicle" in provided:
        v = payload.vehicle
        update["vehicle"] = None if (v is None or v.is_empty()) else {
            **v.model_dump(),
            "luggage": (v.luggage or "").strip() or None,
        }
    if "testimonials" in provided:
        update["testimonials"] = [t.model_dump() for t in (payload.testimonials or [])]

    if not update:
        raise HTTPException(status_code=400, detail="Nothing to update")

    update["updated_at"] = datetime.now(UTC).isoformat()
    await db.businesses.update_one({"_id": business_id}, {"$set": update})
    if headline:
        spawn(_translate_headline(business_id, headline, update["featured_headline_lang"]))
    fresh = await db.businesses.find_one({"_id": business_id})
    count = await db.marketplace_gigs.count_documents({"business_id": business_id})
    return _public(fresh, count)


# ------------------------------------------------------ the web address
#
# <slug>.myisraelrental.com. The subdomain IS the slug, so choosing an
# address is changing the slug - through the same retire-into-history rule
# a rename uses, so an address that was ever printed keeps resolving.


class WebAddressIn(BaseModel):
    address: str = Field(..., min_length=1, max_length=80)


_ADDRESS_REFUSALS = {
    "invalid": "Use lowercase English letters, numbers and hyphens (not at the start or end), up to 60 characters.",
    "reserved": "That address is reserved for the site itself. Try another.",
    "taken": "Another business already uses that address.",
}


async def _address_status(candidate: str, business_id: str, biz: dict[str, Any]) -> dict[str, Any]:
    """Whether `candidate` can become this business's address, and why not.

    Lowercased and trimmed first: an owner typing "BlazinBoards" means
    blazinboards, and the host a browser sends is lowercase anyway. Nothing
    else is normalised - turning "Levi's Bakery" into levi-s-bakery is a
    guess about what they want, and an address is too permanent to guess.
    """
    address = (candidate or "").strip().lower()
    if address == biz.get("slug"):
        return {"address": address, "available": False, "reason": "current"}
    problem = address_problem(address)
    if problem:
        return {"address": address, "available": False, "reason": problem}
    # Retired slugs count, as in unique_slug: a printed QR for another
    # business must never start opening this one. This business's OWN
    # retired addresses do not, so an owner can go back to an old one.
    clash = await db.businesses.find_one(
        {"$and": [
            {"$or": [{"slug": address}, {"previous_slugs": address}]},
            {"_id": {"$ne": business_id}},
        ]},
        {"_id": 1},
    )
    if clash:
        return {"address": address, "available": False, "reason": "taken"}
    return {"address": address, "available": True, "reason": None}


@router.get("/businesses/{business_id}/web-address/check")
async def check_web_address(business_id: str, address: str, user=Depends(verify_token)):
    """The editor's live availability check. Owner-only: probing addresses
    is harmless, but there is no reason to answer it for strangers."""
    biz = await _owned(business_id, user)
    return await _address_status(address, business_id, biz)


@router.put("/businesses/{business_id}/web-address")
async def set_web_address(business_id: str, payload: WebAddressIn, user=Depends(verify_token)):
    biz = await _owned(business_id, user)
    status = await _address_status(payload.address, business_id, biz)
    if status["reason"] != "current":
        if not status["available"]:
            raise HTTPException(
                status_code=409 if status["reason"] == "taken" else 400,
                detail=_ADDRESS_REFUSALS[status["reason"]],
            )
        now = datetime.now(UTC).isoformat()
        update = slug_change(biz, status["address"])
        update["slug_chosen_at"] = now
        update["updated_at"] = now
        await db.businesses.update_one({"_id": business_id}, {"$set": update})
    fresh = await db.businesses.find_one({"_id": business_id})
    count = await db.marketplace_gigs.count_documents({"business_id": business_id})
    return _public(fresh, count)


@router.get("/businesses/{business_id}/listings")
async def business_listings(business_id: str, user=Depends(verify_token)):
    """What deactivating this business would hide - asked before doing it."""
    await _owned(business_id, user)
    gigs = [
        {"id": g["_id"], "title": g.get("title"), "status": g.get("status")}
        async for g in db.marketplace_gigs.find(
            {"business_id": business_id}, {"title": 1, "status": 1},
        )
    ]
    return {"count": len(gigs), "listings": gigs}


# ---------------------------------------------------------------- M4 + M5


async def _resolve(slug_or_id: str) -> dict[str, Any] | None:
    """Find a business by slug OR id.

    Both, permanently. The spec allows either as the canonical form and
    the short-link table already points at /business/{id}, so accepting
    only one would have broken links that already exist. Slug is tried
    first because it is the pretty form people share.
    """
    return (
        await db.businesses.find_one({"slug": slug_or_id})
        or await db.businesses.find_one({"_id": slug_or_id})
        # A slug the business used before it was renamed. Last, so a live
        # slug always wins over a retired one — and `unique_slug` will not
        # issue a retired slug to a different business, so the two can
        # never disagree about who a link belongs to.
        or await db.businesses.find_one({"previous_slugs": slug_or_id})
    )


async def _translate_headline(business_id: str, text: str, lang: str) -> None:
    """The featured headline in the other language, on create and edit
    only. A failure leaves it untranslated, and the page shows it as typed.
    Written only if the headline is still the one that was translated."""
    try:
        out = await translate_marketing(text, "en" if lang == "he" else "he")
    except Exception as e:  # noqa: BLE001  the save already succeeded
        logger.warning("featured headline translation failed for %s: %s", business_id, type(e).__name__)
        return
    if out:
        await db.businesses.update_one({"_id": business_id, "featured_headline": text},
                                       {"$set": {"featured_headline_translated": out}})


async def business_rating(business_id: str) -> dict[str, Any]:
    """Stars for a BUSINESS, aggregated over its own listings (spec M5).

    Never per person. One human may run a five-star bakery and a
    one-star moving company, and averaging those into a single number
    describes neither — it quietly punishes the good business and
    launders the bad one.
    """
    from routes.marketplace.shared import _review_source
    from utils.reviews import native_enabled
    if native_enabled():
        coll, match = _review_source({"business_id": business_id})
    else:
        gig_ids = [
            g["_id"] async for g in db.marketplace_gigs.find({"business_id": business_id}, {"_id": 1})
        ]
        if not gig_ids:
            return {"rating_avg": None, "rating_count": 0}
        coll, match = db.marketplace_reviews, {"gig_id": {"$in": gig_ids}}
    pipeline = [
        {"$match": match},
        {"$group": {"_id": None, "avg": {"$avg": "$rating"}, "count": {"$sum": 1}}},
    ]
    from utils.reviews import MIN_FOR_AVERAGE
    async for row in coll.aggregate(pipeline):
        count = row.get("count", 0)
        # No average two reviews can swing (same floor as the reviews list).
        enough = count >= MIN_FOR_AVERAGE and row.get("avg") is not None
        return {"rating_avg": round(row["avg"], 1) if enough else None, "rating_count": count}
    return {"rating_avg": None, "rating_count": 0}


# Contact fields that must never leave this endpoint (spec B1). The public
# business page is chat-only: a visitor talks to the business through the
# site, so no phone number or address reaches the browser at all.
#
# This is not cosmetic. Before B1 the endpoint served every gig field
# verbatim, which published each provider's WhatsApp number to anyone who
# fetched the URL unauthenticated — no login, no rate limit, trivially
# scrapeable across every business on the site.
_CONTACT_FIELDS = ("whatsapp", "contact_email", "contact_phone", "phone", "email")


def _public_listing(gig: dict[str, Any]) -> dict[str, Any]:
    """A gig as the public business page may see it: no contact details.

    ``contact_channels`` is pinned to in-platform rather than dropped,
    because the front end reads it to decide what to offer and an absent
    key would read as "no way to contact at all".
    """
    clean = dict(_clean_gig(dict(gig)))
    for field in _CONTACT_FIELDS:
        clean.pop(field, None)
    if clean.get("products"):
        from .seasonal import public_products
        clean["products"] = public_products(clean["products"])
    clean["contact_channels"] = ["in_platform"]
    return clean


@router.get("/business/{slug_or_id}")
async def public_business(
    slug_or_id: str, request: Request, response: Response, viewer=Depends(optional_user),
    pv: Optional[str] = None,
    draft: Optional[str] = None,
):
    """The public page for one business (spec M4).

    A person with two businesses gets two of these. There is deliberately
    no public page for the PERSON: the thing a customer is choosing is a
    business, and merging them would put a plumber's reviews on a
    bakery.
    """
    biz = await _resolve(slug_or_id)
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")

    # K3 — the owner may read their OWN page even when the public cannot.
    #
    # The page editor previews the real page component with the real
    # payload from here, which is the point of it: two renderers of one
    # design drift, and the one that drifts is the one the owner is looking
    # at. Without this the editor is unusable for exactly the owner who
    # needs it most — the one setting the page up before switching it on,
    # or before publishing a first service. They would be asked to design a
    # page they are not allowed to see.
    #
    # This widens nothing for anybody else: it is their own business, they
    # are authenticated, and every field below is already theirs.
    owner_preview = bool(
        viewer and viewer.get("user_id") == biz.get("owner_user_id"),
    )
    # The draft preview link (Design your page → Save draft): whoever holds
    # it sees the unpublished design over the live page, like the owner
    # does. A wrong or ended token just shows the live page.
    saved_draft = biz.get("page_draft") or {}
    draft_view = bool(draft and saved_draft.get("preview_token")
                      and secrets.compare_digest(str(draft), saved_draft["preview_token"]))
    if draft_view:
        owner_preview = True

    # A hidden business is hidden from the public, exactly like its
    # listings. Its owner still reaches it from the dashboard.
    if not biz.get("active", True) and not owner_preview:
        raise HTTPException(status_code=404, detail="Business not found")

    raw = [
        g async for g in db.marketplace_gigs.find(
            {"business_id": biz["_id"], "status": "published"},
        ).sort("created_at", -1)
    ]
    # A business with nothing published is not a page worth sending anyone
    # to (spec B8). It renders as a name, an empty "Services" heading and
    # "Nothing listed yet" - and, because the Message thread is addressed
    # through a listing, without any way to make contact either. So it is
    # not publicly linkable at all rather than linkable and useless.
    #
    # 404 and not an empty 200: the front end already has the "no longer
    # listed" state for a business that has gone, and this is the same
    # situation from a visitor's side. The owner still reaches it from
    # their dashboard, which reads a different endpoint.
    if not raw and not owner_preview:
        raise HTTPException(status_code=404, detail="Business not found")

    # L2 — count the visit, and only here: all three 404s above mean nobody
    # saw a page, and counting them would credit a hidden or empty business
    # with traffic it never received. Fire-and-forget; `viewer` is optional
    # auth solely so the owner's own visits are skipped.
    #
    # `record_view` already drops a view whose viewer IS the owner, so the
    # owner-preview responses added above cannot inflate anybody's numbers.
    # A page-version preview (?pv=) is the visual check rendering a page
    # that is not live, several times over: never a visit.
    if not pv and not draft_view:
        view_tracking.spawn(view_tracking.record_view(
            view_tracking.ENTITY_BUSINESS, biz["_id"],
            owner_id=biz.get("owner_user_id"),
            viewer_id=(viewer or {}).get("user_id"),
            visitor=request.headers.get("X-Visitor-Id"),
            user_agent=request.headers.get("user-agent") or "",
            facts=view_tracking.visit_facts(request),
            viewer_role=(viewer or {}).get("role"),
        ))

    ratings = await _batch_rating_aggregate([g["_id"] for g in raw])
    for g in raw:
        agg = ratings.get(g["_id"], {"rating_avg": None, "rating_count": 0})
        g["rating_avg"] = agg["rating_avg"]
        g["rating_count"] = agg["rating_count"]
        g["cheapest_price"] = _cheapest_tier_price(g)
        g["is_top_rated"] = (
            agg["rating_avg"] is not None
            and agg["rating_avg"] >= TOP_RATED_MIN_AVG
            and agg["rating_count"] >= TOP_RATED_MIN_COUNT
        )

    rating = await business_rating(biz["_id"])
    # Food business? Decides which highlights may show (utils/highlights.py).
    food = hl.is_food([*(biz.get("categories") or []), *(g.get("category") for g in raw)])
    out = {
        "id": biz["_id"],
        "slug": biz.get("slug"),
        "name": biz.get("name") or "",
        "name_he": biz.get("name_he"),
        "description": biz.get("description") or "",
        # Hebrew readers get the Hebrew; without it the header showed them
        # the English description on a Hebrew page (found 24 Sep 2026).
        "description_he": biz.get("description_he"),
        "logo_url": biz.get("logo_url"),
        # Membership plans open for sign-up: the page shows a Join button
        # (routes/marketplace/memberships.py).
        "has_memberships": bool(await db.membership_plans.find_one(
            {"business_id": biz["_id"], "active": True, "deleted": {"$ne": True}}, {"_id": 1})),
        # Gift cards on sale: the page shows a Gift cards button (gift_cards.py).
        "gift_cards_on": bool((biz.get("gift_card_settings") or {}).get("on")),
        "categories": biz.get("categories") or [],
        # Food, gift and flower businesses: the next holiday within three weeks, for the
        # "send one for Chanukah" line (occasion_reminders.holiday_soon). Automatic, nothing to set up.
        "holiday_soon": holiday_soon() if food else None,
        "areas": biz.get("areas") or [],
        "serves_nationwide": bool(biz.get("serves_nationwide")),
        # M5 — verification belongs to the BUSINESS. Verifying that
        # someone owns an apartment says nothing about their trade
        # licence, so the user-level flag is not borrowed here.
        "verified": bool(biz.get("verified")),
        "verified_at": biz.get("verified_at"),
        "rating_avg": rating["rating_avg"],
        "rating_count": rating["rating_count"],
        "member_since": (biz.get("created_at") or "")[:4] or None,
        # Needed to address a chat thread at this business's owner. An
        # opaque id, not contact information — the whole point of B1 is
        # that a visitor reaches them THROUGH the site.
        "owner_user_id": biz.get("owner_user_id"),
        # B5 — how quickly they actually reply, from the rolling EMA the
        # marketplace already keeps. Reused rather than recomputed, so the
        # figure on this page cannot disagree with the badge on their
        # cards. None below MIN_RESPONSES_FOR_BADGE: a single lucky reply
        # is not a response time, and a claim we cannot stand behind is
        # worse than no claim.
        # C6 — passed through as stored. Absent fields stay absent; the
        # page renders a row only where there is something to say.
        "hours": biz.get("hours"),
        "address": biz.get("address"),
        "by_appointment": bool(biz.get("by_appointment")),
        "languages": biz.get("languages") or [],
        "shabbat": biz.get("shabbat"),
        # Closed for Shabbat and holidays: whether it is closed now, and the
        # closures ahead (shabbat.py). Not the "shabbat" above, which is a
        # driver's own answer about driving on Shabbat.
        "shabbat_closing": shabbat_public_view(biz),
        "vehicle": biz.get("vehicle"),
        "founded_year": biz.get("founded_year"),
        "delivery_note": biz.get("delivery_note"),
        "lead_time": biz.get("lead_time"),
        "payment_note": biz.get("payment_note"),
        # Order cutoffs (orders spec O8): "Friday orders close Thursday
        # 2pm". Set from the Orders tab, shown in the good-to-know band.
        "order_cutoffs": biz.get("order_cutoffs") or [],
        # What the public order form needs to know before someone orders:
        # windows, fee, minimum. Never the default courier.
        "order_settings": {
            k: (biz.get("order_settings") or {}).get(k)
            for k in ("windows", "delivery_fee", "min_order")
        },
        "kosher_certification": biz.get("kosher_certification"),
        "license_number": biz.get("license_number"),
        # K1/K2 — page identity. `accent` is a NAME; the hexes live on
        # the client (utils/businessAccent.js) so the database never
        # holds a copy of the design system.
        "accent": biz.get("accent") or "stone",
        "brand_color": biz.get("brand_color"),
        "brand_fonts": biz.get("brand_fonts") or {"heading": None, "body": None},
        # With its dates: the page shows it only between them (Israel
        # time), and the owner's editor needs them either way.
        "notice": biz.get("notice"),
        "cover_url": biz.get("cover_url"),
        # Re-checked on the way OUT, not just on the way in. The allowlist
        # gated writes only, so taking a domain off it left every link
        # already saved under it rendering until its owner next opened the
        # form — which is no way to withdraw a payment domain.
        "payment_links": allowed_payment_links(biz.get("payment_links")),
        # C1 — raw groups. Which services actually land in which group,
        # and what happens to the ones in none, is decided in one place
        # on the client (utils/businessCollections.js) so the rules cannot
        # drift between here and there.
        "collections": biz.get("collections") or [],
        "pinned_service_ids": (biz.get("pinned_service_ids") or [])[:3],
        "featured_headline": biz.get("featured_headline"),
        "featured_headline_lang": biz.get("featured_headline_lang"),
        "featured_headline_translated": biz.get("featured_headline_translated"),
        # The composition, as stored. Public because it IS the page: the
        # client renders from it, skipping any block type or reference it
        # cannot resolve, so a document written by an older build degrades
        # rather than breaking.
        #
        # `page_brief` is deliberately NOT here for a visitor. The answers
        # are about who the business sells to and where it prices itself,
        # which is theirs to know and nobody else's business to read off a
        # public endpoint. The owner gets it through their dashboard, and
        # through this endpoint only when it is their own page.
        "page": biz.get("page"),
        "pages": biz.get("pages") or [],
        # Owner-sent testimonials: only named ones with permission.
        "testimonials": public_testimonials(biz.get("testimonials")),
        **({"page_brief": biz.get("page_brief")} if owner_preview else {}),
        "response_bucket": _response_bucket(
            await db.marketplace_providers.find_one({"user_id": biz.get("owner_user_id")}) or {}
        ),
        "listings": [{**_public_listing(g), "highlights": hl.visible(g.get("highlights"), hl.kind_of(g), food)} for g in raw],
        # The paid page upgrade (utils/page_upgrade): the one answer the
        # page renders from. False for almost everyone.
        "page_upgrade": await has_page_upgrade(biz.get("owner_user_id")),
    }
    # The upgraded page's leading action and backed strengths, from the
    # private brief (utils/page_clarity.upgrade_view). Sent only with the
    # upgrade, and only the result: the brief itself stays private.
    if out["page_upgrade"]:
        from utils.page_clarity import upgrade_view
        out["upgrade_view"] = upgrade_view({**out, "page_brief": biz.get("page_brief") or {}})
    # Page builder v3 (docs/page-builder-design-rules.md): only with the site
    # switch on AND this business switched on. The owner checklist inside the
    # brief is the owner's alone.
    from utils.design_brief import page_check_passed, page_v3_on, v3_enabled
    admin_view = (viewer or {}).get("role") == "admin"
    # A preview link (utils/page_versions): one version of this business's
    # page, before it is live, for the check that decides whether it may go
    # live. Never cached; a bad or expired token just shows the live page.
    preview = None
    if pv and v3_enabled() and biz.get("page_v3"):
        from utils.page_versions import preview_ok, token_hash
        version = await db.business_page_versions.find_one({"business_id": biz["_id"], "preview.hash": token_hash(pv)})
        if version and preview_ok(version, pv, datetime.now(UTC)):
            preview = version["brief"]
            response.headers["Cache-Control"] = "no-store"
    if draft_view:
        d = saved_draft.get("payload") or {}
        for key in ("page", "pages", "accent", "brand_color", "brand_fonts", "notice", "cover_url",
                    "pinned_service_ids", "collections"):
            if key in d:
                out[key] = d[key]
        if "brand_color" in d:
            out["brand_color"] = d["brand_color"] or None
        if "payment_links" in d:
            out["payment_links"] = allowed_payment_links(d["payment_links"])
        out["draft_preview"] = True
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Robots-Tag"] = "noindex"
    if preview or page_v3_on(biz, admin=admin_view):
        brief = dict(preview or biz["design_brief"])
        if not owner_preview:
            brief.pop("missing_content", None)
        out["page_v3"] = True
        out["design_brief"] = brief
        film = biz.get("brand_film") or {}
        if film.get("url"):
            out["brand_film"] = {k: film.get(k) for k in ("url", "poster_url", "made_with")}
        if admin_view:
            # The gate's last word, for the admin only: what it found, and
            # whether visitors can see this brief yet.
            check = biz.get("page_check") or {}
            out["page_check"] = {
                "live": page_check_passed(biz), "brief_at": biz.get("design_brief_at"),
                "passed": check.get("passed"), "failures": check.get("failures") or [],
                "checked_at": check.get("checked_at"), "stale": bool(check) and check.get("brief_at") != biz.get("design_brief_at"),
            }
    return out


@router.get("/providers/{user_id}/default-business")
async def provider_default_business(user_id: str):
    """Where /providers/{user_id} should send someone (spec M4).

    The old provider URL is linked from existing gigs and may be indexed,
    so it must keep working — but there is no person page any more, so it
    resolves to that person's first active business and the front end
    redirects. Returns 404 when they have none, which the caller renders
    as "no longer listed" rather than a blank page.
    """
    biz = await db.businesses.find_one({"owner_user_id": user_id, "active": True})
    if not biz:
        raise HTTPException(status_code=404, detail="No business for this provider")
    return {"id": biz["_id"], "slug": biz.get("slug"), "name": biz.get("name")}


class PageV3In(BaseModel):
    on: bool


@router.post("/businesses/{business_id}/page-v3")
async def set_page_v3(business_id: str, payload: PageV3In, user=Depends(verify_token)):
    """Admin-only: switch page builder v3 on or off for ONE business.

    Turning it on builds the design brief from the business's own record and
    logo (utils/design_brief, rules only, no AI), validates it, and stores it
    on the record with the previous one kept. A brief that fails validation
    is refused with the reason, never patched. Nothing shows to visitors
    unless PAGE_BUILDER_V3_ENABLED is also on.
    """
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    biz = await db.businesses.find_one({"_id": business_id})
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    now = datetime.now(UTC).isoformat()
    if not payload.on:
        await db.businesses.update_one({"_id": business_id}, {"$set": {"page_v3": False, "updated_at": now}})
        return {"id": business_id, "page_v3": False}

    from utils.design_brief import build_brief
    record, logo, photos = await brief_inputs(biz)
    try:
        recent = await recent_briefs(_brief_category(record), business_id)
        brief = build_brief(record, logo, photos, recent=recent).model_dump()
    except ValueError as e:
        raise HTTPException(status_code=422, detail=f"Design brief refused: {e}") from e
    history = ([biz["design_brief"]] if biz.get("design_brief") else []) + list(biz.get("design_brief_history") or [])
    await db.businesses.update_one({"_id": business_id}, {"$set": {
        "page_v3": True, "design_brief": brief, "design_brief_at": now,
        "design_brief_history": history[:5], "updated_at": now,
    }})
    return {"id": business_id, "page_v3": True, "design_brief": brief}


async def brief_inputs(biz: dict) -> tuple[dict, Optional[bytes], list[dict]]:
    """What a design brief is built from: the record with its published
    listings, the logo's bytes (for its colour), and every picture of theirs
    through the flyer check (free, local Tesseract). Unreadable means
    "unknown", which is never a hero. A picture's verdict is kept by the
    hash of its bytes, so building again (three versions, a new generation)
    does not run Tesseract again on pictures it has already read."""
    import asyncio
    import hashlib

    import httpx

    from utils.design_brief import photo_candidates
    from utils.flyer_check import classify
    listings = [g async for g in db.marketplace_gigs.find({"business_id": biz["_id"], "status": "published"})]
    for g in listings:
        g["id"] = g.pop("_id")
    logo = None
    if biz.get("logo_url"):
        try:
            async with httpx.AsyncClient(timeout=15) as http:
                r = await http.get(biz["logo_url"])
                logo = r.content if r.status_code == 200 else None
        except httpx.HTTPError:
            logo = None   # no logo colour: the preset's accent is used, and the brief says so
    record = {**biz, "listings": listings}
    gate = asyncio.Semaphore(4)   # ~7s a picture; four Tesseract runs at once

    async def check(http, ref, url):
        async with gate:
            try:
                r = await http.get(url)
            except httpx.HTTPError:
                return {"ref": ref, "kind": "unknown"}
            if r.status_code != 200:
                return {"ref": ref, "kind": "unknown"}
            key = hashlib.sha256(r.content).hexdigest()
            seen = await db.photo_checks.find_one({"_id": key})
            if seen:
                return {"ref": ref, "kind": seen["kind"]}
            kind = (await asyncio.to_thread(classify, r.content))["kind"]
            if kind != "unknown":   # unknown may be a missing Tesseract: ask again next time
                await db.photo_checks.update_one({"_id": key}, {"$set": {"kind": kind}}, upsert=True)
            return {"ref": ref, "kind": kind}

    async with httpx.AsyncClient(timeout=20) as http:
        photos = list(await asyncio.gather(*(check(http, r, u) for r, u in photo_candidates(record)[:12])))
    return record, logo, photos


def _brief_category(record: dict) -> str:
    from utils.design_brief import _category
    return _category(record)


async def recent_briefs(category: str, exclude_id: str) -> list[dict]:
    """The newest LIVE v3 pages of a category, newest first, as the effects
    picker reads them: the ledger "not too similar" is checked against
    (utils/page_effects). Each business's stored brief IS the ledger, and
    only a brief that passed its check is live (design_brief.page_check_passed):
    a page nobody can see cannot make another one look like it."""
    from utils.page_effects import COMPARE_WINDOW
    cur = db.businesses.find(
        {"design_brief.category": category, "page_v3": True, "_id": {"$ne": exclude_id},
         "page_check.passed": True, "$expr": {"$eq": ["$page_check.brief_at", "$design_brief_at"]}},
        {"design_brief.effects": 1, "design_brief.showstopper": 1},
    ).sort("design_brief_at", -1).limit(COMPARE_WINDOW)
    return [d.get("design_brief") or {} async for d in cur]


async def ensure_page_indexes() -> None:
    await db.businesses.create_index([("design_brief.category", 1), ("design_brief_at", -1)], background=True)


def _rehero(biz: dict, has_film: bool) -> Optional[dict]:
    """The stored brief with its hero re-picked for a film added or removed:
    a real photo still wins (rule 4). Validated, never patched."""
    from utils.design_brief import pick_hero, with_hero
    brief = biz.get("design_brief")
    if not brief:
        return None
    hero = brief.get("hero") or {}
    photo = hero.get("media_id") if hero.get("tier") == 1 else None
    return with_hero(brief, biz, pick_hero(photo, has_film, brief["preset"])).model_dump()


@router.post("/businesses/{business_id}/brand-film")
async def upload_brand_film(
    business_id: str,
    file: UploadFile = File(...),
    made_with: Literal["3d", "ai"] = Form(...),
    user=Depends(verify_token),
):
    """Admin-only: the tier 2 hero (rules, part 4), a 6-10s loop we made
    for a business with no usable photos. It shows the setting and props,
    never the product as if it were theirs; that is checked by a person
    before upload. `made_with` is what the footer tells visitors."""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    biz = await db.businesses.find_one({"_id": business_id})
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    from utils.cloud_storage import CLOUDINARY_ENABLED, delete_from_cloudinary, upload_bytes_to_cloudinary
    from utils.design_brief import FILM_MAX_BYTES, film_problems
    content = await file.read(FILM_MAX_BYTES + 1)
    if len(content) > FILM_MAX_BYTES:
        raise HTTPException(status_code=413, detail="The film is over 4MB")
    if content[4:8] != b"ftyp":
        raise HTTPException(status_code=415, detail="The film must be an MP4")
    if not CLOUDINARY_ENABLED:
        raise HTTPException(status_code=503, detail="Cloudinary not configured")
    up = await upload_bytes_to_cloudinary(content, is_video=True, folder=f"myisraelrental/brand-films/{business_id}")
    problems = film_problems(up)
    if problems:
        delete_from_cloudinary(up["public_id"], is_video=True)
        raise HTTPException(status_code=422, detail="Film refused: " + "; ".join(problems))

    import cloudinary.utils
    url = cloudinary.utils.cloudinary_url(up["public_id"], resource_type="video", format="mp4", secure=True,
                                          transformation=[{"audio_codec": "none", "quality": "auto"}])[0]
    poster = cloudinary.utils.cloudinary_url(up["public_id"], resource_type="video", format="jpg", secure=True,
                                             transformation=[{"start_offset": 0, "quality": "auto"}])[0]
    film = {"url": url, "poster_url": poster, "public_id": up["public_id"], "made_with": made_with,
            "seconds": up["duration"], "width": up["width"], "height": up["height"], "bytes": up["bytes"]}
    now = datetime.now(UTC).isoformat()
    update = {"brand_film": film, "updated_at": now}
    try:
        brief = _rehero({**biz, "brand_film": film}, True)
    except ValueError as e:
        delete_from_cloudinary(up["public_id"], is_video=True)
        raise HTTPException(status_code=422, detail=f"Design brief refused: {e}") from e
    if brief:
        update["design_brief"] = brief
        update["design_brief_at"] = now   # a new hero: the quality gate runs again
    await db.businesses.update_one({"_id": business_id}, {"$set": update})
    old = (biz.get("brand_film") or {}).get("public_id")
    if old and old != up["public_id"]:
        delete_from_cloudinary(old, is_video=True)
    return {"id": business_id, "brand_film": film, "hero": (brief or {}).get("hero")}


@router.delete("/businesses/{business_id}/brand-film")
async def remove_brand_film(business_id: str, user=Depends(verify_token)):
    """Admin-only: take the film off. The hero falls back a tier."""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    biz = await db.businesses.find_one({"_id": business_id})
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    from utils.cloud_storage import delete_from_cloudinary
    brief = _rehero(biz, False)
    now = datetime.now(UTC).isoformat()
    update: dict[str, Any] = {"$unset": {"brand_film": ""}, "$set": {"updated_at": now}}
    if brief:
        update["$set"]["design_brief"] = brief
        update["$set"]["design_brief_at"] = now   # a new hero: the quality gate runs again
    await db.businesses.update_one({"_id": business_id}, update)
    old = (biz.get("brand_film") or {}).get("public_id")
    if old:
        delete_from_cloudinary(old, is_video=True)
    return {"id": business_id, "brand_film": None, "hero": (brief or {}).get("hero")}


class PageCheckIn(BaseModel):
    brief_at: str = Field(..., max_length=40)
    passed: bool
    failures: list[str] = Field(default_factory=list, max_length=60)
    checked_at: str = Field(..., max_length=40)


@router.post("/businesses/{business_id}/page-check")
async def record_page_check(business_id: str, payload: PageCheckIn, user=Depends(verify_token)):
    """Admin-only: the quality gate's result (scripts/check-page.mjs, rules
    part 9). Visitors see a v3 page only once a pass is recorded for the
    brief that is on the record now; a result for an older brief is
    refused, so a page changed after its check cannot go live on it."""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    biz = await db.businesses.find_one({"_id": business_id}, {"design_brief_at": 1})
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    if payload.brief_at != biz.get("design_brief_at"):
        raise HTTPException(status_code=409, detail="The page changed since it was checked; run the check again")
    check = {**payload.model_dump(), "passed": payload.passed and not payload.failures, "by": user.get("user_id")}
    await db.businesses.update_one({"_id": business_id}, {"$set": {"page_check": check}})
    return {"id": business_id, "live": check["passed"], "page_check": check}


class VerifyIn(BaseModel):
    verified: bool


@router.patch("/businesses/{business_id}/verified")
async def set_verified(business_id: str, payload: VerifyIn, user=Depends(verify_token)):
    """Admin-only. Verification is a claim the PLATFORM makes, so an owner
    may never set it on their own business (spec M5)."""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    biz = await db.businesses.find_one({"_id": business_id})
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    now = datetime.now(UTC).isoformat()
    await db.businesses.update_one(
        {"_id": business_id},
        {"$set": {
            "verified": payload.verified,
            "verified_at": now if payload.verified else None,
            "updated_at": now,
        }},
    )
    return {"id": business_id, "verified": payload.verified}


# ------------------------------------------------------- handing a page over
#
# Most of the businesses worth approaching will never fill in a sign-up
# form. Of the 26 taxi companies surveyed on 18 Oct 2026, several had no
# website at all and one had only a Facebook page; every one of them runs
# on a phone. So the page gets built FOR them and handed over: a one-time
# link they tap, sign in once, and own.
#
# WHY THIS IS DELIBERATELY NARROW. A full ownership transfer would have to
# move every record that names the owner - orders, bookings, members,
# memberships, quote requests, short links - and a half-finished sweep
# across those is worse than no feature, because the business and its
# history end up split between two accounts with no way to tell.
#
# It does not have to. At the moment a page is handed over it has never
# traded: that is the whole situation. So the handover REFUSES a business
# with any history and moves exactly two things, the business record and
# its listings. Anything else is a manual job, and saying so is safer than
# a sweep nobody will test again.

CLAIM_TTL_DAYS = 30

# Where a business's history would live. Each is (collection, owner field).
# A hit on any of them means this is a working business, not a page waiting
# for its owner.
_TRADED_IN = (
    ("store_orders", "owner_user_id"),
    ("business_members", "owner_user_id"),
    ("membership_plans", "owner_user_id"),
    ("marketplace_bookings", "provider_user_id"),
    ("quote_requests", "provider_user_id"),
)


def _claim_hash(token: str) -> str:
    import hashlib
    return hashlib.sha256(token.encode()).hexdigest()


async def _has_traded(biz: dict[str, Any]) -> str | None:
    """The name of the first collection holding history for this business,
    or None when it has none. Checked by the business's OWNER rather than
    by business id, because the older collections here predate
    `business_id` and key off the person."""
    owner = biz.get("owner_user_id")
    for coll, field in _TRADED_IN:
        if await db[coll].count_documents({field: owner}, limit=1):
            return coll
    return None


@router.post("/businesses/{business_id}/claim-link")
async def create_claim_link(business_id: str, user=Depends(verify_token)):
    """Admin only. Mints a one-time link that hands this business to
    whoever opens it and signs in.

    The token is returned ONCE and stored only as a hash, so a leaked
    database does not hand out businesses. Minting a second link replaces
    the first, which is also how a link sent to the wrong number is
    revoked."""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    biz = await db.businesses.find_one({"_id": business_id})
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    traded = await _has_traded(biz)
    if traded:
        raise HTTPException(
            status_code=400,
            detail=f"This business already has {traded.replace('_', ' ')}. Hand it over by hand rather than with a link.",
        )
    token = secrets.token_urlsafe(32)
    now = datetime.now(UTC)
    await db.businesses.update_one({"_id": business_id}, {"$set": {"claim": {
        "token_hash": _claim_hash(token),
        "created_by": user["user_id"],
        "created_at": now.isoformat(),
        "expires_at": (now + timedelta(days=CLAIM_TTL_DAYS)).isoformat(),
        "claimed_at": None,
        "claimed_by": None,
    }}})
    return {"url": f"{FRONTEND_URL}/claim/{token}", "expires_in_days": CLAIM_TTL_DAYS}


async def _claimable(token: str) -> dict[str, Any]:
    """The business this token hands over, or a refusal saying why not.
    One place, so the preview and the claim itself can never disagree
    about whether a link still works."""
    biz = await db.businesses.find_one({"claim.token_hash": _claim_hash(token)})
    claim = (biz or {}).get("claim") or {}
    # Same answer for a token that never existed and one that was used, so
    # the endpoint cannot be used to learn which tokens are real.
    if not biz or claim.get("claimed_at"):
        raise HTTPException(status_code=404, detail="This link is not valid any more")
    if (claim.get("expires_at") or "") < datetime.now(UTC).isoformat():
        raise HTTPException(status_code=404, detail="This link has expired")
    return biz


@router.get("/claim/{token}")
async def preview_claim(token: str, request: Request):
    """What is behind the link, before anyone signs in. Shown so the
    person knows what they are about to put their name to, and carries
    nothing but what the public page already shows."""
    check_rate(request, bucket="claim_preview", limit=30, window_seconds=600)
    biz = await _claimable(token)
    return {
        "name": biz.get("name") or "",
        "logo_url": biz.get("logo_url"),
        "slug": biz.get("slug"),
        "listings": await db.marketplace_gigs.count_documents({"business_id": biz["_id"]}),
    }


@router.post("/claim/{token}")
async def claim_business(token: str, request: Request, user=Depends(verify_token)):
    """Hand the business to the signed-in caller.

    Two writes and a guard, for the reason in the block at the top of this
    section. The guard is re-run here rather than trusted from mint time,
    because a link lives for 30 days and the business may have started
    trading in between."""
    check_rate(request, bucket="claim", limit=10, window_seconds=3600)
    biz = await _claimable(token)
    uid = user["user_id"]
    if biz.get("owner_user_id") == uid:
        return {"id": biz["_id"], "slug": biz.get("slug"), "already_yours": True}
    traded = await _has_traded(biz)
    if traded:
        raise HTTPException(status_code=409, detail="This business has started trading and can no longer be claimed with a link.")
    active_count = await db.businesses.count_documents({"owner_user_id": uid, "active": True})
    if active_count >= MAX_BUSINESSES_PER_USER:
        raise HTTPException(status_code=400, detail=f"You can have up to {MAX_BUSINESSES_PER_USER} active businesses.")
    now = datetime.now(UTC).isoformat()
    # The listings move with the business. Without this the page would be
    # theirs and everything on it would still answer to the person who
    # built it - including who gets told when a customer asks for a price.
    await db.marketplace_gigs.update_many(
        {"business_id": biz["_id"]}, {"$set": {"provider_user_id": uid, "updated_at": now}})
    # Their own provider record, or the listings they just received stop
    # showing publicly: browse hides a gig whose provider is not active.
    from .shared import _ensure_provider_record
    await _ensure_provider_record(uid)
    await db.businesses.update_one({"_id": biz["_id"]}, {"$set": {
        "owner_user_id": uid,
        "updated_at": now,
        # The token is spent. Kept rather than deleted so there is a record
        # of who took it and when.
        "claim.claimed_at": now,
        "claim.claimed_by": uid,
        "claim.token_hash": None,
    }})
    logger.info("[claim] business=%s -> user=%s", biz["_id"], uid)
    return {"id": biz["_id"], "slug": biz.get("slug"), "name": biz.get("name") or ""}
