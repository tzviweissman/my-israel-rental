"""A tap's section and part are kept only as short plain names (visit_data._name, 6 Dec 2026)."""
from routes.marketplace.visit_data import _name


def test_section_names():
    assert _name("flavours-wall") == "flavours-wall" and _name("3") == "3" and _name("scroll-film price-menu") == "scroll-film price-menu"
    assert _name(None) is None and _name("") is None
    assert _name("<script>") is None and _name("a" * 61) is None and _name("שלום") is None
