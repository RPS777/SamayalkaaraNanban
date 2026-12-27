"""Saving, sorting and removing real groceries."""
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from conftest import INGREDIENT_ROWS, make_token
from fastapi.testclient import TestClient
from test_ingredient_rows import ALLERGENS

from app import dates
from app.ingredients import ALLERGY_WORDS
from app.main import app

PRIYA_ID = "00000000-0000-4000-8000-0000000000bb"
TODAY = dates.india_today()


def person(**token):
    return TestClient(app, headers={"Authorization": f"Bearer {make_token(**token)}"})


me = person()


def grocery(name="Milk", **changes) -> dict:
    return {"id": str(uuid4()), "name": name, "unit": "ml", "quantity": 500, "price": 30, "added_by": "typed", **changes}


def save(*items, who=me):
    return who.post("/v1/items", json={"items": list(items)})


def add(**changes) -> str:
    r = save(grocery(**changes))
    assert r.status_code == 201, r.text
    return r.json()["items"][0]["id"]


def kitchen(who=me) -> dict:
    return {group: [i["name"] for i in items] for group, items in who.get("/v1/items").json().items() if group != "basics"}


def day(n: int) -> str:
    return str(TODAY + timedelta(days=n))


def refused(r, status, code):
    assert (r.status_code, r.json()["error"]["code"]) == (status, code), r.text


EMPTY = {"expired": [], "use_soon": [], "fresh": []}


def test_new_kitchen_is_empty():
    assert kitchen() == EMPTY


def test_saved_list_comes_back_sorted_into_groups():
    save(grocery("Rice", expires_on=day(4)), grocery("Curd", expires_on=day(3)), grocery("Onions"), grocery("Milk", expires_on=day(0)), grocery("Bread", expires_on=day(-1)))
    assert kitchen() == {"expired": ["Bread"], "use_soon": ["Milk", "Curd", "Onions"], "fresh": ["Rice"]}


def test_saved_item_keeps_its_details():
    item = save(grocery("  Milk ", category="dairy_eggs", expires_on=day(2), expiry_is_approx=True)).json()["items"][0]
    assert (item["name"], item["quantity_bought"], item["quantity_left"], item["price"]) == ("Milk", 500, 500, 30)
    assert (item["purchased_on"], item["expiry_is_approx"], item["group"], item["allergens"]) == (day(0), True, "use_soon", ["milk"])


def test_tapping_save_twice_stores_once():
    milk, rice = grocery("Milk"), grocery("Rice")
    save(milk)
    again = save(milk, rice)
    assert [i["name"] for i in again.json()["items"]] == ["Milk", "Rice"]
    assert sorted(kitchen()["use_soon"]) == ["Milk", "Rice"]


def test_groups_change_at_midnight_in_india(monkeypatch):
    class Clock(datetime):
        utc = None

        @classmethod
        def now(cls, tz=None):
            return cls.utc.astimezone(tz)

    monkeypatch.setattr(dates, "datetime", Clock)
    Clock.utc = datetime(2027, 1, 1, 18, 29, tzinfo=timezone.utc)  # 11:59 PM in India
    add(name="Curd", expires_on="2027-01-01")
    assert kitchen()["use_soon"] == ["Curd"]
    Clock.utc = datetime(2027, 1, 1, 18, 30, tzinfo=timezone.utc)  # midnight
    assert kitchen()["expired"] == ["Curd"]


def test_editing_changes_only_what_was_sent():
    item = me.patch(f"/v1/items/{add()}", json={"quantity_left": 200, "expires_on": day(9)}).json()
    assert (item["name"], item["quantity_bought"], item["quantity_left"], item["price"], item["group"]) == ("Milk", 500, 200, 30, "fresh")


def test_a_price_or_date_can_be_removed():
    item = me.patch(f"/v1/items/{add(expires_on=day(2), expiry_is_approx=True)}", json={"price": None, "expires_on": None}).json()
    assert (item["price"], item["expires_on"], item["expiry_is_approx"]) == (None, None, False)


def test_a_new_name_forgets_the_old_allergens():
    item_id = add(name="Rice", allergens=[])
    assert me.patch(f"/v1/items/{item_id}", json={"price": 10}).json()["allergens"] == []
    assert me.patch(f"/v1/items/{item_id}", json={"name": "Peanuts"}).json()["allergens"] == ["peanuts"]
    assert me.patch(f"/v1/items/{item_id}", json={"name": "Trail mix"}).json()["allergens"] is None


def test_cannot_have_more_left_than_was_bought():
    item_id = add()
    refused(me.patch(f"/v1/items/{item_id}", json={"quantity_left": 501}), 422, "bad_request")
    assert me.patch(f"/v1/items/{item_id}", json={"quantity_left": 500}).status_code == 200


