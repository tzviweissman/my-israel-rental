"""One site's results from the live database, for the start of a rebuild (Tzvi, 7 Dec 2026: "Do all 3").

    backend/.venv/Scripts/python scripts/site-results.py <slug> [days]

Runs the Super Admin "Site results" endpoint itself (backend/routes/admin/site_results.py, read only) and prints what
the next round of a site should start from: its taps per 100 visitors against all sites, each of its parts against
the all-sites average (above or below), its last change before and after, and any site test. Run it from the main
checkout, where the railway CLI is linked; the database address is never printed. Few visitors (under 50) means a
hint, not a finding: say so in the plan.
"""
import asyncio
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _railway_var(name: str) -> str:
    out = subprocess.run(["railway", "variables", "--service", "my-israel-rental Backend", "--kv"],
                         capture_output=True, text=True, shell=True).stdout
    return next((ln.split("=", 1)[1] for ln in out.splitlines() if ln.startswith(name + "=")), "")


async def main(slug: str, days: int) -> None:
    for k in ("MONGO_URL", "DB_NAME"):
        os.environ[k] = _railway_var(k)
        if not os.environ[k]:
            sys.exit(f"could not read {k} from Railway (run this from the main checkout, where railway is linked)")
    os.environ.setdefault("JWT_SECRET", "unused-by-this-read")
    sys.path.insert(0, str(ROOT / "backend"))
    os.chdir(ROOT / "backend")
    from routes.admin.site_results import site_results
    d = await site_results(days=days, payload={"role": "admin"})
    s = next((x for x in d["sites"] if x["slug"] == slug), None)
    if not s:
        sys.exit(f"{slug}: not in the site results (no business with that slug, or not in backend/data/site_parts.json)")
    avg = d["total"]["acts_per100"]
    rank = [x["slug"] for x in d["sites"]].index(slug) + 1
    print(f"{s['name']}, last {days} days{' (FEW VISITORS: a hint, not a finding)' if s['few'] else ''}")
    print(f"  visitors {s['visitors']}, contact taps {s['contact']}, order taps {s['order_taps']}, website orders {s['orders']}, shop page views {s['shop_views']}")
    print(f"  taps per 100 visitors {s['acts_per100']} (all sites {avg}); place {rank} of {len(d['sites'])}")
    c = s.get("change")
    if c:
        print(f"  last change {c['changed']}: {c['before']['per100']} before -> {c['after']['per100']} after ({c['days']} days each side)")
    parts = {p["part"]: p for p in d["parts"]}
    print("  its parts, taps per 100 visitors over every site that has them, against all sites:")
    for pid in s["parts"]:
        p = parts.get(pid)
        if p and p["acts_per100"] is not None and avg is not None:
            mark = "above" if p["acts_per100"] > avg else "below"
            print(f"    {mark:5} {p['acts_per100']:>6}  {p['name']} ({p['sites']} sites{', few visitors' if p['few'] else ''}; {s['part_taps'].get(pid, 0)} taps in it here)")
    for t in (x for x in d["tests"] if x["slug"] == slug):
        print(f"  site test '{t['test']}': A {t['a']['per100']} ({t['a']['visitors']} visitors), B {t['b']['per100']} ({t['b']['visitors']}): {t['verdict']}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    asyncio.run(main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 90))
