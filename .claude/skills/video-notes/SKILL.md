---
name: video-notes
description: Watch a YouTube (or other web) video properly - its words AND its pictures (every cut on one timestamped sheet, the pace, bursts for motion, words lined up with shots) - and any website it shows, recorded live with what pins, follows or moves measured; then turn it into usable notes - what is worth acting on, what to discount, and what it means for the current project. Use whenever asked to watch, summarise, study or learn from a video or a set of websites, or when a video URL is shared.
---

# video-notes

**You can watch video, within limits.** You can drive the player, seek to
any timestamp, and capture and inspect real frames. What you cannot do is
watch continuously or hear audio. So the job is: **get the words, sample
the pictures where they carry the meaning, then judge both.** Never
summarise from a title, a thumbnail, or a description.

## First: was this video already studied?

Search the project's notes for each video's ID before opening anything
(in MyIsraelRental: `node scripts/studied-videos.mjs <id or url>...`, which prints STUDIED with the file and
heading, or NEW). Search the plain ID text; on 7 Dec 2026 a pattern-matching scan of all IDs in the notes missed 2 of
17 and they were studied again.
On 25 Nov 2026 two of eight videos had been studied three days earlier,
and watching them again cost about 10 minutes. For one already studied,
read the old notes and only look for what they missed.

## The watching method (27 Nov 2026): words, then every picture, then the live thing

Learned on the Awwwards study (`docs/inspo/awwwards-2026-11-27`): stills taken every screen missed what mattered
most - how each site's opening arrives beat by beat, and what stays pinned or travels while the page scrolls.
Watching means three passes, each with its own tool. A browser seek-and-screenshot (below) is the fallback, not the
method.

**1. The words.** The transcript (sections below). Keep its timestamps: `yt-dlp --write-auto-subs` gives a `.vtt`.

**2. Every picture, on sheets.** For any video where the value is in what it shows (design, UI, websites, ads,
films, before and after), get the file and let ffmpeg do the looking:

- **Always download; never play a video in a browser to watch it** (Tzvi, 5 Dec 2026: "Download it to watch rather
  than playing on the computer"). Standing OK, no need to ask:
  `yt-dlp --no-update -f "bv*[height<=720]+ba/b[height<=720]" --merge-output-format mp4 -o <scratchpad>/<id>.mp4 <url>`
  (about 25 to 75 MB each at 720p). Never into the repo. This is for every video, talking heads too: one look at
  `cuts.jpg` settles whether the pictures matter. The browser is only for a transcript yt-dlp could not get (429), and for more than two of those,
  `scripts/transcribe-video.py` on the downloaded file is faster.
- `node scripts/video-frames.mjs <video> <outdir> --subs <id>.en.vtt` gives:
  - `cuts.jpg`: one frame at every cut, stamped with its time. The whole edit on one sheet, so nothing between your
    samples is missed.
  - `cuts.txt`: the number of shots and the average shot length. An ad's pace, measured, not guessed.
  - `beats.md`: each shot beside the words said during it. Read the narration and the picture together: the value
    is usually where they disagree or where the words go vague.
- **Motion needs a burst, never one frame:** `--burst 12.5,40` gives 12 frames at 12 a second from each time, in
  one row. That is how to tell a fade from a wipe, a pin from a slide, a word-by-word reveal from a cut.
- For a screen recording with few cuts, add `--every 2` (a frame every 2 s).

**3. The live thing.** When a video shows a website (a redesign, an award site, a competitor), a recording of it
hides how it is built. Record it yourself:
`node scripts/watch-site.mjs <outdir> <url> [more]` (or `--list <file of "name url">`). For each site it records 8 s
of the untouched opening, a slow mouse circle, then a slow scroll, and writes:
- `<name>-opening.jpg`: the opening, two frames a second, stamped.
- `<name>-mouse.jpg`: did anything follow the pointer?
- `<name>-scroll.jpg`: the scroll, one frame a second.
- `summary.json`: what FOLLOWS (stays on screen while the page moves), what moves at its OWN SPEED (parallax), and
  what slides SIDEWAYS, FADES, GROWS or UNMASKS. Measured against where most of the page went, so it works on
  smooth-scroll sites too.
- `pinnedByPixels` in `summary.json`: each part of the screen that stays put in the *picture* while the page scrolls,
  with its size and place (`960x240 at the bottom (x 160, y 560)`). It reads the video, not the page's code, so it
  finds what the code check cannot see: an ad bar from another site, an embedded frame, a canvas (28 Nov 2026: a
  pinned ad on lapa.ninja was missed until this existed).
- `pointer` in `summary.json` (laptop): what FOLLOWS the pointer, what REACTS to it (tilt, parallax) and which buttons
  or links are MAGNETIC, measured by a pointer probe on the first screen (8 Dec 2026: an Awwwards study of 20 sites
  skipped this script and could say nothing about pointer effects). **A study of sites is not done until this script
  has run on every site in it**; stills alone cannot show motion or the pointer.
- `--fps 60`: also keeps every repaint Chrome makes as `<name>/fast.mp4`, joined at 60 a second, and reports the
  rate it really reached (43 to 55 a second while things moved on lapa.ninja and Apple's AirPods page, against about 25
  in `run.webm`). Use it for a fast movement, then `video-frames.mjs --burst` on `fast.mp4`. This is what Vercel's
  agent-browser records; ours also measures, which it does not.

The counts are hints. Cookie bars, menus and loaders also "follow", so confirm each one on the scroll sheet before
reporting it. To look at one moment of a recorded site, run `video-frames.mjs` on its `run.webm` with `--burst`.

**What to write down while looking**, by kind:
- **A website or UI:**
  - the opening as a timeline ("0-1 s plain ground, name only; 1.5 s film fades in under it; 3 s menu slides up"),
    and how long until it is usable;
  - what the first screen finally holds;
  - what follows along or pins while scrolling;
  - how each section hands over to the next (hard edge, overlap, wipe, colour change, a shared object);
  - what reacts to the mouse;
  - how the page ends.
- **An ad or a film:**
  - what is on screen in the first second (the hook);
  - shots and pace (`cuts.txt`);
  - when the product first appears and how big;
  - when each line of text appears and for how long;
  - the last frame and its call to action.
- **A talking head:** check one frame. If there is no screen content, the transcript is the video.

**Across many videos or sites, count.** Say "17 of 20" with the names, not "most". Measure what can be measured (cut
rate, heading sizes, what pins) before turning a pattern into a rule: on 27 Nov a gap that looked obvious by eye
(our headings too small) was wrong once measured. Put our own work through the same tools beside them, so the
comparison is like for like.

**An award is read from the award's own page, never from a list or a video.** Before calling a site a winner, open
its page on the award's site and copy the status and score as written (2 Dec 2026: two of the "Sites of the Day" in
`docs/inspo/awwwards-2026-11-27` were an Honorable Mention and a Nominee, found only when their jury scores were
looked up).

