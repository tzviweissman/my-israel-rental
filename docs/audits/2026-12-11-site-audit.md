# Code review, 11 Dec 2026

Covers the 8 commits on main from 10 Dec 21:00 to 11 Dec 13:10 UTC, outside the visual layer: the new checks that run before every publish (server and website), the website server writing each page's own title, description and content into the HTML for search engines and AI assistants, each stay page's own title, and the sitemap.

## In short
- Top issue: the new search-engine copy of the site stated some stay prices differently from the site itself. A long-term flat with both a monthly and a nightly figure was listed to Google and AI assistants at its nightly price ("₪300 a night") while the site shows its monthly rent, and a holiday flat with only a monthly figure was described "a month" in its Google snippet. Fixed tonight: both now use the site's one price rule.
- Also fixed: an owner's stay title containing the characters `$&` or `` $` `` made the server paste pieces of the page into that stay's title and head. Rare, but it broke the page's HTML for everyone.
- Still to decide (small): anyone who pretends to be a search engine can make the website server remember made-up restaurant addresses forever and ask our server three questions for each one. Not urgent; a short fix is described below.
- The new pre-publish checks work: both pass on today's code here, and the build passes.
- Fixed tonight on branch `claude/exciting-bell-948ted` (2 commits), for the follow-up to merge.

## New findings

