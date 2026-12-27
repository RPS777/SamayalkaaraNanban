"""The sample kitchen, starting your own, and deleting the account."""
from uuid import uuid4

import pytest
from conftest import USER_ID, make_token
from fastapi.testclient import TestClient
from test_dishes import buy, me, person
from test_meals import cook, day, recipe, refused

from app import budget, sample_kitchen
from app.main import app
from app.safety import Rules, food_from_row

OTHER_ID = "00000000-0000-4000-8000-0000000000bb"


def start():
    return me.post("/v1/sample-kitchen")


def groceries():
    kitchen = me.get("/v1/items").json()
    return {group: [item["name"] for item in kitchen[group]] for group in ("expired", "use_soon", "fresh")}


def is_on():
    return me.get("/v1/sample-kitchen").json()["is_on"]


@pytest.fixture
def sample(key_server):
    person(key_server)
    r = start()
    assert (r.status_code, r.json()) == (200, {"is_on": True}), r.text


def test_every_screen_has_something(sample):
    found = groceries()
    assert len(found["expired"]) == 1 and len(found["use_soon"]) >= 4 and len(found["fresh"]) >= 4
    assert sum(map(len, found.values())) == 12
    money = me.get("/v1/budget").json()
    assert len(money["months"]) == 4 and all(month["groceries"] > 0 and month["outside"] > 0 for month in money["months"][:3])
    assert money["groceries"] + money["outside"] > 0
    assert len(me.get("/v1/today").json()["meals"]) == 1


def test_twice_adds_nothing(sample, key_server):
    before = (len(key_server.items), len(key_server.meals))
    assert start().json() == {"is_on": True} and (len(key_server.items), len(key_server.meals)) == before


def test_every_row_is_marked_and_keeps_the_databases_rules(sample, key_server):
    today = day(0)
    for item in key_server.items.values():
        assert item["is_sample"] and item["purchased_on"] <= today and 0 <= item["quantity_left"] <= item["quantity_bought"]
        assert (item["status"] == "in_stock") == (item["closed_on"] is None) and (item["status"] == "used") == (item["quantity_left"] == 0)
        assert item["closed_on"] is None or item["purchased_on"] <= item["closed_on"] <= today
    assert all(meal["is_sample"] and meal["eaten_on"] <= today for meal in key_server.meals.values())


@pytest.mark.parametrize("who,never", [
    ({"diet": "veg"}, {"Eggs", "Chicken"}),
    ({"diet": "non_veg", "allergies": ["peanuts"]}, {"Peanuts", "Lemon rice"}),
    ({"allergies": ["milk"]}, {"Curd", "Paneer", "Milk", "Filter coffee", "Curd rice"}),
    ({"allergies": ["gluten"]}, {"Idli sambar"}),
    ({"avoid_foods": ["tomato"]}, {"Tomatoes", "Idli sambar"}),
    ({"allergies": ["thakkali"]}, {"Tomatoes", "Idli sambar"}),
    ({"allergies": ["banana", "nuts", "egg", "milk"]}, {"Bananas", "Fruit bowl", "Peanuts", "Lemon rice", "Eggs", "Curd"}),
])
def test_never_anything_the_person_cant_have(key_server, who, never):
    person(key_server, **who)
    assert start().status_code == 200
    names = {row["name"] for row in (*key_server.items.values(), *key_server.meals.values())}
    assert not names & never
    rules = Rules(key_server.ingredients, who.get("diet", "non_veg"), who.get("allergies", []), who.get("avoid_foods", []))
    known = {row["id"]: row for row in key_server.ingredients}
    assert all(rules.allows(food_from_row(known[item["ingredient_id"]])) for item in key_server.items.values())
    assert sum(map(len, groceries().values())) == 12 and key_server.meals


def test_all_sample_groceries_are_on_the_list(key_server):
    known = {row["name"]: row for row in key_server.ingredients}
    lines = (*sample_kitchen.STOCK, *sample_kitchen.EXPIRED, *sample_kitchen.EARLIER, *sample_kitchen.THROWN)
    assert [line[0] for line in lines if line[0] not in known or known[line[0]]["is_staple"] or known[line[0]]["unit_label"] != line[2]] == []


def test_on_the_first_day_of_a_year(key_server, monkeypatch):
    from datetime import date
    person(key_server)
    monkeypatch.setattr(sample_kitchen, "india_today", lambda: date(2027, 1, 1))
    assert [month for month, _ in sample_kitchen.earlier_months()] == ["2026-12", "2026-11", "2026-10"] and budget.months_before("2027-01", 1) == "2026-12"
    assert start().status_code == 200


# ---------- When it is offered ----------
def test_not_over_real_food(key_server):
    person(key_server)
    buy("Rice")
    refused(start(), 409, "kitchen_not_empty")
    assert not is_on() and len(key_server.items) == 1


def test_kitchen_basics_alone_are_an_empty_kitchen(key_server):
    person(key_server)
    buy("Salt")
    assert start().status_code == 200


def test_a_new_person_needs_a_profile_first():
    refused(start(), 404, "profile_missing")


# ---------- Start my own ----------
def test_start_my_own_keeps_only_what_is_real(sample, key_server):
    mine = buy("Oats")
    tea = me.post("/v1/meals/outside", json={"request_id": str(uuid4()), "name": "Tea", "kcal": 90, "price": 15}).json()["meal"]["id"]
    rice = next(i for i, item in key_server.items.items() if item["name"] == "Rice" and item["status"] == "in_stock")
    assert cook(recipe(key_server, {"Rice": 75}), [(rice, 75)]).status_code == 201
    assert is_on() and me.delete("/v1/sample-kitchen").status_code == 204
    assert not is_on() and list(key_server.items) == [mine] and list(key_server.meals) == [tea]
    assert me.get("/v1/budget").json()["outside"] == 15
    assert me.delete("/v1/sample-kitchen").status_code == 204  # twice is safe


def test_samples_can_be_started_again_after_clearing(sample):
    me.delete("/v1/sample-kitchen")
    assert start().json() == {"is_on": True}


def test_only_your_own_samples(sample, key_server):
    other = TestClient(app, headers={"Authorization": f"Bearer {make_token(sub=OTHER_ID)}"})
    assert other.get("/v1/sample-kitchen").json() == {"is_on": False}
    other.delete("/v1/sample-kitchen")
    assert is_on() and len(key_server.meals) > 0


# ---------- Delete account ----------
def test_delete_removes_everything_of_this_person_only(sample, key_server):
    key_server.profiles[OTHER_ID] = {**key_server.profiles[USER_ID], "user_id": OTHER_ID}
    key_server.items["theirs"] = {**next(iter(key_server.items.values())), "id": "theirs", "user_id": OTHER_ID}
    recipe(key_server, {"Rice": 75})
    assert me.delete("/v1/account").status_code == 204
    left = [row["user_id"] for table in (key_server.profiles, key_server.items, key_server.meals, key_server.dishes, key_server.finished) for row in table.values()]
    assert left == [OTHER_ID, OTHER_ID]
    refused(me.get("/v1/profile"), 404, "profile_missing")  # signing in again starts from nothing
    assert me.delete("/v1/account").status_code == 204  # the same tap twice


def test_a_failed_delete_says_so_and_removes_nothing(sample, key_server):
    before = len(key_server.items)
    key_server.database_up = False
    assert me.delete("/v1/account").status_code >= 500
    key_server.database_up = True
    assert len(key_server.items) == before and me.get("/v1/profile").status_code == 200


def test_nobody_deletes_without_signing_in():
    assert TestClient(app).delete("/v1/account").status_code == 401
