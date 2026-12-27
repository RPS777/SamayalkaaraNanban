"""Saving and loading a real profile."""
from datetime import datetime, timedelta, timezone

import pytest
from conftest import make_token
from fastapi.testclient import TestClient

from app.main import app

THIS_YEAR = datetime.now(timezone(timedelta(hours=5, minutes=30))).year
KARTHIK = {"name": "Karthik", "birth_year": THIS_YEAR - 24, "sex": "male", "height_cm": 172, "weight_kg": 68, "activity": "light", "diet": "egg"}
PRIYA_ID = "00000000-0000-4000-8000-0000000000bb"


def person(**token):
    return TestClient(app, headers={"Authorization": f"Bearer {make_token(**token)}"})


def save(changes=None, who=None):
    return (who or person()).put("/v1/profile", json={**KARTHIK, **(changes or {})})


def test_new_person_has_no_profile():
    r = person().get("/v1/profile")
    assert (r.status_code, r.json()["error"]["code"]) == (404, "profile_missing")


def test_saved_profile_comes_back():
    saved = save({"allergies": ["peanuts"], "favourite_tastes": ["spicy"]}).json()
    assert person().get("/v1/profile").json() == saved
    assert (saved["name"], saved["allergies"], saved["taste_limit"]) == ("Karthik", ["peanuts"], 3)


def test_saving_again_replaces_the_answers():
    save({"allergies": ["peanuts"]})
    save({"allergies": [], "name": "Karthi"})
    now = person().get("/v1/profile").json()
    assert (now["name"], now["allergies"]) == ("Karthi", [])


def test_people_only_see_their_own_profile():
    save()
    priya = person(sub=PRIYA_ID)
    assert priya.get("/v1/profile").status_code == 404
    save({"name": "Priya"}, priya)
    assert person().get("/v1/profile").json()["name"] == "Karthik"


# Worked out by hand: (10 x kg + 6.25 x cm - 5 x age, + 5 or - 161) x activity, to the nearest 50
@pytest.mark.parametrize("changes,kcal", [
    ({}, 2250),                                                                                               # 1640 x 1.375 = 2255
    ({"sex": "female", "weight_kg": 55, "height_cm": 160, "birth_year": THIS_YEAR - 25, "activity": "low"}, 1500),  # 1264 x 1.2 = 1517
    ({"activity": "moderate"}, 2550),                                                                         # 1640 x 1.55 = 2542
    ({"activity": "high"}, 2850),                                                                             # 1640 x 1.725 = 2829
    ({"sex": "female", "weight_kg": 30, "height_cm": 100, "birth_year": 1920, "activity": "low"}, 1000),      # never below 1000
    ({"weight_kg": 300, "height_cm": 250, "activity": "high"}, 6000),                                         # never above 6000
])
def test_calorie_estimate(changes, kcal):
    saved = save(changes).json()
    assert (saved["estimated_kcal"], saved["maintenance_kcal"]) == (kcal, kcal)


def test_own_calorie_number_is_kept_beside_the_estimate():
    saved = save({"maintenance_kcal": 2000}).json()
    assert (saved["maintenance_kcal"], saved["estimated_kcal"]) == (2000, 2250)


def test_allergies_are_tidied_so_they_match_later():
    assert save({"allergies": [" Peanuts ", "peanuts", "MILK"], "avoid_foods": ["Brinjal"]}).json()["allergies"] == ["peanuts", "milk"]


@pytest.mark.parametrize("changes", [
    {"height_cm": 17}, {"weight_kg": 500}, {"birth_year": 2015}, {"name": ""}, {"name": "   "}, {"sex": "other"},
    {"allergies": ["  "]}, {"allergies": ["x"] * 31}, {"user_id": PRIYA_ID},
])
def test_wrong_answers_are_refused(changes):
    assert save(changes).status_code == 422


def test_friendly_answer_when_the_database_is_down(key_server):
    key_server.database_up = False
    for r in (person().get("/v1/profile"), save()):
        assert (r.status_code, r.json()["error"]["code"]) == (503, "app_busy")
