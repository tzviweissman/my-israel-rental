from routes.admin.site_results import ab_verdict, pool_tests
from utils.view_tracking import ab_of


def test_ab_of():
    assert ab_of("Hero-Photo:B") == "hero-photo:b"
    assert ab_of("hero:c") is None and ab_of("a b:a") is None and ab_of(None) is None


def test_ab_verdict():
    assert ab_verdict((100, 50), (100, 5)) == "early"
    assert ab_verdict((400, 100), (400, 104)) == "tie"
    assert ab_verdict((400, 140), (400, 80)) == "a"
    assert ab_verdict((400, 80), (400, 140)) == "b"


def test_pool_tests():
    one = lambda slug, a, b: {"slug": slug, "test": "price-in-add", "a": {"visitors": a[0], "acts": a[1]}, "b": {"visitors": b[0], "acts": b[1]}}
    tests = [one("x", (90, 10), (90, 20)), one("y", (80, 8), (80, 18)), {**one("z", (5, 1), (5, 1)), "test": "alone"}]
    [p] = pool_tests(tests)
    assert p["test"] == "price-in-add" and p["sites"] == ["x", "y"]
    assert p["a"] == {"visitors": 170, "acts": 18, "per100": 10.6} and p["b"]["visitors"] == 170
    assert p["verdict"] == "b"   # each site alone is "early" (under 150 a version), together they decide
