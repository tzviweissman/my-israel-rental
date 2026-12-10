"""FastAPI app entry-point — slim assembler.

All endpoints live in ``/app/backend/routes/`` split by domain.
This file owns:
  * FastAPI app + CORS + static /api/uploads mount
  * Logging setup
  * Startup / shutdown hooks (iCal background sync + contract-template bootstrap)
  * Aggregating every domain router under the /api prefix
"""
import asyncio
import logging
import os
from datetime import datetime, timezone
from pathlib import Path

UTC = timezone.utc

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# Import the shared db + constants first so side-effects (connection, dir creation) run once
# Domain routers — order doesn't matter (all share the /api prefix)
from routes import (  # noqa: E402
    admin,
    admin_area_aliases,
    admin_import,
    admin_smart_lists,
    auth,
    availability_reminders,
    bookings,
    bulk_upload,
    chat,
    contracts,
    geocode,
    guest_messages,
    home_tiles,
    seo,
    whatsapp_webhook,
    ical,
    marketplace,
    misc,
    notifications,
    onboarding,
    payments,
    properties,
    restaurants,
    reviews,
    saved_searches,
    short_links,
    site_visits,
    tours_3d,
    smart_pricing,
    subleases,
    weekly_insights,
)
from routes.deps import UPLOAD_DIR, client, db  # noqa: E402  (import after load_dotenv on purpose)
from utils.contract_template import ensure_templates as ensure_contract_templates  # noqa: E402
from utils.flyer_check import reads_both_languages  # noqa: E402
from utils.helpers import sync_all_ical_feeds  # noqa: E402
from utils.mention_email import mention_email_loop  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("server")
# httpx logs every request's full URL at INFO, and iCal feed URLs carry the
# calendar's private access token: 8 of them sat in the Railway logs on
# 7 Oct 2026. Warnings and errors still show; request lines do not.
logging.getLogger("httpx").setLevel(logging.WARNING)

app = FastAPI()
api_router = APIRouter(prefix="/api")


from fastapi.exception_handlers import request_validation_exception_handler  # noqa: E402
from fastapi.exceptions import RequestValidationError  # noqa: E402


@app.exception_handler(RequestValidationError)
async def _log_refused_fields(request, exc):
    """Which field a request was refused for (names only, never what was
    typed). A salon's Publish was refused 14 times on 25 Oct 2026 and the
    log said only "422". The answer itself is FastAPI's usual one."""
    logger.warning("[422] %s %s %s", request.method, request.url.path,
                   ["{}: {}".format(".".join(str(x) for x in e.get("loc", ())), e.get("type")) for e in exc.errors()][:6])
    return await request_validation_exception_handler(request, exc)

for mod in (
    auth,
    properties,
    bulk_upload,
    bookings,
    subleases,
    contracts,
    chat,
    notifications,
    admin,
    admin_area_aliases,
    admin_import,
    admin_smart_lists,
    saved_searches,
    smart_pricing,
    availability_reminders,
    guest_messages,
    ical,
    marketplace,
    misc,
    onboarding,
    payments,
    geocode,
    short_links,
    site_visits,
    tours_3d,
    weekly_insights,
    reviews,
    restaurants,
    home_tiles,
    seo,
    whatsapp_webhook,
):
    api_router.include_router(mod.router)

def _config_ok(name: str) -> bool:
    """Is this env var set to something that actually resolved?

    An unresolved Railway reference arrives as the literal
    "${{Service.VAR}}", which is truthy and completely useless. Checking
    for the marker turns a silent misconfiguration into a visible one.
    """
    value = (os.environ.get(name) or "").strip()
    return bool(value) and "${{" not in value