def test_finished_item_leaves_the_kitchen():
    item_id = add()
    item = me.post(f"/v1/items/{item_id}/finish").json()
    assert (item["status"], item["quantity_left"], item["quantity_bought"], item["price"], item["group"]) == ("used", 0, 500, 30, None)
    assert kitchen() == EMPTY


@pytest.mark.parametrize("price,left,wasted", [(30, 500, 30), (30, 100, 6), (None, 500, None)])
def test_spoiled_item_counts_what_was_left_as_waste(price, left, wasted):
    item_id = add(price=price)
    me.patch(f"/v1/items/{item_id}", json={"quantity_left": left})
    thrown = me.post(f"/v1/items/{item_id}/throw").json()
    assert (thrown["wasted"], thrown["item"]["status"], thrown["item"]["quantity_left"]) == (wasted, "thrown", left)
    assert kitchen() == EMPTY


def test_double_taps_are_safe_but_a_finished_item_stays_finished():
    item_id = add()
    first = me.post(f"/v1/items/{item_id}/finish").json()
    assert me.post(f"/v1/items/{item_id}/finish").json() == first
    refused(me.post(f"/v1/items/{item_id}/throw"), 409, "item_not_in_stock")
    refused(me.patch(f"/v1/items/{item_id}", json={"quantity_left": 5}), 409, "item_not_in_stock")


def test_deleting_a_mistake(key_server):
    item_id = add()
    assert me.delete(f"/v1/items/{item_id}").status_code == 204
    assert kitchen() == EMPTY
    refused(me.delete(f"/v1/items/{item_id}"), 404, "not_found")
    eaten = add()
    key_server.used_in_meals.add(eaten)
    refused(me.delete(f"/v1/items/{eaten}"), 409, "item_in_use")


def test_nobody_can_see_or_touch_another_kitchen():
    item_id = add()
    priya = person(sub=PRIYA_ID)
    assert kitchen(priya) == EMPTY
    url = f"/v1/items/{item_id}"
    for r in (priya.patch(url, json={"name": "x"}), priya.post(url + "/finish"), priya.post(url + "/throw"), priya.delete(url)):
        refused(r, 404, "not_found")
    save({**grocery("Fake"), "id": item_id}, who=priya)
    assert kitchen()["use_soon"] == ["Milk"]


@pytest.mark.parametrize("changes", [
    {"name": "   "}, {"quantity": 0}, {"quantity": 0.001}, {"quantity": 1e9}, {"price": -1}, {"unit": "kg"}, {"expires_on": "soon"}, {"user_id": PRIYA_ID},
])
def test_wrong_details_are_refused(changes):
    refused(save(grocery(**changes)), 422, "bad_request")


def test_name_cannot_be_emptied():
    refused(me.patch(f"/v1/items/{add()}", json={"name": None}), 422, "bad_request")


def test_friendly_answer_when_the_database_is_down(key_server):
    key_server.database_up = False
    for r in (me.get("/v1/items"), save(grocery())):
        refused(r, 503, "app_busy")


def test_known_groceries_come_from_the_database():
    known = {g["name"]: g for g in me.get("/v1/ingredients").json()["groceries"]}
    assert len(known) == 83
    assert "thakkali" in known["Tomatoes"]["other_names"] and known["Tomatoes"]["names"]["ta-IN"] == "தக்காளி"
    assert (known["Spinach"]["unit"], known["Spinach"]["unit_label"], known["Spinach"]["shelf_life_days"]) == ("piece", "bunch", 2)


@pytest.mark.parametrize("name,same_as,allergens", [
    ("Curd", "Curd", ["milk"]), ("  THAYIR ", "Curd", ["milk"]), ("தயிர்", "Curd", ["milk"]), ("दही", "Curd", ["milk"]),
    ("Rice", "Rice", []), ("groundnut oil", "Groundnut oil", ["peanuts"]), ("Gingelly oil", "Gingelly oil", ["sesame"]), ("Biscuits", "Biscuits", None),
])
def test_a_name_in_any_language_finds_its_grocery(name, same_as, allergens):
    ids = {g["name"]: g["id"] for g in me.get("/v1/ingredients").json()["groceries"]}
    item = save(grocery(name)).json()["items"][0]
    assert (item["name"], item["ingredient_id"], item["allergens"]) == (name.strip(), ids[same_as], allergens)


@pytest.mark.parametrize("name", ["Milk powder", "Rice flour", "Dragon fruit", "Mustard oil"])
def test_an_unknown_grocery_stays_unknown(name):
    item = save(grocery(name)).json()["items"][0]
    assert (item["ingredient_id"], item["allergens"]) == (None, None)


