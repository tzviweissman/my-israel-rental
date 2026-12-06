# Phone speed for effect-heavy pages: notes

Evidence key: N = narration only (transcript). F = frame-verified (seen on the frame sheets). K = my own knowledge, not in a video (flagged, check before making a rule).

## 1. Rules from the videos

| Rule | Number | Source | Evidence |
|---|---|---|---|
| LCP good | under 2.5 s; over 4 s is bad (hurts search ranking) | Fireship | N |
| LCP in Shruti's demo | 8.8 s hero image (380 KB) -> 5.39 s (JPEG 185 KB on CDN) -> 2.88 s (WebP via URL) -> 2.30 s (preload + fetchpriority) -> 1.22 s (cached repeat) | Shruti | F (7.84 s badge and DevTools LCP readouts on the frames) |
| Image formats | WebP and AVIF over JPEG/PNG; AVIF has less support than WebP, so check | Shruti, Fireship, WP Rocket | N, F (caniuse AVIF table on frame) |
| Image compression | Squoosh MozJPEG quality about 44: 300 KB -> 185 KB, "indistinguishable" | Shruti | N, F (before/after slider) |
| Responsive images | `<picture>` with `media` sources: max 640 px gets low quality and 640 px wide; 720 px up gets good; over 1920 gets best. Also send the right pixel width, not a 2000 px file to a phone | Shruti | N, F (MDN picture page and edited sources) |
| Priority | LCP image: `fetchpriority="high"` plus `<link rel=preload>` of the likely source; every other image `loading="lazy"` | Shruti, Fireship | N, F (DevTools priority column) |
| Never lazy-load the hero | Explicit: do not lazy-load the hero image | WP Rocket | N |
| Caching | Long max-age on versioned image URLs: repeat LCP 2.3 -> 1.22 s | Shruti | N |
| CDN | Serve images from a CDN near the user | Fireship, Shruti | N |
| Fonts | Fewest fonts possible; compress them; preload the important ones to stop jumps. `font-display` was NOT mentioned in any of the four | Fireship, WP Rocket | N. K: `font-display: swap` or `optional` |
| Render-blocking | JS that must run before the main content delays LCP; avoid at all cost; reduce render-blocking CSS and JS | Fireship, WP Rocket | N |
| INP (interactions) | Fireship still says FID: under 100 ms good, over 300 ms bad (FID is retired). WP Rocket says INP, no numbers. K: INP good is 200 ms or less, poor is over 500 ms | both | N, K |
| INP fix | Cut JavaScript: remove unneeded scripts, plugins, trackers, chat widgets, sliders and animations; delay non-essential scripts; web workers (Partytown); lazy-load code | both | N |
| CLS | Every image and video gets width and height (or CSS aspect-ratio); reserve space for embeds and ads; late fonts shift text; K: good is under 0.1 | Fireship, WP Rocket | N (0.1 is K) |
| Animation | Animate only `transform` and `opacity`. `width`, `height`, `left`, `top`, `margin` trigger layout and paint every frame; transform and opacity run on the compositor, often the GPU. Check in the DevTools Performance panel: purple layout bars in every frame are the warning sign | "Only animate these 2" | F (slide "transform + opacity", "width/left -> transform", "visibility via opacity") |
| Tools | Web Vitals Chrome extension (console logs LCP element and sub-parts, CLS elements); Unlighthouse for every page; PageSpeed Insights | Fireship, WP Rocket | N |

Video 1's Amazon/Google/Astro claims were skipped: not relevant to us.

## 2. Effect types on a phone

KB = typical for our builds where known (measured, see section 3) or K (general knowledge, check before quoting).

