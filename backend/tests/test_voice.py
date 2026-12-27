"""Spoken groceries: what Sarvam wrote down, and what our own rules make of it. Sarvam itself is pretended."""
import logging
from datetime import date

import httpx
import pytest
from conftest import INGREDIENT_ROWS, make_token, spoken_answer, spoken_item
from fastapi.testclient import TestClient

from app import spoken
from app.main import app

me = TestClient(app, headers={"Authorization": f"Bearer {make_token()}"})
PROFILE = {"name": "K", "birth_year": 2002, "sex": "male", "height_cm": 172, "weight_kg": 68, "activity": "light", "diet": "egg"}
SUNDAY = date(2026, 12, 27)
GROCERIES = {row["name"]: row for row in INGREDIENT_ROWS}


def speak(kind="audio/webm;codecs=opus"):
    return me.post("/v1/groceries/voice", files={"audio": ("a.webm", b"sound", kind)})


def draft(name="Rice", language="en-IN", today=SUNDAY, expiry=None, **said):
    return spoken.to_draft(spoken.SpokenItem(**spoken_item(name, **said)), expiry and spoken.SpokenExpiry(**expiry), GROCERIES.get(name), language, today)


def match(heard, items, expiries=()):
    """Each grocery with the price and the expiry words our rules leave it."""
    matched = spoken.match_to_words([spoken.SpokenItem(**i) for i in items], [spoken.SpokenExpiry(**e) for e in expiries], heard)
    return [(i.english_name, i.price, e and e.exact_words) for i, e in matched]


def expiry(words="said", **said) -> dict:
    return {"exact_words": words, "kind": "in_days", **said}


# ---------- Our rules ----------
@pytest.mark.parametrize("amount,unit,quantity,stored", [
    (1, "kg", 1000, "g"), (0.25, "kg", 250, "g"), (0.5, "litre", 500, "ml"), (1, "dozen", 12, "piece"), (0.5, "dozen", 6, "piece"), (3, "piece", 3, "piece"),
])
def test_amounts_become_our_units(amount, unit, quantity, stored):
    item = draft(amount=amount, unit=unit)
    assert (item.quantity, item.unit) == (quantity, stored) and "quantity" not in item.check_fields


@pytest.mark.parametrize("amount,unit,price,price_is_for,total", [
    (2, "kg", 60, "everything", 60), (2, "kg", 40, "kg", 80), (500, "g", 40, "kg", 20), (0.5, "kg", 40, "kg", 20), (6, "piece", 7, "piece", 42),
    (6, "piece", 84, "dozen", 42), (2, "packet", 30, "packet", 60), (2, "packet", 45, "each", 90), (6, "piece", 7, "each", 42), (2, "kg", 45, "each", None), (3, "piece", 40, "kg", None), (2, "packet", 30, "bunch", None), (None, None, 40, "kg", None),
])
def test_rates_are_multiplied_by_our_code(amount, unit, price, price_is_for, total):
    item = draft(amount=amount, unit=unit, price=price, price_is_for=price_is_for)
    assert item.price == total and ("price" in item.check_fields) == (total is None)


@pytest.mark.parametrize("said,expected,approx,check", [
    (expiry(in_days=0), date(2026, 12, 27), False, False),
    (expiry(in_days=1), date(2026, 12, 28), False, False),
    (expiry(in_days=14), date(2027, 1, 10), True, False),
    (expiry(in_days=-1), date(2026, 12, 26), False, True),  # already past
    (expiry(kind="weekday", weekday="sunday"), date(2026, 12, 27), False, False),  # today counts
    (expiry(kind="weekday", weekday="saturday"), date(2027, 1, 2), False, False),
    (expiry(kind="date", day=5, month=1), date(2027, 1, 5), False, False),
    (expiry(kind="date", day=25, month=12), date(2026, 12, 25), False, True),
    (expiry(kind="date", day=5, month=1, year=27), date(2027, 1, 5), False, False),
    (expiry(kind="date", day=31, month=2), None, False, True),
    (expiry(kind="date", day=5), None, False, True),
    (expiry(kind="weekday"), None, False, True),
])
def test_dates_are_worked_out_by_our_code(said, expected, approx, check):
    item = draft("Milk", expiry=said)
    assert (item.expires_on, item.expiry_is_approx, "expires_on" in item.check_fields) == (expected, approx, check)


