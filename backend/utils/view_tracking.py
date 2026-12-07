"""View tracking for marketplace entities — services and business pages.

L2 of docs/leads-and-views-spec.md. Properties have had view tracking since
early on; gigs and business pages have never had any, which is why the
"leads and views" dashboard could only ever have answered half the question
for a site whose supply side is mostly not property.

Three decisions, each one avoiding a mistake already made elsewhere in this
codebase:

**One source of truth.** Properties carry BOTH a `properties.views` counter
and a `property_view_events` log, written at the same moment but started at
different times, and they disagree — real data showed all-time 14 against
30-day 93 (see routes/admin/core.py). Every number here is derived from the
event log alone. A counter would be faster to read and is not worth a second
version of the truth.

**`at` is a real datetime, not an ISO string.** `lead_events` stores strings
and `property_view_events` stores datetimes, and mixing the two returns a
confident zero rather than an error — that exact mismatch put `0 new users
in 30 days` on the admin dashboard. Datetime is the correct type; the rule
for anyone reading this collection is that cutoffs are datetimes too.

**The owner's own visits are not recorded.** Not a nicety: an owner checking
their own listing is the single most frequent visitor it has, and counting
them makes the number describe the owner rather than the market. This is
cheaper than the general dedupe problem (L4) because an owner is
authenticated and identifiable, whereas a repeat stranger is not.

**One visitor per entity per day (L4).** A refresh used to be a new view,
which meant a listing looked popular because one person hit reload. The
browser sends an opaque random id (see frontend utils/visitorId) and the
insert is an upsert keyed by entity + visitor + Israel day, made exclusive
by a unique index rather than a read-then-write — two rapid requests would
otherwise both find nothing and both insert.

So the number is VISITORS, not page loads, and the dashboard says visitors.
One person returning on three days still counts three times: that is a real
signal (they came back) and the label is per-period, not "unique people".

**A view with no browser id is not recorded** (16 Nov 2026). Every real
browser sends one: the React pages and the designed sites both make an id
even when storage is blocked. Until then a request with no id was recorded
undeduped, and on the live data about 3,300 of 4,000 business views since
18 Sep were exactly that - laptop, no language, no id, peaking on build
days: our own build and check scripts loading business pages, counted as
customers on the admin overview and on owners' numbers. Admins' own visits
are left out too, as the site-wide counter already did.
"""
from __future__ import annotations

import asyncio
import re
from datetime import UTC, datetime, timedelta
from typing import Any, Coroutine, Optional
from zoneinfo import ZoneInfo

from routes.deps import db, logger

# Israel calendar days, matching short-link scans and the leads summary.
# The owner reads these bars in their own timezone.
_IL_TZ = ZoneInfo("Asia/Jerusalem")

ENTITY_GIG = "gig"
ENTITY_BUSINESS = "business"
# Properties keep their OWN, separate stream in `property_view_events` as
# well. That one is deliberately raw — Smart Pricing reads it as a demand
# signal and its own comment says duplicate refreshes are counted on
# purpose, so deduping there would quietly change pricing advice. This
# collection is the owner-facing one: deduped, owner excluded, consistent
# with how services report. Two streams, two different questions.
ENTITY_PROPERTY = "property"
_ENTITY_TYPES = (ENTITY_GIG, ENTITY_BUSINESS, ENTITY_PROPERTY)

COLLECTION = "marketplace_view_events"

# Strong refs so a fire-and-forget write is not garbage collected mid-flight
# (the same trap routes/properties/browse.py documents).
_background_tasks: set = set()


def spawn(coro: Coroutine[Any, Any, Any]) -> None:
    """Fire-and-forget, without letting a failure reach the request."""
    try:
        task = asyncio.create_task(coro)
    except Exception:  # noqa: BLE001 — no running loop (sync test harness)
        coro.close()
        return
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)


