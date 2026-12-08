"""Marketplace gig CRUD, browse, booking flow, and reviews.

The core "seller" surface — providers create/edit gigs here, buyers
browse the catalog and book, and both parties leave reviews.

Extracted from ``marketplace.py`` in the 2026-07 refactor.
"""
import asyncio
import os
import re
import secrets
import uuid
from datetime import UTC, datetime, time, timedelta
from typing import Any, Optional
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

from pymongo.errors import DuplicateKeyError
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field

from utils.page_upgrade import has_page_upgrade
from routes.deps import db, logger, optional_user, verify_token
from utils import view_tracking
from utils.businesses import ensure_default_business

from .shared import (
    TOP_RATED_MIN_AVG,
    TOP_RATED_MIN_COUNT,
    UTC,
    BookingIn,
    BookingPatch,
    GigIn,
    GigPatch,
    ReviewIn,
    _business_name_filter,
    _search_clauses,
    _LANGUAGE_SET,
    _LOCATION_BY_SLUG,
    _batch_rating_aggregate,
    _cheapest_tier_price,
    _clean_gig,
    _ensure_provider_record,
    _haversine_km,
    _member_since_year,
    _provider_is_active,
    _rating_aggregate,
    _resolve_gig_coords,
    _response_bucket,
    _update_response_ema,
    _normalize_category,
    _validate_category,
    _validate_subcategory,
)
from utils.user_contact import user_whatsapp
from utils.whatsapp_link import build_whatsapp_app_link, build_whatsapp_link

router = APIRouter(prefix="/marketplace", tags=["marketplace"])

# Leads are bucketed by Israel's calendar day, matching short-link scans —
# the same reasoning as routes/short_links.py: the owner lives here.
_IL_TZ = ZoneInfo("Asia/Jerusalem")


def _admin_only(user: dict) -> None:
    """Mirror of the guard in jobs.py. Defined locally rather than
    imported to keep gigs.py from depending on a sibling router module."""
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")


class FeaturedIn(BaseModel):
    featured: bool

def _public_provider_name(business: dict | None, user: dict | None) -> str:
    """What a visitor is told they are dealing with.

    The BUSINESS, not the person. Spec M4 is explicit that there is no
    public page for a PERSON — what a customer chooses is a business — and
    every other public surface already honours that. This one did not: it
    published `users.name`, the name on the account, with no way for an
    owner to opt out. A one-woman cleaning company had her legal name on
    every service card on the site because she signed up with it.

    Falling back to the person is deliberate rather than lazy. A gig
    created before businesses existed, or one whose business was deleted,
    has no other name to give — and a card labelled "Provider" tells a
    customer less than a real name does. The fallback shrinks to nothing
    as gigs acquire businesses; it is not a permanent second identity.
    """
    name = ((business or {}).get("name") or "").strip()
    if name:
        return name
    return ((user or {}).get("name") or "").strip() or "Provider"


def _il_day(created_at: object) -> str | None:
    """Israel day of a timestamp that may be a datetime or an ISO string."""
    if isinstance(created_at, datetime):
        return view_tracking.il_day_of(created_at)
    return view_tracking.il_day_of_iso(created_at) if created_at else None


def active_discount(gig: dict[str, Any], today: str | None = None) -> dict[str, Any] | None:
    """The listing's offer, or None when there is none or it has finished.

    Read-time filtering rather than a job that flips a flag: an offer that
    ended overnight is gone from the next request, with nothing to fall
    behind and nothing to back-fill. Every public read goes through here,
    so an expired offer cannot reach a page by a route somebody forgot.
    """
    disc = gig.get("discount")
    if not isinstance(disc, dict) or not disc.get("percent"):
        return None
    ends = disc.get("ends_at")
    # Israel's date, not UTC's: UTC's day ends three hours early there in
    # summer, so an offer "until the 9th" ran into the small hours of the
    # 10th. `_IL_TZ` is the zone the rest of this file already keeps.
    if ends and ends < (today or datetime.now(_IL_TZ).date().isoformat()):
        return None
    return disc


@router.get("/gigs")
async def list_gigs(
    category: Optional[str] = None,
    # Optional sub-bucket filter. Only applied when a top-level
    # category is also selected — narrows the match to gigs tagged
    # with this specific sub-bucket. Free-text values pass through
    # (a poster tagged "solar-panel-installation" still shows up
    # when the filter matches).
    subcategory: Optional[str] = None,
    location: Optional[str] = None,
    q: Optional[str] = None,
    # Trust & Discovery filters — all optional. Defaults to previous behavior.
    min_rating: Optional[float] = Query(None, ge=0, le=5),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    response_time: Optional[str] = Query(None, pattern="^(1h|24h)$"),
    languages: Optional[str] = None,                       # csv, e.g. "English,Hebrew"
    booking_mode: Optional[str] = Query(None, pattern="^(whatsapp|in_platform)$"),
    sort: Optional[str] = Query("match", pattern="^(match|rating|reviews|newest|price_asc|distance)$"),
    # Nearby-mode inputs. When both `lat` and `lng` are provided we embed
    # `distance_km` on each card + unlock the `sort=distance` option.
    lat: Optional[float] = Query(None, ge=-90, le=90),
    lng: Optional[float] = Query(None, ge=-180, le=180),
    # Distance ceiling — silently ignored when lat/lng weren't supplied
    # (nothing to measure against). Gigs whose area can't be resolved to
    # coords are treated as unmatched.
    max_distance_km: Optional[float] = Query(None, ge=0, le=500),
    # Date filter — YYYY-MM-DD. When set, appointment gigs are kept
    # only if their weekly_availability has a window on that weekday.
    # Store & deliverable gigs are considered always-available and pass
    # through untouched (they don't publish per-day schedules).
    available_on: Optional[str] = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    # Editorially featured gigs only. Set by an admin, never by the
    # provider — see PATCH /gigs/{id}/featured. `featured=false` is
    # treated as "no filter" rather than "only unfeatured": nothing needs
    # to browse the un-featured set, and reading it that way would make a
    # stray `?featured=false` silently hide every featured gig.
    featured: Optional[bool] = None,
    # 0 = every match. The /services page asks for all of them and pages them
    # itself: it shows "All businesses (N)", puts business pages first and
    # draws the map from the whole list, and a cap here silently dropped the
    # oldest listings (60 of 62 shown, 1 Nov 2026).
    limit: int = Query(60, ge=0, le=200),
):
    named_businesses: set[str] = set()
    query: dict[str, Any] = {"status": "published"}
    if featured:
        query["featured"] = True
    if category:
        # L4 — NORMALISE BEFORE VALIDATING. `_normalize_category` was written
        # so old slugs keep working at read time, and the comment above it
        # (shared.py:229) promises a bookmarked `?category=photography`
        # still resolves. It was called from nowhere, so `_validate_category`
        # met the legacy slug first and raised 400: every shared or
        # bookmarked link from before the migration was a hard error.
        #
        # A comment claiming something works is exactly what let this break,
        # so `test_legacy_category_slugs.py` now hits the real endpoint.
        category = _normalize_category(category)
        _validate_category(category)
        query["category"] = category
        # Subcategory only applies when scoping to a top-level category
        # — a global "?subcategory=plumbing" is meaningless.
        if subcategory:
            query["subcategory"] = subcategory
    if location:
        loc = _LOCATION_BY_SLUG.get(location)
        if not loc:
            raise HTTPException(status_code=400, detail=f"Unknown location '{location}'")

        # THREE WAYS TO BE IN A CITY, not one.
        #
        # This used to be `query["area"] = <regex>` alone, which meant the
        # only thing that could put a gig in a city was the single city
        # typed on that gig. A business could list six service areas, or
        # declare it ships countrywide, and match NONE of them — the
        # fields existed and search read a different one. Nothing errored;
        # the listing was simply never returned.
        #
        #   1. the gig's own `area` — a case-insensitive substring, so a
        #      gig tagged "Jerusalem, Old City" still matches "jerusalem";
        #   2. its business lists this city in `areas`;
        #   3. its business serves the whole country (a shipper, or
        #      someone who travels to the customer).
        #
        # A separate lookup rather than a join: `businesses` is small and
        # Mongo cannot express this in one query without an aggregation
        # pipeline, which would have to be threaded through every other
        # filter below.
        reaching_ids = [
            b["_id"]
            async for b in db.businesses.find(
                {"$or": [{"areas": location}, {"serves_nationwide": True}]},
                {"_id": 1},
            )
        ]
        location_clauses: list[dict[str, Any]] = [
            {"area": {"$regex": re.escape(loc["label"]), "$options": "i"}}
        ]
        if reaching_ids:
            location_clauses.append({"business_id": {"$in": reaching_ids}})
        # Appended to `$and` rather than assigned to `query["$or"]`: the
        # free-text `q` filter below builds its own `$or` clauses, and two
        # top-level `$or` keys would silently overwrite each other.
        query["$and"] = query.get("$and", []) + [{"$or": location_clauses}]
    if q:
        # Word-by-word rather than one substring, and shared with the
        # Requests board so both searches behave the same way. It fixes the
        # same misses here: "2 hour" never found "2-hour", and "three" and
        # "3" were different searches.
        #
        # SEC-003 still holds — _search_clauses re.escapes every alternative
        # it builds, so user input is never treated as a regex, and it caps
        # both the query length and the token count so a pathological query
        # cannot build a huge pipeline on this unauthenticated endpoint.
        clauses = _search_clauses(q)
        if clauses:
            # Or the name of the business the listing belongs to, which ranks first below.
            named_businesses = {b["_id"] async for b in db.businesses.find(_business_name_filter(q), {"_id": 1})}
            query["$and"] = query.get("$and", []) + [{"$or": [{"$and": clauses}, {"business_id": {"$in": list(named_businesses)}}]}]
    if booking_mode:
        query["booking_mode"] = booking_mode

    # Resolve the date filter once, ahead of the per-gig loop. Any invalid
    # date has already been rejected by the query pattern regex, so this
    # `strptime` call cannot raise ValueError.
    available_weekday_key: Optional[str] = None
    if available_on:
        d = datetime.strptime(available_on, "%Y-%m-%d").date()
        # datetime.date.weekday(): Mon=0..Sun=6 — map to the schema keys
        # used by weekly_availability (sun/mon/…/sat).
        available_weekday_key = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"][d.weekday()]

    # Every match is read, then filtered and sorted below, and only then cut to
    # `limit`. Cutting first (it read the newest limit x 1-3) meant "best match"
    # and "top rated" only ranked the newest listings, and an older, better
    # rated business could never appear.
    # ponytail: reads every published listing per request; page in Mongo
    # (store rating and price on the gig) if listings run into the thousands
    cursor = db.marketplace_gigs.find(query).sort("created_at", -1)
    raw = [g async for g in cursor]

    # One providers lookup covers every gig, dedup'd by user_id.
    provider_ids = list({g.get("provider_user_id") for g in raw if g.get("provider_user_id")})
    provs = {
        p["user_id"]: p
        async for p in db.marketplace_providers.find({"user_id": {"$in": provider_ids}})
    }
    users = {
        (u.get("id") or u.get("_id")): u
        async for u in db.users.find({"$or": [{"id": {"$in": provider_ids}}, {"_id": {"$in": provider_ids}}]})
    }
    # M4 — the name a card carries is the BUSINESS's. Batched with the
    # providers above rather than fetched per gig, for the same reason.
    business_ids = list({g.get("business_id") for g in raw if g.get("business_id")})
    businesses = {
        b["_id"]: b
        async for b in db.businesses.find({"_id": {"$in": business_ids}})
    } if business_ids else {}
    ratings = await _batch_rating_aggregate([g["_id"] for g in raw])

    language_filter = None
    if languages:
        wanted = {s.strip() for s in languages.split(",") if s.strip()}
        # Silently drop unknown languages so a stale frontend build doesn't 400.
        language_filter = wanted & _LANGUAGE_SET or None

    kept: list[dict[str, Any]] = []
    for gig in raw:
        prov = provs.get(gig.get("provider_user_id"))
        if not prov or not _provider_is_active(prov):
            continue  # Hide expired-trial providers from public browse.

        agg = ratings.get(gig["_id"], {"rating_avg": None, "rating_count": 0})
        # Rating floor — providers with 0 reviews are treated as passing
        # any min_rating filter set to 0, but pruned when min_rating > 0.
        if min_rating and (agg["rating_avg"] is None or agg["rating_avg"] < min_rating):
            continue

        cheapest = _cheapest_tier_price(gig)
        if min_price is not None and (cheapest is None or cheapest < min_price):
            continue
        if max_price is not None and (cheapest is None or cheapest > max_price):
            continue

        bucket = _response_bucket(prov)
        if response_time == "1h" and bucket != "1h":
            continue
        if response_time == "24h" and bucket not in ("1h", "24h"):
            continue

        prov_langs = prov.get("languages") or []
        if language_filter and not (language_filter & set(prov_langs)):
            continue

        # Date filter — only prunes appointment gigs. Store/deliverable
        # gigs are always considered available (no per-day schedule).
        if available_weekday_key and gig.get("gig_type") == "appointment":
            wa = gig.get("weekly_availability") or {}
            windows = wa.get(available_weekday_key) or []
            if not windows:
                continue

        # Expired offers never leave the server. `discount` on the stored
        # doc is what the business set; this is what the public may see.
        gig["discount"] = active_discount(gig)
        user = users.get(gig.get("provider_user_id"))
        gig["provider"] = {
            "user_id": gig.get("provider_user_id"),
            "name": _public_provider_name(businesses.get(gig.get("business_id")), user),
            "avatar": prov.get("avatar"),
            # The business logo, so a card can show SOMETHING for a
            # provider who set a logo on the business and never touched
            # the separate provider avatar - which is nearly everyone.
            "logo_url": (businesses.get(gig.get("business_id")) or {}).get("logo_url"),
            "tagline": prov.get("tagline"),
            "languages": prov_langs,
            "response_bucket": bucket,
            "member_since_year": _member_since_year(user, prov),
        }
        gig["rating_avg"] = agg["rating_avg"]
        gig["rating_count"] = agg["rating_count"]
        gig["cheapest_price"] = cheapest
        gig["is_top_rated"] = (
            agg["rating_avg"] is not None
            and agg["rating_avg"] >= TOP_RATED_MIN_AVG
            and agg["rating_count"] >= TOP_RATED_MIN_COUNT
        )
        # Distance from the renter's coords — only computed when both
        # lat/lng were provided so we don't waste cycles on non-nearby
        # requests. Gigs without resolvable coords get `None`.
        if lat is not None and lng is not None:
            coords = _resolve_gig_coords(gig)
            gig["distance_km"] = _haversine_km((lat, lng), coords) if coords else None
            # Distance ceiling — drop gigs beyond the requested radius.
            # Unresolvable coords are pruned too (no way to promise the
            # renter it's within their walking/biking range).
            if max_distance_km is not None:
                if gig["distance_km"] is None or gig["distance_km"] > max_distance_km:
                    continue
        kept.append(gig)

    # Sort strategy — all sorts happen in Python since rating & price
    # aren't stored in the base gig doc.
    def _match_score(g: dict[str, Any]) -> tuple:
        # Higher score first → we negate so tuple sort ascending == best first.
        top = 1 if g.get("is_top_rated") else 0
        avg = g.get("rating_avg") or 0
        count = g.get("rating_count") or 0
        return (-top, -avg, -count, -_iso_ts(g.get("created_at")))

    def _iso_ts(iso: Any) -> float:
        try:
            return datetime.fromisoformat(iso).timestamp()
        except (TypeError, ValueError):
            return 0.0

    if sort == "rating":
        kept.sort(key=lambda g: (-(g.get("rating_avg") or 0), -(g.get("rating_count") or 0)))
    elif sort == "reviews":
        kept.sort(key=lambda g: -(g.get("rating_count") or 0))
    elif sort == "newest":
        kept.sort(key=lambda g: -_iso_ts(g.get("created_at")))
    elif sort == "price_asc":
        # Gigs without any pricing float to the end.
        kept.sort(key=lambda g: (g.get("cheapest_price") is None, g.get("cheapest_price") or 0))
    elif sort == "distance":
        # Silently degrades to `match` when no coords were supplied.
        if lat is not None and lng is not None:
            # Gigs whose area we couldn't resolve (distance_km == None)
            # bubble to the bottom of the nearby list.
            kept.sort(key=lambda g: (g.get("distance_km") is None, g.get("distance_km") or 0))
        else:
            kept.sort(key=_match_score)
    else:
        kept.sort(key=_match_score)

    if named_businesses:
        kept.sort(key=lambda g: g.get("business_id") not in named_businesses)

    return [_clean_gig(g) for g in (kept[:limit] if limit else kept)]