**Mark every claim** as measured, frame-verified (name the sheet and time) or narration only.

**Keep it:** frames worth keeping go to `docs/inspo/<topic-date>/` under descriptive names, with a README of the
notes. Site pictures under `docs/inspo` must be tagged in `docs/inspo/by-look.tsv` (or their folder skipped in
`build-inspo-by-look.mjs`), or the commit check refuses them.

**Traps learned on 27 Nov 2026:**
- A site that scrolls itself (it moves the page by transform, so `scrollY` stays 0) fooled a "stop when the scroll
  stops" loop into quitting after four frames. Stop when the *picture* stops changing.
- A port you start a server on may already be taken by another session's server. Read its first line before
  trusting what it serves.
- ffmpeg's `drawtext` crashes without a fontconfig file on Windows. Run it from `C:/Windows/Fonts` with
  `fontfile=arial.ttf`, as both scripts do.

## Before anything else: check tab visibility

This is the cheapest diagnosis and it masquerades as every other failure.

```js
const v = document.querySelector('video');
JSON.stringify({vis: document.visibilityState, ready: v && v.readyState, dur: v && v.duration});
```

- `"hidden"` → `readyState: 0`, `duration: null`, `videoWidth: 0`. Nothing
  decodes, seeks are accepted but do nothing, and the transcript may not
  load either. **It looks exactly like a broken pipeline.**
- `"visible"` → decodes normally.

A tab is hidden whenever its window is behind something else — including
when the in-app Browser pane is displayed in front of Chrome. Verified
29 Aug 2026: that exact situation cost several wasted attempts before
being diagnosed. Check this first, always.

## Getting the transcript

### 0. Which browser: the user's Chrome first for more than one video

Verified 17 Nov 2026, four videos in a row: `yt-dlp --write-auto-subs` got
**HTTP 429** on every subtitle; the in-app Browser pane read two transcripts,
then YouTube throttled it (the page below the player stayed a grey skeleton,
no "Show transcript" button, playback buffering at 2s per 5s). The user's
Chrome (claude-in-chrome) read the other two at once. So:

- **One video: try yt-dlp first** (`yt-dlp --skip-download --write-auto-subs --sub-langs en --sub-format vtt -o v <url>`,
  then strip the timing lines and repeated lines). It worked first time on 24 Nov 2026, in seconds. On a 429, do not
  retry; use the in-app pane.
- **Two or more, or the first try shows a skeleton page:** go straight to
  claude-in-chrome. One tab, one video at a time.
- **Many videos split among helpers: fetch every transcript yourself first, one at a time, then hand each helper
  its video with the transcript file already beside it.** On 6 Dec 2026 four helpers each ran yt-dlp at once and
  YouTube answered 429 to two of them (the Stripe and roofer videos were noted from pictures only).
- In Chrome, never `await` long inside `javascript_tool` (it froze at 45s):
  start the clicks with `setTimeout` and return, `computer wait` 10s, then
  `get_page_text`. The transcript text is in the page text once the panel
  has opened, even when the segment count reads 0.
- Do not retry yt-dlp after a 429, and do not reach for browser cookies to
  get past it (refused as unauthorized access).
- **Many videos and a 429: transcribe the downloaded files here instead of using the browser** (7 Dec 2026). The video
  download itself kept working through the 429, so get the `.mp4`, then
  `python scripts/transcribe-video.py <video.mp4>...` (faster-whisper on the CPU, writes `<video>.txt` with times;
  8 videos took a few minutes). The browser route is for one or two: a page saving the transcript as a file works
  once per site, then the browser blocks further downloads (1 of 10 saved).

### 1. Find the video

If the user says it is open, check rather than asking:

- `mcp__claude-in-chrome__tabs_context_mcp` — their real Chrome
- `mcp__Claude_Browser__tabs_context` — the in-app Browser pane

### 2. Clear the ad FIRST, and do not pause it

**Pausing the video pauses the ad, so the ad never ends.** This wedges
the whole flow and is easy to cause, because pausing is the natural first
move. Verified repeatedly.

The reliable opener: `muted = true`, **`play()`**, wait ~7s, click
`.ytp-skip-ad-button, .ytp-ad-skip-button-modern`, wait, click again.
Confirm with `!document.querySelector('.ad-showing')` and a real
`duration` before doing anything else. A `duration` of 32s or 58s is the
ad, not the video.

Mid-roll ads reset `currentTime` to 0 and silently swallow seeks. If a
seek lands at 0, check for an ad before assuming the seek failed.

### 3. Open the transcript panel — click ONE button, once

**The button now lives inside the description** (verified 25 Nov 2026, 8
videos in a row): expand the description first, then click Show
transcript. One script does both and needs no screenshot; run it, then
`computer wait` 8 s and `get_page_text`:

```js
const e = document.querySelector('#description-inline-expander #expand'); if (e) e.click();
setTimeout(() => { const b = [...document.querySelectorAll('button, tp-yt-paper-button')]
  .find(x => /^show transcript/i.test(((x.innerText||'') + ' ' + (x.getAttribute('aria-label')||'')).trim()));
  if (b) b.click(); }, 2000);
```

If no button is found (the page below the player still loading), scroll
down, `find` "more" in the description and "Show transcript", and click
each by its ref. That worked when scripted clicks found nothing.

The older one-step version:

```js
const btn = [...document.querySelectorAll('button, tp-yt-paper-button')]
  .find(e => /^show transcript/i.test(((e.innerText||'') + ' ' + (e.getAttribute('aria-label')||'')).trim()));
if (btn) btn.click();
```

Anchor on `^show transcript`. A loose `/transcript/i` match also selects
**"Close transcript"**, and clicking the whole set toggles the panel shut
— indistinguishable from it never opening. Click once, then poll for up
to ~20s.

If the panel opens but stays empty, **`navigate` to the same URL and
retry**. That fixes it most of the time.

### 4. Read it

`ytd-transcript-segment-renderer` is **one of two** transcript formats
YouTube now serves. Verified 15 Sep 2026 on consecutive videos: one
returned 774 of those segments; the next returned **0** — and its
transcript was fully loaded anyway, in a newer format with `Chapter N:`
headings and `"N seconds"` labels under each line.

So **a segment count of 0 does not mean the transcript failed.** Poll
`ytd-transcript-segment-renderer` as a hint, but if it stays at 0, call
`get_page_text` before retrying or reloading — the text is usually there.
Retrying on a false zero wastes a reload and can re-trigger an ad.

`get_page_text` returns the whole transcript in one call in either format.

**Output limits differ by surface.** `claude-in-chrome`'s
`javascript_tool` truncates around 1,000 characters, so never return a
transcript through it. `Claude_Browser`'s returns several thousand
comfortably (6,200 verified).