def test_sent_allergens_never_remove_the_ones_we_know():
    assert save(grocery("Curd", allergens=[])).json()["items"][0]["allergens"] == ["milk"]
    assert save(grocery("Curd", allergens=["soy"])).json()["items"][0]["allergens"] == ["milk", "soy"]
    assert save(grocery("Bread", allergens=["gluten"])).json()["items"][0]["allergens"] == ["gluten"]


def test_renaming_changes_which_grocery_it_is():
    item_id = add(name="Milk")
    first = me.patch(f"/v1/items/{item_id}", json={"price": 10}).json()["ingredient_id"]
    renamed = me.patch(f"/v1/items/{item_id}", json={"name": "eral"}).json()
    assert renamed["ingredient_id"] not in (None, first) and renamed["allergens"] == ["shellfish"]
    assert me.patch(f"/v1/items/{item_id}", json={"name": "Dragon fruit"}).json()["ingredient_id"] is None


def test_the_list_is_read_once_but_an_empty_one_is_asked_for_again(key_server):
    key_server.ingredients = []
    assert me.get("/v1/ingredients").json() == {"groceries": []}
    assert save(grocery("Milk")).json()["items"][0]["ingredient_id"] is None  # saving still works
    key_server.ingredients = INGREDIENT_ROWS
    before = key_server.ingredient_reads
    for _ in range(3):
        assert len(me.get("/v1/ingredients").json()["groceries"]) == 83
    assert key_server.ingredient_reads == before + 1


def test_allergy_words_mean_allergies_the_profile_knows():
    for word, allergens in ALLERGY_WORDS.items():
        assert word == word.lower() and allergens and all(a in ALLERGENS for a in allergens)
    assert ALLERGY_WORDS["cashew"] == ["tree nuts"] and ALLERGY_WORDS["wheat"] == ["gluten"]


# ---------- Kitchen basics ----------
def basics(who=me) -> dict:
    return {b["name"]: b for b in who.get("/v1/items").json()["basics"]}


def test_basics_start_at_home_and_are_never_measured():
    mine = basics()
    assert len(mine) == 9 and all(b["at_home"] and b["item"] is None for b in mine.values())
    assert [g["name"] for g in me.get("/v1/ingredients").json()["groceries"] if g["is_basic"]] == list(mine)


def test_a_basic_added_with_the_groceries_goes_to_the_basics():
    save(grocery("uppu", unit="g", quantity=1000, price=25), grocery("Milk"))
    assert kitchen()["use_soon"] == ["Milk"] and basics()["Salt"]["item"]["price"] == 25


def test_finished_then_bought_again():
    salt = basics()["Salt"]["ingredient_id"]
    old = add(name="Salt", price=20)
    for _ in range(2):  # tapping twice is safe
        done = me.post(f"/v1/basics/{salt}/finish").json()
        assert (done["at_home"], done["item"]) == (False, None)
    refused(me.post(f"/v1/items/{old}/throw"), 409, "item_not_in_stock")  # used, not wasted, and still in the spending
    assert [name for name, b in basics().items() if not b["at_home"]] == ["Salt"]
    add(name="Salt", price=30, unit="piece", quantity=1)
    assert basics()["Salt"]["at_home"] and basics()["Salt"]["item"]["price"] == 30


def test_finished_by_mistake():
    salt = basics()["Salt"]["ingredient_id"]
    me.post(f"/v1/basics/{salt}/finish")
    assert me.post(f"/v1/basics/{salt}/have").json()["at_home"]


def test_an_expired_basic_is_not_at_home_until_there_is_a_newer_one():
    old = add(name="Pepper", expires_on=day(-1))
    assert (basics()["Pepper"]["at_home"], basics()["Pepper"]["expired"]) == (False, True) and kitchen() == EMPTY
    me.patch(f"/v1/items/{old}", json={"expires_on": day(3)})
    assert basics()["Pepper"]["at_home"]
    me.patch(f"/v1/items/{old}", json={"expires_on": day(-1)})
    add(name="Pepper", expires_on=day(100))
    assert basics()["Pepper"]["at_home"]


def test_basics_belong_to_one_person_and_only_basics_can_be_finished():
    ids = {g["name"]: g["id"] for g in me.get("/v1/ingredients").json()["groceries"]}
    me.post(f"/v1/basics/{ids['Salt']}/finish")
    assert basics(person(sub=PRIYA_ID))["Salt"]["at_home"]
    for wrong in (ids["Rice"], 9999):
        refused(me.post(f"/v1/basics/{wrong}/finish"), 404, "not_found")