def _validate_contact_fields(booking_mode, whatsapp, area) -> None:
    """Booking-channel and service-area rules shared by create and patch.

    One function so an edit can never be looser than the wizard.
    """
    if booking_mode not in ("whatsapp", "in_platform"):
        raise HTTPException(status_code=400, detail="booking_mode must be 'whatsapp' or 'in_platform'")
    # Still required: choosing WhatsApp as the PREFERRED channel without a
    # number would offer a button that dials nothing. Other channels remain
    # available regardless, so this is not a dead end for the provider.
    if booking_mode == "whatsapp" and not (whatsapp or "").strip():
        raise HTTPException(status_code=400, detail="WhatsApp number required for WhatsApp booking mode")
    # Service area is required — every published gig has to land in the
    # /services?nearby=1 discovery net. Free text so providers can add
    # neighborhoods after the city (e.g. "Tel Aviv, Florentin"), but the
    # head-of-string still has to resolve to something.
    if not (area or "").strip():
        raise HTTPException(status_code=400, detail="Service area (city) is required")


@router.post("/gigs")
async def create_gig(payload: GigIn, user=Depends(verify_token)):
    _validate_category(payload.category)
    _validate_subcategory(payload.category, payload.subcategory)
    _validate_contact_fields(payload.booking_mode, payload.whatsapp, payload.area)
    # Type-specific content validation. Store gigs need at least one
    # product because there's literally nothing to show otherwise. For
    # deliverable/appointment gigs we don't require tiers up-front so
    # existing tests + legacy API clients that publish a "message me
    # for a quote" gig keep working. The wizard enforces tier presence
    # at UI level.
    if payload.gig_type == "store" and not payload.products:
        raise HTTPException(status_code=400, detail="Store gigs need at least one product")
    # A listing must show something. A photoless card is the single
    # biggest reason a business page reads as abandoned, and the fix that
    # actually works is not letting one be published in the first place.
    #
    # This does NOT hide or down-rank anything already live: spec S5 is
    # explicit that a business is never penalised for having no photo,
    # and listings created before this rule keep working untouched. The
    # requirement applies at the moment of creation, going forward.
    if not _has_any_photo(payload):
        raise HTTPException(
            status_code=400,
            detail="Add at least one photo - a listing without one is very hard to book.",
        )
    prov = await _ensure_provider_record(user["user_id"])
    # Every gig belongs to a business (spec M2). Today that is the one
    # created from the user's own name, so nothing looks different to
    # anyone until they rename it or add a second.
    #
    # NOTE the ownership key is still provider_user_id, deliberately —
    # business_id groups and displays, it does not authorise. Every check
    # at :419/:514 keeps working untouched.
    # Which business this listing belongs to.
    #
    # This used to be `ensure_default_business` unconditionally, which was
    # written when a person could only have one. Once M8 let them add a
    # second, every listing they created — including from inside business
    # #2's own dashboard — was still filed under business #1. Business #2
    # ended up with nothing published, which makes its page 404 as "no
    # longer listed", while business #1's page showed all of it. Reported
    # as "my second business shows the first one's photos"; the photos were
    # never the problem, the listings were on the wrong business.
    #
    # business_id groups and displays, it does not authorise — so this
    # checks ownership before honouring it, and silently falls back rather
    # than erroring when the id is unknown or someone else's. A listing
    # filed on the wrong business of your own is recoverable; a wizard that
    # refuses to publish at the last step is not.
    business = None
    if payload.business_id:
        business = await db.businesses.find_one({
            "_id": payload.business_id,
            "owner_user_id": user["user_id"],
            "active": True,
        })
        if not business:
            logger.warning(
                "gig create: business_id %s not owned by %s - falling back",
                payload.business_id, user["user_id"],
            )
    if not business:
        business = await ensure_default_business(user["user_id"])
    now = datetime.now(UTC).isoformat()
    gig = {
        "_id": str(uuid.uuid4()),
        "provider_user_id": user["user_id"],
        "provider_id": prov["_id"],
        "business_id": business["_id"],
        "title": payload.title.strip(),
        "title_he": (payload.title_he or "").strip() or None,
        # The English side of a Hebrew-authored listing, and which language
        # it was written in. Filled by the background translator.
        "title_en": None,
        "source_lang": None,
        "category": payload.category,
        "subcategory": (payload.subcategory or "").strip() or None,
        "description": payload.description,
        "description_he": (payload.description_he or "").strip() or None,
        "description_en": None,
        "gig_type": payload.gig_type,
        "tiers": [t.model_dump() for t in payload.tiers],
        "products": [p.model_dump() for p in payload.products],
        "weekly_availability": (
            {d: [w.model_dump() for w in wins] for d, wins in payload.weekly_availability.items()}
            if payload.weekly_availability else None
        ),
        "slot_duration_minutes": payload.slot_duration_minutes if payload.gig_type == "appointment" else None,
        "team": [m.model_dump() for m in payload.team] if payload.gig_type == "appointment" else [],
        "rebook_after_weeks": payload.rebook_after_weeks if payload.gig_type == "appointment" else None,
        "enable_date_booking": bool(payload.enable_date_booking) if payload.gig_type == "deliverable" else False,
        "gallery": payload.gallery,
        "booking_mode": payload.booking_mode,
        "whatsapp_confirmed": bool(payload.whatsapp_confirmed),
        "contact_email": (payload.contact_email or "").strip() or None,
        "whatsapp": payload.whatsapp,
        "area": payload.area,
        "faqs": payload.faqs,
        "discount": payload.discount.model_dump() if payload.discount else None,
        "status": "published",
        "created_at": now,
        "updated_at": now,
    }
    await db.marketplace_gigs.insert_one(gig)
    from .shared import fill_business_from_listing
    await fill_business_from_listing(business, gig)
    # A new listing may be a cheaper option for businesses ordering the
    # same kind of thing nearby (price_watch.py). In the background.
    from routes.marketplace.price_watch import listing_saved
    listing_saved(None, gig)
    # Kick off Nominatim geocoding in the background so /services?nearby=1
    # can sort/pin this gig with street-level precision rather than the
    # ~2 km city-center fallback. Fire-and-forget: the create response
    # returns immediately; the coords land on the doc within ~1s. If
    # Nominatim is down / rate-limited, the frontend simply falls back
    # to `resolveGigCoords` city-center pin.
    if (payload.area or "").strip():
        from utils.geocode import geocode_gig_area_bg
        asyncio.create_task(geocode_gig_area_bg(gig["_id"], payload.area))
    # Translation runs in the BACKGROUND. It was inline here for over a
    # year, adding 3-6 s to every publish so the response could carry the
    # Hebrew for a toast; see auto_translate_gig_bg for the history. The
    # provider's own Hebrew, if they typed one, is kept (fill_only).
    if not gig["title_he"] or not gig["description_he"]:
        from utils.bg_tasks import spawn

        from .shared import auto_translate_gig_bg
        spawn(auto_translate_gig_bg(
            gig["_id"],
            gig["title"] if not gig["title_he"] else None,
            gig["description"] if not gig["description_he"] else None,
            fill_only=True,
        ))
    return _clean_gig(gig)



@router.get("/deals")
async def list_deals(limit: int = Query(24, ge=1, le=60)):
    """Published listings that carry a live offer, newest offer first.

    Its own endpoint rather than `?has_discount=1` on the browse route
    because the two answer different questions. Browse is a search with
    fifteen filters and a relevance sort; this is a shelf. A caller wants
    "what is on offer right now", and giving that its own URL keeps the
    home page from having to know about the filter vocabulary.

    Only published listings from active providers, and only offers that
    have not finished — the same `active_discount` gate every other public
    read uses, so an expired offer cannot appear here either.
    """
    # Only listings that carry an offer: reading the first 400 published
    # listings of any kind missed offers once there were more (13 Oct 2026).
    raw = await db.marketplace_gigs.find({"status": "published", "discount.percent": {"$gt": 0}}).to_list(400)
    live = [g for g in raw if active_discount(g)]
    if not live:
        return []

    provider_ids = list({g.get("provider_user_id") for g in live if g.get("provider_user_id")})
    provs = {
        p["user_id"]: p
        async for p in db.marketplace_providers.find({"user_id": {"$in": provider_ids}})
    }
    # Keyed on id OR _id, exactly as the browse route does: some user
    # documents predate the `id` field, and looking up only one of the two
    # drops those providers' names from the shelf.
    users = {
        (u.get("id") or u.get("_id")): u
        async for u in db.users.find({"$or": [{"id": {"$in": provider_ids}}, {"_id": {"$in": provider_ids}}]})
    }
    business_ids = list({g.get("business_id") for g in live if g.get("business_id")})
    businesses = {
        b["_id"]: b
        async for b in db.businesses.find({"_id": {"$in": business_ids}})
    } if business_ids else {}

    out: list[dict[str, Any]] = []
    for gig in live:
        prov = provs.get(gig.get("provider_user_id"))
        # Same visibility rule as browse: a provider whose trial lapsed is
        # not shown, offer or no offer.
        if not prov or not _provider_is_active(prov):
            continue
        business = businesses.get(gig.get("business_id")) or {}
        out.append({
            "id": gig["_id"],
            "title": gig.get("title", ""),
            "title_he": gig.get("title_he"),
            "title_en": gig.get("title_en"),
            "category": gig.get("category"),
            "area": gig.get("area"),
            "gallery": gig.get("gallery") or [],
            "products": gig.get("products") or [],
            "tiers": gig.get("tiers") or [],
            "business_id": gig.get("business_id"),
            "discount": active_discount(gig),
            "provider": {
                "user_id": gig.get("provider_user_id"),
                "name": _public_provider_name(business or None, users.get(gig.get("provider_user_id"))),
                "logo_url": business.get("logo_url"),
            },
        })
    # Biggest saving first: a shelf is read left to right and the strongest
    # offer earns the first slot. Ties break on the newest listing.
    out.sort(key=lambda g: (-(g["discount"] or {}).get("percent", 0), str(g.get("id"))))
    return out[:limit]