| Effect | Typical weight | Main-thread cost | Phone-safe version |
|---|---|---|---|
| CSS reveal on scroll (IntersectionObserver + transform/opacity) | 0 to 2 KB | Low. Only a risk if it animates layout properties or starts everything at opacity 0 and waits for JS (blank first screen) | transform and opacity only; first screen content never starts hidden; the `.js-reveal` fail-safe we already use |
| Parallax | 1 to 3 KB JS | Medium to high with scroll listeners; fine with CSS `animation-timeline` or a single rAF writing transform | transform only, `will-change: transform` on 1 to 3 layers, no per-frame layout reads, off for reduced-motion |
| Scroll-scrubbed video | Ours: opening-m.mp4 13 MB, opening-d.mp4 23 MB (every frame a keyframe) | Medium to high: seeking every frame; all-keyframe files are large | Phone: let it play by itself (rule 3ac.1, already done). Keep each file under about 4 MB (K target; our hero check already uses 4 MB), lower resolution for the phone, poster in the markup, start the download only after the first screen |
| Image-sequence canvas | Ours: 150 frames, phone 9 MB (about 60 KB each), laptop 24 MB | Medium; our film.js decodes off the main thread with createImageBitmap and keeps an 8-frame window, which is good | Fewer frames on phones (about 40 to 60), load the 1/8 pass first (already done), cap total bytes, do not load the laptop set on a phone |
| WebGL / three.js | three.js alone is about 600 KB min (K), plus models and textures (often MBs) | High: GPU and main thread, battery, can fail on old phones | Avoid unless the idea needs it. Else lazy-load after the first screen, one canvas, cap pixel ratio at 1.5 to 2, pause when off-screen, static poster fallback |
| Lottie | player about 50 to 250 KB plus JSON of 10 to 500 KB (K) | Medium to high (SVG or canvas rendering each frame) | Prefer CSS or an animated WebP/MP4 for simple loops; lazy-load; pause off-screen |
| Autoplay hero video | Very variable; our check says 4 MB at most | Low on main thread (hardware decoded) but heavy on bytes and battery | Under 4 MB, 720p or less on phones, `preload="metadata"`, poster that is the LCP image, muted playsinline, pause control |
| Custom cursor | 1 to 3 KB | Low to medium (mousemove handler) | Desktop only (`(hover:hover) and (pointer:fine)`); transform only; nothing on touch |
| Marquee | 0 KB (CSS) | Low if CSS transform animation; high if JS moving `left` | CSS `translateX` animation, duplicated content, pause for reduced-motion, pause off-screen |
| Smooth-scroll libraries (Lenis etc.) | Lenis about 3 KB gzip (K) | Medium: takes over wheel and touch, adds a rAF loop, can worsen INP | Do not smooth native touch scroll on phones (phones already scroll smoothly); desktop only if the concept needs it |
| GSAP (+ ScrollTrigger) | core about 28 KB and ScrollTrigger about 12 KB gzip (K) | Medium: fine when it writes transform and opacity; heavy when many triggers measure layout | Load deferred, transform and opacity only, few triggers, `refresh` once after load, avoid pinning many sections |

## 3. Measurement of a real site

Site: scrollcraft/builds/burnt-meatboards (opening film, phone files). Served by `python -m http.server`, Playwright Chromium 390x844 DPR 3, 4x CPU slowdown, CDP Network latency 150 ms and 1.6 Mbps down. Script (kept outside the repo): scratchpad/pro-sites/D/measure.mjs. Raw output: measure-burnt.txt. Two runs, the computer was busy with other work, so timings vary.

