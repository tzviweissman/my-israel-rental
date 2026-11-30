"""Paid choices on a 'choose up to N' product (orders.choice_line, pick_sides; Bawk Bawk, 30 Nov 2026):
a choice's own price is added, extra picks past `picks_included` cost `more_price` once, and free sides
come from one group of the listing, more of them with the extra. No API needed."""
import pytest

from routes.marketplace.orders import choice_line, pick_sides

FL = [{"id": "fire", "name": "Fire Poppers"}, {"id": "bbq", "name": "Sticky BBQ"},
      {"id": "grill", "name": "Grilled Chicken", "price": 5}, {"id": "parg", "name": "Pargiot", "price": 10}]
SAUCE = {f"s{i}": {"id": f"s{i}", "name": n, "group": "Signature Sauces"} for i, n in enumerate(["Ranch", "Maple", "Chipotle", "Mayo", "Beer"])}
PRODUCTS = {**SAUCE, "fries": {"id": "fries", "name": "Fries", "group": "Sides"}}
PLATTER = {"name": "Small Platter", "price": 80, "options": FL, "picks": 3, "sides_from": "Signature Sauces", "sides": 1}
WAFFLE = {"name": "Half Waffle", "price": 10, "options": FL, "picks": 2, "picks_included": 1, "more_price": 12,
          "sides_from": "Signature Sauces", "sides": 1, "sides_more": 2}


def test_choice_prices_are_added():
    price, name, f = choice_line(PLATTER, ["fire", "grill", "parg"], ["s0"], PRODUCTS)
    assert price == 95 and name == "Small Platter (Fire Poppers, Grilled Chicken, Pargiot; Ranch)"
    assert f["sides"] == ["Ranch"] and f["option_ids"] == ["fire", "grill", "parg"]


def test_extra_picks_cost_once_and_allow_more_sides():
    assert choice_line(WAFFLE, ["fire"], ["s0"], PRODUCTS)[0] == 10
    price, _, f = choice_line(WAFFLE, ["fire", "bbq"], ["s0", "s1"], PRODUCTS)
    assert price == 22 and f["sides"] == ["Ranch", "Maple"]
    with pytest.raises(ValueError):  # two sauces need the extra
        choice_line(WAFFLE, ["fire"], ["s0", "s1"], PRODUCTS)


def test_sides_must_come_from_the_group():
    for bad in (["fries"], ["s0", "s0"], ["nope"], ["s0", "s1"]):
        with pytest.raises(ValueError):
            pick_sides(PLATTER, bad, PRODUCTS)
    assert pick_sides({"name": "Box"}, [], PRODUCTS) == []
    with pytest.raises(ValueError):  # a product without sides takes none
        pick_sides({"name": "Box"}, ["s0"], PRODUCTS)


def test_old_picks_product_unchanged():
    old = {"name": "Medium Platter", "price": 115, "options": FL[:2], "picks": 3}
    assert choice_line(old, ["fire", "bbq"], [], PRODUCTS)[:2] == (115, "Medium Platter (Fire Poppers, Sticky BBQ)")
    with pytest.raises(ValueError):
        choice_line(old, [], [], PRODUCTS)