@router.get("/gigs/{gig_id}")
async def get_gig(gig_id: str, request: Request, viewer=Depends(optional_user)):
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    # A listing that is not live is not reachable by its link either.
    #
    # Every LIST already filtered on `status: "published"` and this route
    # did not - so a paused listing still took bookings from anyone
    # holding the URL, which is precisely what "I am away" has to stop,
    # and an admin's moderation only removed a listing from browse while
    # its link kept working. A link is what a reported listing gets
    # shared by.
    #
    # The owner still reaches their own, so they can preview it and turn
    # it back on; an admin reaches everything, which is how they check a
    # report. Both are authenticated and neither widens anything.
    owner_preview = bool(
        viewer and (
            viewer.get("user_id") == gig.get("provider_user_id")
            or viewer.get("role") == "admin"
        ),
    )
    if gig.get("status", "published") != "published" and not owner_preview:
        raise HTTPException(status_code=404, detail="Gig not found")
    if not owner_preview and gig.get("products"):
        from .seasonal import public_products
        gig["products"] = public_products(gig["products"])
    # L2 — count the visit. Fire-and-forget: a metric must never slow down
    # or fail the page it is measuring. `viewer` is optional auth purely so
    # the provider's own visits can be skipped; it gates nothing.
    view_tracking.spawn(view_tracking.record_view(
        view_tracking.ENTITY_GIG, gig_id,
        owner_id=gig.get("provider_user_id"),
        viewer_id=(viewer or {}).get("user_id"),
        visitor=request.headers.get("X-Visitor-Id"),
        user_agent=request.headers.get("user-agent") or "",
        facts=view_tracking.visit_facts(request),
        viewer_role=(viewer or {}).get("role"),
    ))
    prov = await db.marketplace_providers.find_one({"user_id": gig["provider_user_id"]})
    user = await db.users.find_one({"_id": gig["provider_user_id"]}) \
        or await db.users.find_one({"id": gig["provider_user_id"]})
    business = (
        await db.businesses.find_one({"_id": gig["business_id"]})
        if gig.get("business_id") else None
    )
    gig["discount"] = active_discount(gig)
    # Whether the booking form asks for a birthday (birthdays.py).
    gig["birthday_on"] = bool(((business or {}).get("birthday_settings") or {}).get("on"))
    # Yes or no only. On, the booking form does not send the customer on to
    # WhatsApp afterwards: the business hears by text.
    from .order_texts import hears_without_whatsapp
    gig["texts_on"] = hears_without_whatsapp(business or {})
    gig["provider"] = {
        "user_id": gig["provider_user_id"],
        "name": _public_provider_name(business, user),
        "avatar": (prov or {}).get("avatar"),
        # The business logo. An owner who uploads a logo on the business
        # then opens their listing and sees a grey circle next to their
        # name - because this card read only the provider AVATAR, a
        # second image on a second profile most owners never find. The
        # page falls back to this when there is no avatar.
        "logo_url": (business or {}).get("logo_url"),
        "tagline": (prov or {}).get("tagline"),
        "bio": (prov or {}).get("bio"),
        "active": _provider_is_active(prov or {}),
        # Trust & Discovery fields (Phase 3 UI consumes these).
        "languages": (prov or {}).get("languages") or [],
        "response_bucket": _response_bucket(prov or {}),
        "member_since_year": _member_since_year(user, prov),
        "credentials": (prov or {}).get("credentials", ""),
        "credential_docs": (prov or {}).get("credential_docs") or [],
        # Fallback WhatsApp number for the contact CTA, mirroring
        # `owner_whatsapp` on GET /properties/{id}. A gig carries its own
        # per-gig `whatsapp` field (filled in the create wizard); this is
        # what we use when the provider picked WhatsApp booking mode but
        # left that field blank — we'd otherwise render a dead button.
        # Order: provider record → user account setting. Empty string when
        # neither is set, which tells the frontend to fall back to the
        # in-platform inquiry flow.
        #
        # Detail endpoint only — never added to the browse/list routes, so
        # the whole provider phonebook can't be scraped in one request.
        # The account-level half of this fallback read `whatsapp_number`,
        # which nothing writes — so a provider who set their number in
        # Settings still got the dead path. Resolved via utils.user_contact.
        "whatsapp": (
            ((prov or {}).get("whatsapp") or "").strip()
            or user_whatsapp(user)
        ),
    }
    # What you get: only the highlights that still fit this item.
    from utils import highlights as hl
    gig["highlights"] = hl.visible(gig.get("highlights"), hl.kind_of(gig), await hl.business_is_food(db, gig.get("business_id")))
    # Part A (23 Sep 2026): the business's public facts for the proof
    # beside the button. The same fields its own page already shows.
    if business:
        gig["business_proof"] = {
            "verified": bool(business.get("verified")),
            "founded_year": business.get("founded_year"),
            "kosher_certification": business.get("kosher_certification"),
            "categories": business.get("categories") or [],
            "member_since": (business.get("created_at") or "")[:4] or None,
        }
        # Lets the listing page hand over to a hand-built business page
        # (frontend/public/pages/pages.json), the way /business/<slug> does.
        gig["business_slug"] = business.get("slug")
        # The business's own questions on the enquiry form
        # (custom_fields.py). Only where the form is actually offered, so
        # a shop's page does not carry a driver's questions.
        from .custom_fields import public_fields
        from .quotes import quotes_open
        gig["quote_fields"] = public_fields(business, "quote") if quotes_open(gig) else []
    gig["page_upgrade"] = await has_page_upgrade(gig.get("provider_user_id"))
    if gig["page_upgrade"]:
        # The upgraded page's leading action and backed strengths, judged
        # for THIS service against its business's private brief.
        from utils.page_clarity import upgrade_view
        b = business or {}
        gig["upgrade_view"] = upgrade_view({
            "owner_user_id": gig.get("provider_user_id"), "areas": b.get("areas") or [],
            "founded_year": b.get("founded_year"), "kosher_certification": b.get("kosher_certification"),
            "license_number": b.get("license_number"), "languages": b.get("languages") or [],
            "listings": [gig], "page_brief": b.get("page_brief") or {},
        })
    agg = await _rating_aggregate(gig_id)
    gig["rating_avg"] = agg["rating_avg"]
    gig["rating_count"] = agg["rating_count"]
    gig["cheapest_price"] = _cheapest_tier_price(gig)
    gig["is_top_rated"] = (
        agg["rating_avg"] is not None
        and agg["rating_avg"] >= TOP_RATED_MIN_AVG
        and agg["rating_count"] >= TOP_RATED_MIN_COUNT
    )
    return _clean_gig(gig)



@router.get("/gigs/{gig_id}/highlight-options")
async def highlight_options(gig_id: str, user=Depends(verify_token)):
    """What the owner may pick for this item ("What you get")."""
    from utils import highlights as hl
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig or gig.get("provider_user_id") != user["user_id"]:
        raise HTTPException(status_code=404, detail="Gig not found")
    food = await hl.business_is_food(db, gig.get("business_id"))
    return {"options": hl.options(hl.kind_of(gig), food), "max": hl.MAX_PER_ITEM,
            "selected": [h["id"] for h in hl.visible(gig.get("highlights"), hl.kind_of(gig), food)]}


@router.patch("/gigs/{gig_id}")
async def patch_gig(gig_id: str, payload: GigPatch, user=Depends(verify_token)):
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    if gig["provider_user_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your gig")
    # `unpublished` is an admin's moderation decision. The provider owns
    # the listing, so this route authorises them for everything else on
    # it - but not for putting it back up.
    if "status" in payload.model_fields_set and gig.get("status") == "unpublished":
        raise HTTPException(
            status_code=403,
            detail="This listing was taken down by MyIsraelRental. Contact us to have it reviewed.",
        )
    update = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    # `discount` is the one field where sending null MEANS something - take
    # the offer down - and exclude_none above has already dropped it. Read
    # from the set of fields the caller actually sent instead. Without this a
    # business could put an offer up and never remove it.
    if "discount" in payload.model_fields_set:
        update["discount"] = payload.discount.model_dump() if payload.discount else None
    if "tiers" in update:
        update["tiers"] = [t if isinstance(t, dict) else t.model_dump() for t in update["tiers"]]
    if "products" in update:
        update["products"] = [p if isinstance(p, dict) else p.model_dump() for p in update["products"]]
    if "sessions" in update:
        sids = [s["id"] if isinstance(s, dict) else s.id for s in update["sessions"]]
        if len(set(sids)) != len(sids):
            raise HTTPException(status_code=422, detail="Two dates share an id")
        update["sessions"] = [s if isinstance(s, dict) else s.model_dump() for s in update["sessions"]]
    if "team" in update:
        ids = [m["id"] if isinstance(m, dict) else m.id for m in update["team"]]
        if len(set(ids)) != len(ids):
            raise HTTPException(status_code=422, detail="Two people on the team share an id")
        update["team"] = [m if isinstance(m, dict) else m.model_dump() for m in update["team"]]
    # Sending null switches "book again" off, as with `discount` below.
    if "rebook_after_weeks" in payload.model_fields_set:
        update["rebook_after_weeks"] = payload.rebook_after_weeks
    if "deposit" in payload.model_fields_set:
        update["deposit"] = round(payload.deposit, 2) if payload.deposit else None
    if "weekly_availability" in update and update["weekly_availability"] is not None:
        update["weekly_availability"] = {
            d: [w if isinstance(w, dict) else w.model_dump() for w in (wins or [])]
            for d, wins in update["weekly_availability"].items()
        }
    if "category" in update:
        _validate_category(update["category"])
    # Same rules the create route applies, checked against the listing as it
    # will be after this edit. Only when one of these fields is being sent,
    # so saving an unrelated field on an older listing is never blocked.
    if {"booking_mode", "whatsapp", "area"} & update.keys():
        after_c = {**gig, **update}
        _validate_contact_fields(
            after_c.get("booking_mode") or "whatsapp",
            after_c.get("whatsapp"),
            after_c.get("area"),
        )
    # Blank optional text clears the field, as create stores None for blank.
    for k in ("contact_email", "title_he", "description_he"):
        if k in update:
            update[k] = (update[k] or "").strip() or None
    if "title" in update:
        update["title"] = update["title"].strip()
        if not update["title"]:
            raise HTTPException(status_code=400, detail="Title cannot be empty")
    # Create only keeps these for the gig type they belong to.
    eff_type = update.get("gig_type") or gig.get("gig_type") or "deliverable"
    if "slot_duration_minutes" in update and eff_type != "appointment":
        update.pop("slot_duration_minutes")
    if "enable_date_booking" in update and eff_type != "deliverable":
        update["enable_date_booking"] = False
    # Re-validate subcategory on patch too so a malicious update
    # can't smuggle HTML or overlong strings past the create-time
    # guard. Uses the effective category (new value if being patched,
    # otherwise the existing one on the doc).
    if "subcategory" in update:
        effective_cat = update.get("category") or gig.get("category") or ""
        _validate_subcategory(effective_cat, update["subcategory"])
    if "highlights" in update:
        from utils import highlights as hl
        merged = {**gig, **update}
        try:
            update["highlights"] = hl.clean(update["highlights"], hl.kind_of(merged), await hl.business_is_food(db, merged.get("business_id")))
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e)) from e
    update["updated_at"] = datetime.now(UTC).isoformat()
    await db.marketplace_gigs.update_one({"_id": gig_id}, {"$set": update})
    # If area changed, re-geocode in the background so distance sort
    # stays accurate. Compare against the pre-update value to skip the
    # network call when the field is unchanged.
    if "area" in update and (update["area"] or "").strip() and update["area"] != gig.get("area"):
        from utils.geocode import geocode_gig_area_bg
        asyncio.create_task(geocode_gig_area_bg(gig_id, update["area"]))
    # Re-translate in the background when the source text changed, unless
    # the provider is editing the Hebrew field themselves (an override on
    # purpose). Also the RETRY path: if the create-time task died and a
    # side is still empty, an edit of anything re-fires it - the same rule
    # the Requests board uses, which gigs never had.
    from utils.translate import detect_lang
    title_changed = "title" in update and update["title"] != gig.get("title")
    desc_changed = "description" in update and update["description"] != gig.get("description")
    override_title_he = "title_he" in update
    override_desc_he = "description_he" in update
    needs_title_tr = title_changed and not override_title_he
    needs_desc_tr = desc_changed and not override_desc_he
    after = {**gig, **update}
    source = after.get("source_lang") or detect_lang(after.get("title"), after.get("description"))
    other = "en" if source == "he" else "he"
    missing_side = not after.get(f"title_{other}") or not after.get(f"description_{other}")
    if needs_title_tr or needs_desc_tr or missing_side:
        from utils.bg_tasks import spawn

        from .shared import auto_translate_gig_bg
        spawn(auto_translate_gig_bg(
            gig_id,
            after.get("title") if (needs_title_tr or not after.get(f"title_{other}")) else None,
            after.get("description") if (needs_desc_tr or not after.get(f"description_{other}")) else None,
            # A changed source makes the old translation stale: overwrite.
            # A still-missing side only fills what is empty.
            fill_only=not (needs_title_tr or needs_desc_tr),
        ))
    fresh = await db.marketplace_gigs.find_one({"_id": gig_id})
    # Prices moved, an offer started, or it went live: tell whoever orders
    # from this business, and suggest it where it is the cheaper option.
    from routes.marketplace.price_watch import listing_saved
    listing_saved(gig, fresh)
    # Stores selling this supplier's products take its stock (dropship.py).
    from routes.marketplace.dropship import sync_from_supplier
    await sync_from_supplier(fresh, gig_id)
    return _clean_gig(fresh)



@router.patch("/gigs/{gig_id}/featured")
async def set_gig_featured(
    gig_id: str, payload: FeaturedIn, user=Depends(verify_token),
):
    """Flag a gig as editorially featured. **Admin only.**

    Deliberately a separate endpoint rather than a field on ``GigPatch``:
    that route authorises on ``provider_user_id == user_id``, so putting
    ``featured`` there would let every provider feature their own gig.
    "Featured" has to mean someone at MyIsraelRental chose it, or the
    "Featured near you" row on /services is just an unlabelled ad slot.

    Not gated on the subscription plan either — every listed provider is
    already paying, so a plan check would feature everyone.
    """
    _admin_only(user)
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    await db.marketplace_gigs.update_one(
        {"_id": gig_id},
        {"$set": {
            "featured": payload.featured,
            # Who and when, so a surprising front page can be traced back
            # to a decision rather than guessed at.
            "featured_by": user["user_id"] if payload.featured else None,
            "featured_at": datetime.now(UTC).isoformat() if payload.featured else None,
            "updated_at": datetime.now(UTC).isoformat(),
        }},
    )
    logger.info(
        "[marketplace] gig %s featured=%s by admin %s",
        gig_id, payload.featured, user["user_id"],
    )
    fresh = await db.marketplace_gigs.find_one({"_id": gig_id})
    return _clean_gig(fresh)


@router.delete("/gigs/{gig_id}")
async def delete_gig(gig_id: str, user=Depends(verify_token)):
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    if gig["provider_user_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your gig")
    await db.marketplace_gigs.delete_one({"_id": gig_id})
    from routes.marketplace.dropship import sync_from_supplier
    await sync_from_supplier(None, gig_id)
    return {"ok": True}