# Crawlers are not visitors - for a listing's own count or the site-wide
# one (routes/site_visits.py reads this list too, so the two cannot disagree
# about what a bot is). Deliberately broad: a missed bot inflates a number a
# person reads as growth, a false positive loses one real view.
BOT_MARKERS = (
    "bot", "crawler", "spider", "slurp", "preview", "facebookexternalhit",
    "whatsapp", "headless", "lighthouse", "pingdom", "uptimerobot", "monitor",
    # Programs, not people: our own scripts calling the API (node fetch, Python) were most of the business
    # views until 16 Nov 2026. "mir-check" is the mark our browser checks add to their user agent when they
    # run as a phone (check-iphone, check-phone-opening), which would otherwise look like a real iPhone.
    "mir-check", "node", "undici", "python", "httpx", "aiohttp", "curl/", "wget", "axios", "go-http",
    "okhttp", "java/", "postman", "insomnia",
)


def is_bot(user_agent: Optional[str]) -> bool:
    ua = (user_agent or "").lower()
    return not ua or any(m in ua for m in BOT_MARKERS)


REPEAT_CLICK = timedelta(minutes=10)


async def skip_whatsapp_click(request: Any, same: dict) -> bool:
    """True when a WhatsApp tap should not be counted: a bot, or the same listing tapped in the last 10 minutes
    (7 Dec 2026 check: one flat's button was counted 4 times in 4 minutes, so "WhatsApp clicks" were presses, not
    people). `same` names the listing, e.g. {"gig_id": id}. A tap stores no browser id, so a second person on the
    same listing within 10 minutes is missed too.
    # ponytail: listing + time window, send the browser id with the tap if two people per listing per 10 min matters"""
    if is_bot(request.headers.get("user-agent") or ""):
        return True
    since = (datetime.now(UTC) - REPEAT_CLICK).isoformat()
    return bool(await db.lead_events.find_one({"type": "whatsapp_click", **same, "created_at": {"$gte": since}}, {"_id": 1}))


# An id longer than this is not ours — cap rather than store whatever a
# client chose to send in a header.
_MAX_VISITOR_LEN = 64


_SOURCES = (("google", "google"), ("instagram", "instagram"), ("facebook", "facebook"), ("fb.", "facebook"), ("wa.me", "whatsapp"),
            ("whatsapp", "whatsapp"), ("tiktok", "tiktok"), ("bing", "bing"), ("yahoo", "yahoo"), ("myisraelrental", "site"))


def source_of(raw: Optional[str]) -> str:
    """Where a visit came from, as one word: the browser sends the other site's
    host or ?src=, and only the word is kept (the same rule as lead_events)."""
    v = (raw or "").strip().lower()[:100]
    if v in ("", "direct"):
        return "direct"
    if v in ("qr", "ad", "orders"):   # orders: from the "Keep exploring" links under an order (order_explore.py)
        return v
    for mark, word in _SOURCES:
        if mark in v:
            return word
    return "other"


def visit_facts(request: Any) -> dict[str, str]:
    """The coarse facts of one visit. Device is one word: the user-agent itself is not stored."""
    h = request.headers
    lang = (h.get("X-Visit-Lang") or "").lower()[:2]
    return {
        "source": source_of(h.get("X-Visit-Source")),
        "device": "phone" if re.search(r"mobile|android|iphone|ipad", h.get("user-agent") or "", re.I) else "laptop",
        **({"lang": lang} if lang in ("he", "en") else {}),
        **({"ab": ab} if (ab := ab_of(h.get("X-Visit-Ab"))) else {}),
    }


def ab_of(raw: Optional[str]) -> Optional[str]:
    """The site test version this browser sees, "<test>:a" or "<test>:b" (server.js picks it on a page with
    data-ab, Tzvi 7 Dec 2026); anything else is dropped."""
    v = (raw or "").strip().lower()
    return v if re.fullmatch(r"[a-z0-9-]{1,30}:[ab]", v) else None


def page_name(raw: Optional[str]) -> Optional[str]:
    """A designed site's own page name (shop, order); never a path, some of which hold a key."""
    v = (raw or "").strip().lower()
    return v if re.fullmatch(r"[a-z0-9-]{1,40}", v) else None