def test_a_real_sentence_with_each_expiry_after_its_grocery():
    """Said by a real person on Dec 27. The milk's date went to the tomatoes, which were then listed twice."""
    heard = "ஒரு கிலோ அரிசி ₹200. ரெண்டு லிட்டர் பால் ₹300. எக்ஸ்பைரி டேட் வந்து ஜனவரி 10. ஒரு கிலோ தக்காளி ₹200. எக்ஸ்பைரி டேட் 2 நாள் வச்சுக்கோங்க."
    tomatoes = spoken_item("Tomatoes", name_as_said="தக்காளி", price=200)
    items = [spoken_item("Rice", name_as_said="அரிசி", price=200), spoken_item("Milk", name_as_said="பால்", price=300), tomatoes, tomatoes]
    january, two_days = "எக்ஸ்பைரி டேட் வந்து ஜனவரி 10", "எக்ஸ்பைரி டேட் 2 நாள்"
    assert match(heard, items, [expiry(january, kind="date", day=10, month=1), expiry(two_days, in_days=2)]) == [
        ("Rice", 200, None), ("Milk", 300, january), ("Tomatoes", 200, two_days)]


@pytest.mark.parametrize("heard,said,owner", [
    ("milk and curd expires tomorrow, rice", "expires tomorrow", "Curd"),  # the nearest one before it
    ("rice, tomorrow expiring curd, milk", "tomorrow expiring", "Curd"),  # said before its grocery
    ("rice 1.5 kilo, milk 60 rupees. curd. it expires tomorrow", "expires tomorrow", "Curd"),
    ("milk. rice. curd", "expires tomorrow", None),  # nobody said it
])
def test_an_expiry_goes_to_the_grocery_it_was_said_with(heard, said, owner):
    items = sorted((spoken_item(n, name_as_said=n.lower()) for n in ("Milk", "Curd", "Rice")), key=lambda i: heard.index(i["name_as_said"]))
    assert {name for name, _, words in match(heard, items, [expiry(said, in_days=1)]) if words} == ({owner} if owner else set())


def test_an_expiry_sarvam_missed_is_pointed_out():
    [(_, _, words)] = match("milk. expiry date 30 december", [spoken_item("Milk", name_as_said="milk")])
    assert words == "expir"
    item = draft("Milk", expiry=expiry(words, kind="date"))
    assert item.expires_on is None and "expires_on" in item.check_fields


def test_the_same_grocery_twice_only_if_it_was_said_twice():
    milk = spoken_item("Milk", name_as_said="milk")
    assert len(match("milk 1 litre, milk 500 ml", [milk, milk])) == 2
    assert len(match("milk 1 litre", [milk, milk])) == 1


@pytest.mark.parametrize("heard,amount,unit", [
    ("rice 500 grams", 500, "g"), ("0.25 kg rice", 0.25, "kg"), ("அரிசி 200 கிராம்", 200, "g"), ("1,500 ml rice", 1500, "ml"), ("2 लीटर rice", 2, "litre"),
    ("rice ₹40 kilo", 7, "piece"), ("rice, 500 grams", 7, "piece"),  # not clearly its amount, so Sarvam's stays
])
def test_a_weight_in_the_words_wins_over_sarvams_reading(heard, amount, unit):
    name = "அரிசி" if "அரிசி" in heard else "rice"
    [(item, _)] = spoken.match_to_words([spoken.SpokenItem(**spoken_item(name_as_said=name, amount=7, unit="piece"))], [], heard)
    assert (item.amount, item.unit) == (amount, unit)


@pytest.mark.parametrize("heard,price,kept", [
    ("rice 60 rupees", 60, True), ("rice ₹1,200", 1200, True), ("rice 62.50", 62.5, True), ("onion ₹40 किलो", 40, True), ("onion rs 40 kilo", 40, True), ("அரிசி 60 ரூபாய்", 60, True),
    ("toor dal 500 grams", 50, False), ("toor dal 500 grams", 500, False), ("milk 500ml", 500, False), ("தயிர் 400 கிராம்", 400, False), ("चावल 5 किलो", 5, False), ("rice", 60, False),
])
def test_a_price_nobody_said_is_dropped(heard, price, kept):
    assert match(heard, [spoken_item(price=price)])[0][1] == (price if kept else None)