@app.get("/api/health")
async def health() -> dict:
    """Liveness + dependency probe used by the platform health check.

    Deliberately cheap and unauthenticated: it reports whether the process is
    up and whether Mongo actually answers, so a deploy that boots but can't
    reach the database is reported as unhealthy instead of silently serving
    errors. Exposes no data beyond booleans.
    """
    db_ok = False
    try:
        await client.admin.command("ping")
        db_ok = True
    except Exception as e:  # noqa: BLE001
        logger.warning(f"health check: mongo ping failed: {e}")
    return {
        "status": "ok" if db_ok else "degraded",
        "database": db_ok,
        # `configured` is not the same as `present`. Railway variable
        # references (`${{Some Service.VAR}}`) that fail to resolve are
        # stored as the LITERAL string, so a truthy check reports a
        # healthy Cloudinary while every upload 401s — the exact silent
        # config failure the rest of this file's deploy notes are about.
        # Still booleans only: no value, resolved or not, is ever echoed.
        "cloudinary": _config_ok("CLOUDINARY_CLOUD_NAME") and _config_ok("CLOUDINARY_API_SECRET"),
        # Photo recognition and contract OCR. False means every picture is
        # "unknown" and page effects that need photos never appear.
        "ocr": reads_both_languages(),
    }


app.include_router(api_router)
app.mount("/api/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

_DEFAULT_CORS = (
    "https://myisraelrental.com,"
    "https://www.myisraelrental.com,"
    "http://localhost:3000"
)
_raw_origins = os.environ.get("CORS_ORIGINS", _DEFAULT_CORS)
# Tolerate trailing slashes, accidental whitespace, and empty entries —
# easy to introduce when editing the env via a control panel.
_cors_origins = [o.strip().rstrip("/") for o in _raw_origins.split(",") if o.strip()]
_DEV_PORTS = (3210, 4500, 4501, 4502)
# Any *.preview.emergentagent.com preview URL, so those always work even if
# the env var does not list the specific run.
_origin_regex = r"https://.*\.preview\.emergentagent\.com"

# The scroll-craft demo pages (scrollcraft/builds/*) are served on their own
# local ports and call this API directly. Allowed only where DEV_AUTOLOGIN
# is on, which is never Railway (see routes/auth.py).
if os.environ.get("DEV_AUTOLOGIN", "") == "1":
    _cors_origins += [f"http://localhost:{p}" for p in _DEV_PORTS]
    # ...and the same ports on a PRIVATE-NETWORK address, so the site can be
    # opened from a phone on the same Wi-Fi. Without this the dev server hands
    # the phone a page whose every API call the browser then blocks, which
    # looks like an empty site rather than a CORS refusal.
    #
    # Dev-only by construction: this whole branch is behind DEV_AUTOLOGIN,
    # which is never set on Railway, and the ranges below are RFC 1918 only —
    # 10/8, 192.168/16 and 172.16/12 — so it can never admit a public origin.
    _private_host = (
        r"10\.\d{1,3}\.\d{1,3}\.\d{1,3}"
        r"|192\.168\.\d{1,3}\.\d{1,3}"
        r"|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}"
    )
    _origin_regex += rf"|http://(?:{_private_host}):(?:{'|'.join(str(p) for p in _DEV_PORTS)})"
    # Any port on this machine, so several sessions can each run their own
    # local frontend (3000, 3211, 3219...) against the one dev API.
    _origin_regex += r"|http://localhost:\d{2,5}"

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=_cors_origins,
    allow_origin_regex=_origin_regex,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition", "X-Build-Id"],
)

# Compress every JSON response ≥500 bytes so property lists, gig feeds,
# and other large payloads don't ship uncompressed. The 500-byte floor
# avoids the tiny overhead of gzipping already-small responses (e.g.
# a plain {"ok": true}) while still catching everything the client
# would actually benefit from. Uses Accept-Encoding negotiation so
# clients that don't want gzip (rare) still get plain JSON.
app.add_middleware(GZipMiddleware, minimum_size=500)


# Stable build-id stamp for the lifetime of THIS backend process. The
# frontend reads the first X-Build-Id header it sees on a session as the
# expected baseline; if subsequent responses carry a different value
# (because the backend got redeployed and the worker swapped under
# them), it pops the "newer version of the site is available" toast.
# We use the process startup ISO timestamp because we don't have a
# commit SHA readily available in this env — any monotonic value works.
BACKEND_BUILD_ID = datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")


