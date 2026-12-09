"""'Get your own website' (8 Dec 2026): the form takes only the closed set of wants and bounded text."""
import pytest
from pydantic import ValidationError

from routes.marketplace.site_requests import SiteRequestIn


def test_known_wants_only():
    assert SiteRequestIn(wants=['orders', 'stand_out']).wants == ['orders', 'stand_out']
    with pytest.raises(ValidationError):
        SiteRequestIn(wants=['delete_everything'])


def test_text_is_bounded():
    with pytest.raises(ValidationError):
        SiteRequestIn(note='x' * 601)
    with pytest.raises(ValidationError):
        SiteRequestIn(links=['x' * 301])


def test_inspo_links_and_pictures():
    r = SiteRequestIn(links=['www.example.com', ' ', 'https://pin.it/abc'],
                      pictures=['https://res.cloudinary.com/dirvyboe9/image/upload/v1/a.jpg'])
    assert r.links == ['https://www.example.com', 'https://pin.it/abc']
    with pytest.raises(ValidationError):
        SiteRequestIn(pictures=['https://evil.example/a.jpg'])
    with pytest.raises(ValidationError):
        SiteRequestIn(links=['javascript:alert(1) <x>'])


def test_price_is_bounded_and_status_follows_payment():
    from routes.marketplace.site_requests import QuoteIn, PayIn, _out
    assert QuoteIn(amount=1500).currency == 'ILS'
    for bad in ({'amount': 0}, {'amount': -5}, {'amount': 200000}, {'amount': 10, 'currency': 'EUR'}):
        with pytest.raises(ValidationError):
            QuoteIn(**bad)
    with pytest.raises(ValidationError):
        PayIn(payment_token='x')
    assert _out({'status': 'new'})['status'] == 'new'
    assert _out({'status': 'new', 'quote': {'amount': 1}})['status'] == 'quoted'
    assert _out({'status': 'new', 'quote': {'amount': 1}, 'payment': {'amount': 1}})['status'] == 'paid'


def test_nmi_answer_is_read():
    from utils.nmi import parse
    assert parse('response=1&responsetext=SUCCESS&transactionid=42&response_code=100')['approved']
    assert not parse('response=2&responsetext=DECLINE')['approved']
    assert not parse('response=3&responsetext=Invalid+key')['approved']
