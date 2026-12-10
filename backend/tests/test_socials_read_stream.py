"""/marketplace/socials/read?stream=1 sends the pictures, then the fields, then the whole answer, one JSON line each, so the
sign-up's preview fills in as the read goes. No network, no paid reader: the page fetch and the reader are played."""
import asyncio
import json

from fastapi import FastAPI
from fastapi.testclient import TestClient

from routes.deps import verify_token
from routes.marketplace import product_extract as pe

PAGE = "<html><head><meta property='og:image' content='https://x.co.il/cover.jpg'></head><body>" + "Fresh challah " * 30 + "</body></html>"


def _client(monkeypatch, read_ad):
    async def fetch(url):
        return PAGE, url

    async def no_shop(base):
        return {"products": [], "meta": {}, "pages": []}

    async def no_photos(fields, catalog, declared):
        fields["photos_copied"] = True

    monkeypatch.setattr(pe, "_fetch", fetch)
    monkeypatch.setattr(pe, "_shop_catalog", no_shop)
    monkeypatch.setattr(pe, "_same_site_links", lambda page, end: [])
    monkeypatch.setattr(pe, "_read_ad", read_ad)
    monkeypatch.setattr(pe, "_product_photos", no_photos)
    monkeypatch.setattr(pe, "check_rate", lambda *a, **k: None)
    monkeypatch.setattr(pe, "ANTHROPIC_API_KEY", "test")
    app = FastAPI()
    app.include_router(pe.router)
    app.dependency_overrides[verify_token] = lambda: {"user_id": "u1"}
    return TestClient(app)


def test_parts_arrive_in_order(monkeypatch):
    async def read_ad(text, images, user, **kw):
        await asyncio.sleep(0)
        return {"title": "Cohen Bakery", "description": "Fresh challah"}

    res = _client(monkeypatch, read_ad).post("/marketplace/socials/read?stream=1", json={"links": {"website": "cohenbakery.co.il"}})
    assert res.status_code == 200, res.text
    assert res.headers["content-type"].startswith("application/x-ndjson")
    lines = [json.loads(x) for x in res.text.splitlines() if x.strip()]
    assert [next(iter(x)) for x in lines] == ["pictures", "fields", "done"], lines
    assert lines[0]["pictures"]["cover"] == "https://x.co.il/cover.jpg"
    assert lines[1]["fields"]["title"] == "Cohen Bakery"
    assert lines[2]["done"]["fields"]["photos_copied"] is True


def test_failure_ends_with_an_error_line(monkeypatch):
    async def read_ad(text, images, user, **kw):
        raise pe.HTTPException(status_code=503, detail="busy")

    lines = [json.loads(x) for x in _client(monkeypatch, read_ad).post(
        "/marketplace/socials/read?stream=1", json={"links": {"website": "cohenbakery.co.il"}}).text.splitlines() if x.strip()]
    assert lines[-1] == {"error": "busy", "status": 503}


def test_without_stream_answers_as_before(monkeypatch):
    async def read_ad(text, images, user, **kw):
        return {"title": "Cohen Bakery"}

    data = _client(monkeypatch, read_ad).post("/marketplace/socials/read", json={"links": {"website": "cohenbakery.co.il"}}).json()
    assert data["fields"]["title"] == "Cohen Bakery" and data["read"] == ["website"]