For a very long video `get_page_text` truncates around 50k and saves the
rest to a file — read that file rather than re-fetching.

## Fallback: harvest the caption track

When the transcript panel never populates — spinner forever, across
reloads and viewport widths — the captions still render, and they are a
complete substitute.

1. Enable captions: click `.ytp-subtitles-button` if its `aria-pressed`
   is not `"true"`.
2. `muted = true`, `currentTime = 0`, `playbackRate = 3`, `play()`.
   Not 5: on 5 Dec 2026 a 10-minute video read at 5× lost about half its
   sentences (captions changed faster than the 150 ms poll caught them,
   4,058 characters kept). At 3× it takes a third longer and keeps them.
3. Start a `setInterval` at ~150ms that pushes the joined innerText of
   `.ytp-caption-segment` into an array whenever it changes.
4. **Return immediately.** Do not await the run inside one call — the
   renderer freezes and every tool times out at 45s. Wait in separate
   short calls (`computer wait` maxes at 10s per action; batch several).
5. A 12.5-minute video takes ~250s of wall clock at 3×.

**Reconstruct by overlap, not by deduplication.** YouTube repaints the
caption box cumulatively, so the raw capture is hugely duplicated —
51,120 characters for a 12-minute video. For each new capture, find the
longest suffix of the accumulated output that is a prefix of the new
text, and append only the remainder. That yielded 12,162 characters of
clean, readable prose from the same capture.

Caveat: captions drop speaker changes and punctuation is approximate.
Mark quotes obtained this way as caption-derived when precision matters.

## Two dead ends — do not repeat these

1. **Fetching the caption `baseUrl` directly.** Returns **HTTP 200 with
   an empty body**; it needs a proof-of-origin token. `&fmt=json3` and
   `&fmt=vtt` fail identically, signed in or not.
2. **The InnerTube `get_transcript` endpoint.** Returns **400
   "Precondition check failed"**.

(A third, POSTing to a local HTTP server, is blocked by Chrome's Private
Network Access and hangs until timeout.)

## Frames — when to spend them

(In the browser, for when the file cannot be downloaded. With the file, use the watching method at the top:
every cut on one sheet beats any number of seeks.)

Once the tab is visible, seeking and screenshotting works and is often
the difference between a good note and a wrong one. On this backlog,
frames repeatedly contained the thing the narration skipped or got vague
about.

**For design, UI, or website-psychology videos, always sample frames** —
never transcript alone. Standing instruction, and it has repeatedly
proved right: the layout constructions, the before/after states, the
actual numbers on a chart and the anatomy of a reference are all things
the narration gestures at and never states. Nearly every "frame-verified"
line worth keeping came from looking after the words went vague.

**Also sample when the value is in what it SHOWS:** redesign
walkthroughs, real dashboards, ad libraries, layout critiques.

**Skip them for talking heads and tool round-ups** — check one frame, and
if there is no screen content, stop.

Zoom to the player rect rather than screenshotting the whole page; it
costs less and reads better:

```js
document.querySelector('video').getBoundingClientRect();
```

Scroll to top first, or the player will be off-screen.

**For motion** — animation, transitions, scroll effects — a single still
cannot settle the question. Capture a burst of frames a few hundred ms
apart and compare, and say plainly when a motion claim could only be
partly verified.

Do not call `.ytp-fullscreen-button`; it wedged the renderer in testing.

### Three capture traps that produce valid-looking wrong frames

All verified 15 Sep 2026. The first two are dangerous precisely because
the capture **succeeds** — nothing errors, and the image looks plausible.

**1. A paused seek can leave the thumbnail on top.** Setting
`currentTime` on a paused video sometimes leaves YouTube's poster overlay
(the video thumbnail with a play button) covering the player. The zoom
captures it cleanly. Six frames of one video came back as the same
thumbnail before this was noticed. **Fix: play ~1.5s at each timestamp,
then pause, then capture:**

```js
const v = document.querySelector('video');
v.muted = true; v.currentTime = 248;
await v.play(); await new Promise(r => setTimeout(r, 1500)); v.pause();
```

And **look at each frame before trusting it** — if consecutive frames at
different timestamps are identical, it is the overlay.

**2. A navigated page has no user activation, so `play()` gets refused.**
A page reached by `navigate` has `navigator.userActivation.hasBeenActive
=== false`. Chrome then permits only muted autoplay — and YouTube re-syncs
its own volume state onto the element, so `muted = true` does not reliably
stick. Symptom: `NotAllowedError: play() failed because the user didn't
interact with the document first`, often after several captures already
failed with "Image omitted due to error".

