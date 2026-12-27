"""Saving, sorting and removing real groceries."""
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from conftest import make_token
from fastapi.testclient import TestClient

from app import dates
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
    return {group: [i["name"] for i in items] for group, items in who.get("/v1/items").json().items()}


def day(n: int) -> str:
    return str(TODAY + timedelta(days=n))


def refused(r, status, code):
    assert (r.status_code, r.json()["error"]["code"]) == (status, code), r.text


EMPTY = {"expired": [], "use_soon": [], "fresh": []}


def test_new_kitchen_is_empty():
    assert kitchen() == EMPTY


def test_saved_list_comes_back_sorted_into_groups():
    save(grocery("Rice", expires_on=day(4)), grocery("Curd", expires_on=day(3)), grocery("Salt"), grocery("Milk", expires_on=day(0)), grocery("Bread", expires_on=day(-1)))
    assert kitchen() == {"expired": ["Bread"], "use_soon": ["Milk", "Curd", "Salt"], "fresh": ["Rice"]}


def test_saved_item_keeps_its_details():
    item = save(grocery("  Milk ", category="dairy_eggs", expires_on=day(2), expiry_is_approx=True)).json()["items"][0]
    assert (item["name"], item["quantity_bought"], item["quantity_left"], item["price"]) == ("Milk", 500, 500, 30)
    assert (item["purchased_on"], item["expiry_is_approx"], item["group"], item["allergens"]) == (day(0), True, "use_soon", None)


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
    assert me.patch(f"/v1/items/{item_id}", json={"name": "Peanuts"}).json()["allergens"] is None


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


def test_known_groceries_are_clear_and_never_clash():
    known = me.get("/v1/ingredients").json()["groceries"]
    names = [n for g in known for n in [g["name"], *g["other_names"]]]
    assert len(known) >= 60
    assert len(names) == len({n.lower() for n in names}), "one name points to two groceries"
    by_name = {g["name"]: g for g in known}
    assert "thakkali" in by_name["Tomatoes"]["other_names"]
    assert by_name["Spinach"]["shelf_life_days"] <= 5 < by_name["Onions"]["shelf_life_days"]
    assert all(g["shelf_life_days"] <= 2 for g in known if g["category"] == "meat_fish")