1. **[Medium] Prices told to search engines and AI assistants differed from the site** (`frontend/seoPrerender.js:128-135` `stayLine`, `frontend/src/utils/stayMeta.js` `priceText`, both from today).
   Both worked out "which price to show" themselves instead of asking `listingPrice.js`, the one definition since 18 Sep. `stayLine` (the list of stays crawlers get on /stays, /kosher-stays-in-israel and /properties/*) put the nightly price first for every kind of stay; `stayMeta` fell back to the monthly figure for a vacation stay with no nightly price, which the site never shows.
   Proof (fake API, `node` against `seoPrerender.js`):
   ```
   crawler /stays lines:
      Spacious 3 BR on Levi Eshkol Long-term rental · Ramat Eshkol · ₪300 a night     (site: ₪6,000 a month)
      Garden flat near the beach Vacation rental · Tel Aviv · ₪9,000 a month          (site: no everyday price)
   vacation stay head description: Vacation rental in Tel Aviv: ₪9,000 a month. ...
   ```
   Fixed (commit 2 below). Severity Medium: a wrong price in a Google snippet or an AI answer is a false claim to customers, though only for listings with that mix of boxes filled. How many live listings have it was not counted (the live site is blocked from here).

2. **[Low] A stay title with `$&` or `` $` `` broke the page's HTML** (`frontend/seoPrerender.js:485-486,496`).
   The title, head tags and crawler content were put in with `String.replace` and a string, where `$&`, `` $` `` and `$'` are patterns. Proof: a stay titled ``Sea view $` flat`` gave a stay page with 6 `<html>` tags (the start of the page copied into the title and each head tag). Applies to people too, since every stay page gets its own head. Fixed (commit 1 below).

3. **[Low] Made-up restaurant addresses fill the website server's memory and multiply calls to the API** (`frontend/seoPrerender.js:105-116,169-171`).
   For a visitor whose user agent says it is a search engine (anyone can say so), `/restaurants/<any slug>` fetches 3 pages from the API and keeps each answer in a cache that never drops entries (failed answers are only retried after a minute). Proof: 5,000 made-up slugs gave `cache entries added: 15000, backend calls: 15000`. Not an outage at normal rates, but memory only grows until the next deploy.
   Fix (about 5 lines, not applied: it changes what crawlers get for a new city): in `routeFor`, when the facets are cached and the slug is not one of their cities, return null; and drop the oldest cache entries past, say, 500. Report only.

3 new findings; none dropped.

## Fixed this run
1. `7cf00557c` Prerender: titles with `$&` or `` $` `` kept as typed (function replacements). `test-seo-prerender.js` has a stay with both patterns: it fails without the change and passes with it.
2. `6f6458655` Stay prices for search engines use `listingPrice.js` `regularShown` (the price the listing page shows) in both `stayLine` and `stayMeta`; `listingPrice.js` joins the files `seoPrerender.js` reads. Two new checks in `test-seo-prerender.js` fail without the change and pass with it. Checked after: `node scripts/predeploy-check.js` passes (134 jest tests, prerender, proxy), `craco build` passes.

## Still open
- [High] Payments, web addresses: a paid renewal can be renewed twice. First seen 10 Dec.
- [High] Website card payment (NMI): a slow answer lets Pay charge again. First seen 9 Dec.
- [High] Prices: "choose up to N" choices charged on top of the product price. First seen 30 Nov.
- [Medium] Web addresses: two first-year orders for one business can both be paid. First seen 10 Dec.
- [Medium] Website API relay resends a POST the API already received; orders saved twice. First seen 8 Dec. Today's `test-proxy-retry.js` change only made the test run without a network; behaviour unchanged.
- [Low] Tests: `test_type_coverage.py` (mypy) fails. First seen 30 Oct. Today it is listed in `tests/predeploy_skip.txt`, so it no longer stops a publish; the line says to remove it once fixed.
- [Low] `GET /marketplace/gigs?limit=0` reads every listing per request. First seen 1 Nov. The sitemap and the crawler pages now call it too, cached ten minutes, so no worse.
- The other open lines in `open-issues.md` were not touched by today's commits.

## Could not confirm
- **Whether Railway ran the new checks on today's deploys.** The four predeploy commits were made while getting them to pass on Railway (numpy's library path, `../shared` and `../frontend` missing in a one-folder build), which suggests they ran, but this sandbox has no Railway access and must not deploy. `railway deployment list` for both services would show it.
- **How many live stays had the mixed price boxes** of finding 1: needs the live list (`live_price_check.py`), blocked here.

## Verified working
- **Pre-publish checks**: `backend/scripts/predeploy_check.py` passes here (compile, `import server` loads, 1225 passed, 964 skipped with no database or API, as designed); `frontend/scripts/predeploy-check.js` passes (server files parse, prerender test, proxy test, 134 jest tests in 10 files). Both pass only `PATH`, `HOME` and a few harmless variables on, with a database address that goes nowhere, so no check can reach production.
- **Crawler pages escape API text**: titles with quotes and tags come out escaped (`test-seo-prerender.js`), and the HTML for people differs only in the head (root left empty), with `Vary: User-Agent`.
- **Stay pages for people never wait**: a cold cache gives the plain page at once and refreshes in the background (test).
- **Hidden stays and listing content**: hidden stays get the plain page; listing content stays out of the HTML unless `SEO_FREE_LISTINGS=1` (paid upgrade kept).
- **Sitemap**: the 168 fixed empty `/services?...` links are gone; only category and city pages with listings are added (test).
- **Contract files**: no route or static mount changed today.
- **Price parity**: `tests/test_listing_price_parity.py` passes.
- **Production build**: `craco build` passes, before and after the fixes.
- **Script tests**: 14 of 16 `scripts/test-*.mjs` pass (same two as yesterday, below).
- **Backend suite** (local API's own secret): 2287 passed, 53 skipped, 45 failed, 22 errors (10 Dec: 2288 passed, 52 skipped, 45 failed, 22 errors). The failures are the same known families (jobs end to end, bulk upload, cancellation, role switch, page versions, refactor regression, saved items, duplicate reattach, classes, property fields, custom domains without Openprovider, mypy); today's commits changed no backend code apart from the pre-publish script.

## Not checked
- Live listing price check: `live_price_check.py` cannot reach the live site from this sandbox (proxy). Expected; parity test used instead.
- `scripts/test-moving-ad-checks.mjs`: needs the Windows path `backend/.venv/Scripts/python`. Sandbox limit, as on 8 to 10 Dec.
- `scripts/test-order-picks.mjs`: needs `GIG=<store listing id>`, not given.