**Fix: one trusted click on a neutral element** — the video title, not
the player, so playback is not toggled — via `computer left_click`. That
sets `hasBeenActive` to `true` and every later `play()` works. Script
`.click()` does not count; it must be real input.

**3. Driving two tabs in one window breaks both.** Only the foreground
tab decodes. Acting on a second tab pulls focus, so the first goes
hidden mid-capture (errored images, interrupted `play()`), while the
second — hidden from the start — never decodes (`duration: null`, empty
transcript) and a long await in it freezes the renderer past the 45s
timeout. **Watch one video at a time, in one tab.** Parallelise the
note-writing, not the watching.

## When the page wedges

Long JS calls freeze the renderer and every tool then times out at 45s.
`navigate` to the same URL to reset, wait ~5s, retry.

## Turning it into notes

A transcript is not a summary. Structure around what the reader can do:

**Lead with the single transferable idea**, in their words if it is
sharp. Most videos have exactly one.

**Then the mechanics** — actual prompts, settings, numbers, commands.
Quote precise figures; these cannot be reconstructed later.

**Mark what was frame-verified** and what came only from narration. The
distinction is the whole value of having looked.

**Then what to discount, plainly.** Nearly every such video has a funnel:
a free community, a paid course, an affiliate link, a "10X" title. Say
so. Note where the presenter skipped something hard (mobile,
accessibility, cost) and where a claim is asserted rather than measured.
**Read the comments** — on this backlog the sharpest correction was in
the comments more often than not. An empty or astroturfed comment section
is itself a signal about how much scrutiny the claims have had.

**Then what it means here.** Does this apply, does it duplicate something
that already exists, what would it cost to adopt. A tip that conflicts
with the project's locked decisions is a conflict to flag, not advice to
relay.

**Where a video runs long or lists many items**, group by theme rather
than replaying the order, and drop the padding. A "50 tips" video does
not contain 50 useful tips.

**Count sources across videos.** A claim made by four unrelated creators
is worth more than one made emphatically by one. Say which number it is.

## Rules

- **Never invent content.** If the transcript could not be retrieved, say
  so and offer alternatives. A plausible summary of an unwatched video is
  the worst possible output.
- **Auto-generated captions mangle names and jargon.** "Clling" is Kling,
  "Claude" appears as "cloud", "ROAS" as "rorowaz". Correct silently when
  the intent is obvious; flag it when it is not.
- **Attribute ideas to whoever the video credits**, not the presenter.
- **Say which method you used** — transcript panel, caption harvest,
  frames, or the presenter's own live site. Never imply more than you did.
- If the project keeps durable notes (an Obsidian vault, a docs folder),
  write the extraction there rather than leaving it in chat.

## Batch mode: a whole queue in one tab (verified 21 Sep 2026, 8 videos)

The route that finally worked end to end, after the in-app pane and the
transcript panel both failed repeatedly:

- **Use the user's real browser (claude-in-chrome) and have them bring it to
  the front.** The in-app pane goes `hidden` the moment the user types in the
  chat, and hidden means captions freeze (rAF suspended) while playback keeps
  running. A real browser window the user leaves in front stays `visible`.
- **One tab, one in-page `setInterval`, and `#movie_player.loadVideoById(id)`
  to advance.** It swaps videos without a navigation, so the interval, the
  capture array and all state survive the whole queue. Pause the video when
  `visibilityState !== 'visible'` so nothing is skipped if the user looks away.
- **Save each line to `localStorage` as you go.** A reload wiped an unsaved
  capture once; never again.
- **Detect the end with `mp.getPlayerState() === 0` or
  `mp.getCurrentTime() >= mp.getDuration() - 0.8`, NOT with the `<video>`
  element.** When a mid-roll ad finishes, `.ad-showing` drops a tick before
  the element switches back, so `v.currentTime >= v.duration` fires on the
  AD's duration and the queue jumps to the next video, silently dropping the
  rest. The player API reports the real video.
- **Scripted clicks on Skip are ignored.** Real clicks work: compute the
  button's rect × (screenshot frame width / `innerWidth`) and click it with
  `computer`. On a 1272-wide frame at scale 1 it sat at (716, 405).
- **Reading it back:** YouTube's page enforces Trusted Types, so
  `innerHTML` throws. Build a `<pre>` with `textContent`, replace the body,
  then `get_page_text` returns ~45k characters in one call.
- **Frames while it runs:** `computer zoom` on the player rect every ~8-16 s
  of wall clock (40-80 s of video at 5×) at scale 0.45 was enough to catch
  the on-screen prompts, prices and UI the narration skipped.