@pytest.mark.parametrize("heard,said,unit", [("ஒரு டஜன் முட்டை", 1, "dozen"), ("half dozen முட்டை", 0.5, "dozen"), ("1 dozen முட்டை", 12, "piece"), ("a dozen bananas, முட்டை", 1, "piece")])
def test_a_dozen_is_never_one(heard, said, unit):
    [(item, _)] = spoken.match_to_words([spoken.SpokenItem(**spoken_item("Eggs", name_as_said="முட்டை", amount=said, unit="piece"))], [], heard)
    assert item.unit == unit


def test_a_price_said_for_another_grocery_is_dropped():
    items = [spoken_item("Oil", name_as_said="oil", price=180), spoken_item("Milk powder", name_as_said="milk powder", price=180)]
    assert match("oil 180 rupees, milk powder 200 grams", items) == [("Oil", 180, None), ("Milk powder", None, None)]


def test_without_an_expiry_the_shelf_life_is_ours_first():
    assert (draft("Milk", usually_keeps_days=90).expires_on, draft("Milk").expiry_is_approx) == (date(2026, 12, 29), True)
    assert draft("Dragon fruit", usually_keeps_days=5).expires_on == date(2027, 1, 1)
    assert draft("Crab", category="meat_fish", usually_keeps_days=30).expires_on == date(2026, 12, 29)
    assert draft("Dragon fruit").expires_on is None and draft("Dragon fruit", usually_keeps_days=0).expires_on is None


def test_missing_things_are_pointed_out_never_made_up():
    item = draft("Dragon fruit")
    assert (item.quantity, item.unit, item.price, item.allergens) == (None, None, None, None)
    assert item.check_fields == ["price", "quantity", "unit"]
    assert draft("  ").name is None and "name" in draft("  ").check_fields
    assert draft(amount=1, unit="kg", price=5, unclear=["amount"]).check_fields == ["quantity"]
    assert draft("Milk", amount=0, unit="piece").unit is None  # a unit without an amount is a guess


@pytest.mark.parametrize("said", [{"amount": 0, "unit": "kg"}, {"amount": -2, "unit": "kg"}, {"amount": 1e9, "unit": "kg"}, {"amount": 1, "unit": "kg", "price": -5}, {"amount": 1, "unit": "kg", "price": 1e9}])
def test_impossible_numbers_are_left_empty(said):
    item = draft(**said)
    assert item.quantity is None or item.price is None


def test_counted_groceries_need_no_unit_and_get_their_label():
    assert (draft("Eggs", amount=6).unit, draft("Eggs", amount=6).quantity) == ("piece", 6)
    assert draft("Coriander", amount=1).unit_label == "bunch"
    assert draft("Rice", amount=2).unit is None
    cup = draft("Curd", amount=1, unit="other", price=20)
    assert (cup.quantity, cup.unit, cup.price, cup.check_fields) == (None, None, 20, ["quantity", "unit"])
    packet = draft("Milk", amount=1, unit="packet", price=30)
    assert (packet.quantity, packet.unit_label, packet.check_fields) == (1, "packet", ["quantity"])  # how much is in it?


def test_names_follow_the_chosen_language():
    assert draft("Tomatoes").name == "Tomatoes" and draft("Tomatoes", language="ta-IN").name == "தக்காளி"
    assert draft("Cashew", language="ta-IN", local_name="முந்திரி").name == "முந்திரி"
    assert draft("Cashew", language="ta-IN", local_name="काजू").name == "Cashew"  # the wrong letters
    assert draft("Cashew", local_name="முந்திரி").name == "Cashew"
    assert draft("Tomatoes", language="hi-IN").name == "Tomatoes"  # Hindi names aren't checked yet


# ---------- The endpoint ----------
def test_speech_becomes_a_list_to_check(pretend_sarvam):
    words = "one litre groundnut oil 180 rupees, milk powder 200 grams"
    pretend_sarvam.speech = [(200, {"transcript": words})]
    me.put("/v1/profile", json={**PROFILE, "language": "ta-IN"})
    pretend_sarvam.chat = [(200, spoken_answer(spoken_item("groundnut oil", amount=1, unit="litre", price=180), spoken_item("Milk powder", amount=200, unit="g")))]
    r = speak()
    assert r.status_code == 200, r.text
    oil, powder = r.json()["items"]
    assert r.json()["heard"] == words
    assert (oil["name"], oil["quantity"], oil["unit"], oil["price"], oil["allergens"]) == ("கடலை எண்ணெய்", 1000, "ml", 180, ["peanuts"])
    assert (powder["name"], powder["allergens"], powder["check_fields"]) == ("Milk powder", None, ["price"])
    saved = me.get("/v1/items").json()
    assert not saved["expired"] + saved["use_soon"] + saved["fresh"]
    speech, chat = pretend_sarvam.requests
    assert b"Content-Type: audio/webm\r\n" in speech.content and speech.headers["api-subscription-key"] == "pretend-key"
    assert "Tamil" in chat.content.decode() and words in chat.content.decode()


