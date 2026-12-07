from routes.admin.site_results import ab_verdict
from utils.view_tracking import ab_of


def test_ab_of():
    assert ab_of("Hero-Photo:B") == "hero-photo:b"
    assert ab_of("hero:c") is None and ab_of("a b:a") is None and ab_of(None) is None


def test_ab_verdict():
    assert ab_verdict((100, 50), (100, 5)) == "early"
    assert ab_verdict((400, 100), (400, 104)) == "tie"
    assert ab_verdict((400, 140), (400, 80)) == "a"
    assert ab_verdict((400, 80), (400, 140)) == "b"
