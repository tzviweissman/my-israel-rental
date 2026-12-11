#!/usr/bin/env python3
"""Checks that must pass before the server (this backend) goes live.

Added 11 Dec 2026 (Tzvi: "make sure that nothing is deployed without all the checks").

Railway runs this as the build command in backend/railway.json, after it has installed requirements.txt:
    python scripts/predeploy_check.py
A failure stops the build, nothing is published, and the server that is live stays live.
Run it yourself the same way from backend/ (with the backend's packages installed).

What it checks, in order (it stops at the first failure):
  1. Every .py file compiles (syntax).
  2. The server loads: `import server` with the production variables removed and a database address that
     goes nowhere, so a missing package, a bad import or an error at load time is caught here and not by
     the healthcheck after the switch.
  3. The tests in tests/, except the files listed in tests/predeploy_skip.txt (they need a real MongoDB,
     or are a known failure; the file says why). Tests that call the live API skip themselves here,
     because TEST_API_BASE points at an address nothing listens on.
The test-only packages in requirements-predeploy.txt go into a temporary folder that is deleted afterwards.

No step can reach the live database or a real key: only PATH, HOME and a few harmless variables are passed on.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
SKIP_FILE = BACKEND / "tests" / "predeploy_skip.txt"
TEST_REQS = BACKEND / "requirements-predeploy.txt"
# Tests that read files outside backend/ (they check the server and the website agree). Found 11 Dec 2026 by
# running this script on a copy of backend/ alone; add a new one here if it fails only on Railway.
CROSS_FOLDER = [
    "tests/test_booking_actions_contract.py",
    "tests/test_cancel_body_fields_contract.py",
    "tests/test_design_tokens_synced.py",
    "tests/test_holiday_fallback_not_stale.py",
    "tests/test_holiday_tables_agree.py",
    "tests/test_instant_booking_lockstep.py",
    "tests/test_listing_price_parity.py",
    "tests/test_page_effects.py",
    "tests/test_property_form_order.py",
    "tests/test_whatsapp_link.py",
]

KEEP = ("PATH", "HOME", "TMPDIR", "LANG", "LC_ALL", "VIRTUAL_ENV", "PIP_CACHE_DIR", "PIP_INDEX_URL",
        "PIP_EXTRA_INDEX_URL", "HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY", "http_proxy", "https_proxy", "no_proxy",
        "SSL_CERT_FILE", "REQUESTS_CA_BUNDLE", "PIP_CERT")
FAKE = {
    # Fails in well under a second, so tests that need a database fail fast instead of hanging.
    "MONGO_URL": "mongodb://127.0.0.1:1/?serverSelectionTimeoutMS=300&connectTimeoutMS=300",
    "DB_NAME": "predeploy_check",
    "JWT_SECRET": "predeploy-check-not-a-secret",
    "TEST_API_BASE": "http://127.0.0.1:9/api",
    "PYTHONDONTWRITEBYTECODE": "1",
}


def clean_env(extra_path: str | None = None) -> dict[str, str]:
    env = {k: os.environ[k] for k in KEEP if k in os.environ}
    # Where the build image keeps system libraries (Nixpacks puts libstdc++ for numpy here). Paths only.
    env.update({k: v for k, v in os.environ.items() if k in ("LD_LIBRARY_PATH", "LIBRARY_PATH") or k.startswith("NIX")})
    env.update(FAKE)
    if extra_path:
        env["PYTHONPATH"] = extra_path
    return env


def run(name: str, args: list[str], env: dict[str, str], timeout: int = 15 * 60) -> None:
    print(f"\n-- {name}", flush=True)
    t = time.time()
    try:
        rc = subprocess.run(args, cwd=BACKEND, env=env, timeout=timeout).returncode
        why = f"exit {rc}"
    except subprocess.TimeoutExpired:
        rc, why = 1, f"took longer than {timeout // 60} minutes"
    secs = time.time() - t
    if rc != 0:
        print(f"\nPREDEPLOY CHECKS FAILED: \"{name}\" ({why}, {secs:.1f}s).", file=sys.stderr)
        print("Nothing was published; the live server is unchanged. Fix the failure above and push again.",
              file=sys.stderr)
        sys.exit(1)
    print(f"-- ok: {name} ({secs:.1f}s)", flush=True)


def skipped_files() -> list[str]:
    out = []
    for line in SKIP_FILE.read_text().splitlines():
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        if not (BACKEND / line).exists():
            print(f"   note: {line} is listed in {SKIP_FILE.name} but no longer exists", flush=True)
            continue
        out.append(line)
    # Railway builds this service from the backend/ folder alone, so tests that compare the server with files
    # in ../frontend or ../shared cannot run there. They still run wherever the whole repository is present.
    if not ((BACKEND.parent / "frontend").is_dir() and (BACKEND.parent / "shared").is_dir()):
        print(f"   note: {len(CROSS_FOLDER)} tests that read ../frontend or ../shared left out: not in this build",
              flush=True)
        out.extend(f for f in CROSS_FOLDER if (BACKEND / f).exists() and f not in out)
    return out


def main() -> None:
    started = time.time()
    py = sys.executable
    print("== Pre-publish checks: server ==", flush=True)

    run("every .py file compiles", [py, "-m", "compileall", "-q", "-x", r"(^|/)(\.?venv|node_modules)/", "."],
        clean_env())

    tmp = tempfile.mkdtemp(prefix="predeploy-")
    try:
        run("install test-only packages (temporary)",
            [py, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", "--no-deps",
             "--target", tmp, "-r", str(TEST_REQS)], clean_env(), timeout=5 * 60)
        env = clean_env(tmp)

        run("server loads (import server)",
            [py, "-c", "import server; print(f'   {len(server.app.routes)} routes')"], env, timeout=3 * 60)

        skip = skipped_files()
        print(f"\n   left out of the tests ({len(skip)} files, see tests/predeploy_skip.txt)", flush=True)
        run("tests in tests/",
            [py, "-m", "pytest", "tests", "-q", "-p", "no:cacheprovider", "-p", "no:warnings",
             *[f"--ignore={f}" for f in skip]], env)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print(f"\nPREDEPLOY CHECKS PASSED: server ({time.time() - started:.0f}s)", flush=True)


if __name__ == "__main__":
    main()