@app.middleware("http")
async def stamp_build_id(request, call_next):
    response = await call_next(request)
    response.headers["X-Build-Id"] = BACKEND_BUILD_ID
    # SEC hardening: security headers on every response so intermediary
    # scrubbers, browsers, and search-engines get consistent guidance.
    # We intentionally keep CSP off (SPA loads Cloudinary + PayPal +
    # Stripe iframes; enforcing here would break the app until it's
    # audited end-to-end). Everything else is safe to apply globally.
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
    # HSTS: only send on HTTPS responses. FastAPI/Starlette exposes the
    # scheme via `request.url.scheme`. 6-month max-age keeps browsers
    # locked to HTTPS well past the next deploy cycle.
    if request.url.scheme == "https":
        response.headers.setdefault(
            "Strict-Transport-Security",
            "max-age=15552000; includeSubDomains",
        )
    return response


@app.on_event("startup")
async def startup_tasks() -> None:
    """Kick off the iCal background sync and make sure the blank-contract
    PDF templates exist on disk."""
    # Loud check on the Postmark token — historically we've had prod
    # deploys where POSTMARK_SERVER_TOKEN was missing and every email
    # silently failed for days before anyone noticed. Log at CRITICAL so
    # the deployer sees it in the container boot log and can fix it
    # before the pipeline goes stale.
    import logging as _log
    import os as _os
    _startup_log = _log.getLogger(__name__)
    if not _os.environ.get("POSTMARK_SERVER_TOKEN"):
        _startup_log.critical(
            "POSTMARK_SERVER_TOKEN is not set - outbound email will be "
            "SKIPPED on this instance. GET /api/admin/email-health will "
            "return postmark_token_present=false. Set the env var and "
            "restart before assuming email works."
        )
    # One booking per slot, guaranteed by the database rather than only
    # by the check in book_gig (spec S0). Awaited, not spawned: it is a
    # single index creation, and a request that lands before it exists
    # would fall back to the racy path.
    from routes.marketplace.gigs import booking_hold_sweep_loop, ensure_booking_indexes
    await ensure_booking_indexes()
    from routes.marketplace.orders import ensure_order_indexes
    await ensure_order_indexes()
    # "Repeat every week" standing orders, made daily without anyone opening the board.
    from routes.marketplace.orders import standing_orders_daily_loop
    asyncio.create_task(standing_orders_daily_loop())
    # Restaurant map pins: Google's 30-day limit on stored coordinates.
    from routes.restaurants import restaurant_locations_daily_loop
    asyncio.create_task(restaurant_locations_daily_loop())

    asyncio.create_task(sync_all_ical_feeds())
    asyncio.create_task(mention_email_loop())
    # Daily Smart Pricing refresh — sleeps until 03:00 UTC, then loops.
    # Cheap (only runs against properties with smart_pricing.enabled=true).
    asyncio.create_task(smart_pricing.smart_pricing_daily_loop())
    # Weekly Pricing Insights digest — every Sunday 07:00 UTC. No-op for
    # owners without smart_pricing-enabled vacation listings.
    asyncio.create_task(smart_pricing.pricing_insights_weekly_loop())
    # Availability-expiry reminders — daily at 06:00 UTC. Nudges hosts
    # whose available_to is rolling past in the next 4-6 days.
    asyncio.create_task(availability_reminders.availability_reminders_daily_loop())
    # "How your listings did" - Mondays 09:00 Israel, one email per person,
    # none in a week with no activity. See routes/weekly_insights.py.
    asyncio.create_task(weekly_insights.weekly_insights_loop())
    # Verified reviews (routes/reviews.py): the review-request emails and
    # the Google sync. Both idle while their flag is off.
    asyncio.create_task(reviews.review_requests_daily_loop())
    asyncio.create_task(reviews.google_reviews_daily_loop())
    # Every 15 minutes, not daily: a 24h booking hold with a halfway nudge
    # needs finer resolution than one wake-up a day. Availability itself does
    # not depend on this loop — lapsed holds stop occupying their slot on
    # read (see _live_hold_query) — so a missed tick delays the notification,
    # never the release.
    asyncio.create_task(booking_hold_sweep_loop())
    # Scheduled automations ("every Sunday 08:00, reorder from my
    # supplier") - once a minute, compare-and-swap on the next time so two
    # replicas cannot both fire. See routes/marketplace/automations.py.
    from routes.marketplace.automations import schedule_loop
    asyncio.create_task(schedule_loop())
    # Automatic messages to members: welcome, renewal, class reminders,
    # "we haven't seen you" (routes/marketplace/member_messages.py).
    from routes.marketplace.member_messages import member_messages_loop
    asyncio.create_task(member_messages_loop())
    # Appointment reminders to customers (appointment_reminders.py).
    from routes.marketplace.appointment_reminders import appointment_reminders_loop
    asyncio.create_task(appointment_reminders_loop())
    # The day's orders, to the business, that morning (order_day_reminders.py).
    from routes.marketplace.order_day_reminders import order_day_reminders_loop
    asyncio.create_task(order_day_reminders_loop())
    # "Time to book again" (appointment_extras.py).
    from routes.marketplace.appointment_extras import rebook_loop
    asyncio.create_task(rebook_loop())
    # "Remind me next year" for an occasion (occasion_reminders.py).
    from routes.marketplace.occasion_reminders import occasion_reminders_loop
    asyncio.create_task(occasion_reminders_loop())
    # "Your web address expires soon" to owners (custom_domains.py).
    from routes.marketplace.custom_domains import renewal_reminders_loop
    asyncio.create_task(renewal_reminders_loop())
    # Day-before reminders for tours and workshops (sessions.py).
    from routes.marketplace.sessions import session_reminders_loop
    asyncio.create_task(session_reminders_loop())
    # Automatic messages to guests of a stay (routes/guest_messages.py).
    from routes.guest_messages import guest_messages_loop
    asyncio.create_task(guest_messages_loop())
    # "How did we do?" the day after a visit (marketplace/feedback.py).
    from routes.marketplace.feedback import feedback_loop
    asyncio.create_task(feedback_loop())
    # One reminder about a basket left on an order form (basket_reminders.py).
    # Contracts still only on this disk go to private Cloudinary, so the
    # volume can be removed (utils/contract_files). Railway only: a local run
    # would upload test files into the real account.
    if os.environ.get("RAILWAY_ENVIRONMENT_NAME"):
        from utils.contract_files import mirror_local_contracts
        asyncio.create_task(mirror_local_contracts())
        # The ad cut-out model (utils/cutout.py): the disk is wiped at every
        # deploy, so fetch it now in the background rather than make the
        # first owner who presses "Generate ads" wait for it.
        from utils.cutout import prefetch_model
        asyncio.create_task(asyncio.to_thread(prefetch_model))
    # Busy times from owners' own calendars (calendar_sync.py).
    from routes.marketplace import calendar_sync
    await calendar_sync.ensure_indexes()
    asyncio.create_task(calendar_sync.calendar_sync_loop())
    # Tells Bing and the IndexNow engines when an upgraded page changes.
    asyncio.create_task(seo.indexnow_loop())
    from routes.marketplace.basket_reminders import basket_reminder_loop
    asyncio.create_task(basket_reminder_loop())
    # One "finish your page" email to a business that stopped signing up (signup_drafts.py).
    from routes.marketplace.signup_drafts import signup_draft_loop
    asyncio.create_task(signup_draft_loop())
    # "Your ad for X is ready", once a week per business (weekly_ads.py).
    from routes.marketplace.weekly_ads import weekly_ad_loop
    asyncio.create_task(weekly_ad_loop())
    # "We got your message" when a business has not answered (away_reply.py).
    from routes.marketplace.away_reply import away_reply_loop
    asyncio.create_task(away_reply_loop())
    # "A customer is waiting for your answer", with drafted replies (lead_nudge.py).
    from routes.marketplace.lead_nudge import lead_nudge_loop
    asyncio.create_task(lead_nudge_loop())
    # "Tell me when it's back" (restock.py) and the birthday treat (birthdays.py).
    from routes.marketplace.restock import restock_loop
    asyncio.create_task(restock_loop())
    from routes.marketplace.birthdays import birthday_loop
    asyncio.create_task(birthday_loop())
    # Requests board lifecycle — daily at 05:00 UTC. Flips open->expired
    # once a request's 30 days are up. A soft flip, not a TTL index, so
    # the seeker can still renew it. See the single-replica note in
    # routes/marketplace/requests.py.
    from routes.marketplace.requests import (
        requests_digest_daily_loop,
        requests_lifecycle_daily_loop,
    )
    asyncio.create_task(requests_lifecycle_daily_loop())
    # "Someone is looking for what you offer" — the daily matching email
    # to owners and providers. Separate loop from the lifecycle one so a
    # crash in either cannot silence the other.
    asyncio.create_task(requests_digest_daily_loop())
    # L2 — the JOBS digest, which two places in the UI have been promising
    # and nothing has ever sent. Its endpoint existed and was admin-only;
    # a provider who saved a search and heard nothing had every reason to
    # conclude the board was empty. Same 09:00 UTC hour as the requests
    # digest, and its own task for the same reason: a crash in one must
    # not silence the other.
    from routes.marketplace.jobs import jobs_digest_daily_loop
    asyncio.create_task(jobs_digest_daily_loop())
    # Auto-dedupe loop — every 30 minutes, silently merge property groups
    # where every user-visible field is identical. Re-attaches chats /
    # bookings / likes / photos to the surviving twin before deleting
    # the losers, so bookmarked URLs and inbox conversations survive.
    from routes.admin import run_duplicate_auto_cleanup

    async def duplicate_auto_cleanup_loop() -> None:
        # Small initial delay so startup completes cleanly (and gives
        # the DB indexes above time to finish building) before we run
        # the first pass.
        await asyncio.sleep(120)
        while True:
            try:
                await run_duplicate_auto_cleanup(logger_prefix="dedupe-loop")
            except Exception as e:  # noqa: BLE001
                logger.warning("duplicate_auto_cleanup_loop iteration failed: %s", e)
            await asyncio.sleep(1800)  # 30 minutes

    asyncio.create_task(duplicate_auto_cleanup_loop())

    # Auto owner-nudge loop — every 30 min, email owners whose renter
    # inbound message has been unanswered for 12h+. Reuses the same
    # `chat_nudges` throttle collection as the admin-manual nudge so
    # neither surface double-emails owners.
    from routes.admin import run_auto_owner_nudge_pass, AUTO_NUDGE_LOOP_INTERVAL_SEC

    async def auto_owner_nudge_loop() -> None:
        await asyncio.sleep(180)  # Wait for indexes + templates.
        while True:
            try:
                await run_auto_owner_nudge_pass(logger_prefix="auto-nudge-loop")
            except Exception as e:  # noqa: BLE001
                logger.warning("auto_owner_nudge_loop iteration failed: %s", e)
            await asyncio.sleep(AUTO_NUDGE_LOOP_INTERVAL_SEC)

    asyncio.create_task(auto_owner_nudge_loop())

    # One-shot backfill: geocode any published gig that doesn't yet
    # carry per-gig (lat, lng). Sleeps a bit so startup indexes finish
    # first, then trickles through Nominatim at ~1 req/sec — the ToS
    # cap. Since this only runs against gigs missing coords, it becomes
    # a no-op after the first pass. Wrapped so exceptions don't kill
    # unrelated startup tasks.
    async def backfill_gig_geocoding() -> None:
        await asyncio.sleep(60)
        try:
            from utils.geocode import geocode_gig_area_bg
            cursor = db.marketplace_gigs.find(
                {
                    "status": "published",
                    "area": {"$exists": True, "$ne": ""},
                    "$or": [
                        {"lat": {"$exists": False}},
                        {"lat": None},
                    ],
                    "geocode_miss": {"$ne": True},  # skip previously-tried misses
                },
                {"_id": 1, "area": 1},
            )
            count = 0
            async for row in cursor:
                await geocode_gig_area_bg(row["_id"], row.get("area") or "")
                count += 1
            if count:
                logger.info("Gig geocode backfill processed %d gigs", count)
        except Exception as e:  # noqa: BLE001
            logger.warning("gig geocode backfill failed (non-fatal): %s", e)

    asyncio.create_task(backfill_gig_geocoding())

    # One-shot backfill for properties: pin every active listing to a
    # street-level lat/lng so the Stays map view works immediately —
    # not just for freshly-listed inventory. Same Nominatim 1 rps
    # trickle as the gig backfill; wraps around asynchronously so
    # unrelated startup steps don't get blocked if OSM is slow.
    async def backfill_property_geocoding() -> None:
        await asyncio.sleep(90)  # Land after gig backfill so we don't stampede Nominatim.
        try:
            from utils.geocode import geocode_property_bg
            cursor = db.properties.find(
                {
                    "status": "active",
                    "$or": [
                        {"lat": {"$exists": False}},
                        {"lat": None},
                    ],
                    "geocode_miss": {"$ne": True},
                },
                {"id": 1, "address": 1, "area": 1, "_id": 0},
            )
            count = 0
            async for row in cursor:
                await geocode_property_bg(
                    row["id"], row.get("address"), row.get("area"),
                )
                count += 1
            if count:
                logger.info("Property geocode backfill processed %d listings", count)
        except Exception as e:  # noqa: BLE001
            logger.warning("property geocode backfill failed (non-fatal): %s", e)

    asyncio.create_task(backfill_property_geocoding())
    try:
        ensure_contract_templates(ROOT_DIR / "uploads")
        logger.info("Contract templates ready")
    except Exception as e:
        logger.warning(f"Contract template generation failed (non-fatal): {e}")
    # Ensure PayPal webhook event idempotency index
    try:
        await db.paypal_webhook_events.create_index("id", unique=True)
    except Exception as e:  # noqa: BLE001
        logger.warning(f"paypal_webhook_events index creation failed (non-fatal): {e}")

    # Hot-path indexes. Without these every public listings query and
    # owner-dashboard fetch does a full collection scan — fine at 8
    # properties, painful at 100+. `background=True` so a long-running
    # build never blocks startup on a large prod collection.
    try:
        await db.properties.create_index([("rental_type", 1), ("status", 1)], background=True)
        await db.properties.create_index("owner_id", background=True)
        await db.properties.create_index("area", background=True)
        await db.properties.create_index("id", unique=True, background=True)
        await db.properties.create_index("created_at", background=True)
        # Requests board. The board query is always status+type, the
        # dashboard is always poster_user_id, and the daily expiry pass
        # scans status+expires_at.
        await db.requests.create_index([("status", 1), ("request_type", 1), ("created_at", -1)], background=True)
        await db.requests.create_index("poster_user_id", background=True)
        await db.requests.create_index([("status", 1), ("expires_at", 1)], background=True)
        await db.requests.create_index("category", background=True)
        # Spec 2.3 — the fields search now actually reads.
        #
        # area_id is the important one: every area query resolves to an id
        # and matches on it, so without this the board does a collection
        # scan on the most common filter there is.
        await db.requests.create_index("area_id", background=True)
        # The translated sides. Regex queries only use an index when the
        # pattern is left-anchored, and ours are not — these earn their
        # keep on the equality/sort paths and on covered counts rather than
        # on the substring match itself, which is worth stating so the next
        # person does not assume the search is index-served.
        await db.requests.create_index("title_en", background=True)
        await db.requests.create_index("description_en", background=True)
        await db.requests.create_index("source_lang", background=True)
        await db.marketplace_gigs.create_index("area_id", background=True)
        await db.marketplace_gigs.create_index("title_en", background=True)
        await db.marketplace_gigs.create_index("source_lang", background=True)
        await db.bookings.create_index([("property_id", 1), ("status", 1)], background=True)
        await db.bookings.create_index([("start_date", 1), ("end_date", 1)], background=True)
        await db.external_bookings.create_index([("start_date", 1), ("end_date", 1)], background=True)
        await db.admin_blocks.create_index("property_id", background=True)
        await db.users.create_index("email", unique=True, background=True)
        # One account per email whatever the capitals: "Name@x" and "name@x"
        # are the same address. Capital-letter emails made second accounts for
        # two businesses (27 Oct 2026). Its own try, so a conflict here cannot
        # stop the indexes after it.
        try:
            await db.users.create_index(
                "email", name="email_ci_unique", unique=True, background=True,
                collation={"locale": "en", "strength": 2},
            )
        except Exception as e:  # noqa: BLE001
            logger.warning(f"email_ci_unique index not created: {e}")
        await db.users.create_index("id", unique=True, background=True)
        await db.messages.create_index([("property_id", 1), ("created_at", -1)], background=True)
        # `GET /chat/conversations` filters `$or: [{sender_id}, {receiver_id}]`
        # and sorts by created_at. Navigation.js polls it every 20s for every
        # signed-in user, so without these it's a full collection scan plus an
        # in-memory sort on every poll. Compound with created_at so Mongo can
        # satisfy both branches of the $or and the sort from the index.
        await db.messages.create_index([("sender_id", 1), ("created_at", -1)], background=True)
        await db.messages.create_index([("receiver_id", 1), ("created_at", -1)], background=True)
        # Notifications are polled every 30s per signed-in user and the
        # collection had no indexes at all.
        await db.notifications.create_index([("user_id", 1), ("created_at", -1)], background=True)
        await db.liked_properties.create_index([("user_id", 1), ("property_id", 1)], background=True)
        # Smart Pricing — composite key for per-property daily overrides, and
        # a time index on the view events so 14-day demand queries don't scan.
        await db.nightly_price_overrides.create_index(
            [("property_id", 1), ("date", 1)], unique=True, background=True,
        )
        await db.property_view_events.create_index("at", background=True)
        await db.property_view_events.create_index("property_id", background=True)
        # Provider lead attribution: the analytics dashboard reads these by
        # gig and by provider over a date window, so index both with the
        # timestamp trailing.
        await db.lead_events.create_index([("gig_id", 1), ("created_at", -1)], background=True)
        await db.lead_events.create_index(
            [("provider_id", 1), ("created_at", -1)], background=True,
        )
        # Marketplace view events (L2) — read by owner over a window, and by
        # entity. NOTE the timestamp here is a real datetime, unlike
        # lead_events' ISO string: see utils/view_tracking for why, and use
        # datetime cutoffs when querying it.
        from utils.view_tracking import ensure_view_indexes
        await ensure_view_indexes()
        # UNIQUE, not merely indexed. A short link is printed on signs and
        # flyers: two businesses sharing a slug would send one owner's
        # customers to the other's page, permanently and unfixably, since
        # the printed copies cannot be recalled. _new_slug() already checks
        # for a collision before using one, but that check and the insert
        # are two operations — two simultaneous mints could pass both. This
        # makes the database refuse the second one outright.
        await db.short_links.create_index("slug", unique=True, background=True)
        await db.short_links.create_index("aliases", unique=True, sparse=True, background=True)
        await db.short_links.create_index(
            [("target_type", 1), ("target_id", 1)], background=True,
        )
        # Same reasoning, one step further: a business slug is about to be
        # a HOSTNAME (<slug>.myisraelrental.com). unique_slug() checks for
        # a taken name before choosing one, but check and insert are two
        # operations, and two "Cohen Movers" registering in the same second
        # could both pass the check. Without this the second insert would
        # succeed and two businesses would answer at one address; with it
        # the database refuses, and utils/businesses turns that refusal
        # into a retry. (17 Sep audit.)
        await db.businesses.create_index("slug", unique=True, background=True)
        from routes.site_visits import ensure_site_visit_indexes
        await ensure_site_visit_indexes()
        from routes.marketplace.connections import ensure_connection_indexes
        await ensure_connection_indexes()
        from routes.marketplace.automations import ensure_automation_indexes
        await ensure_automation_indexes()
        from routes.marketplace.dropship import ensure_dropship_indexes
        await ensure_dropship_indexes()
        from routes.marketplace.memberships import ensure_membership_indexes
        await ensure_membership_indexes()
        from routes.marketplace.customer_messages import ensure_message_indexes
        await ensure_message_indexes()
        from routes.marketplace.payment_requests import ensure_payment_request_indexes
        await ensure_payment_request_indexes()
        from routes.marketplace.leads import ensure_lead_indexes
        await ensure_lead_indexes()
        from routes.marketplace.away_reply import ensure_away_indexes
        await ensure_away_indexes()
        from routes.marketplace.email_inbox import ensure_inbox_indexes
        await ensure_inbox_indexes()
        from routes.marketplace.lead_nudge import ensure_nudge_indexes
        await ensure_nudge_indexes()
        from routes.marketplace.discounts import ensure_discount_indexes
        await ensure_discount_indexes()
        from routes.marketplace.referrals import ensure_referral_indexes
        await ensure_referral_indexes()
        from routes.marketplace.custom_domains import ensure_domain_indexes
        await ensure_domain_indexes()
        from routes.marketplace.appointment_reminders import ensure_appointment_reminder_indexes
        await ensure_appointment_reminder_indexes()
        from routes.marketplace.order_texts import ensure_sms_indexes
        await ensure_sms_indexes()
        from routes.marketplace.order_emails import ensure_email_indexes
        await ensure_email_indexes()
        from routes.marketplace.appointment_extras import ensure_waitlist_indexes
        await ensure_waitlist_indexes()
        from routes.marketplace.quotes import ensure_quote_indexes
        await ensure_quote_indexes()
        from routes.marketplace.sessions import ensure_session_indexes
        await ensure_session_indexes()
        from routes.marketplace.feedback import ensure_feedback_indexes
        await ensure_feedback_indexes()
        from routes.marketplace.gift_cards import ensure_gift_card_indexes
        await ensure_gift_card_indexes()
        from routes.marketplace.basket_reminders import ensure_basket_indexes
        await ensure_basket_indexes()
        from routes.marketplace.signup_drafts import ensure_signup_draft_indexes
        await ensure_signup_draft_indexes()
        from routes.marketplace.restock import ensure_restock_indexes
        await ensure_restock_indexes()
        from routes.marketplace.birthdays import ensure_birthday_indexes
        await ensure_birthday_indexes()
        from routes.guest_messages import ensure_guest_message_indexes
        await ensure_guest_message_indexes()
        from routes.marketplace.staff import ensure_staff_indexes
        await ensure_staff_indexes()
        from routes.marketplace.classes import ensure_class_indexes
        await ensure_class_indexes()
        from routes.marketplace.member_messages import ensure_member_message_indexes
        await ensure_member_message_indexes()
        from routes.marketplace.businesses import ensure_page_indexes
        from routes.marketplace.page_versions import ensure_version_indexes
        await ensure_page_indexes()
        await ensure_version_indexes()
        logger.info("Hot-path indexes ensured")
    except Exception as e:  # noqa: BLE001
        logger.warning(f"hot-path index creation failed (non-fatal): {e}")

    # One-time grandfather migration: any pre-existing user that does not
    # carry the new `email_verified` field is treated as verified. This
    # keeps the door open for everyone who signed up before we shipped
    # email verification while still hard-blocking unverified new signups.
    try:
        res = await db.users.update_many(
            {"email_verified": {"$exists": False}},
            {"$set": {"email_verified": True}},
        )
        if res.modified_count:
            logger.info(f"Grandfathered {res.modified_count} existing users as email_verified=True")
    except Exception as e:  # noqa: BLE001
        logger.warning(f"email_verified migration failed (non-fatal): {e}")


@app.on_event("shutdown")
async def shutdown_db_client() -> None:
    """Close the Motor client on graceful shutdown."""
    client.close()