async def record_view(
    entity_type: str,
    entity_id: str,
    owner_id: Optional[str],
    viewer_id: Optional[str] = None,
    visitor: Optional[str] = None,
    user_agent: Optional[str] = None,
    facts: Optional[dict[str, str]] = None,
    viewer_role: Optional[str] = None,
) -> None:
    """Record one visit. Never raises — a lost metric beats a failed page.

    Not recorded: a request with no browser id (a script, not a person) and
    an admin's own visit (see the module docstring).

    `user_agent`: when given, a bot's visit is not recorded. Until 23 Sep
    2026 only the site-wide counter left crawlers out, so a link preview
    counted as a visitor to the listing it previewed."""
    if entity_type not in _ENTITY_TYPES or not entity_id:
        return
    if user_agent is not None and is_bot(user_agent):
        return
    # The owner looking at their own listing is not demand; nor is an admin.
    if (viewer_id and owner_id and viewer_id == owner_id) or viewer_role == "admin":
        return
    visitor = (visitor or "").strip()[:_MAX_VISITOR_LEN] or None
    if not visitor:
        return

    now = datetime.now(UTC)
    doc = {
        "entity_type": entity_type,
        "entity_id": entity_id,
        # Denormalised so an owner-scoped query needs no join. The gig or
        # business could later change hands; the event records who owned it
        # when the view happened, which is what an owner's totals should
        # reflect.
        "owner_id": owner_id,
        "at": now,
        "day": il_day_of(now),
        **(facts or {}),
    }

    try:
        doc["returning"] = bool(await db[COLLECTION].find_one(
            {"entity_id": entity_id, "visitor": visitor, "day": {"$ne": doc["day"]}}, {"_id": 1}))
        # Upsert, not check-then-insert: two requests a millisecond
        # apart would both read "absent" and both write. The unique
        # index below is what actually makes this exclusive; the upsert
        # is how we avoid turning that into an error on every refresh.
        await db[COLLECTION].update_one(
            {"entity_id": entity_id, "visitor": visitor, "day": doc["day"]},
            {"$setOnInsert": {**doc, "visitor": visitor}},
            upsert=True,
        )
    except Exception:  # noqa: BLE001
        logger.exception("view event insert failed for %s %s", entity_type, entity_id)


