"""One site's results from the live database, for the start of a rebuild (Tzvi, 7 Dec 2026: "Do all 3").

    backend/.venv/Scripts/python scripts/site-results.py <slug> [days]

Runs the Super Admin "Site results" endpoint itself (backend/routes/admin/site_results.py, read only) and prints what
the next round of a site should start from: its taps per 100 visitors against all sites, each of its parts against
the all-sites average (above or below), its last change before and after, and any site test. Run it from the main
checkout, where the railway CLI is linked; the database address is never printed. Few visitors (under 50) means a
hint, not a finding: say so in the plan.

    backend/.venv/Scripts/python scripts/site-results.py --tests [days]

Every site test against the test list (docs/parts/tests.tsv), for the weekly report (Tzvi, 7 Dec 2026: "Do all 4"):
each test on its own sites and pooled over every site that runs it, the decided ones with what to do about them,
and the queued tests next in line. It proposes only: a winner changes the starter or a rule after Tzvi's yes.
"""
import asyncio
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _railway_var(name: str) -> str:
    # the railway CLI is linked to the main checkout only: from a worktree (a fresh copy of main, as the weekly job
    # uses) it is asked from the main checkout, found through git's shared folder
    common = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], cwd=ROOT,
                            capture_output=True, text=True).stdout.strip()
    for where in dict.fromkeys([ROOT, Path(common).parent if common else ROOT]):
        out = subprocess.run(["railway", "variables", "--service", "my-israel-rental Backend", "--kv"],
                             capture_output=True, text=True, shell=True, cwd=where).stdout
        v = next((ln.split("=", 1)[1] for ln in out.splitlines() if ln.startswith(name + "=")), "")
        if v:
            return v
    return ""


def tests_report(d: dict, rows: list[dict]) -> list[str]:
    """The weekly lines: a test is judged pooled when it runs on 2+ sites, else on its one site."""
    listed = {r["id"]: r for r in rows}
    pooled = {t["test"]: t for t in d.get("pooled_tests", [])}
    one = {t["test"]: t for t in d.get("tests", []) if t["test"] not in pooled}
    out = []
    for name, t in [*pooled.items(), *one.items()]:
        where = f"{len(t['sites'])} sites together" if "sites" in t else t["slug"]
        nums = f"A {t['a']['per100']} ({t['a']['visitors']} visitors), B {t['b']['per100']} ({t['b']['visitors']})"
        r = listed.get(name)
        if not r:
            out.append(f"NOT IN THE LIST  {name} on {where}: {nums}: add it to docs/parts/tests.tsv")
        elif t["verdict"] in ("a", "b", "tie"):
            keep = {"a": f"keep A ({r['a']}); record B as tried and lost", "b": f"make B the default ({r['b']}) in the starter or rule it came from",
                    "tie": "no difference: keep the simpler one and record the tie"}[t["verdict"]]
            out.append(f"DECIDED  {name} ({r['idea']}) on {where}: {nums}: {t['verdict'].upper() if t['verdict'] != 'tie' else 'tie'}. Proposal: {keep}; then status {t['verdict'] + '-won' if t['verdict'] != 'tie' else 'tie'} in tests.tsv. Ask Tzvi.")
        else:
            out.append(f"running  {name} on {where}: {nums}: too early (each version needs {d.get('ab_min', 150)})")
    queued = [r for r in rows if r["status"] == "queued" and r["id"] not in pooled and r["id"] not in one]
    out += [f"next  {r['id']} ({r['fits']}): {r['idea']}: B = {r['b']}" for r in queued[:3]]
    return out or ["no site tests and nothing queued"]


def _tests_rows() -> list[dict]:
    lines = (ROOT / "docs" / "parts" / "tests.tsv").read_text(encoding="utf8").splitlines()
    head = lines[0].split("\t")
    return [dict(zip(head, ln.split("\t") + [""] * len(head))) for ln in lines[1:] if ln.strip()]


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
    if slug == "--tests":
        print("\n".join(tests_report(d, _tests_rows())))
        return
    s = next((x for x in d["sites"] if x["slug"] == slug), None)
    if not s:
        sys.exit(f"{slug}: not in the site results (no business with that slug, or not in backend/data/site_parts.json)")
    avg = d["total"]["acts_per100"]
    rank = [x["slug"] for x in d["sites"]].index(slug) + 1
    print(f"{s['name']}, last {days} days{' (FEW VISITORS: a hint, not a finding)' if s['few'] else ''}")
    print(f"  visitors {s['visitors']}, people who tapped contact {s['contact']}, tapped order {s['order_taps']}, website orders {s['orders']} (not the owner's own), shop page views {s['shop_views']}")
    print(f"  people tapping per 100 visitors {s['acts_per100']} (all sites {avg}); place {rank} of {len(d['sites'])}")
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
    if s.get("reach_views"):
        print(f"  how far visitors got ({s['reach_views']} page views since 7 Dec 2026; the biggest drop is the section to fix first):")
        print("    " + ", ".join(f"#{k} {v}%" for k, v in s["section_reach"]))
    for t in (x for x in d["tests"] if x["slug"] == slug):
        print(f"  site test '{t['test']}': A {t['a']['per100']} ({t['a']['visitors']} visitors), B {t['b']['per100']} ({t['b']['visitors']}): {t['verdict']}")
    for t in (x for x in d.get("pooled_tests", []) if slug in x["sites"]):
        print(f"  the same test on {len(t['sites'])} sites together: A {t['a']['per100']} ({t['a']['visitors']}), B {t['b']['per100']} ({t['b']['visitors']}): {t['verdict']}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")   # ₪ and Hebrew names on a Windows console
    if sys.argv[1:2] == ["--selftest"]:
        ab = lambda v, n: {"visitors": v, "acts": n, "per100": round(100 * n / v, 1)}
        rows = _tests_rows()
        d = {"ab_min": 150, "pooled_tests": [{"test": "repeat-action", "sites": ["x", "y"], "verdict": "b", "a": ab(200, 8), "b": ab(200, 20)}],
             "tests": [{"slug": "x", "test": "repeat-action", "verdict": "early", "a": ab(100, 4), "b": ab(100, 10)},
                       {"slug": "z", "test": "why-field", "verdict": "early", "a": ab(30, 1), "b": ab(30, 2)}]}
        lines = tests_report(d, rows)
        assert lines[0].startswith("DECIDED  repeat-action") and "make B the default" in lines[0], lines
        assert lines[1].startswith("running  why-field on z") and all("repeat-action" not in x for x in lines[2:])
        assert lines[2].startswith("next  costs-in-basket") and len(lines) == 5, lines
        print("\n".join(lines))
        sys.exit(0)
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    asyncio.run(main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 90))