@router.get("/my-gigs")
async def my_gigs(user=Depends(verify_token)):
    cursor = db.marketplace_gigs.find({"provider_user_id": user["user_id"]}).sort("created_at", -1)
    out = [_clean_gig(g) async for g in cursor]
    # Each listing's business logo, so the editor can offer "use my logo as
    # the card picture" only where there is a logo to use.
    # Its name too, for the editor's preview of the card.
    bizs = {b["_id"]: b async for b in db.businesses.find(
        {"_id": {"$in": list({g.get("business_id") for g in out if g.get("business_id")})}}, {"logo_url": 1, "name": 1})}
    for g in out:
        b = bizs.get(g.get("business_id")) or {}
        g["business_logo_url"] = b.get("logo_url") or None
        g["business_name"] = b.get("name") or None
    prov = await db.marketplace_providers.find_one({"user_id": user["user_id"]})
    return {
        "gigs": out,
        "provider": {
            "subscription_status": (prov or {}).get("subscription_status", "trial"),
            "trial_ends_at": (prov or {}).get("trial_ends_at"),
            "subscribed_until": (prov or {}).get("subscribed_until"),
            "active": _provider_is_active(prov or {}),
            # Cancelling sets THIS field, not `subscription_status` — the
            # provider keeps paid-for access until the period ends. Without
            # it the dashboard cannot tell "active" from "cancelled, winding
            # down", so a successful cancel looked like nothing happened and
            # the Upgrade button never came back.
            "paypal_subscription_status": (prov or {}).get("paypal_subscription_status"),
            "cancelled_at": (prov or {}).get("cancelled_at"),
            # What they picked in the gig wizard, for "your plan starts on X".
            "selected_plan_key": (prov or {}).get("selected_plan_key"),
        },
    }



# ── Leads (L1 of docs/leads-and-views-spec.md) ────────────────────────────
#
# `lead_events` has been written since the WhatsApp redirect shipped, and
# until now nothing read it. This is the read side: the owner's own leads,
# nobody else's.
#
# Two things here are easy to get wrong and silently produce a plausible
# number:
#
# 1. `created_at` is stored as an ISO **string** (see the insert in
#    `contact_gig`), not a datetime. A datetime cutoff matches nothing and
#    returns a confident zero — the exact failure that made /admin/metrics
#    report 0 users in 30 days. Every cutoff below is a UTC ISO string, and
#    the writes are always `datetime.now(UTC).isoformat()`, so the `+00:00`
#    offset is uniform and lexical comparison is sound.
#
# 2. Days are ISRAEL calendar days, matching short_links. Slicing the first
#    ten characters off a UTC timestamp would be simpler and wrong: a tap at
#    23:30 in Jerusalem is 20:30 or 21:30 UTC the same day, but one at 01:00
#    is 22:00 UTC the day *before*, so a late-evening lead would land on
#    yesterday's bar.
LEADS_PERIOD_DAYS = 30

_LEAD_TYPES = ("whatsapp_click",)