def il_day_window(days: int) -> tuple[datetime, list[str]]:
    """(UTC cutoff datetime, Israel day keys oldest-first)."""
    today = datetime.now(_IL_TZ).date()
    start_day = today - timedelta(days=days - 1)
    start_il = datetime.combine(start_day, datetime.min.time(), tzinfo=_IL_TZ)
    keys = [(start_day + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(days)]
    return start_il.astimezone(UTC), keys


def il_day_of(dt: datetime) -> Optional[str]:
    """The Israel calendar day a stored timestamp falls on."""
    if not isinstance(dt, datetime):
        return None
    if dt.tzinfo is None:          # Mongo hands back naive UTC
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(_IL_TZ).strftime("%Y-%m-%d")


def il_day_of_iso(created_at: object) -> Optional[str]:
    """Israel day for a timestamp stored as an ISO **string**.

    `lead_events` stores strings while this module's own collection stores
    datetimes. Two readers of two collections, one timezone rule — keeping
    the conversion here rather than reimplementing it per caller is how the
    day boundaries stay identical across the panel's two halves.
    """
    try:
        dt = datetime.fromisoformat(str(created_at))
    except (TypeError, ValueError):
        return None
    return il_day_of(dt)


async def view_summary(owner_id: str, days: int, entity_ids: Optional[list[str]] = None,
                       entity_types: Optional[list[str]] = None) -> dict:
    """Totals, a per-day series and a per-entity breakdown for one owner.

    `entity_ids` restricts to a subset (one business's services, say). An
    empty list means "no entities", which is different from None meaning
    "all of them" — returning everything for an empty filter would silently
    widen the scope the caller asked for.
    """
    base: dict[str, Any] = {"owner_id": owner_id}
    # The services panel and the rentals panel read one collection: without
    # this, a lister with both saw their flats' visitors under their services.
    if entity_types:
        base["entity_type"] = {"$in": entity_types}
    if entity_ids is not None:
        if not entity_ids:
            cutoff, keys = il_day_window(days)
            return {
                "total": 0, "period_total": 0,
                "daily": [{"date": k, "count": 0} for k in keys],
                "since": None, "by_entity": {},
            }
        base["entity_id"] = {"$in": entity_ids}

    total = await db[COLLECTION].count_documents(base)

    since = None
    first = await db[COLLECTION].find(base, {"at": 1}).sort("at", 1).limit(1).to_list(1)
    if first:
        since = il_day_of(first[0].get("at"))

    cutoff, keys = il_day_window(days)
    buckets = {k: 0 for k in keys}
    by_entity: dict[str, int] = {}
    period_total = 0

    cursor = db[COLLECTION].find({**base, "at": {"$gte": cutoff}}, {"at": 1, "entity_id": 1})
    async for ev in cursor:
        day = il_day_of(ev.get("at"))
        # After the UTC→Israel shift an event can fall outside the rendered
        # window; count it only where there is a bar for it.
        if day not in buckets:
            continue
        buckets[day] += 1
        period_total += 1
        eid = ev.get("entity_id")
        if eid:
            by_entity[eid] = by_entity.get(eid, 0) + 1

    return {
        "total": total,
        "period_total": period_total,
        "daily": [{"date": k, "count": buckets[k]} for k in keys],
        "since": since,
        "by_entity": by_entity,
    }


def week_compare(daily: list[dict], since: Optional[str]) -> dict:
    """The last 7 days against the 7 before, from a daily series (oldest
    first) - or no comparison at all.

    "42, up from 31" is only honest when both weeks were being counted. If
    counting began inside the earlier week, that week is partly empty for a
    reason that has nothing to do with the listing, and the comparison would
    show a rise that never happened. Then `before` is None and the page says
    there is not enough history yet. One rule, used by the dashboard panel
    and the weekly email alike."""
    if len(daily) < 14:
        return {"last7": None, "before": None}
    last7 = sum(d["count"] for d in daily[-7:])
    first_day_before = daily[-14]["date"]
    comparable = bool(since) and since <= first_day_before
    before = sum(d["count"] for d in daily[-14:-7]) if comparable else None
    return {"last7": last7, "before": before}


def with_week(fn):
    """Adds `week` (see week_compare) to a leads/views summary's two
    halves: taps at the top level, visitors under `views`."""
    import functools

    @functools.wraps(fn)
    async def wrapper(*args, **kwargs):
        out = await fn(*args, **kwargs)
        out["week"] = week_compare(out.get("daily") or [], out.get("since"))
        v = out.get("views")
        if isinstance(v, dict):
            v["week"] = week_compare(v.get("daily") or [], v.get("since"))
        return out
    return wrapper


async def ensure_view_indexes() -> None:
    """Indexes matching how this collection is actually queried."""
    await db.site_taps.create_index([("owner_id", 1), ("day", -1)], background=True)
    await db.site_reach.create_index([("business_id", 1), ("view", 1)], unique=True, background=True)
    await db.site_reach.create_index([("business_id", 1), ("at", -1)], background=True)
    await db.page_view_counts.create_index([("entity_id", 1), ("day", 1), ("page", 1)], unique=True, background=True)
    await db.page_view_counts.create_index([("owner_id", 1), ("day", -1)], background=True)
    await db[COLLECTION].create_index([("owner_id", 1), ("at", -1)], background=True)
    await db[COLLECTION].create_index(
        [("entity_type", 1), ("entity_id", 1), ("at", -1)], background=True,
    )
    # UNIQUE, and the actual guarantee behind "one visit per person per day"
    # — the upsert in record_view is racy on its own. Partial, so the rows
    # with no visitor id (storage blocked, older bundle) are exempt rather
    # than collapsing into a single row per day between them.
    await db[COLLECTION].create_index(
        [("entity_id", 1), ("visitor", 1), ("day", 1)],
        unique=True,
        partialFilterExpression={"visitor": {"$type": "string"}},
        background=True,
    )