| Measure | Run 1 | Run 2 |
|---|---|---|
| First paint (headline text, LCP candidate 1) | 4.3 s | 6.8 s |
| LCP final (the video's poster, assets/film/m/0001.webp, 36 KB) | 16.4 s | 17.1 s |
| load event | 7.4 s | 10.3 s |
| CLS | 0.00006 | 0.00006 |
| Bytes finished before LCP | 2.2 MB | 1.8 MB |
| Bytes finished in 30 s / 60 s | 2.6 MB | 2.2 MB |

Notes on the numbers:
- Text paints at 4 to 7 s, but the LCP element is the film poster at 16 to 17 s. The poster waited behind the font and CSS and the first frame fetches. Both are over the 2.5 s target by a wide margin on Slow 4G (this is a harsh profile; real phones on Wi-Fi are far better, but it is the one the check would use).
- By type (run 1): film frames fetched by script 2051 KB, images 361 KB, fonts 66 KB, JS 39 KB, CSS 55 KB, HTML 21 KB.
- The 12.96 MB `opening-m.mp4` (and 23 MB laptop file) were never counted as finished in 60 s (still downloading); the full phone download path is about 9 MB of frames plus 13 MB of video, roughly 110 s at 1.6 Mbps if everything loads.
- Biggest finished files: burnt-word-bone.png 225 KB (a PNG), assets/p/a3d039fb53ea.webp 136 KB, then film frames at 74 to 83 KB each.
- Fonts: two Google Fonts woff2 (Frank Ruhl Libre 44 KB, Assistant 22 KB) arrive at 1.8 to 2.2 s each after the render-blocking `fonts.googleapis.com` stylesheet (896 ms) and `site.css` (54 KB, 912 ms); `display=swap` is set, which is good. Third-party font hosts mean two extra connections.
- Scripts: site.js, catalog.js (assets, 18 KB), catalog.js, film.js, all at the end of the body, not blocking; fine.
- No `preload` link for the poster or first frame; the page's own `<img>` have `loading="lazy"` on 5 of 8 and width/height (CLS is near zero, good).
- Chicken Munch (the other site I looked at) has no film in index.html and its hero images carry `fetchpriority="high"`, width and height: the good pattern.

## 4. What we already check, and the gaps

Already there:
- `check-speed.mjs`: scroll smoothness (frame time, idle busyness) at 4x CPU, 390x844. No network throttling, no load timing.
- `check-site.mjs` MEDIA: a photo over 600 KB (by content-length), `<img>` without width and height, a video without a poster. CLS-style SHIFT after load. Nothing about total bytes, formats other than the size, or fetchpriority.
- `check-page.mjs`: hero film over 4 MB (`MAX_FILM`), poster present. Does not cover the scroll-film video files on our builds (burnt-meatboards 13 MB and 23 MB).
- Starter: `film.js` loads frames in passes with an 8-frame decode window (good); kit videos use `preload="none"`; `fetchpriority="high"` and width/height appear in builds by hand, not enforced.

Nothing measures: load time on a slow connection, LCP, total bytes, bytes before the first screen, render-blocking fonts or CSS, or whether the LCP element is the one we meant.

Checks to add (all new, in one new script `scripts/check-load.mjs`, run by `publish-page.mjs` next to check-speed):

1. LCP on Slow 4G. Measures: LCP time and LCP element, with 390x844, 4x CPU, latency 150 ms, 1.6 Mbps (the measure.mjs method). Limit: warn above 2.5 s, fail above 4 s for the first-screen LCP; for a film opening, fail if the poster/first frame is not the LCP or arrives after 4 s. Reason: Burnt Meatboards would fail at 16 s.
2. First-screen bytes. Measures: bytes finished by the time the LCP is painted. Limit: warn above 1 MB, fail above 1.5 MB (K target, to be tuned on all builds). Same script.
3. Film and video bytes. Measures: the size of every `.mp4`/`.webm` and the sum of the frame folder the phone requests (`m/`). Limit: any single video over 4 MB (extend the existing `MAX_FILM`, today only for the hero), phone frame folder over 5 MB, and the laptop files must not be requested on a phone viewport. Belongs in `check-page.mjs` (MAX_FILM) and the new script.
4. Page weight on a phone. Measures: total bytes after 30 s with no interaction. Limit: warn above 3 MB, fail above 6 MB excluding videos that start only on scroll (needs tuning).
5. Blocking resources. Measures: stylesheets and scripts that block the first paint, and third-party hosts before the first paint (Google Fonts stylesheet, fonts.gstatic.com). Limit: fail on a non-deferred script in `<head>`, warn on more than one render-blocking third-party; fail if a font file has no `font-display` (swap or optional) in its CSS. Also check that Google Fonts URLs have `display=swap`. Belongs in `check-site.mjs` BROKEN or the new script.
6. LCP image hygiene. Measures: the LCP `<img>` (or poster) has `fetchpriority="high"`, is not `loading="lazy"`, and is preloaded when it is a CSS or script-loaded image; every other `<img>` below the first screen has `loading="lazy"`. Add to the MEDIA block of `check-site.mjs`.
7. Format and size. Measures: any PNG over 100 KB (burnt-word-bone.png 225 KB would fail), a JPG where WebP exists, and an image whose natural width is more than 2.5 times its CSS width on a phone (wasted pixels). Add to `check-site.mjs` MEDIA; lower the single-photo limit from 600 KB to 250 KB for phone-loaded files (K, tune after counting all builds).
8. Animated properties. Measures: CSS `@keyframes` and `transition` that change `width`, `height`, `left`, `top`, `margin` or `box-shadow` on large elements, and a Performance trace with layout bars during a scroll. Limit: fail on layout-property animation in `site.css` or `kit.css`. A cheap static grep in `check-rules` or `check-motion`; the layout-bars trace could go into `check-speed.mjs`.
9. INP. Measures: a tap on the first button (menu, order) with 4x CPU and `PerformanceObserver` type `event`. Limit: 200 ms. Belongs in `check-speed.mjs`, which already has the throttled phone.
10. Rule in the starter: film.js should wait until the poster and fonts are done before fetching passes, and not fetch the laptop frames on a phone. That is a starter change (`scrollcraft/starter/film.js`), not a check.

Honest limits: these use one Chromium on a shared computer, so the timings are noisy (FCP 4.3 vs 6.8 s). The check must reuse check-speed's wait-for-quiet-computer step and measure twice before failing. KB limits marked K are my targets, not from the videos; the video-sourced numbers are LCP 2.5/4 s, the 640 px image breakpoint, and the two safe animation properties.
