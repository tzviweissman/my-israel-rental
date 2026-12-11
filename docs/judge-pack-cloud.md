# Judge pack in the cloud (no browser of its own)

For the daily self-improvement run and any session that may not launch a browser from the shell (Tzvi, 11 Dec 2026).
The session takes the pictures with its own cloud browser tools, saves them under `<build>/judge/shots/`, writes
`manifest.json`, then runs:

    python3 -I scripts/judge_pack_cloud.py <build folder>

That writes the same `<build>/judge/` files and `BRIEF.md` as `scripts/judge-pack.mjs`, so `judges.mjs` reads it
unchanged. On a computer with Playwright, keep using `judge-pack.mjs`: it also measures feel, bursts and films.

## Which address to open

Every build in `scrollcraft/published.json` is already live at its business's own page:
`https://myisraelrental.com/business/<slug>`, where `<slug>` is the key in that file and `folder` is its build under
`scrollcraft/builds/`. Its other pages are `/business/<slug>/<page>` (for example `/shop`). Pick the build whose folder
changed most recently in git. A build that is not in that file has no public address yet: skip it and say so in the
report, because the cloud browser cannot open localhost or a file on Tzvi's computer.

## The pictures to take

Open that address in the cloud browser. Resize the window to each size
before its shots, and save each with a screenshot that keeps a file, copied into `judge/shots/` under the name below.

| Picture | Size | How | Names |
|---|---|---|---|
| Every page, screen by screen | 1280x800 | scroll one screen at a time, top to bottom, up to 16 | `<page>-1.png` ... |
| Opening | 1366x800 and 390x844 | reload, then a shot at about 0.4, 0.7, 1.0, 1.4, 1.8, 2.2, 2.7 and 3.4 s | `open-<size>-<ms>.png` |
| Flow | 1280x800 and 390x844 | the home page every half screen, up to 40 | `flow-<size>-<y>.png` |
| Sections | 1366x800 and 390x844 | each judge.json `sections` entry scrolled into view | `sec-<name>-<size>.png` |
| Scroll | 1366x800 | each judge.json `motion` pair: five shots from the first section to the second | `scroll-<a>-<b>-<n>.png` |
| Close-ups | 1366x800 | each judge.json `closeups` element, cropped at real size | `closeup-<n>.png` |

Real times in the cloud browser are rough, so label each opening shot with the time it was actually taken.

## manifest.json

```json
{
  "pages": {"index": ["index-1.png", "index-2.png"], "order": ["order-1.png"]},
  "opening": {"1366x800": [{"file": "open-1366x800-400.png", "t": 400}],
              "390x844": [{"file": "open-390x844-400.png", "t": 400}]},
  "flow": {"1280x800": [{"file": "flow-1280x800-0.png", "y": 0}],
           "390x844": [{"file": "flow-390x844-0.png", "y": 0}]},
  "sections": {"footer": {"1366x800": "sec-footer-1366x800.png", "390x844": "sec-footer-390x844.png"}},
  "scroll": {"film-to-occasion": ["scroll-film-occasion-1.png"]},
  "closeups": ["closeup-1.png"]
}
```

Only `pages.index` and two `## Compared` pictures in REFERENCES.md are required; the rest is used when present.

## What the cloud pack cannot show

- Feel: `check-feel.mjs` needs a browser, so BRIEF.md says `Feel: UNMEASURED (cloud pack ...)`.
- Bursts, film-check sheets and motion-through sheets are not made. Judges see motion only from the opening and scroll
  frames, so a cloud score for motion is a floor, not a ceiling.
