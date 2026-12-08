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