def _il_day_window(days: int) -> tuple[str, list[str]]:
    """(UTC ISO cutoff, list of Israel day keys oldest-first) for `days` days."""
    today = datetime.now(_IL_TZ).date()
    start_day = today - timedelta(days=days - 1)
    # Midnight in Israel on the first day of the window, expressed in UTC —
    # so it can be compared against the stored UTC ISO strings.
    start_il = datetime.combine(start_day, time.min, tzinfo=_IL_TZ)
    cutoff = start_il.astimezone(UTC).isoformat()
    keys = [(start_day + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(days)]
    return cutoff, keys


def _il_day_of(created_at: str) -> Optional[str]:
    """The Israel calendar day an ISO timestamp falls on, or None if unparseable."""
    try:
        dt = datetime.fromisoformat(created_at)
    except (TypeError, ValueError):
        return None
    if dt.tzinfo is None:          # tolerate a naive legacy row
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(_IL_TZ).strftime("%Y-%m-%d")


@router.get("/leads/summary")
@view_tracking.with_week
async def leads_summary(
    business_id: Optional[str] = Query(None),
    user=Depends(verify_token),
):
    """How many people tried to make contact, for the caller's own listings.

    Scoped by `provider_id`, which the redirect denormalises off the gig, so
    this cannot read another provider's leads even if they share a business.

    `business_id` narrows every number in the response, not just the
    breakdown. The services dashboard is entered through one business, and a
    whole-account headline sitting above a single business's rows would
    invite exactly the wrong reading.

    `lead_events` stores no business_id — only the gig — so scoping resolves
    the business's gigs first. One consequence worth knowing: a tap against a
    since-deleted gig cannot be attributed to a business, so it counts in the
    unfiltered view and not in a filtered one.
    """
    provider_id = user["user_id"]
    base = {"provider_id": provider_id, "type": {"$in": list(_LEAD_TYPES)}}

    if business_id:
        owned = await db.marketplace_gigs.find(
            # provider_user_id as well as business_id: business_id groups and
            # displays, it does not authorise (see create_gig).
            {"business_id": business_id, "provider_user_id": provider_id},
            {"_id": 1},
        ).to_list(None)
        gig_ids = [g["_id"] for g in owned]
        if not gig_ids:
            # No services, but the business page itself can still have been
            # viewed — that is exactly the state where an owner wants to
            # know people are arriving and finding nothing.
            empty_days = [{"date": k, "count": 0} for k in _il_day_window(LEADS_PERIOD_DAYS)[1]]
            v = await view_tracking.view_summary(
                provider_id, LEADS_PERIOD_DAYS, [business_id],
            )
            return {
                "total": 0, "period_days": LEADS_PERIOD_DAYS, "period_total": 0,
                "daily": empty_days, "since": None, "by_gig": [],
                "views": {
                    "total": v["total"], "period_total": v["period_total"],
                    "daily": v["daily"], "since": v["since"],
                },
            }
        base["gig_id"] = {"$in": gig_ids}

    total = await db.lead_events.count_documents(base)

    # When counting began — for THIS provider, not the platform. Without it
    # "3 leads" reads as a verdict on the listing rather than on a window we
    # only started measuring recently.
    # Returned as an Israel calendar date (YYYY-MM-DD), matching the keys in
    # `daily` — one date convention across the whole payload. Also what the
    # frontend's formatDate() can actually parse: hand it a full timestamp
    # and it falls back to printing the raw ISO string at the reader.
    since = None
    first = await db.lead_events.find(base, {"created_at": 1}).sort("created_at", 1).limit(1).to_list(1)
    if first:
        since = _il_day_of(first[0].get("created_at"))

    cutoff, day_keys = _il_day_window(LEADS_PERIOD_DAYS)
    buckets = {k: 0 for k in day_keys}
    per_gig: dict[str, int] = {}
    period_total = 0

    cursor = db.lead_events.find(
        {**base, "created_at": {"$gte": cutoff}},
        {"created_at": 1, "gig_id": 1},
    )
    async for ev in cursor:
        day = _il_day_of(ev.get("created_at"))
        # A row can sit just outside the window after the UTC→Israel shift;
        # count it in the period total only if it lands on a day we render.
        if day not in buckets:
            continue
        buckets[day] += 1
        period_total += 1
        gid = ev.get("gig_id")
        if gid:
            per_gig[gid] = per_gig.get(gid, 0) + 1

    # Name the listings. Only the caller's own, and only ones that still
    # exist — a lead against a deleted gig still counts in the total but has
    # no row to show, which is honest: the contact happened.
    by_gig = []
    if per_gig:
        gig_query = {"_id": {"$in": list(per_gig)}, "provider_user_id": provider_id}
        if business_id:
            gig_query["business_id"] = business_id
        cursor = db.marketplace_gigs.find(gig_query, {"title": 1, "business_id": 1})
        async for g in cursor:
            by_gig.append({
                "gig_id": g["_id"],
                "title": g.get("title") or "",
                "business_id": g.get("business_id"),
                "count": per_gig.get(g["_id"], 0),
            })
        by_gig.sort(key=lambda r: (-r["count"], r["title"]))

    # Views (L2). Reported beside leads rather than as a second endpoint:
    # the two numbers are read together and a separate round trip could show
    # them from different moments. Scoped to the same set of gigs, so the
    # two halves always describe the same listings.
    #
    # The business page's own views are added when a business is named. A
    # visit to the storefront is a view OF that business even though it is
    # not a view of any one service, and dropping it would under-report the
    # page the owner actually shares.
    view_ids = None
    if business_id:
        view_ids = [g["_id"] for g in owned] + [business_id]
    views = await view_tracking.view_summary(provider_id, LEADS_PERIOD_DAYS, view_ids, entity_types=["gig", "business"])

    # The day the oldest of these listings went live: the counter's real
    # denominator, which `since` (the first EVENT) is not.
    live_since = None
    # Every gig the caller owns (within the business, if one is named) -
    # not `gig_query`, which is only the gigs that already had a lead.
    mine_q: dict[str, Any] = {"provider_user_id": provider_id}
    if business_id:
        mine_q["business_id"] = business_id
    oldest = await db.marketplace_gigs.find(mine_q, {"created_at": 1}).sort("created_at", 1).limit(1).to_list(1)
    if oldest:
        live_since = _il_day(oldest[0].get("created_at"))

    # Visitors PER LISTING, beside taps (Tzvi, 18 Sep 2026: owners should see
    # views and clicks on each of their listings). `view_summary` has always
    # computed `by_entity`; this endpoint dropped it, so a row could say "3
    # taps" but never "out of 40 visitors". Rows now carry both, and a
    # listing people looked at without tapping gets a row too - that is the
    # one an owner most needs to see.
    seen = views.get("by_entity") or {}
    in_rows = {r["gig_id"] for r in by_gig}
    viewed_only = [gid for gid, n in seen.items() if n and gid not in in_rows]
    if viewed_only:
        async for g in db.marketplace_gigs.find(
            {"_id": {"$in": viewed_only}, **mine_q}, {"title": 1, "business_id": 1},
        ):
            by_gig.append({
                "gig_id": g["_id"], "title": g.get("title") or "",
                "business_id": g.get("business_id"), "count": 0,
            })
    for r in by_gig:
        r["views"] = seen.get(r["gig_id"], 0)
    by_gig.sort(key=lambda r: (-r["count"], -r["views"], r["title"]))

    if business_id:
        page_views = seen.get(business_id, 0)
    else:
        biz_ids = [b["_id"] async for b in db.businesses.find(
            {"owner_user_id": provider_id}, {"_id": 1},
        )]
        page_views = sum(seen.get(b, 0) for b in biz_ids)

    return {
        "total": total,
        "period_days": LEADS_PERIOD_DAYS,
        "period_total": period_total,
        "live_since": live_since,
        # Same shape as short_links' `daily`, so ScanChart renders it as-is.
        "daily": [{"date": k, "count": buckets[k]} for k in day_keys],
        "since": since,
        "by_gig": by_gig,
        # Visitors to the business page itself, which is no single service.
        # With no business named, every business the caller owns is summed,
        # so the all-businesses view does not quietly drop the storefront.
        "page_views": page_views,
        "views": {
            "total": views["total"],
            "period_total": views["period_total"],
            "daily": views["daily"],
            "since": views["since"],
        },
    }


_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


async def _email_guest_status(booking: dict, event: str, gig_title: str | None = None) -> None:
    """Mail the customer their status link (dead-ends audit 2026-10-08 #1).
    The tokenized page was the only thing a guest had, and nothing ever
    delivered it. event: created | accepted | declined | expired. Only when
    an email was given, and never able to fail the booking."""
    to = (booking.get("contact_email") or "").strip()
    token = booking.get("track_token")
    if not to or not token:
        return
    try:
        from utils import email as em
        from .order_emails import email_brand, email_line, note_html
        from .orders import _email
        gig = await db.marketplace_gigs.find_one({"_id": booking.get("gig_id")}, {"business_id": 1}) or {}
        biz = await db.businesses.find_one({"_id": gig.get("business_id")}) or {}
        lang = "he" if (booking.get("lang") or "").startswith("he") else "en"
        he = lang == "he"
        what = em._esc(gig_title or ("הבקשה שלך" if he else "your request"))
        # Accepted and declined in the business's own words from its texts panel (order_emails.py).
        vals = {"service": gig_title or "", "customer": booking.get("guest_name") or "", "business": (biz.get("name_he") if he and biz.get("name_he") else biz.get("name")) or ""}
        said = {k: em._esc(email_line(biz, k, lang, vals)) for k in ("booking_confirmed", "booking_declined")}
        head, line = ({
            "created": ("קיבלנו את הבקשה שלך", f"הבקשה שלך ל<strong>{what}</strong> נשלחה. נשלח לך מייל כשהעסק יענה; בעמוד הזה תמיד מופיע העדכון האחרון."),
            "accepted": ("התור שלך אושר", said["booking_confirmed"]),
            "declined": ("התור שלך לא אושר", said["booking_declined"]),
            "expired": ("עדיין אין תשובה", f"לא התקבלה תשובה לגבי <strong>{what}</strong>, ולכן השעה שוחררה. אפשר לבקש שעה אחרת."),
        } if he else {
            "created": ("We got your request", f"Your request for <strong>{what}</strong> was sent. You will get an email when the business answers; this page always shows the latest."),
            "accepted": ("Your booking was accepted", said["booking_confirmed"]),
            "declined": ("Your booking was declined", said["booking_declined"]),
            "expired": ("No reply yet", f"There was no reply about <strong>{what}</strong>, so the time was released. You can request another."),
        })[event]
        link = f"{em.FRONTEND_URL}/bookings/track/{token}"
        inner = (
            f'<h2 style="color:#222;font-size:22px;margin:0 0 8px;">{head}</h2>'
            f'<p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 18px;">{line}</p>'
            + (note_html(biz) if event == "accepted" else "")
        )
        brand = email_brand(biz)
        inner += em._button("לפרטי התור" if he else "See your booking", link, **({"color": brand["accent"], "text": brand["ink"]} if brand else {}))
        if event == "accepted" and booking.get("preferred_date") and booking.get("time_slot"):
            from utils.calendar_link import google_calendar_url
            cal = google_calendar_url(gig_title or "Appointment", booking["preferred_date"], booking["time_slot"],
                                      booking.get("duration_minutes") or 60, details=link)
            if cal:
                inner += f'<p style="margin:14px 0 0;font-size:14px;"><a href="{em._esc(cal)}" style="color:#167AB8;">{"הוספה ליומן Google" if he else "Add to Google Calendar"}</a></p>'
        await _email(to, head, inner, tag=f"guest_booking_{event}", lang=lang, brand=brand,
                     log={"business_id": gig.get("business_id"), "who": "customer", "kind": f"booking_{event}",
                          "ref_id": booking.get("_id"), "label": gig_title or ""})
    except Exception:  # noqa: BLE001
        logger.exception("could not email booking status link for %s", booking.get("_id"))


@router.post("/gigs/{gig_id}/book")
async def book_gig(gig_id: str, payload: BookingIn, request: Request, user=Depends(optional_user), dry_run: bool = False):
    """Signed in or not. Nobody has to sign in to book (Tzvi, 7 Oct 2026):
    a guest gives a name and an email or a phone, and the reply comes back
    on a status link (GET /bookings/track/{token}) instead of a dashboard."""
    from utils.rate_limit import check_rate
    guest_name = (payload.guest_name or "").strip()
    email = (payload.contact_email or "").strip()
    phone = (payload.contact_phone or "").strip()
    if email and not _EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Please check the email address")
    if not user:
        # A guest request holds a slot, so it is limited per address and
        # must say who and how to reach them.
        # dry_run=true: a practice booking (scripts/check-order-data.mjs), nothing held or saved.
        check_rate(request, bucket="guest-booking-dry" if dry_run else "guest-booking", limit=400 if dry_run else 6, window_seconds=3600)
        if len(guest_name) < 2:
            raise HTTPException(status_code=400, detail="Please add your name")
        if not (email or phone):
            raise HTTPException(status_code=400, detail="Please add an email or a phone number so the business can reach you")
    elif not email:
        raise HTTPException(status_code=400, detail="Email required")
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    # Paused means paused. The detail page 404s for the public, so this is
    # the stale-tab case rather than the common path - but a booking taken
    # while the business is away is the exact thing pausing prevents.
    if gig.get("status", "published") != "published":
        raise HTTPException(status_code=400, detail="This listing is not taking bookings right now")
    # Store gigs use direct messaging only — no calendar / no tier booking.
    if (gig.get("gig_type") or "deliverable") == "store":
        raise HTTPException(status_code=400, detail="Store gigs do not accept bookings - message the seller directly")
    # `booking_mode` is the owner's PREFERRED channel, not the only one
    # (shared.py GigIn). This line used to refuse every on-site booking on
    # a WhatsApp-preferring listing, which is nearly all of them: production
    # had 68 WhatsApp taps and 0 bookings ever (21 Oct 2026). Booking on the
    # site now always works; WhatsApp is offered after it, with the booking
    # written into the message (Tzvi: "order here, then talk on WhatsApp").
    # Appointment gigs require an explicit time slot so the calendar can
    # be enforced. Deliverable gigs may optionally include a preferred
    # date if the provider enabled `enable_date_booking`.
    if (gig.get("gig_type") or "deliverable") == "appointment" and not payload.time_slot:
        raise HTTPException(status_code=400, detail="Please pick an available time slot")
    # S0 — a held booking removes its span from availability. Enforced
    # HERE and not only by hiding the slot: hiding is a courtesy, and two
    # people pressing send at the same moment both saw it available.
    duration = _booking_duration(gig, payload.tier_name)
    if payload.time_slot and payload.preferred_date:
        start = _minutes(payload.time_slot)
        if start is None:
            raise HTTPException(status_code=400, detail="Invalid time slot")
        # A time that has already passed in Israel, where the business is.
        try:
            when = datetime.fromisoformat(f"{payload.preferred_date}T{payload.time_slot}").replace(tzinfo=_IL_TZ)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date") from None
        if when <= datetime.now(_IL_TZ):
            raise HTTPException(status_code=400, detail="That time has passed - please pick a later one.")
        team = gig.get("team") or []
        if team:
            # Who does it: the one asked for, or the first who is free.
            wanted = [m for m in team if m.get("id") == payload.staff_id] if payload.staff_id not in (None, "", "any") else team
            if not wanted:
                raise HTTPException(status_code=400, detail="Pick someone from the list")
            staff = None
            for m in wanted:
                spans = (await _busy_spans(gig_id, gig.get("provider_user_id"), payload.preferred_date, m["id"])).get(payload.preferred_date, [])
                if not _overlaps(start, start + duration, spans):
                    staff = m
                    break
            if not staff:
                raise HTTPException(status_code=409, detail="That time has just been taken - please pick another.")
            taken = []
        else:
            staff = None
            taken = (await _busy_spans(gig_id, gig.get("provider_user_id"), payload.preferred_date)).get(payload.preferred_date, [])
        if _overlaps(start, start + duration, taken):
            # 409 rather than 400: the request was well formed, someone
            # else simply got there first, and the client should refresh
            # the picker rather than correct the input.
            raise HTTPException(
                status_code=409,
                detail="That time has just been taken - please pick another.",
            )

    from utils.whatsapp_link import normalize_whatsapp_number
    # A discount code, as on an order: checked again here and counted once the
    # booking is otherwise sure to go through. A service's price is the tier's.
    tier = next((t for t in gig.get("tiers") or [] if t.get("name") == payload.tier_name), None) or {}
    price = float(tier["price"]) if tier.get("price") else None
    if payload.amount is not None:
        price = payload.amount or None   # 0: this choice is priced later, as on Michal Yodaiken's page
    currency = tier.get("currency") or "ILS"
    discount = None
    if dry_run:
        # What the dashboard would store, beside what the listing says, so a page price that differs is caught.
        return {"dry_run": True, "tier_name": payload.tier_name, "tier_found": bool(tier), "tier_price": float(tier["price"]) if tier.get("price") else None,
                "price": price, "currency": currency, "duration_minutes": duration}
    if payload.discount_code and payload.discount_code.strip():
        from .discounts import CodeRefused, say, use_code
        if not phone:
            # A code once per customer, or for first-timers, can only be held to a phone number.
            raise HTTPException(status_code=400, detail="כדי להשתמש בקוד צריך להוסיף מספר טלפון" if payload.lang == "he" else "Please add your phone number to use a code")
        try:
            discount = await use_code(gig.get("business_id"), payload.discount_code, price, phone, currency)
        except CodeRefused as e:
            raise HTTPException(status_code=400, detail=say(str(e), payload.lang)) from e
    message = payload.message
    if discount:
        sym = "$" if currency == "USD" else "₪"
        off = f"-{sym}{discount['amount']:g}" if discount["amount"] else (f"-{discount['value']:g}%" if discount["kind"] == "percent" else f"-{sym}{discount['value']:g}")
        message = (message + "\n" if message else "") + f"Discount {discount['code']}: {off}" + (f", total {sym}{price - discount['amount']:g}" if price else "")

    _now = datetime.now(UTC)
    _hold_h = await _hold_hours(gig.get("provider_user_id"))
    booking = {
        "_id": str(uuid.uuid4()),
        "gig_id": gig_id,
        "provider_user_id": gig["provider_user_id"],
        "client_user_id": (user or {}).get("user_id"),
        "guest_name": None if user else guest_name,
        "tier_name": payload.tier_name,
        "message": message,
        "contact_email": email or None,
        "contact_phone": phone or None,
        # So this booking counts this customer as known here (discounts._is_returning).
        "business_id": gig.get("business_id"),
        "contact_phone_e164": normalize_whatsapp_number(phone) if phone else None,
        # Frozen, like the deposit: what this customer was told.
        "price": price, "currency": currency if price else None, "discount": discount,
        # The customer's own status link, the only one a guest has.
        "track_token": secrets.token_urlsafe(16),
        # The business's one-booking Confirm / Decline link, sent by text.
        "owner_token": secrets.token_urlsafe(16),
        "preferred_date": payload.preferred_date,
        "time_slot": payload.time_slot,
        "lang": payload.lang,
        "staff_id": (staff or {}).get("id") if payload.time_slot and payload.preferred_date else None,
        "staff_name": (staff or {}).get("name") if payload.time_slot and payload.preferred_date else None,
        # Frozen at creation — see _booking_duration.
        "duration_minutes": duration,
        "status": "pending",
        "created_at": _now.isoformat(),
        # Frozen at creation, like duration_minutes. Reading the business's
        # setting at expiry time instead would mean changing the setting
        # silently re-dated every hold already outstanding.
        "hold_expires_at": (_now + timedelta(hours=_hold_h)).isoformat(),
        "hold_hours": _hold_h,
        # Frozen too: changing the deposit later does not change what this
        # customer was asked for (deposits.py).
        "deposit": {"amount": float(gig["deposit"]), "status": "due"} if gig.get("deposit") else None,
    }
    try:
        await db.marketplace_bookings.insert_one(booking)
    except DuplicateKeyError:
        # Two people on the same time at the same moment: the second is told, not shown a crash.
        if discount:
            from .discounts import return_use
            await return_use(discount, phone)
        raise HTTPException(status_code=409, detail="That time has just been taken - please pick another.") from None
    from .birthdays import remember
    await remember(gig.get("business_id"), email, guest_name or (user or {}).get("name"), payload.birthday, payload.lang, "booking")
    # Hand the booking to the business's automations (automations.py):
    # "when an appointment is booked, notify me / message the customer".
    # In the background, and never able to fail this request.
    from routes.marketplace.automations import fire_in_background
    fire_in_background("appointment.booked", {"booking": booking, "gig": gig})
    # Tell the provider somebody is waiting. Nothing did, until now: the
    # hold sweep would nudge them hours later about a request they had
    # never been told about in the first place.
    _when = " ".join(x for x in (payload.preferred_date, payload.time_slot) if x)
    await _notify(
        gig["provider_user_id"], "booking_request",
        f"New booking request for {gig.get('title') or 'your listing'}"
        f"{(' - ' + _when) if _when else ''}.",
        booking["_id"],
    )
    await _email_guest_status(booking, "created", gig.get("title"))
    # And by email, with the one-tap Confirm / Decline link (order_emails.py).
    from .order_emails import email_owner_new_booking
    _when_e = " ".join(x for x in (payload.preferred_date, payload.time_slot) if x)
    await email_owner_new_booking(gig, booking, guest_name or (user or {}).get("name") or "",
                                  f"{gig.get('title') or ''} - {payload.tier_name or ''}" + (f" ({_when_e})" if _when_e else ""))
    # And on WhatsApp, where the business actually looks (orders.py
    # alert_business_on_whatsapp). In the background, never blocking.
    from utils.bg_tasks import spawn
    from .orders import alert_business_on_whatsapp
    _when = " ".join(x for x in (payload.preferred_date, payload.time_slot) if x)
    spawn(alert_business_on_whatsapp(
        gig, gig.get("provider_user_id"), guest_name or (user or {}).get("name") or "",
        f"{gig.get('title') or ''} - {payload.tier_name or ''}" + (f" ({_when})" if _when else "") + (f" · {discount['code']}" if discount else ""),
        "/dashboard?tab=appointments", "booking", booking_token=booking["owner_token"]))
    from .order_texts import text_customer_request
    spawn(text_customer_request(gig, payload.contact_phone, f"/bookings/track/{booking['track_token']}", payload.lang == "he"))
    logger.info("[marketplace] booking created: gig=%s client=%s tier=%s", gig_id, (user or {}).get("user_id") or "guest", payload.tier_name)
    return {"ok": True, "booking_id": booking["_id"], "track_path": f"/bookings/track/{booking['track_token']}"}


@router.get("/bookings/track/{token}")
async def track_booking(token: str, request: Request):
    """The customer's status link for a booking, no account needed. Only
    what they already know plus the answer; never anyone's contact details."""
    from utils.rate_limit import check_rate
    check_rate(request, bucket="bookings_track", limit=300, window_seconds=600)
    if not token or len(token) < 16:
        raise HTTPException(status_code=404, detail="This link is not valid")
    b = await db.marketplace_bookings.find_one({"track_token": token})
    if not b:
        raise HTTPException(status_code=404, detail="This link is not valid")
    gig = await db.marketplace_gigs.find_one({"_id": b.get("gig_id")}, {"title": 1, "title_he": 1, "business_id": 1, "weekly_availability": 1, "slot_duration_minutes": 1, "deposit_note": 1, "whatsapp": 1}) or {}
    biz = await db.businesses.find_one({"_id": gig.get("business_id")}, {"name": 1, "name_he": 1, "slug": 1, "logo_url": 1, "payment_links": 1}) or {}
    status = b.get("status") or "pending"
    expires = b.get("hold_expires_at")
    if status == "pending" and expires and expires <= datetime.now(UTC).isoformat():
        status = STATUS_EXPIRED
    return {
        "business": {"name": biz.get("name") or "", "name_he": biz.get("name_he"), "slug": biz.get("slug"), "logo_url": biz.get("logo_url")},
        "gig_title": gig.get("title") or "", "gig_title_he": gig.get("title_he"),
        "tier_name": b.get("tier_name"), "preferred_date": b.get("preferred_date"), "time_slot": b.get("time_slot"),
        "status": status, "provider_reply": b.get("provider_reply") or "", "created_at": b.get("created_at"),
        "price": b.get("price"), "currency": b.get("currency"),
        "discount": {k: (b.get("discount") or {}).get(k) for k in ("code", "amount", "kind", "value", "returned")} if b.get("discount") else None,
        # For cancel or change from this link (appointment_reminders.py):
        # whether it still can be, and what a new time is checked against.
        "can_change": _customer_can_change(b, status),
        "gig_id": b.get("gig_id"), "duration_minutes": b.get("duration_minutes") or 30,
        "weekly_availability": gig.get("weekly_availability") or {},
        "slot_minutes": int(gig.get("slot_duration_minutes") or 30),
        "staff_id": b.get("staff_id"), "staff_name": b.get("staff_name"),
        # A deposit to pay the business directly (deposits.py), and how.
        "deposit": b.get("deposit"),
        "deposit_note": gig.get("deposit_note") if (b.get("deposit") or {}).get("status") == "due" else None,
        "payment_links": _allowed_links(biz.get("payment_links")) if (b.get("deposit") or {}).get("status") == "due" else [],
        # Whether to offer "message them on WhatsApp about this booking".
        # Yes or no only: the number stays behind the counting redirect.
        "whatsapp": bool(await gig_whatsapp_number({**gig, "provider_user_id": b.get("provider_user_id")})) if gig else False,
    }


def _allowed_links(stored):
    from utils.payment_links import allowed_payment_links
    return allowed_payment_links(stored)


def _customer_can_change(b: dict, status: str) -> bool:
    if status not in ("pending", "accepted") or not b.get("time_slot") or not b.get("preferred_date"):
        return False
    try:
        start = datetime.fromisoformat(f"{b['preferred_date']}T{b['time_slot']}").replace(tzinfo=_IL_TZ)
    except ValueError:
        return False
    return start > datetime.now(_IL_TZ)



@router.get("/bookings")
async def list_bookings(
    role: str = Query("provider", pattern="^(provider|client)$"),
    user=Depends(verify_token),
):
    """Both sides of an in-platform gig booking.

    `role=provider` — requests waiting on ME to answer.
    `role=client`   — requests I sent, and what came back.

    ONE endpoint with a side, not two, because the only difference is
    which column the caller's id sits in and the row the dashboard draws
    is the same shape either way.

    This is the read half of a loop that shipped with only its write half:
    `POST /gigs/{id}/book` created a request and `PATCH /bookings/{id}`
    answered one, and until now nothing in the frontend could list either
    — so a provider had no screen showing what had been asked of them
    (dead-ends audit 2026-09-08, #4).

    Bookings taken over WhatsApp and logged through `/leads/{id}/answer`
    carry `client_user_id: None` on purpose, so they appear in the
    provider's list and can never appear in anybody's client list.
    """
    field = "provider_user_id" if role == "provider" else "client_user_id"
    rows = await (
        db.marketplace_bookings.find({field: user["user_id"]})
        .sort("created_at", -1)
        .limit(200)
        .to_list(200)
    )
    if not rows:
        return []

    gigs = {
        g["_id"]: g
        async for g in db.marketplace_gigs.find(
            {"_id": {"$in": list({r.get("gig_id") for r in rows if r.get("gig_id")})}},
            {"title": 1, "gig_type": 1, "business_id": 1, "currency": 1},
        )
    }
    # Name the other party. The provider needs to know who is asking; the
    # client needs to know whose calendar they are on. `users` stores the
    # readable label as `name` (not `full_name`) — the same trap noted in
    # jobs.py's applications loader.
    other_field = "client_user_id" if role == "provider" else "provider_user_id"
    other_ids = [r.get(other_field) for r in rows if r.get(other_field)]
    users = {}
    if other_ids:
        users = {
            u["id"]: u
            async for u in db.users.find({"id": {"$in": list(set(other_ids))}}, {"_id": 0, "id": 1, "name": 1})
        }

    now_iso = datetime.now(UTC).isoformat()
    out = []
    for r in rows:
        gig = gigs.get(r.get("gig_id")) or {}
        # Lazy expiry, reported the same way `_live_hold_query` enforces it:
        # a pending hold whose deadline has passed has ALREADY released its
        # slot, whether or not the sweep has run. Reporting the stored
        # `pending` would offer the provider an Accept button for a time
        # somebody else may have booked since.
        status = r.get("status") or "pending"
        expires = r.get("hold_expires_at")
        if status == "pending" and expires and expires <= now_iso:
            status = STATUS_EXPIRED
        out.append({
            "id": r["_id"],
            "gig_id": r.get("gig_id"),
            "gig_title": gig.get("title") or "",
            "gig_type": gig.get("gig_type") or "deliverable",
            "status": status,
            "tier_name": r.get("tier_name"),
            "message": r.get("message") or "",
            "provider_reply": r.get("provider_reply") or "",
            "preferred_date": r.get("preferred_date"),
            "time_slot": r.get("time_slot"),
            "duration_minutes": r.get("duration_minutes"),
            "deposit": r.get("deposit"),
            "no_show": bool(r.get("no_show")),
            "created_at": r.get("created_at"),
            "responded_at": r.get("responded_at"),
            "hold_expires_at": r.get("hold_expires_at"),
            "source": r.get("source") or "in_platform",
            # Contact details belong to the person who volunteered them, and
            # they volunteered them TO the provider. A client reading their
            # own row already knows their own email.
            "contact_email": r.get("contact_email") if role == "provider" else None,
            "contact_phone": r.get("contact_phone") if role == "provider" else None,
            "other_party": (users.get(r.get(other_field)) or {}).get("name") or (r.get("guest_name") if role == "provider" else None) or None,
        })
    return out


@router.patch("/bookings/{booking_id}")
async def update_booking(booking_id: str, payload: BookingPatch, user=Depends(verify_token)):
    """Provider action on a pending booking. Feeds the response-time EMA
    on the first transition out of `pending`. Idempotent for subsequent
    updates (completed/cancelled don't re-fire the EMA)."""
    booking = await db.marketplace_bookings.find_one({"_id": booking_id})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking["provider_user_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your booking")

    now = datetime.now(UTC)
    was_pending = booking.get("status") == "pending"
    update: dict[str, Any] = {"status": payload.status, "updated_at": now.isoformat()}
    if payload.status == "completed" and booking.get("status") != "completed":
        update["completed_at"] = now.isoformat()  # starts the review window (utils/reviews.py)
    if payload.reply:
        update["provider_reply"] = payload.reply[:2000]
    if was_pending and payload.status in ("accepted", "declined"):
        try:
            created = datetime.fromisoformat(booking["created_at"])
        except (KeyError, ValueError):
            created = now
        elapsed = (now - created).total_seconds() / 3600.0
        await _update_response_ema(user["user_id"], elapsed)
        update["responded_at"] = now.isoformat()

    await db.marketplace_bookings.update_one({"_id": booking_id}, {"$set": update})
    # Declined or cancelled: the time is free again for the waiting list.
    if payload.status in ("cancelled", "declined") and booking.get("status") in ("pending", "accepted"):
        from .deposits import owed_back
        await owed_back(booking, by_business=True)
        from .discounts import give_back_booking
        await give_back_booking(booking_id)
        from .appointment_extras import on_slot_freed
        await on_slot_freed(booking.get("gig_id"), booking.get("preferred_date"), booking.get("staff_id"))
    if payload.status == "cancelled" and booking.get("status") != "cancelled":
        from routes.marketplace.automations import fire_in_background
        gig_for_rule = await db.marketplace_gigs.find_one({"_id": booking.get("gig_id")})
        fire_in_background("appointment.cancelled", {"booking": {**booking, **update}, "gig": gig_for_rule or {}})

    # The client asked a question and this is the answer. Without it the
    # only way they could learn the outcome was to open the dashboard and
    # look — an answered request that announces nothing is barely an
    # answer.
    if booking.get("client_user_id") and booking.get("status") != payload.status:
        gig = await db.marketplace_gigs.find_one({"_id": booking.get("gig_id")}, {"title": 1})
        what = (gig or {}).get("title") or "your request"
        said = {
            "accepted": f"Your booking for {what} was accepted.",
            "declined": f"Your booking for {what} was declined.",
            "completed": f"{what} is marked complete.",
            "cancelled": f"Your booking for {what} was cancelled.",
        }.get(payload.status)
        if said:
            await _notify(booking["client_user_id"], f"booking_{payload.status}", said, booking_id)
    if booking.get("status") != payload.status and payload.status in ("accepted", "declined"):
        gt = (await db.marketplace_gigs.find_one({"_id": booking.get("gig_id")}, {"title": 1})) or {}
        await _email_guest_status(booking, payload.status, gt.get("title"))
        from .order_texts import text_customer_booking
        await text_customer_booking(booking, payload.status, gt.get("title") or "")
    if payload.status == "completed" and booking.get("status") != "completed":
        from .order_texts import text_review_booking
        await text_review_booking(booking)

    fresh = await db.marketplace_bookings.find_one({"_id": booking_id})
    fresh["id"] = fresh.pop("_id")
    return fresh





def _has_any_photo(payload_or_doc: Any) -> bool:
    """Does this listing carry at least one image, anywhere?

    Checked across all three places a photo can live — the gig gallery,
    a product, or a tier — because a store that photographed each product
    and a barber who photographed each tier have both done the thing we
    are asking for, and only the gig-level gallery being empty is not a
    reason to refuse them.
    """
    def _g(obj, key, default=None):
        return obj.get(key, default) if isinstance(obj, dict) else getattr(obj, key, default)

    if _g(payload_or_doc, "gallery") or []:
        return True
    for prod in _g(payload_or_doc, "products") or []:
        if _g(prod, "image") or (_g(prod, "images") or []):
            return True
    for tier in _g(payload_or_doc, "tiers") or []:
        if _g(tier, "images") or []:
            return True
    return False


# --------------------------------------------------------------------------
# Slot holds (spec S0)
# --------------------------------------------------------------------------

# A booking in one of these states occupies its time. `declined` and
# `cancelled` free it immediately; `completed` is in the past and cannot
# collide with a future request. Kept as one constant because the test
# is made in three places and getting it wrong in any of them silently
# double-books.
HELD_STATUSES = ("pending", "accepted")

# A hold that lapsed. A SYSTEM transition, never a provider action — it is
# deliberately absent from BookingPatch's pattern so nobody can set it by
# hand and it always means the same thing: nobody replied in time.
STATUS_EXPIRED = "expired"

# How long a pending request holds its slot. Per business (spec S2), because
# a barber replying in ten minutes and a mover quoting jobs overnight are not
# the same business. 24h is the default: these owners live on WhatsApp and
# reply fast, and a longer hold just lets slots rot.
HOLD_HOURS_CHOICES = (12, 24, 48)
DEFAULT_HOLD_HOURS = 24


async def _hold_hours(provider_user_id: Optional[str]) -> int:
    """The hold window for this provider, in hours.

    Falls back to 24 whenever the business record is missing or holds a
    value outside the offered set — a listing whose business row has gone
    missing must still expire, and expiring on a sane default beats
    holding a slot forever because a lookup failed.
    """
    if not provider_user_id:
        return DEFAULT_HOLD_HOURS
    try:
        prov = await db.marketplace_providers.find_one(
            {"user_id": provider_user_id}, {"_id": 0, "booking_hold_hours": 1},
        )
    except Exception:  # noqa: BLE001
        return DEFAULT_HOLD_HOURS
    raw = (prov or {}).get("booking_hold_hours")
    return raw if raw in HOLD_HOURS_CHOICES else DEFAULT_HOLD_HOURS


# Israel local hours during which it is reasonable to buzz someone's phone.
# The RELEASE is always immediate — a slot never stays held because of the
# time of day. Only the message waits. An expiry notification landing at
# 03:00, on both phones at once, reads as the site cancelling things
# overnight, which is a worse experience than the delay it avoids.
QUIET_START_HOUR = 22
QUIET_END_HOUR = 8


def _is_waking_hours(now: Optional[datetime] = None) -> bool:
    """True when it is a civil hour to send a notification in Israel."""
    local = (now or datetime.now(UTC)).astimezone(_IL_TZ)
    return QUIET_END_HOUR <= local.hour < QUIET_START_HOUR


def _live_hold_query() -> dict:
    """Bookings that occupy their slot RIGHT NOW.

    Lazy expiry, and it is the primary mechanism rather than a
    belt-and-braces one: a sweep can be defeated by a restart, a crash, or
    a deploy landing at the wrong minute, and a slot that stays held
    because a background task missed a tick is the exact failure this
    feature exists to prevent. The sweep below only writes the status and
    sends the notifications; availability never depends on it having run.

    `hold_expires_at` missing means the booking predates expiry — those
    hold indefinitely, as they always did. Silently expiring historic
    bookings would free slots their owners believe are taken.
    """
    now = datetime.now(UTC).isoformat()
    return {
        "$or": [
            {"status": "accepted"},
            {"status": "pending", "hold_expires_at": {"$exists": False}},
            {"status": "pending", "hold_expires_at": {"$gt": now}},
        ],
    }


def _minutes(hhmm: str) -> Optional[int]:
    try:
        h, m = str(hhmm).split(":")
        return int(h) * 60 + int(m)
    except (ValueError, AttributeError):
        return None


def _booking_duration(gig: dict[str, Any], tier_name: Optional[str]) -> int:
    """How long a booking of this tier occupies.

    Resolved ONCE, at creation, and frozen onto the booking. Reading it
    back off the tier at display time — which is what the page does
    today — means renaming a tier or changing its length silently
    rewrites how long every past booking took.
    """
    for t in gig.get("tiers") or []:
        if t.get("name") == tier_name and t.get("duration_minutes"):
            return int(t["duration_minutes"])
    return int(gig.get("slot_duration_minutes") or 30)


_ANY_STAFF = object()


async def _busy_spans(
    gig_id: str,
    provider_user_id: Optional[str] = None,
    date_iso: Optional[str] = None,
    staff_id: Any = _ANY_STAFF,
) -> dict[str, list[tuple[int, int]]]:
    """Every occupied [start, end) minute range per date.

    Two sources, deliberately merged here rather than checked separately
    by each caller: bookings held against THIS gig, and time the owner
    has blocked out (spec S3a).

    Blocks are per PERSON, not per gig. Someone at a wedding is not
    available for any of the things they offer, and blocking each listing
    separately would be busywork that guarantees one gets forgotten.
    """
    # `_live_hold_query` rather than a flat status test: a pending booking
    # whose hold has lapsed stops occupying its slot the moment it lapses,
    # without waiting for the sweep to notice.
    query: dict[str, Any] = {"gig_id": gig_id, **_live_hold_query()}
    if date_iso:
        query["preferred_date"] = date_iso
    # One team member's calendar (TeamMember): their bookings only. Blocked
    # time below still applies to everyone.
    if staff_id is not _ANY_STAFF:
        query["staff_id"] = staff_id
    spans: dict[str, list[tuple[int, int]]] = {}
    async for b in db.marketplace_bookings.find(
        query, {"preferred_date": 1, "time_slot": 1, "duration_minutes": 1, "_id": 0},
    ):
        day = b.get("preferred_date")
        start = _minutes(b.get("time_slot"))
        if not day or start is None:
            continue
        # Bookings written before durations were frozen fall back to the
        # gig's own slot length rather than being treated as zero-length,
        # which would leave them bookable over.
        end = start + int(b.get("duration_minutes") or 30)
        spans.setdefault(day, []).append((start, end))

    if provider_user_id:
        bq: dict[str, Any] = {"provider_user_id": provider_user_id}
        if date_iso:
            bq["date"] = date_iso
        async for blk in db.marketplace_blocks.find(
            bq, {"date": 1, "start_time": 1, "end_time": 1, "_id": 0},
        ):
            day = blk.get("date")
            start = _minutes(blk.get("start_time"))
            end = _minutes(blk.get("end_time"))
            if not day or start is None or end is None or end <= start:
                continue
            spans.setdefault(day, []).append((start, end))

    # Closed for Shabbat and holidays (shabbat.py): candle lighting to
    # havdalah, for a business that closes. One place, so the slot picker
    # and the booking check can never disagree.
    gig = await db.marketplace_gigs.find_one({"_id": gig_id}, {"business_id": 1})
    if gig and gig.get("business_id"):
        biz = await db.businesses.find_one({"_id": gig["business_id"]}, {"shabbat_closing": 1, "areas": 1, "serves_nationwide": 1})
        if biz and biz.get("shabbat_closing"):
            from .shabbat import busy_minutes
            for day, rows in busy_minutes(biz, date_iso).items():
                spans.setdefault(day, []).extend(rows)

    return spans


def _overlaps(start: int, end: int, taken: list[tuple[int, int]]) -> bool:
    return any(start < t_end and t_start < end for t_start, t_end in taken)



# --------------------------------------------------------------------------
# "Did it get booked?" — turning a WhatsApp lead into a real calendar entry
# (spec S3b)
# --------------------------------------------------------------------------

# How long to wait before asking. Long enough that the conversation has
# actually happened — asking an owner mid-negotiation whether it booked is
# noise — and short enough that they still remember which lead it was.
LEAD_ANSWER_DELAY_HOURS = 18

# After this, stop asking. Nobody usefully remembers a WhatsApp conversation
# from a fortnight ago, and a prompt that never goes away becomes furniture.
LEAD_ANSWER_WINDOW_DAYS = 14


class LeadAnswer(BaseModel):
    """The owner's answer. `booked=False` needs nothing else — that is the
    whole point of the one-tap No."""
    booked: bool
    # Required only when booked. Without them there is no slot to hold, and
    # a "booking" that blocks nothing is worse than no record at all.
    date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    time_slot: Optional[str] = Field(None, pattern=r"^\d{2}:\d{2}$")
    duration_minutes: Optional[int] = Field(None, ge=5, le=1440)


@router.get("/leads/awaiting-answer")
async def leads_awaiting_answer(user=Depends(verify_token)) -> list[dict]:
    """WhatsApp leads this provider has not yet told us the outcome of.

    The site hands a visitor to WhatsApp and then goes blind: whatever was
    agreed happened somewhere we cannot see, so the calendar quietly stops
    being true. This is the one question that fixes that, and it is only
    worth asking because the answer is one tap.

    Never asks twice — `answered_at` is set by the POST below whichever way
    the owner answers, including No.
    """
    now = datetime.now(UTC)
    rows = []
    cursor = db.lead_events.find(
        {
            "type": "whatsapp_click",
            "provider_id": user["user_id"],
            "answered_at": {"$exists": False},
            "created_at": {
                "$lte": (now - timedelta(hours=LEAD_ANSWER_DELAY_HOURS)).isoformat(),
                "$gte": (now - timedelta(days=LEAD_ANSWER_WINDOW_DAYS)).isoformat(),
            },
        },
        {"_id": 1, "gig_id": 1, "created_at": 1},
    ).sort("created_at", -1).limit(10)
    async for lead in cursor:
        gig = await db.marketplace_gigs.find_one(
            {"_id": lead.get("gig_id")}, {"_id": 0, "title": 1, "slot_duration_minutes": 1},
        )
        rows.append({
            "id": lead["_id"],
            "gig_id": lead.get("gig_id"),
            "gig_title": (gig or {}).get("title"),
            "created_at": lead.get("created_at"),
            "default_duration": (gig or {}).get("slot_duration_minutes") or 60,
        })
    return rows


@router.post("/leads/{lead_id}/answer")
async def answer_lead(lead_id: str, payload: LeadAnswer, user=Depends(verify_token)) -> dict:
    """Record the outcome, and block the slot when the answer is yes."""
    lead = await db.lead_events.find_one({"_id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if lead.get("provider_id") != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your lead")
    if lead.get("answered_at"):
        # Idempotent rather than an error: a double-tap on a phone must not
        # produce a second block on the calendar.
        return {"ok": True, "already_answered": True}

    now_iso = datetime.now(UTC).isoformat()
    booking_id = None

    if payload.booked:
        if not payload.date or not payload.time_slot:
            raise HTTPException(
                status_code=400,
                detail="A booked lead needs the date and time it was booked for",
            )
        start = _minutes(payload.time_slot)
        if start is None:
            raise HTTPException(status_code=400, detail="Invalid time")
        duration = int(payload.duration_minutes or 60)
        taken = (await _busy_spans(lead["gig_id"], user["user_id"], payload.date)).get(payload.date, [])
        if _overlaps(start, start + duration, taken):
            raise HTTPException(
                status_code=409,
                detail="That time is already taken on your calendar",
            )
        booking_id = str(uuid.uuid4())
        await db.marketplace_bookings.insert_one({
            "_id": booking_id,
            "gig_id": lead["gig_id"],
            "provider_user_id": user["user_id"],
            # No client account: this booking happened on WhatsApp, and
            # inventing a customer record for someone who never signed up
            # would put a stranger's name on a page they cannot see.
            "client_user_id": None,
            "tier_name": None,
            "message": "",
            "contact_email": "",
            "preferred_date": payload.date,
            "time_slot": payload.time_slot,
            "duration_minutes": duration,
            # Straight to accepted. It is already agreed — a pending hold
            # with an expiry would put a real job at risk of being released.
            "status": "accepted",
            "source": "whatsapp_lead",
            "lead_id": lead_id,
            "created_at": now_iso,
        })

    await db.lead_events.update_one(
        {"_id": lead_id},
        {"$set": {"answered_at": now_iso, "answer_booked": bool(payload.booked),
                  **({"booking_id": booking_id} if booking_id else {})}},
    )
    return {"ok": True, "booking_id": booking_id}


async def _notify(user_id: Optional[str], kind: str, message: str, booking_id: str) -> None:
    """One in-app notification. Never raises — a booking must not fail to
    expire because a notification could not be written.

    `action_url` is not decoration. Navigation.js routes a notification
    carrying `booking_id` and no action_url to `?tab=bookings`, which is
    the PROPERTY rental list — it would look up a marketplace booking id
    there, find nothing, and highlight nothing. The explicit url wins over
    that branch (Navigation.js:257) and lands on the tab that holds gig
    bookings.
    """
    if not user_id:
        return
    try:
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "type": kind,
            "booking_id": booking_id,
            "action_url": f"/dashboard?tab=appointments&highlight={booking_id}",
            "message": message,
            "read": False,
            "created_at": datetime.now(UTC).isoformat(),
        })
    except Exception:  # noqa: BLE001
        logger.exception("notification insert failed for booking %s", booking_id)


