"""What was spent and wasted, month by month."""
from datetime import date
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from test_kitchen import PRIYA_ID, add, me, person, refused

from app import budget as b
from app.contracts import ProfileInput
from conftest import USER_ID

NOW = f"{b.india_today():%Y-%m}"
PROFILE = {"name": "K", "birth_year": 2002, "sex": "male", "height_cm": 172, "weight_kg": 68, "activity": "light", "diet": "egg"}


def budget(month: str | None = None, who: TestClient = me) -> dict:
    r = who.get("/v1/budget", params={"month": month} if month else {})
    assert r.status_code == 200, r.text
    return r.json()


def limit(key_server, amount):
    key_server.profiles[USER_ID] = {**ProfileInput(**PROFILE, monthly_budget=amount).model_dump(), "user_id": USER_ID, "maintenance_kcal": 2000}


def eat(price, key_server=None, month=None):
    r = me.post("/v1/meals/outside", json={"request_id": str(uuid4()), "name": "Tea", "price": price})
    assert r.status_code == 201, r.text
    if month:
        key_server.meals[r.json()["meal"]["id"]]["eaten_on"] = f"{month}-15"
    return r.json()["meal"]["id"]


def ago(n: int) -> str:
    return b.months_before(NOW, n)


def test_nothing_yet():
    r = budget()
    assert (r["month"], r["spent"], r["wasted"], r["is_new"], r["monthly_budget"], r["warning"]) == (NOW, 0, 0, True, None, None)
    assert r["months"] == [{"month": NOW, "groceries": 0, "outside": 0}] and r["categories"] == []


def test_groceries_and_outside_food(key_server):
    limit(key_server, None)
    add(name="Rice", price=120, category="grains_dal"), add(name="Milk", price=30.5, category="dairy_eggs"), add(name="Curd", price=40, category="dairy_eggs")
    add(name="Eggs", price=None, category="dairy_eggs"), add(name="Salt", price=25, category="spices_oils"), add(name="Bun", price=None, category="snacks")
    eat(40), eat(None)
    r = budget()
    assert (r["groceries"], r["outside"], r["spent"], r["without_price"], r["is_new"]) == (215.5, 40, 255.5, 3, False)
    assert [(c["category"], c["spent"]) for c in r["categories"]] == [("grains_dal", 120), ("dairy_eggs", 70.5), ("spices_oils", 25)]


def test_using_up_changes_nothing_but_a_mistake_goes(key_server):
    used, mistake = add(price=30), add(price=99)
    me.post(f"/v1/items/{used}/finish")
    assert budget()["spent"] == 129 and budget()["wasted"] == 0
    me.delete(f"/v1/items/{mistake}")
    assert budget()["spent"] == 30


def test_waste_counts_what_was_left_when_it_was_thrown(key_server):
    item = add(price=60, quantity=500)
    key_server.items[item].update(quantity_left=250, purchased_on=f"{ago(1)}-10")
    me.post(f"/v1/items/{item}/throw")
    assert (budget()["spent"], budget()["wasted"]) == (0, 30)
    assert (budget(ago(1))["spent"], budget(ago(1))["wasted"]) == (60, 0)


def test_an_undone_outside_meal_costs_nothing(key_server):
    limit(key_server, None)
    me.delete(f"/v1/meals/{eat(50)}")
    assert budget()["spent"] == 0


def test_six_months_from_the_first_one_used(key_server):
    limit(key_server, None)
    for months, price in ((2, 100), (0, 10)):
        key_server.items[add(price=price)]["purchased_on"] = f"{ago(months)}-28"
    eat(7, key_server, ago(1))
    assert budget()["months"] == [{"month": ago(2), "groceries": 100, "outside": 0}, {"month": ago(1), "groceries": 0, "outside": 7}, {"month": NOW, "groceries": 10, "outside": 0}]
    key_server.items[add(price=5)]["purchased_on"] = f"{ago(9)}-01"
    assert [m["month"] for m in budget()["months"]] == [ago(n) for n in range(5, -1, -1)] and budget(ago(9))["spent"] == 5


@pytest.mark.parametrize("spent,warning", [(799.99, None), (800, "near"), (999, "near"), (1000, "near"), (1000.01, "over")])
def test_the_two_lines(key_server, spent, warning):
    limit(key_server, 1000)
    add(price=spent)
    assert budget()["warning"] == warning


def test_the_budget_covers_both_and_not_the_past(key_server):
    limit(key_server, 100)
    key_server.items[add(price=500)]["purchased_on"] = f"{ago(1)}-05"
    add(price=50), eat(40)
    assert (budget()["warning"], budget()["monthly_budget"]) == ("near", 100)
    past = budget(ago(1))
    assert (past["warning"], past["days_left"], past["spent"]) == (None, None, 500)


@pytest.mark.parametrize("budget_,spent,warning", [(0.3, 0.24, "near"), (19.99, 19.99, "near"), (1.1, 1.1, "near")])
def test_no_rounding_surprises(budget_, spent, warning):
    assert b.warning(spent, budget_) == warning


def test_calendar():
    assert [b.days_left(date(*d)) for d in ((2026, 12, 27), (2026, 12, 31), (2028, 2, 1))] == [5, 1, 29]
    assert (b.months_before("2026-01", 1), b.months_before("2026-12", -1), b.months_before("2026-12", 12)) == ("2025-12", "2027-01", "2025-12")


def test_only_my_own_money(key_server):
    add(price=30)
    assert budget(who=person(sub=PRIYA_ID))["is_new"]


@pytest.mark.parametrize("month", ["2026-13", "december", "2026-1"])
def test_wrong_months(month):
    refused(me.get("/v1/budget", params={"month": month}), 422, "bad_request")


def test_months_to_come():
    refused(me.get("/v1/budget", params={"month": b.months_before(NOW, -1)}), 422, "bad_request")


def test_when_the_database_is_down(key_server):
    key_server.database_up = False
    refused(me.get("/v1/budget"), 503, "app_busy")
