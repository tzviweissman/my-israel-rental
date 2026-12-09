"""Paid fal.ai requests (Tzvi, 9 Dec 2026: second seller beside Higgsfield, see scripts/provider-cost.py).

    backend/.venv/Scripts/python scripts/fal.py usage [days]   what fal really charged per model (needs FAL_ADMIN_KEY)
    backend/.venv/Scripts/python scripts/fal.py run <endpoint> '<json input>' <out file> --usd <price you agreed> --why "<why>"

Input "image_url"/"start_image_url" may name a local file: it is sent inline as a data URI. Every request goes to
docs/fal-log.jsonl (who, endpoint, why, agreed price, request id, result). A finished out file is never paid for again.
FAL_KEY comes from backend/.env.local and is never printed.
"""
from __future__ import annotations

import base64
import json
import mimetypes
import ssl
import os
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOG = ROOT / "docs" / "fal-log.jsonl"
# fal.run answers with the system certificates, but its queue status host failed them on 9 Dec 2026 (both test clips
# paid for, then never fetched): use certifi's list for every call.
import certifi  # noqa: E402
CTX = ssl.create_default_context(cafile=certifi.where())


def _key() -> str:
    for line in (ROOT / "backend" / ".env.local").read_text(encoding="utf-8").splitlines():
        if line.startswith("FAL_KEY="):
            return line.split("=", 1)[1].strip()
    return os.environ.get("FAL_KEY") or sys.exit("FAL_KEY missing from backend/.env.local")


def _call(url: str, body: dict | None = None) -> dict:
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Key {_key()}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120, context=CTX) as r:
        return json.load(r)


def _log(entry: dict) -> None:
    with LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps({"t": datetime.now(timezone.utc).isoformat(timespec="seconds"), **entry}) + "\n")


def _inline(args: dict) -> dict:
    out = dict(args)
    for k in ("image_url", "start_image_url", "end_image_url"):
        p = out.get(k)
        if p and not str(p).startswith(("http", "data:")):
            p = ROOT / p if not Path(p).is_absolute() else Path(p)
            mime = mimetypes.guess_type(p.name)[0] or "image/jpeg"
            out[k] = f"data:{mime};base64,{base64.b64encode(p.read_bytes()).decode()}"
    return out


def run(endpoint: str, args: dict, out: Path, usd: float, why: str) -> None:
    if out.exists():
        print(f"{out} already made, not paying again")
        return
    out.parent.mkdir(parents=True, exist_ok=True)
    base = {"endpoint": endpoint, "why": why, "usd_agreed": usd, "out": out.relative_to(ROOT).as_posix(),
            "args": {k: v for k, v in args.items() if not str(v).startswith("data:")}}
    q = _call(f"https://queue.fal.run/{endpoint}", _inline(args))
    _log({**base, "status": "sent", "request": q["request_id"]})
    t0 = time.time()
    while (s := _call(q["status_url"]))["status"] != "COMPLETED":
        if time.time() - t0 > 1200:
            sys.exit(f"still {s['status']} after 20 minutes; request {q['request_id']}")
        time.sleep(5)
    res = _call(q["response_url"])
    url = (res.get("video") or res.get("image") or (res.get("images") or [{}])[0]).get("url")
    with urllib.request.urlopen(url, timeout=300, context=CTX) as r:
        out.write_bytes(r.read())
    _log({**base, "status": "done", "request": q["request_id"], "seconds": round(time.time() - t0)})
    print(f"{out} ({round(time.time() - t0)} s)")


def usage(days: int = 1) -> None:
    """What fal really charged, per model, over the last <days> (fal's own figures, discounts taken off).
    Needs a key allowed to read usage: FAL_ADMIN_KEY in backend/.env.local (the run key cannot, 9 Dec 2026)."""
    key = next((ln.split("=", 1)[1].strip() for ln in (ROOT / "backend" / ".env.local").read_text(encoding="utf-8")
                .splitlines() if ln.startswith("FAL_ADMIN_KEY=")), None) or sys.exit(
        "Add FAL_ADMIN_KEY (a fal key with usage/admin rights) to backend/.env.local to read real charges")
    start = (datetime.now(timezone.utc).replace(hour=0, minute=0, second=0) -
             __import__("datetime").timedelta(days=days - 1)).strftime("%Y-%m-%dT%H:%M:%SZ")
    req = urllib.request.Request(f"https://api.fal.ai/v1/models/usage?start={start}&expand=time_series",
                                 headers={"Authorization": f"Key {key}"})
    with urllib.request.urlopen(req, timeout=60, context=CTX) as r:
        data = json.load(r)
    total = 0.0
    for b in data.get("time_series", []):
        for x in b.get("results", []):
            total += x.get("cost_total", x.get("cost", 0))
            print(f"{b['bucket'][:10]}  {x['endpoint_id']:48} {x['quantity']} {x['unit']}  ${x.get('cost_total', x.get('cost'))}")
    print(f"total since {start[:10]}: ${round(total, 3)}")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["usage"]:
        sys.exit(usage(int(a[1]) if len(a) > 1 else 1))
    if len(a) < 4 or a[0] != "run" or "--usd" not in a or "--why" not in a:
        sys.exit(__doc__)
    run(a[1], json.loads(a[2]), ROOT / a[3], float(a[a.index("--usd") + 1]), a[a.index("--why") + 1])