async def _empty_aiter():
    """An async iterable that yields nothing.

    `async for x in ([] if cond else cursor)` looks reasonable and is not:
    a list has no `__aiter__`, so the guard raises instead of skipping.
    """
    return
    yield  # pragma: no cover - unreachable, makes this a generator


async def sweep_expired_holds() -> dict:
    """Flip lapsed holds to `expired`, and nudge owners at the halfway mark.

    Availability does NOT depend on this having run — `_live_hold_query`
    already stops counting a lapsed hold the moment it lapses. What this
    adds is the two things lazy evaluation cannot do: write the status so
    the dashboard and the response-time stats agree with reality, and tell
    the two people involved.

    Both writes are guarded so one bad row cannot stop the sweep.
    """
    now = datetime.now(UTC)
    now_iso = now.isoformat()
    waking = _is_waking_hours(now)
    expired = 0
    nudged = 0
    caught_up = 0

    # 1. Lapsed holds.
    async for b in db.marketplace_bookings.find(
        {"status": "pending", "hold_expires_at": {"$lte": now_iso}},
        {"_id": 1, "gig_id": 1, "provider_user_id": 1, "client_user_id": 1,
         "preferred_date": 1, "time_slot": 1, "contact_email": 1, "track_token": 1, "staff_id": 1},
    ):
        try:
            res = await db.marketplace_bookings.update_one(
                # Re-assert `pending` in the filter: the provider may have
                # accepted it in the milliseconds since the cursor read, and
                # expiring an accepted booking would cancel a real job.
                {"_id": b["_id"], "status": "pending"},
                {"$set": {"status": STATUS_EXPIRED, "expired_at": now_iso}},
            )
            if not res.modified_count:
                continue
            from .discounts import give_back_booking
            await give_back_booking(b["_id"])
            # The time is free again: tell anyone waiting for that day.
            from .appointment_extras import on_slot_freed
            await on_slot_freed(b.get("gig_id"), b.get("preferred_date"), b.get("staff_id"))
            expired += 1
            if not waking:
                # Released, but not announced yet. The pass below picks it
                # up on the first sweep after 08:00.
                continue
            when = " ".join(x for x in (b.get("preferred_date"), b.get("time_slot")) if x)
            # Deliberately not "your booking expired", which reads as the
            # customer's fault for a delay that was not theirs.
            await _notify(
                b.get("client_user_id"), "booking_expired",
                f"No reply about {when or 'your request'}, so the time is free "
                f"again - you can request another.".strip(),
                b["_id"],
            )
            await _notify(
                b.get("provider_user_id"), "booking_expired",
                f"A request for {when or 'a slot'} expired with no reply. "
                f"The time is bookable again.".strip(),
                b["_id"],
            )
            await _email_guest_status(b, "expired")
            await db.marketplace_bookings.update_one(
                {"_id": b["_id"]}, {"$set": {"expiry_notified_at": now_iso}},
            )
        except Exception:  # noqa: BLE001
            logger.exception("could not expire booking %s", b.get("_id"))

    # 1b. Anything released during quiet hours, announced now. Keyed on
    #     `expiry_notified_at` being absent rather than on a time window, so
    #     a sweep that did not run overnight still catches up rather than
    #     losing the message entirely.
    if waking:
        async for b in db.marketplace_bookings.find(
            {"status": STATUS_EXPIRED, "expiry_notified_at": {"$exists": False}},
            {"_id": 1, "provider_user_id": 1, "client_user_id": 1,
             "preferred_date": 1, "time_slot": 1, "contact_email": 1, "track_token": 1},
        ).limit(200):
            res = await db.marketplace_bookings.update_one(
                {"_id": b["_id"], "expiry_notified_at": {"$exists": False}},
                {"$set": {"expiry_notified_at": now_iso}},
            )
            if not res.modified_count:
                continue
            caught_up += 1
            when = " ".join(x for x in (b.get("preferred_date"), b.get("time_slot")) if x)
            await _notify(
                b.get("client_user_id"), "booking_expired",
                f"No reply about {when or 'your request'}, so the time is free "
                f"again - you can request another.".strip(),
                b["_id"],
            )
            await _notify(
                b.get("provider_user_id"), "booking_expired",
                f"A request for {when or 'a slot'} expired with no reply. "
                f"The time is bookable again.".strip(),
                b["_id"],
            )
            await _email_guest_status(b, "expired")

    # 2. The halfway nudge. One message, once — `hold_nudged_at` is the
    #    guard, because a sweep running every 15 minutes would otherwise
    #    send the same reminder dozens of times before the hold lapsed.
    nudge_cursor = db.marketplace_bookings.find(
        {"status": "pending", "hold_nudged_at": {"$exists": False},
         # `$gt now` also means a hold that has already lapsed is never
         # nudged — a reminder to answer something already released is
         # noise at best and misleading at worst.
         "hold_expires_at": {"$gt": now_iso}},
        {"_id": 1, "provider_user_id": 1, "created_at": 1, "hold_expires_at": 1,
         "preferred_date": 1, "time_slot": 1},
    ) if waking else None
    async for b in (nudge_cursor or _empty_aiter()):
        try:
            created = datetime.fromisoformat(b["created_at"])
            expires = datetime.fromisoformat(b["hold_expires_at"])
        except (KeyError, ValueError):
            continue
        if now < created + (expires - created) / 2:
            continue
        res = await db.marketplace_bookings.update_one(
            {"_id": b["_id"], "hold_nudged_at": {"$exists": False}},
            {"$set": {"hold_nudged_at": now_iso}},
        )
        if not res.modified_count:
            continue
        nudged += 1
        when = " ".join(x for x in (b.get("preferred_date"), b.get("time_slot")) if x)
        hours_left = max(1, int((expires - now).total_seconds() // 3600))
        await _notify(
            b.get("provider_user_id"), "booking_hold_reminder",
            f"Still waiting on your answer for {when or 'a request'} - "
            f"about {hours_left}h before the time is released.".strip(),
            b["_id"],
        )

    if expired or nudged or caught_up:
        logger.info(
            "[marketplace] hold sweep: %d expired, %d announced late, %d nudged",
            expired, caught_up, nudged,
        )
    return {"expired": expired, "nudged": nudged, "caught_up": caught_up}


async def booking_hold_sweep_loop() -> None:
    """Every 15 minutes.

    Not the 06:00 daily cadence the other loops use: a 24h hold with a
    halfway nudge needs finer resolution than once a day, or the nudge
    lands hours late and the expiry notification arrives long after the
    slot was already free.
    """
    while True:
        await asyncio.sleep(15 * 60)
        try:
            await sweep_expired_holds()
        except Exception as e:  # noqa: BLE001
            logger.warning("booking hold sweep crashed: %s", e)


async def ensure_booking_indexes() -> None:
    """Make the one-booking-per-slot rule a database guarantee.

    The check in book_gig is check-then-insert, which is racy exactly
    where exclusivity is promised: two requests can both read "free" and
    both write. This index makes the second write fail instead.

    PARTIAL, filtered to held statuses, so a declined or cancelled
    booking does not reserve its slot forever — the same reason
    HELD_STATUSES exists. Same guarantee, and the same reasoning, as the
    unique index on short-link slugs.

    Failure is logged and swallowed. An index that cannot be built —
    usually because existing rows already collide — must not stop the
    API from starting; the application-level check still holds, and a
    silent double-booking is a smaller emergency than an outage.
    """
    # One held booking per slot PER PERSON (TeamMember): with a team, two
    # people can each take 10:00. A listing with no team has staff_id null on
    # every booking, so it is still one per slot. Replaces uniq_held_slot,
    # which had no staff_id.
    try:
        existing = await db.marketplace_bookings.index_information()
        if "uniq_held_slot" in existing:
            await db.marketplace_bookings.drop_index("uniq_held_slot")
        # Only a chosen day AND time is a slot. Without this, a second request on a
        # service with no time crashed until the first was answered (6 Nov 2026).
        built = existing.get("uniq_held_slot_staff")
        if built and "time_slot" not in (built.get("partialFilterExpression") or {}):
            await db.marketplace_bookings.drop_index("uniq_held_slot_staff")
        await db.marketplace_bookings.create_index(
            [("gig_id", 1), ("preferred_date", 1), ("time_slot", 1), ("staff_id", 1)],
            name="uniq_held_slot_staff",
            unique=True,
            partialFilterExpression={"status": {"$in": list(HELD_STATUSES)}, "preferred_date": {"$type": "string"}, "time_slot": {"$type": "string"}},
        )
    except Exception as e:  # noqa: BLE001
        logger.warning("could not create uniq_held_slot_staff index: %s", e)


# --------------------------------------------------------------------------
# Blocked time (spec S3a)
# --------------------------------------------------------------------------

class BlockIn(BaseModel):
    """A stretch of time the owner is not available.

    Held against the PERSON rather than a listing: someone at a wedding
    is unavailable for everything they offer, and asking them to block
    each listing separately guarantees one gets missed.

    Date and time are the same naive local strings bookings already use,
    so the two can be compared without converting between formats. That
    is a compromise inherited from the booking model, not a good idea on
    its own - see the timezone note in docs/booking-slots-spec.md.
    """
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: str = Field("00:00", pattern=r"^\d{2}:\d{2}$")
    end_time: str = Field("23:59", pattern=r"^\d{2}:\d{2}$")
    note: str = Field("", max_length=200)


@router.get("/blocks")
async def list_blocks(user=Depends(verify_token)):
    """This person's blocked time, soonest first.

    Past blocks are dropped: they cannot affect a future booking, and a
    list that grows forever becomes one nobody reads.
    """
    today = datetime.now(UTC).strftime("%Y-%m-%d")
    rows = [
        b async for b in db.marketplace_blocks.find(
            # Busy times copied from the person's own calendar
            # (calendar_sync.py) are not listed: they come and go with that
            # calendar, and deleting one here would only bring it back.
            {"provider_user_id": user["user_id"], "date": {"$gte": today}, "source": {"$ne": "calendar"}},
        ).sort("date", 1)
    ]
    for r in rows:
        r["id"] = r.pop("_id")
    return rows


@router.post("/blocks")
async def create_block(payload: BlockIn, user=Depends(verify_token)):
    if _minutes(payload.end_time) <= _minutes(payload.start_time):
        raise HTTPException(status_code=400, detail="The end time must be after the start time")
    doc = {
        "_id": str(uuid.uuid4()),
        "provider_user_id": user["user_id"],
        "date": payload.date,
        "start_time": payload.start_time,
        "end_time": payload.end_time,
        "note": payload.note.strip(),
        "created_at": datetime.now(UTC).isoformat(),
    }
    await db.marketplace_blocks.insert_one(doc)
    doc["id"] = doc.pop("_id")
    return doc


@router.delete("/blocks/{block_id}")
async def delete_block(block_id: str, user=Depends(verify_token)):
    """Freeing time back up is a one-click undo, deliberately.

    An owner who blocked the wrong day should not have to think about
    it, and nothing depends on a block having existed.
    """
    res = await db.marketplace_blocks.delete_one(
        {"_id": block_id, "provider_user_id": user["user_id"]},
    )
    if not res.deleted_count:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


@router.get("/gigs/{gig_id}/taken-slots")
async def taken_slots(gig_id: str):
    """Which times are already held, so the picker can leave them out.

    Public and unauthenticated on purpose: the slot grid is public, and
    which times are gone is not private information — it is the same
    thing a caller learns by asking "are you free Tuesday at three?".
    No customer names, no booking ids, nothing but times.

    The picker is built in the browser from weekly_availability, which is
    why this exists at all: the front end had no way to know a slot was
    spoken for, so it offered every one of them to everybody.
    """
    gig = await db.marketplace_gigs.find_one(
        {"_id": gig_id}, {"_id": 1, "slot_duration_minutes": 1, "provider_user_id": 1, "team": 1},
    )
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")

    # Returned as start times on the gig's own grid rather than raw
    # ranges, because that is what the picker compares against — doing
    # the arithmetic here keeps one implementation of it.
    step = int(gig.get("slot_duration_minutes") or 30)

    def grid(spans: dict[str, list[tuple[int, int]]]) -> dict[str, list[str]]:
        out: dict[str, list[str]] = {}
        for day, ranges in spans.items():
            blocked = set()
            for start, end in ranges:
                # Every grid slot the booking touches, not just the one it
                # starts on: a 90-minute service booked at 10:00 must take
                # 10:30 and 11:00 with it.
                t = (start // step) * step
                while t < end:
                    blocked.add(f"{t // 60:02d}:{t % 60:02d}")
                    t += step
            out[day] = sorted(blocked)
        return out

    team = gig.get("team") or []
    if not team:
        return grid(await _busy_spans(gig_id, gig.get("provider_user_id")))
    # With a team (TeamMember): each person's own taken times under
    # "_staff", and at the top level only the times taken for EVERYONE,
    # which is what "anyone free" and an older page compare against.
    per = {m["id"]: grid(await _busy_spans(gig_id, gig.get("provider_user_id"), None, m["id"])) for m in team}
    days = set().union(*[set(g) for g in per.values()]) if per else set()
    out: dict[str, Any] = {}
    for day in days:
        sets = [set(per[sid].get(day, [])) for sid in per]
        out[day] = sorted(set.intersection(*sets)) if sets else []
    out["_staff"] = per
    return out


async def gig_whatsapp_number(gig: dict) -> str:
    """The number a listing's WhatsApp goes to, or "". Same precedence as
    the detail payload: the listing's own, then the provider record, then
    the account. Shared by the redirect below and by the order and booking
    pages, which only ever learn WHETHER there is one, never the number."""
    provider_user_id = gig.get("provider_user_id")
    number = (gig.get("whatsapp") or "").strip()
    if not number:
        prov = await db.marketplace_providers.find_one({"user_id": provider_user_id})
        number = ((prov or {}).get("whatsapp") or "").strip()
    if not number:
        user = await db.users.find_one({"_id": provider_user_id}) \
            or await db.users.find_one({"id": provider_user_id})
        number = user_whatsapp(user)
    return number if build_whatsapp_link(number, "") else ""


@router.get("/gigs/{gig_id}/contact")
async def contact_gig_on_whatsapp(
    gig_id: str,
    request: Request,
    text: str = Query("", max_length=1000),
    after: Optional[str] = Query(None, pattern="^(order|booking)$"),
) -> RedirectResponse:
    """Count a WhatsApp lead, then hand the visitor to WhatsApp.

    Provider subscriptions are the paid side of the marketplace, and until
    now a WhatsApp inquiry left no trace at all — the deep link went straight
    from the browser to ``wa.me``. Nothing could tell a provider (or us) how
    many leads a gig produced, which makes the subscription impossible to
    justify with numbers. This is the measurement point that the provider
    analytics dashboard will read from.

    Deliberately a redirect rather than a POST-then-open: a popup blocker
    kills a window opened after an await, and a failed beacon would silently
    lose the lead. The browser navigates here and we bounce it onward, so the
    click and the measurement are the same action.

    **Logging never blocks the lead.** Every failure path still redirects —
    a broken analytics write must not cost a provider a customer.

    The ``wa.me`` URL is built server-side from the stored number rather than
    accepted from the caller; taking a client-supplied destination would make
    this an open redirect.
    """
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")

    provider_user_id = gig.get("provider_user_id")
    number = await gig_whatsapp_number(gig)

    target = build_whatsapp_link(number, text)
    # Right after an order or booking on a phone: the app itself, not its web
    # page. Only then, because the site's other buttons are direct taps,
    # which wa.me handles, and wa.me still works on a phone without the app.
    if target and after and re.search(r"iPhone|iPod|Android", request.headers.get("user-agent") or ""):
        target = build_whatsapp_app_link(number, text)
    if not target:
        # No dialable number. Send them back to the gig rather than showing a
        # raw API error — the in-platform inquiry flow is on that page.
        frontend = os.environ.get("FRONTEND_URL", "https://myisraelrental.com").rstrip("/")
        return RedirectResponse(f"{frontend}/services/gig/{gig_id}", status_code=302)

    lead_id = str(uuid.uuid4())
    # a bot or a repeat tap within 10 minutes is not a new lead: not counted, and the owner is not told twice.
    # The check is logging too, so a failed lookup still hands the customer to WhatsApp (counted, as before it existed)
    try:
        skip = await view_tracking.skip_whatsapp_click(request, {"gig_id": gig_id})
    except Exception:  # noqa: BLE001 — the lead matters more than the metric
        logger.exception("repeat-tap check failed for gig %s", gig_id)
        skip = False
    if skip:
        return RedirectResponse(target, status_code=302)
    try:
        await db.lead_events.insert_one({
            "_id": lead_id,
            "type": "whatsapp_click",
            "gig_id": gig_id,
            "provider_id": provider_user_id,
            "created_at": datetime.now(UTC).isoformat(),
            # Coarse only — enough to tell apart "found us on Google" from
            # "clicked through from a listing", with no new PII. The full
            # user-agent and IP are deliberately not stored.
            "referrer_host": _referrer_host(request.headers.get("referer")),
            # Set when the tap came from an order or booking confirmation.
            # Those are not leaks: the order is already on the site. Without
            # this mark they would count against the very change that
            # produced them (the 68-taps-to-2-orders measure, 21 Oct 2026).
            **({"after": after} if after else {}),
        })
    except Exception:  # noqa: BLE001 — the lead matters more than the metric
        logger.exception("lead_events insert failed for gig %s", gig_id)
    # "When a customer taps to message me, notify me" (automations.py).
    from routes.marketplace.automations import fire_in_background
    fire_in_background("lead.received", {"gig": gig, "lead_id": lead_id})

    return RedirectResponse(target, status_code=302)


def _referrer_host(referer: Optional[str]) -> str:
    """Host portion of a Referer header, or '' — never the full URL.

    Query strings on our own pages carry filter state (and on the rentals
    side, sometimes a searched address), so only the host is kept.
    """
    if not referer:
        return ""
    try:
        return (urlparse(referer).hostname or "")[:100]
    except Exception:  # noqa: BLE001
        return ""


@router.get("/gigs/{gig_id}/reviews")
async def list_reviews(gig_id: str):
    """Public list of reviews for one gig. Attaches a lightweight
    reviewer snapshot (name) so the UI can render '★ 5.0 — from Sarah'
    without a second round-trip per row."""
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    cursor = db.marketplace_reviews.find({"gig_id": gig_id}).sort("created_at", -1)
    reviews = []
    async for r in cursor:
        client = await db.users.find_one({"_id": r["client_user_id"]}) \
            or await db.users.find_one({"id": r["client_user_id"]})
        reviews.append({
            "id": r["_id"],
            "gig_id": r["gig_id"],
            "client_user_id": r["client_user_id"],
            "client_name": (client or {}).get("name", "Client"),
            "rating": r["rating"],
            "comment": r.get("comment", ""),
            "created_at": r.get("created_at"),
            "updated_at": r.get("updated_at"),
        })
    agg = await _rating_aggregate(gig_id)
    return {"reviews": reviews, **agg}



@router.post("/gigs/{gig_id}/reviews")
async def upsert_review(gig_id: str, payload: ReviewIn, user=Depends(verify_token)):
    """Create or update the caller's review for a gig. Providers can't
    review their own gigs. One review per user per gig — a second POST
    updates the existing row (upsert semantics)."""
    gig = await db.marketplace_gigs.find_one({"_id": gig_id})
    if not gig:
        raise HTTPException(status_code=404, detail="Gig not found")
    if gig["provider_user_id"] == user["user_id"]:
        raise HTTPException(status_code=400, detail="You cannot review your own gig")
    from utils.reviews import native_enabled
    if native_enabled():
        # Verified reviews are on: reviews come from completed bookings
        # only (routes/reviews.py), never from anyone who is signed in.
        raise HTTPException(status_code=410, detail="Reviews now come from completed bookings")
    now = datetime.now(UTC).isoformat()
    existing = await db.marketplace_reviews.find_one({"gig_id": gig_id, "client_user_id": user["user_id"]})
    if existing:
        await db.marketplace_reviews.update_one(
            {"_id": existing["_id"]},
            {"$set": {"rating": payload.rating, "comment": payload.comment, "updated_at": now}},
        )
        review_id = existing["_id"]
    else:
        review_id = str(uuid.uuid4())
        await db.marketplace_reviews.insert_one({
            "_id": review_id,
            "gig_id": gig_id,
            "provider_user_id": gig["provider_user_id"],
            "client_user_id": user["user_id"],
            "rating": payload.rating,
            "comment": payload.comment,
            "created_at": now,
            "updated_at": now,
        })
    return {"ok": True, "review_id": review_id}



@router.delete("/gigs/{gig_id}/reviews/mine")
async def delete_my_review(gig_id: str, user=Depends(verify_token)):
    """Let the caller withdraw their review."""
    res = await db.marketplace_reviews.delete_one(
        {"gig_id": gig_id, "client_user_id": user["user_id"]},
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="No review to delete")
    return {"ok": True}