@pytest.mark.parametrize("speech", [(200, {"transcript": ""}), (200, {"transcript": " . "}), (200, {"transcript": None}), (400, {})])
def test_silence_or_a_broken_recording_asks_to_try_again(pretend_sarvam, speech):
    pretend_sarvam.speech = [speech]
    r = speak()
    assert (r.status_code, r.json()["error"]["code"]) == (422, "nothing_heard") and len(pretend_sarvam.requests) == 1


def test_no_groceries_in_the_words(pretend_sarvam):
    pretend_sarvam.chat = [(200, spoken_answer())]
    assert speak().json()["error"]["code"] == "nothing_heard"


def test_at_most_twenty_items(pretend_sarvam):
    pretend_sarvam.speech = [(200, {"transcript": "rice " * 30})]
    pretend_sarvam.chat = [(200, spoken_answer(*[spoken_item(name_as_said="rice")] * 30))]
    assert len(speak().json()["items"]) == 20


CUT_OFF = {"choices": [{"message": {"content": '{"items": [\n \n \n'}}]}
WRONG = [CUT_OFF, {"choices": []}, {"choices": [{"message": {"content": None}}]}, spoken_answer({"english_name": "Rice"}), spoken_answer(spoken_item(unit="sack")), spoken_answer(spoken_item(free=True)), spoken_answer(spoken_item(), expiries=[{"kind": "someday"}])]


@pytest.mark.parametrize("answer", WRONG)
def test_a_wrong_shape_is_retried_once(pretend_sarvam, answer):
    good = pretend_sarvam.chat[0]
    pretend_sarvam.chat = [(200, answer), good]
    assert speak().status_code == 200
    pretend_sarvam.chat, pretend_sarvam.requests = [(200, answer)], []
    r = speak()
    assert (r.status_code, r.json()["error"]["code"]) == (502, "ai_failed") and len(pretend_sarvam.requests) == 3  # speech once, chat twice


@pytest.mark.parametrize("problem,status,code,tries", [
    (402, 503, "app_busy", 1), (403, 503, "app_busy", 1), (429, 503, "app_busy", 1), (503, 503, "app_busy", 1), (500, 502, "ai_failed", 2), (502, 502, "ai_failed", 2),
    (httpx.ReadTimeout("slow"), 503, "app_busy", 1), (httpx.ConnectError("offline"), 503, "app_busy", 1),
])
def test_sarvam_problems_give_a_friendly_answer(pretend_sarvam, problem, status, code, tries):
    pretend_sarvam.speech = [(problem, {"error": {"message": "secret detail"}})]
    r = speak()
    assert (r.status_code, r.json()["error"]["code"], len(pretend_sarvam.requests)) == (status, code, tries)
    assert "secret" not in r.text


def test_one_hiccup_is_forgiven(pretend_sarvam):
    pretend_sarvam.speech = [(500, {}), pretend_sarvam.speech[0]]
    assert speak().status_code == 200


def test_without_a_key_nothing_is_sent(pretend_sarvam, monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", " ")
    assert speak().json()["error"]["code"] == "app_busy" and not pretend_sarvam.requests


def test_signed_out_people_cannot_use_sarvam(pretend_sarvam):
    r = TestClient(app).post("/v1/groceries/voice", files={"audio": ("a.webm", b"x", "audio/webm")})
    assert r.status_code == 401 and not pretend_sarvam.requests


def test_the_key_and_the_words_are_never_logged(pretend_sarvam, caplog):
    caplog.set_level(logging.DEBUG)
    speak()
    pretend_sarvam.chat = [(200, CUT_OFF)]
    speak()
    pretend_sarvam.speech = [(400, {"error": {"message": "1 kilo rice 60 rupees"}})]
    speak()
    assert "pretend-key" not in caplog.text and "rice" not in caplog.text.lower()
