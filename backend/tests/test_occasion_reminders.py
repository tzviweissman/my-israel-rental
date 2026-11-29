"""Remind me next year (occasion_reminders.py): the dates and the words. Pure, no server."""
import datetime as dt

from routes.marketplace.occasion_reminders import first_date, message, next_date

T = dt.date(2026, 11, 29)


def test_birthday_next_year_when_this_one_is_close():
    assert next_date("birthday", "12-03", T) == dt.date(2026, 12, 3)
    assert first_date("birthday", "12-03", T) == dt.date(2027, 12, 3)   # ordered for this week's: remind next year
    assert first_date("birthday", "06-10", T) == dt.date(2027, 6, 10)


def test_leap_day_and_holidays():
    assert next_date("birthday", "02-29", dt.date(2027, 1, 1)) == dt.date(2027, 2, 28)
    assert first_date("chanukah", None, T) == dt.date(2027, 12, 25)     # 5 Dec 2026 is under a month away
    assert first_date("pesach", None, T) == dt.date(2027, 4, 22)


def test_message_names_who_and_links():
    r = {"lang": "en", "occasion": "birthday", "occasion_date": "2027-12-03", "for_name": "Mom"}
    subject, line = message(r, "Boxed Israel", "https://x/o")
    assert subject == "Mom's birthday is on 03.12" and "https://x/o" in line and line.endswith("(Reply STOP to stop)")
    r.update(occasion="pesach", for_name="Mom")
    assert "Mom" not in message(r, "B", "L")[1]
    r["lang"] = "he"
    assert "פסח" in message(r, "B", "L")[1]


def test_holiday_soon_only_gift_holidays_within_three_weeks():
    from routes.marketplace.occasion_reminders import holiday_soon
    assert holiday_soon(T)["key"] == "chanukah"             # 5 Dec 2026
    assert holiday_soon(dt.date(2027, 1, 20)) is None        # nothing until Purim
